import "server-only";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { DISCOVERY_QUERIES, triage, type DiscoveryRun, type Triage } from "@hl-bos/venture-studio";

/**
 * Reads the discovery corpus that lives ON THIS COMPUTER and triages it.
 * The corpus is large raw data and is never committed. Nothing here writes
 * anywhere, and nothing is invented: no file means an honest empty state.
 */
export function discoveryDir(): string {
  return process.env["VSTUDIO_DISCOVERY_DIR"] ?? path.resolve(/*turbopackIgnore: true*/ process.cwd(), "../../.hlbos/discovery");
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
  const files = readdirSync(/*turbopackIgnore: true*/ dir).filter((f) => f.endsWith(".json")).map((f) => {
    const p = path.join(/*turbopackIgnore: true*/ dir, f);
    return { f, p, mtime: statSync(/*turbopackIgnore: true*/ p).mtimeMs, size: statSync(/*turbopackIgnore: true*/ p).size };
  });
  if (files.length === 0) return { state: "none", dir };

  const key = files.map((x) => `${x.f}:${x.mtime}:${x.size}`).join("|");
  if (cache?.key === key) return cache.value;

  let best: { f: string; mtime: number; run: DiscoveryRun } | null = null;
  for (const x of files) {
    try {
      const run = JSON.parse(readFileSync(/*turbopackIgnore: true*/ x.p, "utf8")) as DiscoveryRun;
      if (!Array.isArray(run.queries) || !Array.isArray(run.opportunities)) continue;
      if (!best || run.queries.length > best.run.queries.length ||
          (run.queries.length === best.run.queries.length && x.mtime > best.mtime)) {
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
    triage: triage(best.run.opportunities, new Date(best.mtime).toISOString().slice(0, 10), 25),
  };
  cache = { key, value };
  return value;
}
