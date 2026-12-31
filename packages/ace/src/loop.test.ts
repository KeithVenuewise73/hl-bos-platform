import { describe, expect, it } from "vitest";

import {
  advance,
  newLoop,
  MAX_FAILURES,
  problemsIn,
  reportedOwnerDecisions,
  type EventKind,
  type Loop,
  type LoopEvent,
} from "./loop.ts";
import { check, unfinishedCompletion } from "./portfolio.ts";

let n = 0;
const event = (kind: EventKind, more: Partial<LoopEvent> = {}): LoopEvent => ({
  id: `e${++n}`,
  kind,
  by: ["review_passed", "review_failed", "accept"].includes(kind) ? "R" : "I",
  at: "2026-01-01T00:00:00Z",
  note: "what happened",
  evidence: "https://example.test/e",
  ...more,
});
const run = (kinds: EventKind[], from = newLoop("I", "R")): Loop =>
  kinds.reduce((l, k) => advance(l, event(k)), from);

describe("a task's execution loop", () => {
  it("runs from assignment to accepted", () => {
    const done = run(["start", "submit", "review_passed", "released", "accept"]);
    expect(done.stage).toBe("complete");
    expect(done.history.map((h) => h.to)).toEqual([
      "implementing",
      "in_review",
      "approved_for_release",
      "awaiting_acceptance",
      "complete",
    ]);
  });

  it("goes back for correction on review feedback and recovers", () => {
    const back = run(["start", "submit", "review_failed"]);
    expect([back.stage, back.owner, back.failures]).toEqual(["correcting", "I", 1]);
    expect(run(["submit", "review_passed"], back).stage).toBe("approved_for_release");
  });

  it("stops in the exception queue at the limit, and needs evidence to retry", () => {
    const stuck = run(["start", ...Array<EventKind>(MAX_FAILURES).fill("test_failed")]);
    expect(stuck.stage).toBe("exception");
    expect(() => advance(stuck, event("submit"))).toThrow("exception");
    expect(() => advance(stuck, event("retry", { evidence: "" }))).toThrow("evidence");
    expect(advance(stuck, event("retry")).stage).toBe("correcting");
  });

  it("holds at an owner gate until there is evidence, then resumes where it was", () => {
    const held = advance(
      run(["start", "submit", "review_passed"]),
      event("owner_needed", { note: "Release to production?" }),
    );
    expect([held.stage, held.owner, held.nextAction]).toEqual([
      "owner_gate",
      "owner",
      "Release to production?",
    ]);
    expect(() => advance(held, event("released"))).toThrow("owner_gate");
    expect(() => advance(held, event("owner_cleared", { evidence: "" }))).toThrow();
    expect(advance(held, event("owner_cleared")).stage).toBe("approved_for_release");
  });

  it("ignores a repeated event", () => {
    const failed = event("test_failed");
    const once = advance(run(["start"]), failed);
    expect(advance(once, failed)).toBe(once);
  });

  it("refuses skipping review, self-review and acceptance without evidence", () => {
    expect(() => run(["start", "released"])).toThrow("implementing");
    expect(() => run(["start", "accept"])).toThrow("implementing");
    const inReview = run(["start", "submit"]);
    expect(() => advance(inReview, event("review_passed", { by: "I" }))).toThrow(
      "only the reviewer",
    );
    const live = run(["review_passed", "released"], inReview);
    expect(() => advance(live, event("accept", { evidence: "" }))).toThrow("evidence");
    expect(() => newLoop("I", "I")).toThrow("different reviewer");
  });

  it("carries on from the stored record after a restart", () => {
    const stored = JSON.stringify(run(["start", "submit"]));
    const after = advance(JSON.parse(stored) as Loop, event("review_passed"));
    expect(after.stage).toBe("approved_for_release");
    expect(problemsIn(after)).toBeUndefined();
  });

  it("refuses a state edited by hand", () => {
    const forged: Loop = { ...run(["start"]), stage: "complete" };
    expect(problemsIn(forged)).toContain("does not follow");
    const data = {
      projects: [
        {
          name: "P",
          kind: "internal" as const,
          tasks: [{ title: "T", state: "executing" as const, loop: forged }],
        },
      ],
    };
    expect(() => check(data)).toThrow("T: the stored state");
  });

  it("does not let a task read verified before its loop is complete", () => {
    const task = {
      title: "T",
      state: "verified" as const,
      assignee: "I",
      reviewer: "R",
      evidence: "x",
      loop: run(["start", "submit"]),
    };
    expect(unfinishedCompletion(task)).toBe(true);
    expect(() =>
      check({ projects: [{ name: "P", kind: "internal", tasks: [task] }] }),
    ).toThrow("loop is complete");
  });

  it("lets only the assigned reviewer and implementer record their steps", () => {
    const inReview = run(["start", "submit"]);
    const live = run(["review_passed", "released"], inReview);
    for (const by of ["I", "someone-invented"]) {
      for (const kind of ["review_passed", "review_failed"] as const)
        expect(() => advance(inReview, event(kind, { by }))).toThrow(
          "only the reviewer",
        );
      expect(() => advance(live, event("accept", { by }))).toThrow("only the reviewer");
    }
    for (const kind of ["submit", "test_failed"] as const)
      expect(() => advance(run(["start"]), event(kind, { by: "R" }))).toThrow(
        "only the implementer",
      );
    expect(() => run(["start"], newLoop("X", "R"))).toThrow("only the implementer");
  });

  it("records an owner decision as reported and refuses a claim to more", () => {
    const held = run(["start", "owner_needed"]);
    const claimed = { ...event("owner_cleared"), authenticated: true };
    expect(() => advance(held, claimed)).toThrow('unknown field "authenticated"');
    const cleared = advance(held, event("owner_cleared", { by: "anyone" }));
    expect(reportedOwnerDecisions(cleared).map((d) => d.by)).toEqual(["anyone"]);
  });

  it("refuses a tampered derived field", () => {
    const gated = run(["start", "submit", "owner_needed"]);
    const forged: Partial<Loop>[] = [
      { resume: "approved_for_release" },
      { nextAction: "Release now" },
      { owner: "I" },
      { failures: 2 },
    ];
    for (const change of forged)
      expect(problemsIn({ ...gated, ...change })).toContain(Object.keys(change)[0]);
    expect(problemsIn({ ...run(["start"]), resume: "complete" })).toContain("resume");
    expect(problemsIn(gated)).toBeUndefined();
  });

  it("requires UTC times that never go backwards", () => {
    const started = advance(
      newLoop("I", "R"),
      event("start", { at: "2026-01-02T00:00:00Z" }),
    );
    for (const at of ["2026-01-01T00:00:00Z", "tomorrow", "2026-01-03 10:00"])
      expect(() => advance(started, event("submit", { at }))).toThrow("refused");
    const two = run(["start", "submit"]);
    two.history[1]!.at = "2025-01-01T00:00:00Z";
    expect(problemsIn(two)).toContain("not a possible");
  });

  it("refuses a repeated id that says something else", () => {
    const first = event("test_failed");
    const once = advance(run(["start"]), first);
    expect(() => advance(once, { ...first, note: "something else" })).toThrow(
      "already another event",
    );
    const doubled = { ...once, history: [...once.history, once.history.at(-1)!] };
    expect(problemsIn(doubled)).toContain("not a possible");
  });
});
