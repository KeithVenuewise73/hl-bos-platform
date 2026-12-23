/**
 * HLVS technical discovery — GitLab, PyPI, Docker Hub and Hugging Face.
 *
 * Saves a dated JSON file under .hlbos/discovery-archive/. A source that could
 * not be reached is written as `unavailable`, never as empty.
 *
 * PyPI cannot be searched. The package names below were CHOSEN BY HAND and
 * checked by exact name; they are not search results.
 *
 * Usage:  tsx scripts/technical-discovery.mts [--out FILE]
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import {
  runTechnicalDiscovery,
  type TechnicalQuery,
} from "../packages/venture-studio/src/connectors.ts";

const QUERIES: TechnicalQuery[] = [
  { query: "fleet maintenance", pypiPackages: ["pytraccar"] },
  { query: "sports team management" },
  {
    query: "appointment scheduling",
    pypiPackages: ["django-appointment", "django-booking", "django-scheduler"],
  },
  { query: "habit tracker", pypiPackages: ["habit-tracker", "habitipy"] },
];

const outArg = process.argv.indexOf("--out");
const OUT =
  outArg > -1
    ? process.argv[outArg + 1]!
    : `.hlbos/discovery-archive/technical-${new Date().toISOString().slice(0, 10)}.json`;

async function main(): Promise<void> {
  const run = await runTechnicalDiscovery(QUERIES, (url) =>
    fetch(url, {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(30_000),
    }),
  );
  // One record per line: readable in a diff, and compact.
  const rows = (a: unknown[]) => `[\n${a.map((x) => JSON.stringify(x)).join(",\n")}\n]`;
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(
    OUT,
    `{\n"startedAt":${JSON.stringify(run.startedAt)},\n` +
      `"pypiNote":"Package names were chosen by hand and looked up exactly; PyPI has no search API.",\n` +
      `"queries":${rows(run.queries)},\n"sources":${rows(run.sources)},\n` +
      `"outcomes":${rows(run.outcomes)},\n"records":${rows(run.records)}\n}\n`,
  );
  for (const s of run.sources)
    console.log(
      `${s.source}: ${s.status}, records ${s.records ?? "unknown"}. ${s.note}`,
    );
  console.log(`${run.records.length} unique records -> ${OUT}`);
}

void main();
