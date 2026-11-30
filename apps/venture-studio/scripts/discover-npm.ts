// Runs the npm side of discovery and writes a raw corpus. Read-only; no database.
//   pnpm --filter @hl-bos/venture-studio-app discover:npm <out.json> [--limit N]
import { writeFileSync } from "node:fs";
import { argValue, makeReporter } from "./job-status";
import {
  fetchJsonWithRetry,
  normaliseRepoUrl,
  npmSearchPlan,
  runNpmDiscovery,
  type NpmSearchFn,
} from "@hl-bos/venture-studio";

const out = process.argv[2];
const li = process.argv.indexOf("--limit");
const limit = li > 0 ? Number(process.argv[li + 1]) : npmSearchPlan().length;
if (!out) {
  console.error("usage: discover-npm.ts <out.json> [--limit N]");
  process.exit(2);
}

interface NpmObject {
  package: {
    name: string;
    version: string;
    description?: string;
    keywords?: string[];
    license?: unknown;
    links?: { repository?: string; npm?: string };
  };
  downloads?: { weekly?: number; monthly?: number };
  updated?: string;
}
interface NpmSearch {
  total: number;
  objects: NpmObject[];
}

const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
const search: NpmSearchFn = async (text, from, size) => {
  await sleep(1000);
  const url = `https://registry.npmjs.org/-/v1/search?text=${encodeURIComponent(text)}&size=${size}&from=${from}`;
  const j = (await fetchJsonWithRetry(
    () => fetch(url, { signal: AbortSignal.timeout(60_000) }),
    sleep,
  )) as NpmSearch;
  return {
    total: j.total,
    packages: j.objects.map((o) => ({
      name: o.package.name,
      version: o.package.version,
      description: o.package.description ?? null,
      keywords: o.package.keywords ?? [],
      license: typeof o.package.license === "string" ? o.package.license : null,
      weeklyDownloads: o.downloads?.weekly ?? 0,
      monthlyDownloads: o.downloads?.monthly ?? 0,
      updated: o.updated ?? null,
      repositoryUrl: normaliseRepoUrl(o.package.links?.repository),
      npmUrl: o.package.links?.npm ?? `https://www.npmjs.com/package/${o.package.name}`,
    })),
  };
};

const reporter = makeReporter("npm", argValue("--status"));
reporter.progress(0, Math.min(limit, npmSearchPlan().length)); // say how many up front
const run = await runNpmDiscovery(npmSearchPlan().slice(0, limit), search, {
  onProgress: (r, done, total) => {
    writeFileSync(out, JSON.stringify(r, null, 1));
    reporter.progress(done, total);
    console.log(`[${done}/${total}] unique packages so far: ${r.packages.length}`);
  },
});
reporter.finished();
console.log(
  `searches ${run.queries.length} (failed ${run.queries.filter((q) => q.status === "failed").length}) · unique packages ${run.packages.length}`,
);
