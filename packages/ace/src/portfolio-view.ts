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
  /** Evidence pull requests GitHub would not show. Their state is unknown, not unmerged. */
  unchecked: number;
  recordChangedAt?: string;
  readAt: string;
}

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

  const needsOwner: PortfolioView["needsOwner"] = [];
  for (let page = 1; ; page++) {
    const rows = (await get(
      `/repos/${repo}/issues?state=all&labels=status%3Aneeds-owner&per_page=100&page=${page}`,
    )) as { number: number; title: string; pull_request?: unknown }[];
    for (const i of rows)
      if (!i.pull_request) needsOwner.push({ number: i.number, title: i.title });
    if (rows.length < 100) break;
  }

  const links = new Set(
    data.projects.flatMap((p) => p.tasks.flatMap((t) => t.evidence ?? [])),
  );
  const merged: PortfolioView["merged"] = {};
  let unchecked = 0;
  await Promise.all(
    [...links].map(async (link) => {
      const m = PULL.exec(link);
      if (!m) return;
      try {
        const pr = (await get(`/repos/${m[1]}/pulls/${m[2]}`)) as {
          merged_at: string | null;
        };
        if (pr.merged_at) merged[link] = pr.merged_at.slice(0, 10);
      } catch {
        unchecked++;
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
    unchecked,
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
