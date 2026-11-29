// Small shared helper: the discovery scripts report progress to a status file
// the Studio reads, so the page can show plain-English progress.
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

export interface JobStatus {
  state: "running" | "finished" | "failed";
  source: "github" | "npm";
  done: number;
  total: number;
  startedAt: string;
  updatedAt: string;
  pid: number;
  /** Plain-English reason when state is "failed". */
  error?: string;
}

export function argValue(name: string): string | undefined {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : undefined;
}

export function makeReporter(source: JobStatus["source"], file: string | undefined) {
  const startedAt = new Date().toISOString();
  let done = 0;
  let total = 0;
  const write = (state: JobStatus["state"], error?: string): void => {
    if (!file) return;
    mkdirSync(path.dirname(file), { recursive: true });
    const s: JobStatus = {
      state,
      source,
      done,
      total,
      startedAt,
      updatedAt: new Date().toISOString(),
      pid: process.pid,
      ...(error ? { error } : {}),
    };
    writeFileSync(file, JSON.stringify(s));
  };
  return {
    progress(d: number, t: number): void {
      done = d;
      total = t;
      write("running");
    },
    finished(): void {
      write("finished");
    },
    failed(error: string): void {
      write("failed", error);
    },
  };
}
