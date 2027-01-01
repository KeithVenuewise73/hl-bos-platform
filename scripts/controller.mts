/**
 * node scripts/controller.mts <owner/repo>: prints what is waiting in the private mailbox. Reads only.
 * An engineer's tool: Keith never runs it.
 */
import { spawnSync } from "node:child_process";

import {
  falseCompletions,
  followUps,
  pendingPatches,
} from "../packages/ace/src/controller.ts";
import { check, type Portfolio } from "../packages/ace/src/portfolio.ts";

const repo = process.argv[2];
if (!repo) throw new Error("usage: controller.mts <owner/repo>");

const get = (path: string): unknown => {
  const r = spawnSync("gh", ["api", path], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`GitHub refused ${path}: ${r.stderr.trim()}`);
  return JSON.parse(r.stdout) as unknown;
};
const all = <T,>(path: string): T[] => {
  const out: T[] = [];
  for (let page = 1; ; page++) {
    const rows = get(`repos/${repo}/${path}&per_page=100&page=${page}`) as T[];
    out.push(...rows);
    if (rows.length < 100) return out;
  }
};

if ((get(`repos/${repo}`) as { private?: boolean }).private !== true)
  throw new Error(`Refused: ${repo} is not a private repository.`);

const file = get(`repos/${repo}/contents/portfolio.json`) as { content: string };
const data = check(
  JSON.parse(Buffer.from(file.content, "base64").toString("utf8")) as Portfolio,
);
const issues = all<{
  number: number;
  title: string;
  labels: { name: string }[];
  pull_request?: unknown;
}>("issues?state=all")
  .filter((i) => !i.pull_request)
  .map((i) => {
    const status = i.labels.find((l) => l.name.startsWith("status:"))?.name.slice(7);
    return { number: i.number, title: i.title, ...(status ? { status } : {}) };
  });
const now = new Date();

console.log(
  JSON.stringify(
    {
      followUps: followUps(data, now),
      falseCompletions: falseCompletions(data, issues),
      pendingPatches: pendingPatches(all("pulls?state=open"), now),
    },
    null,
    2,
  ),
);
