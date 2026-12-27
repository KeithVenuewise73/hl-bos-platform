/** Run by the mailbox repository's workflow: node scripts/bridge-wake.mts. Reads GitHub's event, then wakes or not. */
import { readFileSync } from "node:fs";

import { wake } from "../packages/ace/src/wake.ts";
import type { MailboxEvent } from "../packages/ace/src/wake.ts";

const env = (name: string): string => {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set.`);
  return value;
};

/** Successful runs in the last hour. A run succeeds only when it woke Claude, so these are the real wake-ups. */
async function recentWakes(): Promise<number> {
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const res = await fetch(
    `https://api.github.com/repos/${env("GITHUB_REPOSITORY")}/actions/workflows/bridge-wake.yml/runs?status=success&per_page=1&created=${encodeURIComponent(`>=${since}`)}`,
    { headers: { authorization: `Bearer ${env("GITHUB_TOKEN")}` } },
  );
  if (!res.ok) throw new Error(`Could not count recent wake-ups (HTTP ${res.status}).`);
  return ((await res.json()) as { total_count: number }).total_count;
}

const event = JSON.parse(
  readFileSync(env("GITHUB_EVENT_PATH"), "utf8"),
) as MailboxEvent;
const outcome = await wake(event, ["KeithVenuewise73"], await recentWakes(), {
  url: env("ROUTINE_FIRE_URL"),
  token: env("ROUTINE_TOKEN"),
});
console.log(outcome);
// Anything but a wake-up ends as a failed run, so that it is not counted against the hourly cap.
if (outcome !== "woken") process.exitCode = 1;
