/**
 * Pure helpers for choosing which saved discovery run to show. No I/O, so they
 * are unit-tested. A run is chosen by COMPLETENESS first (a partial new run
 * never hides an older complete one), then by the date in its file name, then
 * by modified time (a file's modified time is unreliable after a download).
 */
export type Corpus = "github" | "npm";

export interface CandidateFile {
  /** File name only, e.g. github-2026-11-28.json.gz */
  name: string;
  /** Where it came from, for display: "this computer" or "the shared archive". */
  origin: string;
  mtimeMs: number;
  /** How many searches the run completed (read from the file). */
  searchesDone: number;
}

/** `github-2026-11-28.json` / `.json.gz` -> "2026-11-28"; anything else -> "". */
export function fileDate(name: string): string {
  const m = /^(?:github|npm)-(\d{4}-\d{2}-\d{2})/.exec(name);
  return m ? m[1]! : "";
}

export function corpusOf(name: string): Corpus | null {
  if (!/\.json(\.gz)?$/.test(name)) return null;
  if (name.startsWith("github-")) return "github";
  if (name.startsWith("npm-")) return "npm";
  return null;
}

export function pickBest<T extends CandidateFile>(files: readonly T[]): T | null {
  let best: T | null = null;
  for (const f of files) {
    if (!best) {
      best = f;
      continue;
    }
    if (f.searchesDone !== best.searchesDone) {
      if (f.searchesDone > best.searchesDone) best = f;
      continue;
    }
    const fd = fileDate(f.name);
    const bd = fileDate(best.name);
    if (fd !== bd) {
      if (fd > bd) best = f;
      continue;
    }
    if (f.mtimeMs > best.mtimeMs) best = f;
  }
  return best;
}
