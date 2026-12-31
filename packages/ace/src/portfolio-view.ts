/**
 * The private portfolio as the console shows it: read from the mailbox repository on each visit, never copied or stored.
 * A recorded state is compared with its evidence, so a task left "in review" after its pull request merged says so.
 */
import { check, type Portfolio, type PortfolioTask } from "./portfolio.ts";

/** A read-only GitHub GET, e.g. `get("/repos/o/r")`. Throws when GitHub refuses. */
export type GitHubGet = (path: string) => Promise<unknown>;

export interface PortfolioView {
  data: Portfolio;
  /** Mailbox issues labelled as waiting on the owner. */
  needsOwner: { number: number; title: string }[];
  /** Keyed by the evidence link: the date its pull request merged. */
  merged: Record<string, string>;
  /** Evidence links not checked: refused by GitHub or over the limit. Unknown, which is not "unmerged". */
  unknown: string[];
  recordChangedAt?: string;
  readAt: string;
}

export const MAX_PULL_CHECKS = 30;
const PARALLEL_CHECKS = 4;
const MAX_ISSUE_PAGES = 3;

const PULL = /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/pull\/(\d+)\/?$/;

export async function readPortfolio(
  get: GitHubGet,
  repo: string,
  now: Date,
): Promise<PortfolioView> {
  if (((await get(`/repos/${repo}`)) as { private?: boolean }).private !== true)
    throw new Error(`Refused: ${repo} is not a private repository.`);

  const file = (await get(`/repos/${repo}/contents/portfolio.json`)) as {
    content: string;
  };
  const bytes = Uint8Array.from(atob(file.content.replace(/\s/g, "")), (c) =>
    c.charCodeAt(0),
  );
  const data = check(JSON.parse(new TextDecoder().decode(bytes)) as Portfolio);

  // Open issues only: a closed one is history (still on the issue itself and the dashboard page), not a wait.
  const needsOwner: PortfolioView["needsOwner"] = [];
  for (let page = 1; page <= MAX_ISSUE_PAGES; page++) {
    const rows = (await get(
      `/repos/${repo}/issues?state=open&labels=status%3Aneeds-owner&per_page=100&page=${page}`,
    )) as { number: number; title: string; pull_request?: unknown }[];
    for (const i of rows)
      if (!i.pull_request) needsOwner.push({ number: i.number, title: i.title });
    if (rows.length < 100) break;
  }

  // One request per pull request however many tasks cite it, a bounded number in all, a few at a time.
  const links = new Map<string, string[]>();
  for (const link of data.projects.flatMap((p) =>
    p.tasks.flatMap((t) => t.evidence ?? []),
  )) {
    const m = PULL.exec(link);
    if (!m) continue;
    const path = `/repos/${m[1]}/pulls/${m[2]}`;
    links.set(path, [...new Set([...(links.get(path) ?? []), link])]);
  }
  const queue = [...links].slice(0, MAX_PULL_CHECKS);
  const merged: PortfolioView["merged"] = {};
  const unknown = [...links].slice(MAX_PULL_CHECKS).flatMap(([, l]) => l);
  await Promise.all(
    Array.from({ length: PARALLEL_CHECKS }, async () => {
      for (let next = queue.shift(); next; next = queue.shift()) {
        const [path, cited] = next;
        try {
          const pr = (await get(path)) as { merged_at: string | null };
          if (pr.merged_at)
            for (const l of cited) merged[l] = pr.merged_at.slice(0, 10);
        } catch {
          unknown.push(...cited);
        }
      }
    }),
  );

  const commits = (await get(
    `/repos/${repo}/commits?path=portfolio.json&per_page=1`,
  )) as { commit: { committer: { date: string } } }[];
  const recordChangedAt = commits[0]?.commit.committer.date;

  return {
    data,
    needsOwner,
    merged,
    unknown,
    ...(recordChangedAt ? { recordChangedAt } : {}),
    readAt: now.toISOString(),
  };
}

/** What the evidence shows beyond the recorded state. It never changes the state: a merge is not a verification. */
export function outOfDate(
  task: PortfolioTask,
  merged: PortfolioView["merged"],
): string | undefined {
  const date = task.evidence ? merged[task.evidence] : undefined;
  if (!date || task.state === "verified") return undefined;
  const number = PULL.exec(task.evidence!)![2];
  return `Pull request #${number} merged on ${date}; the record still says ${task.state.replaceAll("_", " ")}. Merged does not mean deployed or verified.`;
}
