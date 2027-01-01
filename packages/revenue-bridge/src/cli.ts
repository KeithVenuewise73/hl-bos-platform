// The batch command behind scripts/revenue-bridge.mts (Node only; not part of the
// worker bundle). Every argument is checked before the export is read, the
// network is touched or a file is written.

import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";

import type { WebEgress } from "@hl-bos/presence-scanner";

import {
  assessBatch,
  MAX_DEMOS,
  MAX_LIMIT,
  summarize,
  wholeNumber,
  type Assessment,
} from "./assess.ts";
import {
  buildDemo,
  checkPrices,
  demoVersion,
  proposalDraft,
  type PlanningPrices,
} from "./deliverables.ts";
import { readExport } from "./input.ts";
import { writeVersion } from "./store.ts";

/** Digits only: "1e2", "0x10", " " and "" are not whole numbers here. */
const count = (text: string, name: string, min: number, max: number) =>
  wholeNumber(/^\d+$/.test(text) ? Number(text) : Number.NaN, name, min, max);

function readPrices(text: string): PlanningPrices {
  const parts = text.split(",");
  if (parts.length !== 3 || !parts.every((p) => /^\d+(\.\d{1,2})?$/.test(p.trim())))
    throw new RangeError('--prices needs "build,hosting,managed"');
  const [build, hosting, managed] = parts.map(Number) as [number, number, number];
  checkPrices({ build, hosting, managed });
  return { build, hosting, managed };
}

export async function runCli(
  argv: string[],
  deps: {
    /** Made only once the arguments have passed. */
    egress: () => WebEgress;
    repo: string;
    delayMs?: number;
  },
) {
  const { values, positionals } = parseArgs({
    args: argv,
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

  const limit = count(values.limit, "--limit", 1, MAX_LIMIT);
  const maxDemos = count(values.demos, "--demos", 0, MAX_DEMOS);
  const prices = values.prices === undefined ? undefined : readPrices(values.prices);

  const since = values["refresh-before"];
  const refreshBefore = since === undefined ? undefined : new Date(since);
  if (refreshBefore && Number.isNaN(refreshBefore.getTime()))
    throw new RangeError("--refresh-before needs an ISO date or time");

  const out = path.resolve(outArg);
  const inside = path.relative(deps.repo, out);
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
    egress: deps.egress(),
    now: () => new Date(),
    actor: "revenue-bridge",
    limit,
    history: await load("history.json"),
    ...(refreshBefore ? { refreshBefore } : {}),
    delayMs: deps.delayMs ?? 2000,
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
    if (demos >= maxDemos) break;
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

  return {
    records: records.length,
    rejected,
    remaining: run.remaining,
    demosBuiltThisRun: demos,
    ...summary,
    topWebsiteOpportunities: summary.topWebsiteOpportunities.length,
  };
}
