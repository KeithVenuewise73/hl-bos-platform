/**
 * Claude's side of the GitHub mailbox. An engineer's tool: Keith never runs it.
 *
 *   node scripts/bridge.mts scan   <owner/repo>
 *   node scripts/bridge.mts claim  <owner/repo> <key>
 *   node scripts/bridge.mts finish <owner/repo> <key> <done|needs_owner|rejected|failed> <result-file>
 *   node scripts/bridge.mts lint   <draft-file> [title]      (a title means a new issue; none, a follow-up)
 */
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

import {
  Mailbox,
  RESULT_STATUSES,
  assignmentProblems,
  type GitHub,
  type ResultStatus,
} from "../packages/ace/src/mailbox.ts";
import { GitReceipts } from "../packages/ace/src/receipts.ts";

/** Who may give assignments: Keith's account (ChatGPT can write as him) and OpenAI's GitHub app. */
const AUTHORS = ["KeithVenuewise73", "chatgpt-codex-connector[bot]"];

const call = (method: string, path: string, body?: unknown): unknown => {
  const args = ["api", "-X", method, path, ...(body ? ["--input", "-"] : [])];
  const r = spawnSync("gh", args, {
    encoding: "utf8",
    input: body ? JSON.stringify(body) : undefined,
    maxBuffer: 32 * 1024 * 1024,
  });
  if (r.status !== 0) {
    const status = Number(/HTTP (\d{3})/.exec(r.stderr)?.[1]);
    throw Object.assign(new Error(r.stderr.trim() || "gh failed"), { status });
  }
  return r.stdout.trim() ? (JSON.parse(r.stdout) as unknown) : null;
};
const gh: GitHub = (method, path, body) =>
  new Promise((resolve) => resolve(call(method, path, body)));

const [command, repo, key, status, file] = process.argv.slice(2);
if (command === "lint" && repo) {
  const body = readFileSync(repo, "utf8");
  const problems = assignmentProblems(
    key ? { title: key, body } : { commentId: 0, body },
  );
  console.log(problems.join("\n") || "ok");
  process.exit(problems.length ? 1 : 0);
}
if (!command || !repo)
  throw new Error("usage: bridge.mts scan|claim|finish <owner/repo> …");
const receipts = new GitReceipts(
  `https://github.com/${repo}`,
  process.env["BRIDGE_COMMIT_TRAILER"],
);
const box = new Mailbox(gh, repo, AUTHORS, receipts);

if (command === "scan") {
  console.log(JSON.stringify(await box.scan(), null, 2));
} else if (command === "claim") {
  const inbox = await box.scan();
  // `unfinished` holds only claims old enough to be taken over.
  const found = [...inbox.new, ...inbox.unfinished].find((a) => a.key === key);
  if (!found) throw new Error(`${key} is not waiting to be claimed.`);
  console.log((await box.claim(found)) ? "claimed" : "already claimed");
} else if (command === "finish") {
  if (!(RESULT_STATUSES as readonly string[]).includes(status ?? "") || !file)
    throw new Error("finish needs a status and a result file");
  const done = await box.finish(
    key!,
    status as ResultStatus,
    readFileSync(file, "utf8"),
  );
  console.log(done ? "posted" : "not posted: finished, or being posted");
} else {
  throw new Error(`unknown command: ${command}`);
}
