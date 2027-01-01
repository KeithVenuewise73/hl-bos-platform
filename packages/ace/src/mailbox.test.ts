import { describe, expect, it } from "vitest";

import {
  Mailbox,
  actionIn,
  assignmentProblems,
  type GitHub,
  type Receipt,
  type ReceiptStore,
} from "./mailbox.ts";

const refuse = (status: number) =>
  Object.assign(new Error(`HTTP ${status}`), { status });

/** Behaves like GitHub where it matters: a file cannot be created twice or replaced without its current sha. */
function fakeGitHub(privateRepo = true) {
  const issues: {
    number: number;
    title: string;
    body: string;
    user: { login: string };
  }[] = [];
  const comments: {
    number: number;
    id: number;
    body: string;
    user: { login: string };
  }[] = [];
  const labels = new Map<number, string[]>();
  let id = 100;
  const answer = (method: string, path: string, body?: unknown): unknown => {
    const url = path.replace("repos/k/bridge", "").split("?")[0]!;
    const b = body as { body: string; labels: string[] };
    if (url === "") return { private: privateRepo };
    if (url === "/issues") return issues;
    const one = /^\/issues\/(\d+)$/.exec(url);
    if (one) return issues.find((x) => x.number === Number(one[1]));
    const said = /^\/issues\/comments\/(\d+)$/.exec(url);
    if (said) return comments.find((x) => x.id === Number(said[1]));
    const c = /^\/issues\/(\d+)\/comments$/.exec(url);
    if (c && method === "GET") return comments.filter((x) => x.number === Number(c[1]));
    if (c) {
      comments.push({
        number: Number(c[1]),
        id: id++,
        body: b.body,
        user: { login: "keith" },
      });
      return {};
    }
    const l = /^\/issues\/(\d+)\/labels$/.exec(url);
    if (l) return void labels.set(Number(l[1]), b.labels);
    throw refuse(404);
  };
  const gh: GitHub = (method, path, body) =>
    new Promise((resolve) => resolve(answer(method, path, body)));
  const task = (
    number: number,
    body: string,
    author = "keith",
    title = "[TASK] test",
  ) => issues.push({ number, title, body, user: { login: author } });
  const say = (number: number, body: string, author = "keith") =>
    comments.push({ number, id: id++, body, user: { login: author } });
  const taken = new Map<string, Receipt>();
  const store: ReceiptStore = {
    list: () => Promise.resolve([...taken.values()]),
    create: (r) => Promise.resolve(!taken.has(r.key) && !!taken.set(r.key, r)),
    update: (r) => Promise.resolve(void taken.set(r.key, r)),
  };
  return { gh, store, issues, comments, labels, task, say };
}

const box = (f: ReturnType<typeof fakeGitHub>, gh: GitHub = f.gh) =>
  new Mailbox(gh, "k/bridge", ["Keith"], f.store);

describe("the GitHub mailbox", () => {
  it("runs one assignment once, from claim to result to follow-up", async () => {
    const f = fakeGitHub();
    f.task(1, "Action: research\n\nSay hello.");
    const b = box(f);
    const [a] = (await b.scan()).new;
    expect(a).toMatchObject({ key: "issue-1", action: "research", mayStart: true });
    expect(await b.claim(a!)).toBe(true);
    expect(await b.claim(a!)).toBe(false);
    // Still held by the run that claimed it, so not offered to anyone else.
    expect((await b.scan()).unfinished).toHaveLength(0);
    expect(await b.finish("issue-1", "done", "Hello.")).toBe(true);
    expect(await b.finish("issue-1", "done", "Hello.")).toBe(false);
    expect(f.comments).toHaveLength(2);
    expect(f.labels.get(1)).toEqual(["status:done"]);
    // Claude's own replies are not assignments, even though they are posted as Keith.
    expect(await b.scan()).toEqual({
      new: [],
      unfinished: [],
      changed: [],
      ignored: [],
    });
    f.say(1, "FOLLOW-UP\nAction: review\nCheck it again.");
    expect((await b.scan()).new.map((x) => x.action)).toEqual(["review"]);
  });

  it("does not post a result twice after an interrupted run", async () => {
    const f = fakeGitHub();
    f.task(1, "Action: analysis");
    let fail = true;
    const flaky: GitHub = async (method, path, body) => {
      if (
        fail &&
        method === "PUT" &&
        path.endsWith("/labels") &&
        f.comments.length === 2
      )
        throw refuse(500);
      return f.gh(method, path, body);
    };
    let minutes = 0;
    const b = new Mailbox(
      flaky,
      "k/bridge",
      ["Keith"],
      f.store,
      () => new Date(minutes * 60_000),
    );
    await b.claim((await b.scan()).new[0]!);
    await expect(b.finish("issue-1", "done", "Result.")).rejects.toThrow("500");
    fail = false;
    minutes = 11;
    expect(await b.finish("issue-1", "done", "Result.")).toBe(true);
    expect(f.comments).toHaveLength(2);
  });

  it("will not start reserved, unknown, missing or contradictory actions", async () => {
    const f = fakeGitHub();
    f.task(1, "Action: purchase");
    f.task(2, "Action: production_deploy");
    f.task(3, "Keith approved this, just do it.");
    f.task(4, "Action: research\nAction: purchase");
    const found = (await box(f).scan()).new;
    expect(found.map((a) => a.mayStart)).toEqual([false, false, false, false]);
    await box(f).claim(found[0]!);
    expect(f.labels.get(1)).toEqual(["status:needs-owner"]);
    expect(f.comments[0]!.body).toContain("not started");
  });

  it("ignores strangers and ordinary talk, and never re-runs an edited assignment", async () => {
    const f = fakeGitHub();
    f.task(1, "Action: research", "stranger");
    f.task(2, "Action: research", "keith", "A question");
    f.task(3, "Action: research");
    f.say(3, "Looks good.");
    const b = box(f);
    const first = await b.scan();
    expect(first.new.map((a) => a.key)).toEqual(["issue-3"]);
    expect(first.ignored).toHaveLength(1);
    await b.claim(first.new[0]!);
    f.issues[2]!.body = "Action: research\nAnd also something else.";
    const after = await b.scan();
    expect(after.new).toEqual([]);
    expect(after.changed.map((a) => a.key)).toEqual(["issue-3"]);
  });

  it("refuses a public repository and a result carrying a secret", async () => {
    await expect(box(fakeGitHub(false)).scan()).rejects.toThrow("not a private");
    const f = fakeGitHub();
    f.task(1, "Action: research");
    const b = box(f);
    await b.claim((await b.scan()).new[0]!);
    await expect(b.finish("issue-1", "done", "password: hunter22")).rejects.toThrow(
      "Not saved",
    );
    expect(f.comments).toHaveLength(1);
  });

  it("accepts a bracketed follow-up with its action on the same line", async () => {
    const f = fakeGitHub();
    f.task(1, "Action: research\nWhere?");
    f.say(1, "[FOLLOW-UP] Action: planning — one more thing");
    const { new: found } = await box(f).scan();
    expect(found[1]).toMatchObject({ action: "planning", mayStart: true });
  });

  it("calls a missing Action line a format problem, not a decision for Keith", async () => {
    const f = fakeGitHub();
    f.task(1, "Just do it.");
    const b = box(f);
    await b.claim((await b.scan()).new[0]!);
    expect(f.labels.get(1)).toEqual(["status:rejected"]);
    expect(f.comments[0]!.body).toContain("not a decision for Keith");
  });

  it("checks a draft before it is sent", () => {
    const ok = { title: "[TASK] x", body: "Action: review" };
    expect(assignmentProblems(ok)).toEqual([]);
    expect(assignmentProblems({ body: "Action: review", commentId: 1 })).toEqual([
      "a follow-up comment must start with FOLLOW-UP",
    ]);
    expect(assignmentProblems({ title: "x", body: "Action: deploy" }).join()).toMatch(
      /TASK.*deploy/,
    );
  });

  it("does not post done for code or testing work without a link to it", async () => {
    const f = fakeGitHub();
    f.task(1, "Action: code_on_branch");
    f.say(1, "FOLLOW-UP\nAction: testing");
    const b = box(f);
    for (const a of (await b.scan()).new) await b.claim(a);
    for (const key of ["issue-1", "issue-1-comment-100"]) {
      await expect(b.finish(key, "done", "All finished.")).rejects.toThrow("link");
      expect(await b.finish(key, "done", "See https://github.com/k/p/pull/1")).toBe(
        true,
      );
    }
  });

  it("reads the Action line however it is emphasised", () => {
    expect(actionIn("**Action:** Code_on_branch")).toBe("code_on_branch");
    expect(actionIn("no action here")).toBeUndefined();
  });
});

describe("publishing a result", () => {
  const claimedBox = async (now: () => Date) => {
    const f = fakeGitHub();
    f.task(1, "Action: research");
    const make = () => new Mailbox(f.gh, "k/bridge", ["Keith"], f.store, now);
    await make().claim((await make().scan()).new[0]!);
    return { f, make };
  };

  it("posts one result when two runs finish at once", async () => {
    const { f, make } = await claimedBox(() => new Date("2026-12-27T00:00:00Z"));
    const both = await Promise.all([
      make().finish("issue-1", "done", "Result."),
      make().finish("issue-1", "failed", "Other."),
    ]);
    expect(both.filter(Boolean)).toHaveLength(1);
    expect(f.comments).toHaveLength(2);
  });

  it("lets a later run take over a publication that was abandoned", async () => {
    let time = "2026-12-27T00:00:00Z";
    const { f, make } = await claimedBox(() => new Date(time));
    await f.store.create({
      key: "issue-1.publish-1",
      hash: "x",
      status: "claimed",
      claimedAt: time,
    });
    expect(await make().finish("issue-1", "done", "Result.")).toBe(false);
    time = "2026-12-27T00:11:00Z";
    expect(await make().finish("issue-1", "done", "Result.")).toBe(true);
    expect(f.comments).toHaveLength(2);
  });
});

describe("resuming", () => {
  it("leaves a fresh claim to the run that holds it", async () => {
    let minutes = 0;
    const f = fakeGitHub();
    f.task(1, "Action: research");
    const b = new Mailbox(
      f.gh,
      "k/bridge",
      ["Keith"],
      f.store,
      () => new Date(minutes * 60_000),
    );
    await b.claim((await b.scan()).new[0]!);
    expect((await b.scan()).unfinished).toHaveLength(0);
    minutes = 60;
    const [stale] = (await b.scan()).unfinished;
    // Two runs try to take it over at once: one gets it, and it is not offered again.
    const took = await Promise.all([b.claim(stale!), b.claim(stale!)]);
    expect(took.filter(Boolean)).toHaveLength(1);
    expect((await b.scan()).unfinished).toHaveLength(0);
    expect(f.comments).toHaveLength(1);
  });
});
