/**
 * Delivers a discovery run file to the Professional Revenue Center. An engineer's tool: Keith never runs it.
 *
 *   node scripts/discovery-sync.mts <run.json> [--commit]
 *
 * run.json: { "source": "...", "lanes": { "keith": [records], "michelle": [records] } }
 * Environment: PRC_SYNC_URL, and per lane PRC_SYNC_<LANE>_TOKEN and PRC_SYNC_<LANE>_WORKSPACE.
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
if (!file || !url || (flag && flag !== "--commit"))
  throw new Error("usage: PRC_SYNC_URL=… discovery-sync.mts <run.json> [--commit]");
const run = JSON.parse(readFileSync(file, "utf8")) as DiscoveryRun;
const lanes: Record<string, Lane> = {};
for (const name of Object.keys(run.lanes)) {
  const prefix = `PRC_SYNC_${name.toUpperCase()}`;
  const token = process.env[`${prefix}_TOKEN`];
  const workspaceId = process.env[`${prefix}_WORKSPACE`];
  if (token && workspaceId) lanes[name] = { token, workspaceId };
}
const results = await sync(url, run, lanes, flag === "--commit");
console.log(JSON.stringify(results, null, 2));
if (results.some((r) => r.status >= 300)) process.exitCode = 1;
