/**
 * The product prospectus: everything the CEO needs to say yes or no, for one opportunity.
 *
 * Facts come from the researched records and carry their links. Effort, price, scenarios and positioning are planning
 * ASSUMPTIONS and are printed as such. Nothing here authorizes anything.
 */
import { createHash } from "node:crypto";

import type { CommercialProduct } from "./commercial";
import {
  gradeCommercial,
  gradeFeasibility,
  gradeSoftwareQuality,
  gradeStrategicFit,
  satisfaction,
  type FitInputs,
  type Grade,
} from "./grading";
import { reconcile, type Capability, type Reconciliation } from "./reconcile";
import type { BuildSpec } from "./spec";

export type Audience = "business" | "consumer" | "internal";

export type Action =
  | "build"
  | "assemble"
  | "complete_existing"
  | "integrate"
  | "partner"
  | "white_label"
  | "resell"
  | "acquire"
  | "defer"
  | "reject";

/** The definition of one opportunity: HLG's judgement about what to consider building. */
export interface OpportunityDef {
  key: string;
  name: string;
  audience: Audience;
  categories: string[];
  /** When set, only competitors in these researched sub-topics are compared. */
  subcategories?: string[];
  concept: string;
  problem: string;
  requiredFeatures: string[];
  targetCustomers: string[];
  industries: string[];
  painPoints: string[];
  fit: FitInputs;
  existingProduct?: { name: string; paths: string[] };
  estimate: {
    days: [number, number];
    monthlyRunUsd: number;
    externalServices: string[];
    regulated: boolean;
  };
  price: {
    setupUsd: number;
    tiers: { name: string; monthlyUsd: number }[];
    extras: string[];
  };
  marketing: {
    positioning: string;
    message: string;
    channels: string[];
    prospectCriteria: string;
    outreach: string;
    demo: string;
    partners: string[];
    launch: string;
  };
  compliance: string[];
  buildSpec?: BuildSpec;
  /** A test fixture. It can never reach the real catalog, pipeline or revenue. */
  nonproduction?: boolean;
}

export interface Scenario {
  name: "conservative" | "moderate" | "aggressive";
  customersAtMonth12: number;
  year1RevenueUsd: number;
  year1CostUsd: number;
}

export type Tier = 1 | 2 | 3 | 4 | 5;

/** Rapid-development class from the upper estimate, in days. */
export function tierFor(days: number): Tier {
  return days <= 3 ? 1 : days <= 7 ? 2 : days <= 14 ? 3 : days <= 30 ? 4 : 5;
}

export const TIER_LABEL: Record<Tier, string> = {
  1: "Tier 1: 24-72 hours",
  2: "Tier 2: 4-7 days",
  3: "Tier 3: 8-14 days",
  4: "Tier 4: 15-30 days",
  5: "Tier 5: more than 30 days",
};

/** Planning assumptions used in every prospectus. Changing one changes every figure built on it. */
export const ASSUMPTIONS = {
  dayRateUsd: 600,
  variableCostPerCustomerUsd: 2,
  paymentFeeRate: 0.029,
  paymentFeeFlatUsd: 0.3,
  customers: {
    business: [5, 20, 60],
    consumer: [50, 300, 1500],
    internal: [0, 0, 0],
  } as Record<Audience, [number, number, number]>,
};

export interface Prospectus {
  key: string;
  name: string;
  audience: Audience;
  generatedOn: string;
  /** Changes when anything the decision rests on changes. A decision is bound to it. */
  hash: string;
  nonproduction: boolean;
  concept: string;
  problem: string;
  competitors: {
    name: string;
    website: string | null;
    entryMonthlyUsd: number | null;
    priceAsStated: string;
    satisfaction: number | null;
    features: string[];
    strengths: string[];
    weaknesses: string[];
    sources: string[];
    quality: Grade;
  }[];
  marketGaps: string[];
  demandEvidence: string[];
  grades: { quality: Grade; fit: Grade; feasibility: Grade; commercial: Grade };
  reconciliation: Reconciliation;
  days: [number, number];
  tier: Tier;
  developmentCostUsd: [number, number];
  monthlyOperatingCostUsd: number;
  grossMarginPct: number | null;
  breakEvenCustomers: number | null;
  breakEvenBasis: string;
  scenarios: Scenario[];
  timeToFirstRevenueDays: [number, number] | null;
  qualified: boolean;
  /**
   * "conditional" = the only gap is that competitor software quality cannot be fully observed from public sources. The
   * CEO may decide, but it is not an unconditional recommendation.
   */
  qualification: "full" | "conditional" | "none";
  conditions: string[];
  blockers: string[];
  action: Action;
  reasons: string[];
  risks: string[];
  def: OpportunityDef;
}

const entryPrice = (p: CommercialProduct) => {
  const m = p.pricing
    .filter((x) => x.amountUsd !== null && x.amountUsd > 0 && x.unit.includes("month"))
    .sort((a, b) => (a.amountUsd as number) - (b.amountUsd as number))[0];
  return {
    usd: m?.amountUsd ?? null,
    asStated:
      m?.asStated ?? p.pricing.find((x) => x.asStated)?.asStated ?? "Not published",
  };
};

export function competitorsFor(
  def: OpportunityDef,
  products: CommercialProduct[],
): CommercialProduct[] {
  return products.filter(
    (p) =>
      def.categories.includes(p.category) &&
      (!def.subcategories ||
        def.subcategories.some((s) =>
          (p.subcategory ?? "").toLowerCase().includes(s),
        )) &&
      p.features.some((f) => def.requiredFeatures.includes(f)),
  );
}

const avg = (ns: number[]) =>
  ns.length ? Math.round(ns.reduce((a, b) => a + b, 0) / ns.length) : null;

/** The quality of the software already in this market: the bar a new product has to clear. */
function marketQuality(comps: ReturnType<typeof competitorRows>): Grade {
  const scores = comps
    .map((c) => c.quality.score)
    .filter((s): s is number => s !== null);
  const coverage = comps.length
    ? comps.reduce((t, c) => t + c.quality.coverage, 0) / comps.length
    : 0;
  return {
    score: avg(scores),
    coverage: Math.round(coverage * 100) / 100,
    confidence: coverage >= 0.6 && comps.length >= 5 ? "medium" : "low",
    complete: coverage >= 0.6 && comps.length >= 3,
    components: [
      {
        key: "market_average",
        weight: 100,
        score: avg(scores),
        basis: `Average of ${scores.length} competing products. Reliability, security and maintainability are not observable.`,
      },
    ],
  };
}

function competitorRows(def: OpportunityDef, products: CommercialProduct[]) {
  const vocabulary = new Set(
    products
      .filter((p) => def.categories.includes(p.category))
      .flatMap((p) => p.features),
  ).size;
  return competitorsFor(def, products).map((p) => {
    const price = entryPrice(p);
    const sat = satisfaction(p);
    return {
      name: p.name,
      website: p.website,
      entryMonthlyUsd: price.usd,
      priceAsStated: price.asStated,
      satisfaction: sat ? Math.round(sat.score) : null,
      features: p.features,
      strengths: p.strengths,
      weaknesses: [...p.weaknesses, ...(p.customerComplaints ?? [])],
      sources: p.sources.map((s) => s.url),
      quality: gradeSoftwareQuality(p, vocabulary),
    };
  });
}

/** Key order does not matter: a database may return an object's keys in any order. */
const canonical = (v: unknown): string =>
  Array.isArray(v)
    ? `[${v.map(canonical).join(",")}]`
    : v !== null && typeof v === "object"
      ? `{${Object.entries(v)
          .filter(([, x]) => x !== undefined)
          .sort(([a], [b]) => (a < b ? -1 : 1))
          .map(([k, x]) => `${JSON.stringify(k)}:${canonical(x)}`)
          .join(",")}}`
      : JSON.stringify(v);

/** The reference of a prospectus, worked out from its contents. The date it was generated is not part of it. */
export function prospectusHash(p: object): string {
  const body: Record<string, unknown> = { ...p };
  delete body["hash"];
  delete body["generatedOn"];
  return createHash("sha256").update(canonical(body)).digest("hex").slice(0, 16);
}

export function buildProspectus(
  def: OpportunityDef,
  products: CommercialProduct[],
  capabilities: Capability[],
  generatedOn: string,
): Prospectus {
  const matched = competitorsFor(def, products);
  const comps = competitorRows(def, products);
  const rec = reconcile(def.requiredFeatures, capabilities);
  const days = def.estimate.days;
  const grades = {
    quality: marketQuality(comps),
    fit: gradeStrategicFit(def.fit),
    feasibility: gradeFeasibility({
      requiredFeatures: def.requiredFeatures.length,
      reusable: rec.reusable,
      partial: rec.partial,
      missing: rec.missing,
      external: def.estimate.externalServices.length,
      days,
      monthlyRunUsd: def.estimate.monthlyRunUsd,
      regulated: def.estimate.regulated,
    }),
    commercial: gradeCommercial(matched, def.requiredFeatures),
  };

  const developmentCostUsd: [number, number] = [
    days[0] * ASSUMPTIONS.dayRateUsd,
    days[1] * ASSUMPTIONS.dayRateUsd,
  ];
  const price = def.price.tiers[0]?.monthlyUsd ?? 0;
  const perCustomer = price
    ? price -
      ASSUMPTIONS.variableCostPerCustomerUsd -
      price * ASSUMPTIONS.paymentFeeRate -
      ASSUMPTIONS.paymentFeeFlatUsd
    : 0;
  const run = def.estimate.monthlyRunUsd;
  const midCost = (developmentCostUsd[0] + developmentCostUsd[1]) / 2;
  const breakEven =
    perCustomer > 0 ? Math.ceil((midCost / 12 + run) / perCustomer) : null;
  const names = ["conservative", "moderate", "aggressive"] as const;
  const scenarios: Scenario[] = names.map((name, i) => {
    const n = ASSUMPTIONS.customers[def.audience][i] as number;
    // Customers arrive evenly over twelve months, so average paying customers are about half the final count.
    const customerMonths = n * 6.5;
    return {
      name,
      customersAtMonth12: n,
      year1RevenueUsd: Math.round(customerMonths * price + n * def.price.setupUsd),
      year1CostUsd: Math.round(
        midCost + run * 12 + customerMonths * (price - perCustomer),
      ),
    };
  });

  const weaknessCount = new Map<string, number>();
  for (const c of comps)
    for (const w of c.weaknesses) weaknessCount.set(w, (weaknessCount.get(w) ?? 0) + 1);
  const rarely = def.requiredFeatures
    .map((f) => ({ f, n: matched.filter((p) => p.features.includes(f)).length }))
    .filter((x) => matched.length >= 4 && x.n / matched.length < 0.4);
  const marketGaps = [
    ...rarely.map(
      (x) =>
        `Only ${x.n} of ${matched.length} compared products show ${x.f.replaceAll("_", " ")}.`,
    ),
    ...[...weaknessCount.entries()].slice(0, 6).map(([w]) => `Reported weakness: ${w}`),
  ];
  const demandEvidence = comps
    .filter((c) => c.satisfaction !== null)
    .slice(0, 6)
    .map((c) => {
      const p = matched.find((m) => m.name === c.name);
      const r = p?.reviews.find((x) => x.count);
      return r ? `${c.name}: ${r.count} reviews on ${r.site} (${r.sourceUrl})` : "";
    })
    .filter(Boolean);

  const blockers: string[] = [];
  const conditions = grades.quality.complete
    ? []
    : [
        `Software quality is only ${Math.round(grades.quality.coverage * 100)}% evidenced: try the three leading competitors by hand before spending more than a pilot.`,
      ];
  for (const [k, g] of Object.entries(grades))
    if (!g.complete && k !== "quality")
      blockers.push(
        `The ${k} grade is incomplete (${Math.round(g.coverage * 100)}% evidence).`,
      );
  if (matched.length < 5)
    blockers.push(`Only ${matched.length} competitors are on record; five are needed.`);
  if (!demandEvidence.length)
    blockers.push("No public demand evidence (review counts) was found.");

  const fit = grades.fit.score ?? 0;
  const com = grades.commercial.score ?? 0;
  const feas = grades.feasibility.score ?? 0;
  const reuseShare =
    (rec.reusable + rec.partial * 0.5) / Math.max(1, def.requiredFeatures.length);
  let action: Action;
  const reasons: string[] = [];
  if (blockers.length) {
    action = "defer";
    reasons.push(
      "The evidence is not complete enough to recommend spending on it yet.",
    );
  } else if (fit < 30 || com < 35) {
    action = "reject";
    reasons.push(`Strategic fit ${fit} or commercial potential ${com} is too low.`);
  } else if (feas < 45) {
    action = fit >= 60 ? "partner" : "defer";
    reasons.push(
      `Feasibility ${feas} is low: much would have to be built or licensed.`,
    );
  } else if (def.existingProduct) {
    action = "complete_existing";
    reasons.push(
      `HLG already has ${def.existingProduct.name}; finishing it is cheaper than starting over.`,
    );
  } else if (reuseShare >= 0.5) {
    action = "assemble";
    reasons.push(
      `${rec.reusable} of ${def.requiredFeatures.length} features can be reused.`,
    );
  } else {
    action = "build";
    reasons.push("Demand and fit support it, and it is small enough to build.");
  }
  const qualified =
    !blockers.length &&
    ["build", "assemble", "complete_existing"].includes(action) &&
    fit >= 50 &&
    com >= 50;
  const qualification: Prospectus["qualification"] = !qualified
    ? "none"
    : conditions.length
      ? "conditional"
      : "full";
  reasons.push(
    `Grades: quality bar ${grades.quality.score ?? "?"}, fit ${fit}, feasibility ${feas}, commercial ${com}.`,
  );

  const risks = [
    ...(matched.length >= 10
      ? [`Crowded market: ${matched.length} products compared.`]
      : []),
    ...(def.estimate.regulated
      ? ["Regulated data or activity; legal review is needed before sale."]
      : []),
    ...def.estimate.externalServices.map((s) => `Depends on an outside service: ${s}.`),
    "Effort, cost, price and customer counts are estimates, not measurements.",
  ];

  const body = {
    key: def.key,
    name: def.name,
    audience: def.audience,
    nonproduction: def.nonproduction === true,
    concept: def.concept,
    problem: def.problem,
    competitors: comps,
    marketGaps,
    demandEvidence,
    grades,
    reconciliation: rec,
    days,
    tier: tierFor(days[1]),
    developmentCostUsd,
    monthlyOperatingCostUsd: run,
    grossMarginPct: price ? Math.round((perCustomer / price) * 100) : null,
    breakEvenCustomers: breakEven,
    breakEvenBasis: `Customers paying $${price}/month needed to recover mid-estimate development cost in 12 months plus running cost.`,
    scenarios,
    timeToFirstRevenueDays: price
      ? ([days[0] + 14, days[1] + 45] as [number, number])
      : null,
    qualified,
    qualification,
    conditions,
    blockers,
    action,
    reasons,
    risks,
    def,
  };
  return { ...body, generatedOn, hash: prospectusHash(body) };
}
