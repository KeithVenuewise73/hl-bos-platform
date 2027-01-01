/**
 * Revenue Center export -> assessments, private demo pages and unsent proposal
 * drafts. An engineer's tool: Keith never runs it.
 *
 *   node --experimental-transform-types scripts/revenue-bridge.mts <export.json|csv> <out-dir> [--limit 5] [--refresh-before <ISO time>] [--demos 1]
 *
 * The output holds prospect data, so it is refused inside this repository
 * except under a gitignored .data directory. Rerunning continues the batch.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";

import { createNodeEgress } from "../packages/presence-scanner/src/node-fetch.ts";
import { runCli } from "../packages/revenue-bridge/src/cli.ts";

const report = await runCli(process.argv.slice(2), {
  egress: createNodeEgress,
  repo: path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."),
});
console.log(JSON.stringify(report, null, 2));
