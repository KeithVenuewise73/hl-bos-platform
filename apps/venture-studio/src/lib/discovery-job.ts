import "server-only";
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { discoveryDir } from "./discovery-local";
import { viewOfStatus, type FetchSource, type JobView } from "./discovery-guard";

/**
 * Starts and reports on the discovery fetch jobs. The command is FIXED: this
 * Node program, the repository's own script for that source, and two paths this
 * file chooses. Nothing the browser sends ever reaches the command line except
 * the choice between the two known sources (validated by parseSource).
 */
const statusFile = (source: FetchSource): string =>
  path.join(/*turbopackIgnore: true*/ discoveryDir(), `job-${source}.status.json`);

function pidAlive(pid: number): boolean {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

export function jobView(source: FetchSource): JobView {
  const f = statusFile(source);
  if (!existsSync(/*turbopackIgnore: true*/ f)) return { state: "idle" };
  try {
    const raw: unknown = JSON.parse(readFileSync(/*turbopackIgnore: true*/ f, "utf8"));
    return viewOfStatus(raw, Date.now(), pidAlive);
  } catch {
    return { state: "idle" };
  }
}

export function startJob(
  source: FetchSource,
): { ok: true } | { ok: false; error: string } {
  if (jobView(source).state === "running")
    return { ok: false, error: "That fetch is already running." };

  const dir = discoveryDir();
  mkdirSync(/*turbopackIgnore: true*/ dir, { recursive: true });
  const today = new Date().toISOString().slice(0, 10);
  const out = path.join(/*turbopackIgnore: true*/ dir, `${source}-${today}.json`);
  const script = path.resolve(
    /*turbopackIgnore: true*/ process.cwd(),
    "scripts",
    `discover-${source}.ts`,
  );
  if (!existsSync(/*turbopackIgnore: true*/ script))
    return { ok: false, error: "The fetch script is missing from this copy." };

  const child = spawn(
    process.execPath,
    ["--import", "tsx", script, out, "--status", statusFile(source)],
    {
      cwd: process.cwd(),
      detached: true,
      stdio: "ignore",
      windowsHide: true,
    },
  );
  child.on("error", () => {
    /* surfaced through the status file going stale; never crashes the Studio */
  });
  child.unref();
  if (!child.pid)
    return { ok: false, error: "The fetch could not be started on this computer." };

  // Replace any old status (a previous finished or stopped run) with a fresh
  // "running" one right now, so the page never shows the last run's result as
  // if it were this one. The job overwrites it with real progress as it goes.
  const now = new Date().toISOString();
  writeFileSync(
    /*turbopackIgnore: true*/ statusFile(source),
    JSON.stringify({
      state: "running",
      source,
      done: 0,
      total: 0,
      startedAt: now,
      updatedAt: now,
      pid: child.pid,
    }),
  );
  return { ok: true };
}
