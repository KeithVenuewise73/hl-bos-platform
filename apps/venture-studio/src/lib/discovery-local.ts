import "server-only";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import {
  buildCandidates,
  NICHES,
  notAProduct,
  ossCoverage,
  type CorpusRepo,
  type OssCoverage,
  DISCOVERY_QUERIES,
  triage,
  triageNpm,
  type BuildCandidate,
  type DiscoveryRun,
  type NpmRun,
  type NpmTriage,
  type Triage,
} from "@hl-bos/venture-studio";
import { corpusOf, fileDate, pickBest, type Corpus } from "./discovery-files";

/**
 * Reads saved discovery runs and triages them. Two places are searched:
 *  - .hlbos/discovery          runs fetched ON THIS COMPUTER (never committed)
 *  - .hlbos/discovery-archive  a compressed copy that travels with the code
 * Nothing here writes anywhere, and nothing is invented: no file means an
 * honest empty state.
 */
export function discoveryDir(): string {
  return path.resolve(
    /*turbopackIgnore: true*/ process.cwd(),
    "../../.hlbos/discovery",
  );
}
export function archiveDir(): string {
  return path.resolve(
    /*turbopackIgnore: true*/ process.cwd(),
    "../../.hlbos/discovery-archive",
  );
}

interface Found {
  name: string;
  origin: string;
  path: string;
  mtimeMs: number;
  size: number;
}

function listFiles(corpus: Corpus): Found[] {
  const out: Found[] = [];
  for (const [dir, origin] of [
    [discoveryDir(), "this computer"],
    [archiveDir(), "the shared archive"],
  ] as const) {
    if (!existsSync(/*turbopackIgnore: true*/ dir)) continue;
    for (const name of readdirSync(/*turbopackIgnore: true*/ dir)) {
      if (corpusOf(name) !== corpus) continue;
      const p = path.join(/*turbopackIgnore: true*/ dir, name);
      const st = statSync(/*turbopackIgnore: true*/ p);
      out.push({ name, origin, path: p, mtimeMs: st.mtimeMs, size: st.size });
    }
  }
  return out;
}

function readJson<T>(p: string): T {
  const buf = readFileSync(/*turbopackIgnore: true*/ p);
  return JSON.parse((p.endsWith(".gz") ? gunzipSync(buf) : buf).toString("utf8")) as T;
}

/** Parse every candidate once, keep the best by completeness/date/mtime. */
function chooseBest<T extends { queries: unknown[] }>(
  corpus: Corpus,
  valid: (r: T) => boolean,
): { found: Found; run: T } | null {
  const parsed: (Found & { searchesDone: number; run: T })[] = [];
  for (const f of listFiles(corpus)) {
    try {
      const run = readJson<T>(f.path);
      if (!valid(run)) continue;
      parsed.push({ ...f, searchesDone: run.queries.length, run });
    } catch {
      // A half-written or foreign file is skipped, never fatal.
    }
  }
  const best = pickBest(parsed);
  return best ? { found: best, run: best.run } : null;
}

const keyOf = (c: Corpus) =>
  listFiles(c)
    .map((x) => `${x.name}:${x.origin}:${x.mtimeMs}:${x.size}`)
    .sort()
    .join("|");

export interface LocalDiscovery {
  state: "none" | "ready";
  dir: string;
  file?: string;
  origin?: string;
  /** Date the searches ran: from the file name, else the file's modified date. */
  ranOn?: string;
  queriesDone?: number;
  queriesExpected?: number;
  failed?: number;
  hardLimited?: number;
  partial?: boolean;
  triage?: Triage;
  /** The best software to build, per HLG area, scored. */
  candidates?: Record<string, BuildCandidate[]>;
  /** Open-source projects found for each market-side niche, by niche key. */
  nicheCoverage?: Record<string, OssCoverage>;
}

let cache: { key: string; value: LocalDiscovery } | null = null;

export function loadLocalDiscovery(): LocalDiscovery {
  const dir = discoveryDir();
  const key = keyOf("github");
  if (cache?.key === key) return cache.value;
  const best = chooseBest<DiscoveryRun>(
    "github",
    (r) => Array.isArray(r.queries) && Array.isArray(r.opportunities),
  );
  if (!best) return { state: "none", dir };

  const expected = DISCOVERY_QUERIES.length;
  const ranOn =
    fileDate(best.found.name) ||
    new Date(best.found.mtimeMs).toISOString().slice(0, 10);
  // 40 per area, so ranking by build score has room beyond the top 25 by fit.
  const tri = triage(best.run.opportunities, ranOn, 40);
  // Match each niche's keywords against the whole corpus (products only), reading it once.
  const corpus: CorpusRepo[] = best.run.opportunities
    .filter((r) => notAProduct(r).length === 0)
    .map((r) => ({
      fullName: r.fullName,
      url: r.repositoryUrl,
      description: r.description,
      topics: r.topics,
      license: r.license,
      stars: r.stars,
      ...(() => {
        const hay = [r.fullName, r.description ?? "", ...r.topics]
          .join(" ")
          .toLowerCase()
          .replace(/[_/\\-]+/g, " ");
        return { hay, tokens: new Set(hay.split(/[^a-z0-9]+/).filter(Boolean)) };
      })(),
    }));
  const nicheCoverage = Object.fromEntries(
    NICHES.niches.map((n) => [n.key, ossCoverage(n.ossKeywords, corpus)]),
  );
  const value: LocalDiscovery = {
    state: "ready",
    dir,
    file: best.found.name,
    origin: best.found.origin,
    ranOn,
    queriesDone: best.run.queries.length,
    queriesExpected: expected,
    failed: best.run.queries.filter((q) => q.status === "failed").length,
    hardLimited: best.run.queries.filter((q) => q.hardLimited).length,
    partial: best.run.queries.length < expected,
    triage: tri,
    candidates: buildCandidates(tri, { perArea: 4 }),
    nicheCoverage,
  };
  cache = { key, value };
  return value;
}

export interface LocalNpm {
  state: "none" | "ready";
  file?: string;
  origin?: string;
  ranOn?: string;
  searches?: number;
  failed?: number;
  triage?: NpmTriage;
}

let npmCache: { key: string; value: LocalNpm } | null = null;

export function loadLocalNpm(): LocalNpm {
  const key = keyOf("npm");
  if (npmCache?.key === key) return npmCache.value;
  const best = chooseBest<NpmRun>(
    "npm",
    (r) => Array.isArray(r.packages) && Array.isArray(r.queries),
  );
  if (!best) return { state: "none" };
  const value: LocalNpm = {
    state: "ready",
    file: best.found.name,
    origin: best.found.origin,
    ranOn:
      fileDate(best.found.name) ||
      new Date(best.found.mtimeMs).toISOString().slice(0, 10),
    searches: best.run.queries.length,
    failed: best.run.queries.filter((q) => q.status === "failed").length,
    triage: triageNpm(best.run.packages, 25),
  };
  npmCache = { key, value };
  return value;
}
