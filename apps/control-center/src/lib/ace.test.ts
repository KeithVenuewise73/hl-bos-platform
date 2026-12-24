import { mkdtemp, readdir, readFile, rm, writeFile, mkdir } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { aceActions, importInbox, writePacket } from "./ace";
import { FileAceRepository, pendingAiDecisions } from "./ace-store";

let root: string;
let repo: FileAceRepository;
beforeEach(async () => {
  root = await mkdtemp(path.join(os.tmpdir(), "ace-"));
  repo = new FileAceRepository(path.join(root, "data"));
});
afterEach(() => rm(root, { recursive: true, force: true }));

describe("AI Command Center actions", () => {
  it("keeps the pilot and its history across restarts, and counts the decision waiting", async () => {
    expect((await aceActions.pilot(repo)).ok).toBe(true);
    const again = new FileAceRepository(path.join(root, "data"));
    expect((await again.load()).tasks).toHaveLength(3);
    expect(await pendingAiDecisions(again)).toBe(1);
  });

  it("does not lose a change when buttons are pressed together", async () => {
    await Promise.all([
      aceActions.pilot(repo),
      aceActions.stop(repo, "now"),
      aceActions.vendor(repo, "cfo", "anthropic"),
    ]);
    const s = await repo.load();
    expect(s.stop.active).toBe(true);
    expect(s.tasks).toHaveLength(3);
    expect(s.roles.find((r) => r.role === "cfo")?.vendor).toBe("anthropic");
  });

  it("writes a packet to the outbox and reads the reply from the inbox once", async () => {
    await aceActions.pilot(repo);
    const review = (await repo.load()).tasks.find(
      (t) => t.key === "pilot:independent-review",
    )!;
    expect((await writePacket(repo, root, review.id)).ok).toBe(true);
    const outbox = path.join(root, "docs", "ai-collaboration", "outbox");
    const [name] = await readdir(outbox);
    expect(await readFile(path.join(outbox, name!), "utf8")).toContain(review.id);

    const inbox = path.join(root, "docs", "ai-collaboration", "inbox");
    await mkdir(inbox, { recursive: true });
    const body = JSON.stringify({
      taskId: review.id,
      role: "director_qa",
      type: "response",
      body: "Reviewed.",
    });
    await writeFile(
      path.join(inbox, "a.md"),
      "```ace-reply\r\n" + body + "\r\n```\r\n",
    );
    expect((await importInbox(repo, root)).message).toBe("1 new reply imported.");
    expect((await importInbox(repo, root)).message).toBe("0 new replies imported.");
    expect((await repo.load()).tasks.find((t) => t.id === review.id)?.status).toBe(
      "completed",
    );
  });

  it("changes nothing when an action is refused, and refuses to overwrite an unreadable record", async () => {
    await aceActions.pilot(repo);
    const before = (await repo.load()).revision;
    expect((await aceActions.decide(repo, "nope", true, "")).ok).toBe(false);
    expect((await repo.load()).revision).toBe(before);
    await writeFile(path.join(root, "data", "state.json"), "{broken");
    expect((await aceActions.pilot(repo)).message).toContain("could not be read");
    expect(await readFile(path.join(root, "data", "state.json"), "utf8")).toBe(
      "{broken",
    );
  });
});
