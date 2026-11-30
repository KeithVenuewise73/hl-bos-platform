// Runs the committed GitHub discovery matrix and writes a raw, unfiltered corpus.
// Read-only: touches no database. Signs in with the key saved from the Studio's
// Discovery page when there is one; otherwise falls back to the `gh` tool.
//   pnpm --filter @hl-bos/venture-studio-app discover:github <out.json> [--limit N] [--pages N]
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import {
  DISCOVERY_QUERIES,
  fetchJsonWithRetry,
  runDiscovery,
  type SearchFn,
} from "@hl-bos/venture-studio";
import { githubHeaders, GITHUB_API, verifyToken } from "../src/lib/github-token-check";
import { readSignIn } from "../src/lib/github-token-file";
import { argValue, makeReporter } from "./job-status";

const out = process.argv[2];
const arg = (n: string, d: number): number => {
  const i = process.argv.indexOf(n);
  return i > 0 ? Number(process.argv[i + 1]) : d;
};
const limit = arg("--limit", DISCOVERY_QUERIES.length);
const maxPages = arg("--pages", 10);
if (!out) {
  console.error("usage: discover-github.ts <out.json> [--limit N] [--pages N]");
  process.exit(2);
}

interface GhRepo {
  html_url: string;
  full_name: string;
  description: string | null;
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
  archived: boolean;
  language: string | null;
  license: { spdx_id: string | null } | null;
  pushed_at: string | null;
  topics?: string[];
}
interface GhSearch {
  total_count: number;
  items: GhRepo[];
}

const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

function mapRepos(j: GhSearch): Awaited<ReturnType<SearchFn>> {
  return {
    totalCount: j.total_count,
    items: j.items.map((r) => ({
      repositoryUrl: r.html_url,
      fullName: r.full_name,
      description: r.description,
      stars: r.stargazers_count,
      forks: r.forks_count,
      openIssues: r.open_issues_count,
      archived: r.archived,
      language: r.language,
      license: r.license?.spdx_id ?? null,
      pushedAt: r.pushed_at,
      topics: r.topics ?? [],
    })),
  };
}

// Search with the key saved from the Studio.
const searchWithKey =
  (token: string): SearchFn =>
  async (query, page, perPage) => {
    await sleep(2100); // GitHub Search ceiling: 30 requests/minute
    const url = `${GITHUB_API}/search/repositories?${new URLSearchParams({
      q: query,
      per_page: String(perPage),
      page: String(page),
      sort: "stars",
    }).toString()}`;
    const j = (await fetchJsonWithRetry(
      () =>
        fetch(url, {
          headers: githubHeaders(token),
          signal: AbortSignal.timeout(60_000),
        }),
      sleep,
      { label: "GitHub", retryOn: (st) => st === 403 || st === 429 || st >= 500 },
    )) as GhSearch;
    return mapRepos(j);
  };

// Search through the `gh` tool, for computers where it is already set up.
const searchWithGh: SearchFn = async (query, page, perPage) => {
  await sleep(2100);
  const raw = execFileSync(
    "gh",
    [
      "api",
      "-X",
      "GET",
      "search/repositories",
      "-f",
      `q=${query}`,
      "-f",
      `per_page=${perPage}`,
      "-f",
      `page=${page}`,
      "-f",
      "sort=stars",
    ],
    { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
  );
  return mapRepos(JSON.parse(raw) as GhSearch);
};

// Save after EVERY query so an interrupted sweep never loses what it found.
const reporter = makeReporter("github", argValue("--status"));
// Ask GitHub something tiny first. If it answers, the searches can run. (Checking
// "am I signed in" instead would wrongly block setups where GitHub is reachable
// another way.)
const saved = readSignIn();
let search: SearchFn;
if (saved) {
  const v = await verifyToken(saved.token);
  if (!v.ok) {
    const why =
      v.kind === "rejected"
        ? "GitHub did not accept the saved key. Sign in to GitHub again on the Discovery page."
        : v.message;
    reporter.failed(why);
    console.error(why);
    process.exit(3);
  }
  search = searchWithKey(saved.token);
} else {
  try {
    execFileSync("gh", ["api", "-X", "GET", "rate_limit"], {
      stdio: "ignore",
      timeout: 30_000,
    });
  } catch {
    reporter.failed(
      'GitHub is not signed in on this computer. Use "Sign in to GitHub" on the Discovery page, then fetch again.',
    );
    console.error("GitHub is not signed in on this computer.");
    process.exit(3);
  }
  search = searchWithGh;
}

reporter.progress(0, Math.min(limit, DISCOVERY_QUERIES.length)); // say how many up front
const run = await runDiscovery(DISCOVERY_QUERIES.slice(0, limit), search, {
  maxPages,
  onProgress: (r, done, total) => {
    writeFileSync(out, JSON.stringify(r, null, 1));
    reporter.progress(done, total);
    console.log(
      `[${done}/${total}] unique repositories so far: ${r.opportunities.length}`,
    );
  },
});
reporter.finished();
const failed = run.queries.filter((q) => q.status === "failed").length;
console.log(
  `queries ${run.queries.length} (failed ${failed}) · unique repositories ${run.opportunities.length}`,
);
