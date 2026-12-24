/**
 * The HLG activity and audit log: what was decided without asking, what was checked, what was finished, and where the
 * policy was not followed. One JSON object a line, appended to docs/ai-collaboration/activity-log.jsonl and never
 * rewritten (git keeps the history). The hub's own hash-chained audit stays with the hub.
 *
 * The file is in a public repository: no secrets and no detail of an unfixed weakness.
 */
import { assertNoSecrets } from "./safety.ts";

export const ACTIVITY_KINDS = [
  "decision",
  "validation",
  "completed",
  "exception",
] as const;

export interface Activity {
  at: string;
  by: string;
  kind: (typeof ACTIVITY_KINDS)[number];
  summary: string;
  evidence: string;
}

/** Throws on the first bad line, so a damaged log is seen rather than half shown. */
export function parseActivityLog(text: string): Activity[] {
  assertNoSecrets(text);
  let last = "";
  return text
    .split("\n")
    .filter((l) => l.trim())
    .map((line, i) => {
      const a = JSON.parse(line) as Activity;
      if (
        !ACTIVITY_KINDS.includes(a.kind) ||
        ![a.at, a.by, a.summary, a.evidence].every((v) => typeof v === "string" && v)
      )
        throw new Error(`Activity log line ${i + 1} is incomplete.`);
      if (Number.isNaN(Date.parse(a.at)) || a.at < last)
        throw new Error(`Activity log line ${i + 1} is out of order.`);
      last = a.at;
      return a;
    });
}
