/** node scripts/dashboard.mts <owner/repo>: rebuilds DASHBOARD.md from portfolio.json in the private repository. */
import { spawnSync } from "node:child_process";

import { render } from "../packages/ace/src/portfolio.ts";
import type { MailboxView, Portfolio } from "../packages/ace/src/portfolio.ts";
import { publishPage } from "../packages/ace/src/publish.ts";
import { GitReceipts } from "../packages/ace/src/receipts.ts";

const repo = process.argv[2];
if (!repo) throw new Error("usage: dashboard.mts <owner/repo>");

const get = (path: string): unknown => {
  const r = spawnSync("gh", ["api", path], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`GitHub refused ${path}: ${r.stderr.trim()}`);
  return JSON.parse(r.stdout) as unknown;
};

if ((get(`repos/${repo}`) as { private?: boolean }).private !== true)
  throw new Error(`Refused: ${repo} is not a private repository.`);

const url = `https://github.com/${repo}`;
const issues: MailboxView["issues"] = [];
for (let page = 1; ; page++) {
  const rows = get(`repos/${repo}/issues?state=all&per_page=100&page=${page}`) as {
    number: number;
    title: string;
    labels: { name: string }[];
    pull_request?: unknown;
  }[];
  for (const i of rows.filter((x) => !x.pull_request)) {
    const status = i.labels.find((l) => l.name.startsWith("status:"))?.name.slice(7);
    issues.push({ number: i.number, title: i.title, ...(status ? { status } : {}) });
  }
  if (rows.length < 100) break;
}
const activity = (await new GitReceipts(url).list())
  .filter((r) => !/\.(publish|reclaim)-\d+$/.test(r.key))
  .map((r) => ({ key: r.key, status: r.status, at: r.finishedAt ?? r.claimedAt }));

console.log(
  publishPage(
    url,
    "portfolio.json",
    "DASHBOARD.md",
    (data) =>
      render(JSON.parse(data) as Portfolio, { repo, issues, activity }, new Date()),
    process.env["BRIDGE_COMMIT_TRAILER"],
  ),
);
