/**
 * One pass of the continuous lifecycle: take in research, evaluate, write prospectuses, run approved jobs, release
 * what passed. Safe to repeat: every step skips what is already done, and an interrupted job resumes.
 */
import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

import type { AgencyRepository } from "@hl-bos/agency-os";

import { CAPABILITY_MAP } from "./capability-map";
import { mergeProducts, parseProducts, staleProducts } from "./commercial";
import { saveProspectus } from "./decision";
import { processJob } from "./factory";
import { OPPORTUNITIES } from "./opportunities";
import { buildProspectus, type OpportunityDef } from "./prospectus";
import { verifyCapabilities } from "./reconcile";
import { releaseProduct } from "./release";
import { record, type LifecycleRepository } from "./state";

export interface CycleOptions {
  lifecycle: LifecycleRepository;
  agency: AgencyRepository;
  repoRoot: string;
  /** Where the HomeHuddle repository is, when it is on this machine. */
  homehuddleRoot?: string;
  researchDir: string;
  workspaceRoot: string;
  catalogFile: string;
  marketingDir: string;
  definitions?: OpportunityDef[];
  now?: () => Date;
  newId: () => string;
}

export interface CycleReport {
  productsAdded: number;
  productsUpdated: number;
  productsTotal: number;
  stale: number;
  rejected: string[];
  prospectusesWritten: number;
  qualified: string[];
  jobs: { id: string; status: string }[];
  released: string[];
  errors: string[];
}

export function capabilitiesOnDisk(repoRoot: string, homehuddleRoot?: string) {
  return verifyCapabilities(CAPABILITY_MAP, (p) => {
    if (!p.startsWith("homehuddle:")) return existsSync(path.join(repoRoot, p));
    return (
      !!homehuddleRoot &&
      existsSync(path.join(homehuddleRoot, p.slice("homehuddle:".length)))
    );
  });
}

export async function runCycle(o: CycleOptions): Promise<CycleReport> {
  const now = o.now ?? (() => new Date());
  const report: CycleReport = {
    productsAdded: 0,
    productsUpdated: 0,
    productsTotal: 0,
    stale: 0,
    rejected: [],
    prospectusesWritten: 0,
    qualified: [],
    jobs: [],
    released: [],
    errors: [],
  };

  const s = await o.lifecycle.load();
  const files = (await readdir(o.researchDir).catch(() => []))
    .filter((f) => f.endsWith(".json"))
    .sort();
  for (const f of files) {
    try {
      const parsed = parseProducts(
        JSON.parse(await readFile(path.join(o.researchDir, f), "utf8")),
        now().toISOString().slice(0, 10),
      );
      report.rejected.push(...parsed.rejected.map((r) => `${f}: ${r.reason}`));
      const merged = mergeProducts(s.products, parsed.products);
      s.products = merged.products;
      report.productsAdded += merged.added;
      report.productsUpdated += merged.updated;
    } catch (e) {
      // One bad file must not stop the others.
      report.errors.push(`${f}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  report.productsTotal = s.products.length;
  report.stale = staleProducts(s.products, now()).length;

  const capabilities = capabilitiesOnDisk(o.repoRoot, o.homehuddleRoot);
  for (const def of o.definitions ?? OPPORTUNITIES) {
    const p = buildProspectus(
      def,
      s.products,
      capabilities,
      now().toISOString().slice(0, 10),
    );
    if (saveProspectus(s, p, now())) report.prospectusesWritten++;
    if (p.qualified) report.qualified.push(p.key);
  }
  record(
    s,
    now(),
    "cycle",
    "cycle",
    "",
    `${report.productsTotal} products, ${report.prospectusesWritten} new prospectuses`,
  );
  await o.lifecycle.save(s);

  // "running" with an expired lease is an interrupted run; processJob resumes it.
  for (const job of (await o.lifecycle.load()).jobs.filter(
    (j) => j.status === "queued" || j.status === "running",
  )) {
    try {
      const done = await processJob(o.lifecycle, job.id, {
        workspaceRoot: o.workspaceRoot,
        now,
      });
      report.jobs.push({ id: done.id, status: done.status });
    } catch (e) {
      report.errors.push(
        `Factory ${job.id}: ${e instanceof Error ? e.message : String(e)}`,
      );
    }
  }
  for (const job of (await o.lifecycle.load()).jobs.filter(
    (j) => j.status === "ready_for_release",
  )) {
    try {
      // A test fixture is registered beside its own data, never in the real catalog.
      await releaseProduct(job.id, {
        lifecycle: o.lifecycle,
        agency: o.agency,
        catalogFile: job.nonproduction
          ? path.join(o.workspaceRoot, "nonproduction-catalog.json")
          : o.catalogFile,
        marketingDir: o.marketingDir,
        now,
        newId: o.newId,
      });
      report.released.push(job.opportunityKey);
    } catch (e) {
      report.errors.push(
        `Release ${job.opportunityKey}: ${e instanceof Error ? e.message : String(e)}`,
      );
    }
  }
  return report;
}
