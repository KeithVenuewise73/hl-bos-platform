/**
 * Revenue Center export -> assessments, private demo pages and unsent proposal
 * drafts. An engineer's tool: Keith never runs it.
 *
 *   node --experimental-transform-types scripts/revenue-bridge.mts <export.json|csv> <out-dir> [--limit 5] [--refresh-before <ISO time>] [--demos 1]
 *
 * The output holds prospect data, so it is refused inside this repository
 * except under a gitignored .data directory. Rerunning continues the batch.
 */
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

import { createNodeEgress } from "../packages/presence-scanner/src/node-fetch.ts";
import {
  assessBatch,
  buildDemo,
  demoVersion,
  proposalDraft,
  readExport,
  summarize,
  type Assessment,
} from "../packages/revenue-bridge/src/index.ts";
import { writeVersion } from "../packages/revenue-bridge/src/store.ts";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    limit: { type: "string", default: "5" },
    demos: { type: "string", default: "1" },
    "refresh-before": { type: "string" },
    /** "build,hosting,managed", for the internal notes only. */
    prices: { type: "string" },
  },
});
const [input, outArg] = positionals;
if (!input || !outArg)
  throw new Error("usage: revenue-bridge.mts <export> <out-dir> [--limit n]");

const figures = values.prices?.split(",").map(Number);
if (figures && (figures.length !== 3 || !figures.every((n) => n > 0)))
  throw new Error('--prices needs "build,hosting,managed"');
const prices = figures && {
  build: figures[0]!,
  hosting: figures[1]!,
  managed: figures[2]!,
};

const since = values["refresh-before"];
const refreshBefore = since ? new Date(since) : undefined;
if (refreshBefore && Number.isNaN(refreshBefore.getTime()))
  throw new Error("--refresh-before needs an ISO date or time");

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.resolve(outArg);
const inside = path.relative(repo, out);
if (!inside.startsWith("..") && !inside.split(path.sep).includes(".data"))
  throw new Error("Prospect data must stay out of the repository.");

const put = async (name: string, text: string) => {
  const file = path.join(out, name);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(`${file}.tmp`, text, { mode: 0o600 });
  await rename(`${file}.tmp`, file);
};

const load = (name: string) =>
  readFile(path.join(out, name), "utf8").then(
    (t) => JSON.parse(t) as Assessment[],
    (e: NodeJS.ErrnoException) => {
      if (e.code === "ENOENT") return [];
      throw e;
    },
  );

const { records, rejected } = readExport(await readFile(input, "utf8"));
const run = await assessBatch(records, await load("assessments.json"), {
  egress: createNodeEgress(),
  now: () => new Date(),
  actor: "revenue-bridge",
  limit: Number(values.limit) || undefined,
  history: await load("history.json"),
  ...(refreshBefore ? { refreshBefore } : {}),
  delayMs: 2000,
  save: async (all, history) => {
    // History first: a stop between the two must not lose a replaced result.
    await put("history.json", JSON.stringify(history, null, 1));
    await put("assessments.json", JSON.stringify(all, null, 1));
  },
});

const summary = summarize(
  run.assessments,
  records,
  refreshBefore ? { refreshBefore } : {},
);
let demos = 0;
for (const top of summary.topWebsiteOpportunities) {
  if (demos >= Number(values.demos)) break;
  const a = run.assessments.find((x) => x.prospectId === top.prospectId)!;
  const folder = encodeURIComponent(a.prospectId).replace(/\./g, "%2E");
  const { draft, html } = await buildDemo(a, {
    now: () => new Date(),
    newId: () => randomUUID(),
    actor: "revenue-bridge",
    previous: undefined,
  });
  const wrote = await writeVersion(path.join(out, folder, demoVersion(a)), {
    "demo.html": html,
    "draft.json": JSON.stringify(draft, null, 1),
    "proposal.md": proposalDraft(a, true, prices),
  });
  if (wrote) demos++;
}

console.log(
  JSON.stringify(
    {
      records: records.length,
      rejected,
      remaining: run.remaining,
      demosBuiltThisRun: demos,
      ...summary,
      topWebsiteOpportunities: summary.topWebsiteOpportunities.length,
    },
    null,
    2,
  ),
);
