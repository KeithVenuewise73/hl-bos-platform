import "server-only";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import {
  DISCOVERY_QUERIES,
  triage,
  triageNpm,
  type DiscoveryRun,
  type NpmRun,
  type NpmTriage,
  type Triage,
} from "@hl-bos/venture-studio";

/**
 * Reads the discovery corpus that lives ON THIS COMPUTER and triages it.
 * The corpus is large raw data and is never committed. Nothing here writes
 * anywhere, and nothing is invented: no file means an honest empty state.
 */
export function discoveryDir(): string {
  return path.resolve(
    /*turbopackIgnore: true*/ process.cwd(),
    "../../.hlbos/discovery",
  );
}

export interface LocalDiscovery {
  state: "none" | "ready";
  dir: string;
  file?: string;
  savedAt?: string;
  queriesDone?: number;
  queriesExpected?: number;
  failed?: number;
  hardLimited?: number;
  partial?: boolean;
  triage?: Triage;
}

let cache: { key: string; value: LocalDiscovery } | null = null;

/** Newest corpus by completeness first (more queries done), then recency. */
export function loadLocalDiscovery(): LocalDiscovery {
  const dir = discoveryDir();
  if (!existsSync(/*turbopackIgnore: true*/ dir)) return { state: "none", dir };
  const files = readdirSync(/*turbopackIgnore: true*/ dir)
    .filter((f) => f.startsWith("github-") && f.endsWith(".json"))
    .map((f) => {
      const p = path.join(/*turbopackIgnore: true*/ dir, f);
      return {
        f,
        p,
        mtime: statSync(/*turbopackIgnore: true*/ p).mtimeMs,
        size: statSync(/*turbopackIgnore: true*/ p).size,
      };
    });
  if (files.length === 0) return { state: "none", dir };

  const key = files.map((x) => `${x.f}:${x.mtime}:${x.size}`).join("|");
  if (cache?.key === key) return cache.value;

  let best: { f: string; mtime: number; run: DiscoveryRun } | null = null;
  for (const x of files) {
    try {
      const run = JSON.parse(
        readFileSync(/*turbopackIgnore: true*/ x.p, "utf8"),
      ) as DiscoveryRun;
      if (!Array.isArray(run.queries) || !Array.isArray(run.opportunities)) continue;
      if (
        !best ||
        run.queries.length > best.run.queries.length ||
        (run.queries.length === best.run.queries.length && x.mtime > best.mtime)
      ) {
        best = { f: x.f, mtime: x.mtime, run };
      }
    } catch {
      // A half-written or foreign file is skipped, never fatal.
    }
  }
  if (!best) return { state: "none", dir };

  const expected = DISCOVERY_QUERIES.length;
  const value: LocalDiscovery = {
    state: "ready",
    dir,
    file: best.f,
    savedAt: new Date(best.mtime).toISOString(),
    queriesDone: best.run.queries.length,
    queriesExpected: expected,
    failed: best.run.queries.filter((q) => q.status === "failed").length,
    hardLimited: best.run.queries.filter((q) => q.hardLimited).length,
    partial: best.run.queries.length < expected,
    triage: triage(
      best.run.opportunities,
      new Date(best.mtime).toISOString().slice(0, 10),
      25,
    ),
  };
  cache = { key, value };
  return value;
}

export interface LocalNpm {
  state: "none" | "ready";
  file?: string;
  savedAt?: string;
  searches?: number;
  failed?: number;
  triage?: NpmTriage;
}

let npmCache: { key: string; value: LocalNpm } | null = null;

export function loadLocalNpm(): LocalNpm {
  const dir = discoveryDir();
  if (!existsSync(/*turbopackIgnore: true*/ dir)) return { state: "none" };
  const names = readdirSync(/*turbopackIgnore: true*/ dir)
    .filter((f) => f.startsWith("npm-") && f.endsWith(".json"))
    .sort();
  const f = names[names.length - 1];
  if (!f) return { state: "none" };
  const p = path.join(/*turbopackIgnore: true*/ dir, f);
  const st = statSync(/*turbopackIgnore: true*/ p);
  const key = `${f}:${st.mtimeMs}:${st.size}`;
  if (npmCache?.key === key) return npmCache.value;
  try {
    const run = JSON.parse(readFileSync(/*turbopackIgnore: true*/ p, "utf8")) as NpmRun;
    if (!Array.isArray(run.packages) || !Array.isArray(run.queries))
      return { state: "none" };
    const value: LocalNpm = {
      state: "ready",
      file: f,
      savedAt: st.mtime.toISOString(),
      searches: run.queries.length,
      failed: run.queries.filter((q) => q.status === "failed").length,
      triage: triageNpm(run.packages, 25),
    };
    npmCache = { key, value };
    return value;
  } catch {
    return { state: "none" };
  }
}
