/**
 * Moves one task's execution loop in the private portfolio. An engineer's tool: Keith never runs it.
 *
 *   node scripts/loop.mts <repo url or owner/repo> <project> <task title> <event.json>
 *
 * event.json is one event, or a list. Add "assign": [implementer, reviewer] to the first one of a new loop. The push is
 * the lock: if another run wrote first it fails, and running again reads the newer record and repeats nothing.
 */
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { record } from "../packages/ace/src/controller.ts";
import { newLoop, type LoopEvent } from "../packages/ace/src/loop.ts";
import { check, type Portfolio } from "../packages/ace/src/portfolio.ts";
import { assertNoSecrets } from "../packages/ace/src/safety.ts";

const [repo, project, title, file] = process.argv.slice(2);
if (!repo || !project || !title || !file)
  throw new Error("usage: loop.mts <repo> <project> <task title> <event.json>");
const url = repo.includes("://") ? repo : `https://github.com/${repo}`;
if (url.startsWith("https://github.com/")) {
  const r = spawnSync("gh", ["api", `repos/${url.slice(19)}`, "--jq", ".private"], {
    encoding: "utf8",
  });
  if (r.stdout.trim() !== "true")
    throw new Error(`Refused: ${repo} is not a private repository.`);
}
const text = readFileSync(file, "utf8");
assertNoSecrets(text);
type Input = LoopEvent & { assign?: [string, string] };
const events = [JSON.parse(text) as Input | Input[]].flat();

const dir = mkdtempSync(path.join(tmpdir(), "hlg-loop-"));
const git = (...args: string[]) => {
  const r = spawnSync("git", ["-C", dir, ...args], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`git ${args[0]} failed: ${r.stderr.trim()}`);
  return r.stdout.trim();
};
try {
  git("clone", "--quiet", "--depth", "1", url, ".");
  const at = path.join(dir, "portfolio.json");
  const data = JSON.parse(readFileSync(at, "utf8")) as Portfolio;
  const task = data.projects
    .find((p) => p.name === project)
    ?.tasks.find((t) => t.title === title);
  if (!task) throw new Error(`No task "${title}" in "${project}".`);
  // An altered record is refused before it moves, not after its values have been built on.
  check(data);
  const before = JSON.stringify(task.loop);
  for (const { assign: who, ...e } of events) {
    if (!task.loop && !who) throw new Error("A new loop needs assign.");
    task.loop = record(task.loop ?? newLoop(...who!), e);
  }
  check(data);
  if (JSON.stringify(task.loop) === before) console.log("unchanged: already recorded");
  else {
    writeFileSync(at, `${JSON.stringify(data, null, 2)}\n`);
    git("add", "portfolio.json");
    const trailer = process.env["BRIDGE_COMMIT_TRAILER"];
    git(
      "commit",
      "--quiet",
      "-m",
      `Loop: ${title}: ${task.loop!.stage}`,
      ...(trailer ? ["-m", trailer] : []),
    );
    git("push", "--quiet", "origin", "HEAD");
    console.log(`${task.loop!.stage} ${git("rev-parse", "HEAD")}`);
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
