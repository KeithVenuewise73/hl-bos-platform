import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { GitReceipts } from "./receipts.ts";

const root = mkdtempSync(path.join(tmpdir(), "hlg-bridge-test-"));
const origin = path.join(root, "origin.git");
const git = (cwd: string, ...args: string[]) => {
  const r = spawnSync("git", args, { cwd, encoding: "utf8" });
  if (r.status !== 0) throw new Error(r.stderr);
  return r.stdout;
};
const env = [
  "GIT_AUTHOR_NAME",
  "GIT_AUTHOR_EMAIL",
  "GIT_COMMITTER_NAME",
  "GIT_COMMITTER_EMAIL",
];

beforeAll(() => {
  // The build machine has no git identity of its own.
  for (const name of env) process.env[name] = "bridge-test";
  git(root, "init", "--quiet", "--bare", "-b", "main", origin);
  const seed = path.join(root, "seed");
  git(root, "clone", "--quiet", origin, seed);
  writeFileSync(path.join(seed, "README.md"), "mailbox\n");
  git(seed, "add", ".");
  git(seed, "commit", "--quiet", "-m", "start");
  git(seed, "push", "--quiet", "origin", "HEAD:main");
});
afterAll(() => rmSync(root, { recursive: true, force: true }));

const receipt = {
  key: "issue-1",
  hash: "abc",
  status: "claimed" as const,
  claimedAt: "2026-12-27T00:00:00.000Z",
};

describe("receipts kept with git", () => {
  it("lets one claim in, then records the result", async () => {
    const a = new GitReceipts(origin);
    const b = new GitReceipts(origin);
    expect(await a.list()).toEqual([]);
    expect(await a.create(receipt)).toBe(true);
    expect(await b.create({ ...receipt, hash: "other" })).toBe(false);
    await a.update({ ...receipt, status: "done" });
    expect(await b.list()).toEqual([{ ...receipt, status: "done" }]);
  });

  it("lets one of two identical claims made in the same second win", async () => {
    // Fixed dates: without something unique per claim, the two commits would be identical.
    process.env["GIT_AUTHOR_DATE"] = process.env["GIT_COMMITTER_DATE"] =
      "2026-12-27T00:00:00Z";
    const same = { ...receipt, key: "issue-2" };
    const a = new GitReceipts(origin);
    let rival: Promise<boolean> | undefined;
    a.beforePush = () => {
      a.beforePush = () => {};
      rival = new GitReceipts(origin).create(same);
    };
    const mine = await a.create(same);
    expect([mine, await rival]).toEqual([false, true]);
    delete process.env["GIT_AUTHOR_DATE"];
    delete process.env["GIT_COMMITTER_DATE"];
  });

  it("will not update what nothing has claimed", async () => {
    await expect(
      new GitReceipts(origin).update({ ...receipt, key: "issue-9" }),
    ).rejects.toThrow("Nothing has claimed");
  });
});
