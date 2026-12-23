/**
 * Release validation and what follows it: the catalog entry, then the Agency handoff.
 *
 * Only a job that passed every step can be released. A released product is developed and tested. It is NOT deployed or
 * commercially available: those are separate facts that need the owner's approval and a working checkout.
 */
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

import {
  addProductOffer,
  createOpportunity,
  matchProspects,
  type AgencyRepository,
  type Ctx,
} from "@hl-bos/agency-os";
import type { Asset } from "@hl-bos/catalog";

import type { Prospectus } from "./prospectus";
import { record, type LifecycleRepository, type ProductRelease } from "./state";

/** Upsert into a catalog file by id, so releasing twice never makes a second record. */
export async function registerInCatalog(
  file: string,
  asset: Asset,
): Promise<"added" | "updated"> {
  let assets: Asset[] = [];
  try {
    assets = JSON.parse(await readFile(file, "utf8")) as Asset[];
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
  }
  const i = assets.findIndex((a) => a.id === asset.id);
  if (i < 0) assets.push(asset);
  else assets[i] = asset;
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(`${file}.tmp`, `${JSON.stringify(assets, null, 2)}\n`, "utf8");
  await rename(`${file}.tmp`, file);
  return i < 0 ? "added" : "updated";
}

export function catalogAsset(
  p: Prospectus,
  r: ProductRelease,
  location: string,
): Asset {
  const price = p.def.price.tiers
    .map((t) => `${t.name} $${t.monthlyUsd}/month`)
    .join(", ");
  return {
    id: `product.${p.key}`,
    kind: "product",
    name: p.name,
    summary: p.concept,
    maturity: "built_undeployed",
    reuse: ["commercial", "requires_documentation"],
    owner: "Herman Legacy Digital",
    layer: "HLVS",
    location,
    relationships: [],
    metrics: {
      version: r.version,
      developed: "yes",
      tested: "yes",
      deployed: "no",
      commerciallyAvailable: "no",
      revenueGenerating: "no",
      proposedPricing: price,
      targetCustomers: p.def.targetCustomers.join(", "),
      estimatedMonthlyOperatingUsd: p.monthlyOperatingCostUsd,
      security: "Automated checks passed; no independent review.",
      compliance: p.def.compliance.join("; ") || "none identified",
    },
    evidence: `Factory job ${r.jobId}, prospectus ${p.hash}`,
  };
}

/** The sales material, written from the prospectus. Drafts only: nothing is published or sent. */
export function marketingPack(p: Prospectus): Record<string, string> {
  const d = p.def;
  const m = d.marketing;
  const price = d.price.tiers
    .map((t) => `- ${t.name}: $${t.monthlyUsd}/month`)
    .join("\n");
  const features = d.requiredFeatures
    .map((f) => `- ${f.replaceAll("_", " ")}`)
    .join("\n");
  const draft = "DRAFT. Not published or sent. Pricing is proposed, not approved.\n\n";
  return {
    "marketing-plan.md": `${draft}# Marketing plan: ${p.name}\n\nPositioning: ${m.positioning}\n\nCustomer: ${d.targetCustomers.join(", ")}\n\nChannels: ${m.channels.join(", ")}\n\nLaunch: ${m.launch}\n`,
    "landing-page.md": `${draft}# ${p.name}\n\n## ${m.message}\n\n${d.problem}\n\n${features}\n\n## Pricing\n${price}\n`,
    "sales-sheet.md": `${draft}# ${p.name}\n\n${p.concept}\n\n${features}\n\n${price}\n\nSetup: $${d.price.setupUsd}\n`,
    "demo-script.md": `${draft}# Demonstration\n\n${m.demo}\n\n1. State the problem: ${d.problem}\n2. Show each feature.\n3. Show the price and ask for a trial.\n`,
    "email-drafts.md": `${draft}Subject: ${m.message}\n\nHello,\n\n${d.painPoints[0] ?? d.problem} ${p.name} is built for that. Would a short look be useful?\n\n(Sender name, postal address and unsubscribe line are added by the Agency before anything can be sent.)\n`,
    "social-drafts.md": `${draft}${d.painPoints.map((x) => `- ${x} ${m.message}`).join("\n")}\n`,
    "sales-script.md": `${draft}Ask: how do you handle this today?\nListen for: ${d.painPoints.join("; ")}.\nOffer: ${m.message}\n`,
    "search-and-store-text.md": `${draft}Title: ${p.name}\nKeywords: ${[...d.industries, ...d.requiredFeatures].join(", ").replaceAll("_", " ")}\nDescription: ${p.concept}\n`,
    "onboarding.md": `${draft}1. Create the customer's account and secret.\n2. Import their records.\n3. Walk through each feature.\n4. Check in after one week.\n`,
    "support.md": `${draft}Support by email. Acknowledge within one business day. Log every issue against the product.\n`,
  };
}

export interface ReleaseTargets {
  lifecycle: LifecycleRepository;
  agency: AgencyRepository;
  catalogFile: string;
  marketingDir: string;
  now?: () => Date;
  newId: () => string;
}

export interface ReleaseResult {
  catalog: "added" | "updated";
  offerAdded: boolean;
  prospects: number;
  pipelineEntries: number;
  marketingFiles: string[];
}

export async function releaseProduct(
  jobId: string,
  t: ReleaseTargets,
): Promise<ReleaseResult> {
  const now = t.now ?? (() => new Date());
  const s = await t.lifecycle.load();
  const job = s.jobs.find((j) => j.id === jobId);
  if (!job) throw new Error("That Factory job does not exist.");
  if (job.status !== "ready_for_release" && job.status !== "released")
    throw new Error("This build has not passed release validation.");
  const passed = job.steps.filter((x) => x.status === "passed").map((x) => x.step);
  for (const need of [
    "unit_tests",
    "integration_tests",
    "security",
    "acceptance",
  ] as const)
    if (!passed.includes(need))
      throw new Error(`Release refused: ${need.replace("_", " ")} has not passed.`);
  const p = s.prospectuses.find(
    (x) => x.key === job.opportunityKey && x.hash === job.prospectusHash,
  );
  if (!p) throw new Error("The approved prospectus is missing.");

  let release = s.releases.find((r) => r.key === p.key);
  if (!release) {
    release = {
      key: p.key,
      name: p.name,
      jobId,
      version: "0.1.0",
      releasedAt: now().toISOString(),
      developed: true,
      tested: true,
      deployed: false,
      commerciallyAvailable: false,
      nonproduction: p.nonproduction,
    };
    s.releases.push(release);
  }
  const catalog = await registerInCatalog(
    t.catalogFile,
    catalogAsset(p, release, job.workspace ?? ""),
  );

  const pack = marketingPack(p);
  const dir = path.join(t.marketingDir, p.key);
  await mkdir(dir, { recursive: true });
  for (const [name, text] of Object.entries(pack))
    await writeFile(path.join(dir, name), text, "utf8");

  const agency = await t.agency.load();
  const c: Ctx = { now, newId: t.newId, actor: "factory" };
  const price = p.def.price.tiers[0];
  const offerAdded = price
    ? addProductOffer(
        agency,
        {
          productKey: p.key,
          name: p.name,
          setupCents: Math.round(p.def.price.setupUsd * 100),
          monthlyCents: Math.round(price.monthlyUsd * 100),
          paymentTerms: "Monthly, in advance.",
        },
        c,
      )
    : false;
  const matched = matchProspects(agency, p.def.industries);
  let entries = 0;
  for (const co of matched.slice(0, 50)) {
    if (
      agency.opportunities?.some(
        (o) =>
          o.companyId === co.id &&
          (o.product === p.key || o.service === "hlg_software"),
      )
    )
      continue;
    const id = createOpportunity(
      agency,
      { companyId: co.id, pipeline: "herman_legacy_digital", service: "hlg_software" },
      c,
    );
    const o = agency.opportunities?.find((x) => x.id === id);
    if (o) o.product = p.key;
    entries++;
  }
  await t.agency.save(agency);

  job.status = "released";
  job.updatedAt = now().toISOString();
  record(
    s,
    now(),
    "factory",
    "released",
    p.key,
    `catalog ${catalog}; ${entries} pipeline entries`,
  );
  await t.lifecycle.save(s);
  return {
    catalog,
    offerAdded,
    prospects: matched.length,
    pipelineEntries: entries,
    marketingFiles: Object.keys(pack),
  };
}
