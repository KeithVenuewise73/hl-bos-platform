/**
 * Delivers a discovery run file to the Professional Revenue Center. An engineer's tool: Keith never runs it.
 *
 *   node scripts/discovery-sync.mts <run.json> [--commit]
 *
 * run.json: { "source": "...", "lanes": { "keith": [records], "michelle": [records] } }
 * Environment: PRC_SYNC_URL; PRC_SYNC_ALLOWED_ORIGIN, which it must match; and per lane PRC_SYNC_<LANE>_TOKEN and
 * PRC_SYNC_<LANE>_WORKSPACE.
 * Without --commit nothing is written.
 */
import { readFileSync } from "node:fs";

import {
  sync,
  type DiscoveryRun,
  type Lane,
} from "../packages/ace/src/discovery-sync.ts";

const [file, flag] = process.argv.slice(2);
const url = process.env["PRC_SYNC_URL"];
const allowed = process.env["PRC_SYNC_ALLOWED_ORIGIN"];
if (!file || !url || !allowed || (flag && flag !== "--commit"))
  throw new Error(
    "usage: PRC_SYNC_URL=… PRC_SYNC_ALLOWED_ORIGIN=… discovery-sync.mts <run.json> [--commit]",
  );
let run: DiscoveryRun;
try {
  run = JSON.parse(readFileSync(file, "utf8")) as DiscoveryRun;
} catch {
  // The parser's message quotes the file, which holds personal records.
  throw new Error("The run file could not be read as JSON.");
}
const lanes: Record<string, Lane> = {};
for (const name of Object.keys(run.lanes ?? {})) {
  const prefix = `PRC_SYNC_${name.toUpperCase()}`;
  const token = process.env[`${prefix}_TOKEN`];
  const workspaceId = process.env[`${prefix}_WORKSPACE`];
  // Half a credential is a mistake to report, not a lane to skip.
  if (token || workspaceId)
    lanes[name] = { token: token ?? "", workspaceId: workspaceId ?? "" };
}
const results = await sync(url, allowed, run, lanes, flag === "--commit");
console.log(JSON.stringify(results, null, 2));
if (results.some((r) => r.status >= 300)) process.exitCode = 1;
