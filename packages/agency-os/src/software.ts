/**
 * Selling HLG's own software through the existing Agency engine: an offer, matching prospects, a pipeline entry, and
 * the money. Nothing here sends anything. A new offer is provisional until the owner approves its price, and the
 * existing gates then apply to every message.
 */
import { offers, type Offer } from "./catalog.ts";
import type { Ctx } from "./import.ts";
import type { AgencyState, Company } from "./types.ts";

export interface ProductOfferInput {
  productKey: string;
  name: string;
  setupCents: number;
  monthlyCents: number;
  paymentTerms: string;
}

export const offerIdFor = (productKey: string) => `product:${productKey}`;

/** Adds the product's offer once. A second release never duplicates it or overwrites the owner's edits. */
export function addProductOffer(s: AgencyState, a: ProductOfferInput, c: Ctx): boolean {
  const id = offerIdFor(a.productKey);
  if (offers(s).some((o) => o.id === id)) return false;
  const offer: Offer = {
    id,
    serviceId: "hlg_software",
    name: a.name,
    components: [
      ...(a.setupCents > 0
        ? [
            {
              id: "setup",
              label: "Setup",
              billing: "setup" as const,
              amountCents: a.setupCents,
            },
          ]
        : []),
      {
        id: "monthly",
        label: "Subscription",
        billing: "subscription" as const,
        amountCents: a.monthlyCents,
      },
    ],
    paymentTerms: a.paymentTerms,
    status: "provisional",
  };
  (s.productOffers ??= []).push(offer);
  s.events.push({
    at: c.now().toISOString(),
    actor: c.actor,
    type: "product_offer_added",
    refId: id,
  });
  return true;
}

/**
 * Companies already on file that the recorded facts suggest could use the product. A keyword match on stated facts is
 * a lead to check, not a qualification.
 */
export function matchProspects(s: AgencyState, keywords: string[]): Company[] {
  const res = keywords.map(
    (k) => new RegExp(`\\b${k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "i"),
  );
  return s.companies.filter((co) => {
    if (co.disqualified) return false;
    const text = [
      co.legalName,
      ...co.facts.map((f) => `${f.statement} ${f.data?.["vertical"] ?? ""}`),
    ].join(" ");
    return res.some((r) => r.test(text));
  });
}

export interface Expense {
  id: string;
  productKey: string;
  kind: "development" | "operating" | "acquisition";
  amountCents: number;
  ref: string;
  at: string;
}

export function recordExpense(
  s: AgencyState,
  a: Omit<Expense, "id" | "at">,
  c: Ctx,
): string {
  if (!Number.isInteger(a.amountCents) || a.amountCents < 0)
    throw new Error("Amount must be a whole number of cents.");
  if (!a.ref.trim()) throw new Error("A reference is required.");
  if (s.expenses?.some((e) => e.ref === a.ref && e.productKey === a.productKey))
    throw new Error("That expense is already recorded.");
  const e: Expense = { ...a, id: c.newId(), at: c.now().toISOString() };
  (s.expenses ??= []).push(e);
  s.events.push({ at: e.at, actor: c.actor, type: "expense_recorded", refId: e.id });
  return e.id;
}

export function recordChurn(s: AgencyState, opportunityId: string, c: Ctx): void {
  if (!s.opportunities?.some((o) => o.id === opportunityId))
    throw new Error("That opportunity does not exist.");
  if (s.churned?.some((x) => x.opportunityId === opportunityId)) return;
  (s.churned ??= []).push({ opportunityId, at: c.now().toISOString() });
}

export interface ProductFinancials {
  productKey: string;
  qualifiedProspects: number;
  activeCustomers: number;
  churnedCustomers: number;
  projectedCents: number;
  contractedCents: number;
  invoicedCents: number;
  collectedCents: number;
  setupCollectedCents: number;
  subscriptionCollectedCents: number;
  oneTimeCollectedCents: number;
  mrrCents: number;
  arrCents: number;
  developmentCostCents: number;
  operatingCostCents: number;
  acquisitionCostCents: number;
  /** Collected less operating cost. */
  grossMarginCents: number;
  /** Collected less every cost. Contracted and invoiced money is never counted. */
  profitCents: number;
}

export function productFinancials(
  s: AgencyState,
  productKey: string,
): ProductFinancials {
  const opps = (s.opportunities ?? []).filter((o) => o.product === productKey);
  const ids = new Set(opps.map((o) => o.id));
  const churned = new Set((s.churned ?? []).map((x) => x.opportunityId));
  const rev = (s.revenue ?? []).filter((r) => ids.has(r.opportunityId));
  const sum = (xs: { amountCents: number }[]) =>
    xs.reduce((t, x) => t + x.amountCents, 0);
  const got = rev.filter((r) => r.kind === "received");
  const paying = new Set(got.map((r) => r.opportunityId));
  const active = [...paying].filter((id) => !churned.has(id));
  const mrr = sum(
    rev.filter(
      (r) =>
        r.kind === "contracted" &&
        r.billing === "subscription" &&
        active.includes(r.opportunityId),
    ),
  );
  const cost = (k: Expense["kind"]) =>
    sum((s.expenses ?? []).filter((e) => e.productKey === productKey && e.kind === k));
  const development = cost("development");
  const operating = cost("operating");
  const acquisition = cost("acquisition");
  const collected = sum(got);
  return {
    productKey,
    qualifiedProspects: opps.filter(
      (o) => !["discovered", "researching", "closed_lost"].includes(o.stage),
    ).length,
    activeCustomers: active.length,
    churnedCustomers: [...paying].filter((id) => churned.has(id)).length,
    projectedCents: opps.reduce(
      (t, o) => t + (o.stage === "closed_lost" ? 0 : (o.valueCents ?? 0)),
      0,
    ),
    contractedCents: sum(rev.filter((r) => r.kind === "contracted")),
    invoicedCents: sum(rev.filter((r) => r.kind === "invoiced")),
    collectedCents: collected,
    setupCollectedCents: sum(got.filter((r) => r.billing === "setup")),
    subscriptionCollectedCents: sum(got.filter((r) => r.billing === "subscription")),
    oneTimeCollectedCents: sum(got.filter((r) => r.billing === "one_time")),
    mrrCents: mrr,
    arrCents: mrr * 12,
    developmentCostCents: development,
    operatingCostCents: operating,
    acquisitionCostCents: acquisition,
    grossMarginCents: collected - operating,
    profitCents: collected - operating - development - acquisition,
  };
}
