// Server side of the console's Ventures page: where the lifecycle lives, and one-at-a-time access to it.
import "server-only";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";

import { runTechnicalDiscovery, type TechnicalRun } from "@hl-bos/venture-studio";
import {
  FileLifecycleRepository,
  decide,
  runCycle,
  type CycleReport,
  type DecideInput,
} from "@hl-bos/venture-studio/lifecycle";

import { ACTOR } from "@/lib/agency";
import { FileAgencyRepository } from "@/lib/agency-store";
import { REPO_ROOT } from "@/lib/shell";

const dataDir = path.join(process.cwd(), ".data", "lifecycle");
export const lifecycleRepo = () => new FileLifecycleRepository(dataDir);

// A cycle and a decision must never write the file at the same time.
// Kept on globalThis: the scheduler and the server actions can load separate copies of this module.
const lock = globalThis as { lifecycleQueue?: Promise<unknown> };
function exclusive<T>(work: () => Promise<T>): Promise<T> {
  const next = (lock.lifecycleQueue ?? Promise.resolve()).then(work, work);
  lock.lifecycleQueue = next.catch(() => undefined);
  return next;
}

export function runLifecycle(): Promise<CycleReport> {
  return exclusive(() => {
    const huddle = path.join(REPO_ROOT, "..", "homehuddle");
    return runCycle({
      lifecycle: lifecycleRepo(),
      agency: new FileAgencyRepository(),
      repoRoot: REPO_ROOT,
      ...(existsSync(huddle) ? { homehuddleRoot: huddle } : {}),
      researchDir: path.join(REPO_ROOT, ".hlbos", "commercial"),
      workspaceRoot: path.join(dataDir, "factory"),
      catalogFile: path.join(
        REPO_ROOT,
        "packages",
        "catalog",
        "src",
        "factory-products.json",
      ),
      marketingDir: path.join(dataDir, "marketing"),
      newId: () => randomUUID(),
    });
  });
}

const technicalFile = path.join(dataDir, "technical.json");
const WEEK = 7 * 24 * 60 * 60 * 1000;

/** Open-source and package sources, refreshed weekly. A source that cannot be reached is saved as unavailable. */
export async function refreshTechnicalDiscovery(): Promise<void> {
  const age = await stat(technicalFile).then(
    (x) => Date.now() - x.mtimeMs,
    () => Infinity,
  );
  if (age < WEEK) return;
  const run = await runTechnicalDiscovery(
    [
      "fleet maintenance",
      "sports team management",
      "appointment scheduling",
      "habit tracker",
    ],
    (url) =>
      fetch(url, {
        headers: { accept: "application/json" },
        signal: AbortSignal.timeout(30_000),
      }),
  );
  await mkdir(dataDir, { recursive: true });
  await writeFile(technicalFile, JSON.stringify(run), "utf8");
}

export async function lastTechnicalRun(): Promise<TechnicalRun | null> {
  try {
    return JSON.parse(await readFile(technicalFile, "utf8")) as TechnicalRun;
  } catch {
    return null;
  }
}

export function decideOpportunity(a: Omit<DecideInput, "by">): Promise<string> {
  return exclusive(async () => {
    const repo = lifecycleRepo();
    const s = await repo.load();
    const r = decide(s, { ...a, by: ACTOR }, [ACTOR], new Date());
    await repo.save(s);
    return r.message;
  });
}
