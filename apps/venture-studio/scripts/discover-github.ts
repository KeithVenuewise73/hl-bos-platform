// Runs the committed GitHub discovery matrix through the authenticated `gh` CLI
// and writes a raw, unfiltered corpus. Read-only: touches no database.
//   pnpm --filter @hl-bos/venture-studio-app discover:github <out.json> [--limit N] [--pages N]
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { DISCOVERY_QUERIES, runDiscovery, type SearchFn } from "@hl-bos/venture-studio";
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

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const search: SearchFn = async (query, page, perPage) => {
  await sleep(2100); // GitHub Search ceiling: 30 requests/minute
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
  const j = JSON.parse(raw) as GhSearch;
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
};

// Save after EVERY query so an interrupted sweep never loses what it found.
const reporter = makeReporter("github", argValue("--status"));
// Ask GitHub something tiny. If it answers, the searches can run. (Checking "am I
// signed in" instead would wrongly block setups where GitHub is reachable another way.)
try {
  execFileSync("gh", ["api", "-X", "GET", "rate_limit"], {
    stdio: "ignore",
    timeout: 30_000,
  });
} catch {
  reporter.failed(
    "GitHub could not be reached with the sign-in on this computer, so the GitHub search cannot run yet.",
  );
  console.error("GitHub could not be reached with this computer's sign-in.");
  process.exit(3);
}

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
