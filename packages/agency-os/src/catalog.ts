import type { Ctx } from "./import.ts";
import { serviceById } from "./services.ts";
import type { AgencyState, BillingKind } from "./types.ts";

export interface PriceComponent {
  id: string;
  label: string;
  billing: BillingKind;
  /** Unset means the owner has not set it. Never zero. */
  amountCents?: number;
  /** A starting price, not a fixed one. */
  from?: boolean;
}

export interface Offer {
  id: string;
  serviceId: string;
  name: string;
  components: PriceComponent[];
  paymentTerms: string;
  /**
   * Set while a legal question must be settled before this offer can be approved. Approval is refused, in code, until
   * a person removes it in a reviewed change. It is the in-system form of "do not activate until counsel clears it".
   */
  legalHold?: string;
  /** Priced per engagement. There is no list price, so approval needs payment terms only. */
  customQuote?: boolean;
  /** "provisional" is the launch-list default. "approved" means the owner approved it in THIS environment. */
  status: "provisional" | "approved";
  approvedBy?: string;
  approvedAt?: string;
}

/**
 * The owner's launch list, with the initial prices he set on 2026-12-18 for planning and internal configuration.
 * Every item is still provisional: scopes, payment terms, exclusions and delivery commitments are drafted for his
 * approval (docs/agency-os/offer-scopes-draft.md) and nothing is advertisable until he approves each one.
 */
export const LAUNCH_OFFERS: Offer[] = [
  {
    id: "hscs_assessment",
    serviceId: "hscs_assessment",
    name: "HSCS operations assessment",
    components: [
      { id: "fee", label: "Assessment fee", billing: "one_time", amountCents: 49_500 },
    ],
    paymentTerms: "Payable in full before the assessment starts.",
    status: "provisional",
  },
  {
    id: "website_standard",
    serviceId: "website_hosting",
    name: "Website development (up to 5 pages, 2 revision rounds) with basic managed hosting",
    components: [
      { id: "setup", label: "Website build", billing: "one_time", amountCents: 99_500 },
      {
        id: "hosting",
        label: "Basic managed hosting",
        billing: "subscription",
        amountCents: 4_900,
      },
    ],
    paymentTerms: "",
    status: "provisional",
  },
  {
    id: "managed_presence",
    serviceId: "website_hosting",
    name: "Managed digital presence",
    components: [
      {
        id: "monthly",
        label: "Managed digital presence",
        billing: "subscription",
        amountCents: 19_900,
      },
    ],
    paymentTerms: "",
    status: "provisional",
  },
  {
    id: "driver_placement",
    serviceId: "driver_recruitment",
    name: "Driver recruitment (employer-paid; no fee to drivers)",
    components: [
      {
        id: "m1",
        label: "Search activation",
        billing: "placement_fee",
        amountCents: 50_000,
      },
      {
        id: "m2",
        label: "Driver starts employment",
        billing: "placement_fee",
        amountCents: 100_000,
      },
      {
        id: "m3",
        label: "Verified 30-day retention",
        billing: "placement_fee",
        amountCents: 50_000,
      },
    ],
    // $2,000 total. Replacement and refund terms are drafted for approval in docs/agency-os/offer-scopes-draft.md.
    paymentTerms: "",
    legalHold:
      "New York employment-agency licensing has not been resolved for this model (legal checklist items 9 and 13). Do not activate recruitment until counsel clears it.",
    status: "provisional",
  },
  {
    id: "hscs_project",
    serviceId: "transportation_consulting",
    name: "Consulting (project)",
    components: [],
    customQuote: true,
    paymentTerms: "",
    status: "provisional",
  },
  {
    id: "fractional_ops",
    serviceId: "transportation_consulting",
    name: "Consulting (fractional operations)",
    components: [],
    customQuote: true,
    paymentTerms: "",
    status: "provisional",
  },
  {
    id: "ai_automation",
    serviceId: "digital_automation",
    name: "Custom AI solutions",
    components: [],
    customQuote: true,
    paymentTerms: "",
    status: "provisional",
  },
  {
    id: "venuewise_hockey_iq",
    serviceId: "venuewise_hockey_iq",
    name: "Venuewise Hockey IQ",
    components: [],
    customQuote: true,
    paymentTerms: "",
    status: "provisional",
  },
  {
    id: "venuewise_facilityhuddle",
    serviceId: "venuewise_facilityhuddle",
    name: "Venuewise FacilityHuddle",
    components: [],
    customQuote: true,
    paymentTerms: "",
    status: "provisional",
  },
];

/** The offers as they stand: launch defaults with any owner edits applied. */
export function offers(s: AgencyState): Offer[] {
  return [...LAUNCH_OFFERS, ...(s.productOffers ?? [])].map(
    (o) => s.catalog?.[o.id] ?? o,
  );
}

export function priceApproved(s: AgencyState, serviceId: string): boolean {
  return offers(s).some((o) => o.serviceId === serviceId && o.status === "approved");
}

const log = (s: AgencyState, c: Ctx, type: string, refId: string, detail?: string) =>
  s.events.push({
    at: c.now().toISOString(),
    actor: c.actor,
    type,
    refId,
    ...(detail ? { detail } : {}),
  });

/**
 * Edit an offer's amounts and payment terms. Any edit puts it back to provisional: an approval covers exactly what
 * was approved. Blank amounts stay unknown.
 */
export function editOffer(
  s: AgencyState,
  id: string,
  patch: {
    components: { id: string; amountCents?: number; from?: boolean }[];
    paymentTerms: string;
  },
  c: Ctx,
): void {
  const base = offers(s).find((o) => o.id === id);
  if (!base) throw new Error("Unknown offer.");
  const terms = patch.paymentTerms.trim();
  if (terms.length > 500) throw new Error("Payment terms are 500 characters at most.");
  const comps = base.components.map((k) => {
    const p = patch.components.find((x) => x.id === k.id);
    if (!p) return k;
    if (
      p.amountCents !== undefined &&
      (!Number.isInteger(p.amountCents) ||
        p.amountCents < 1 ||
        p.amountCents > 100_000_000)
    )
      throw new Error(`${k.label}: price must be a whole number of cents above zero.`);
    const { amountCents: _a, from: _f, ...rest } = k;
    return {
      ...rest,
      ...(p.amountCents !== undefined ? { amountCents: p.amountCents } : {}),
      ...((p.from ?? k.from) ? { from: true } : {}),
    };
  });
  const { approvedBy: _b, approvedAt: _t, ...rest } = base;
  (s.catalog ??= {})[id] = {
    ...rest,
    components: comps,
    paymentTerms: terms,
    status: "provisional",
  };
  log(s, c, "offer_edited", id);
}

/** The owner approves an offer for use in proposals in this environment. It does not activate anything in production. */
export function approveOffer(s: AgencyState, id: string, by: string, c: Ctx): void {
  const o = offers(s).find((x) => x.id === id);
  if (!o) throw new Error("Unknown offer.");
  if (!serviceById(o.serviceId))
    throw new Error("The offer's service is not in the catalog.");
  if (o.legalHold) throw new Error(`This offer is on legal hold: ${o.legalHold}`);
  const missing = o.customQuote
    ? []
    : o.components.filter((k) => k.amountCents === undefined);
  if (missing.length)
    throw new Error(`Set a price for: ${missing.map((m) => m.label).join(", ")}.`);
  if (!o.paymentTerms.trim())
    throw new Error("Write the payment terms before approving.");
  (s.catalog ??= {})[id] = {
    ...o,
    status: "approved",
    approvedBy: by,
    approvedAt: c.now().toISOString(),
  };
  log(s, c, "offer_approved", id, by);
}

export function revokeOffer(s: AgencyState, id: string, c: Ctx): void {
  const o = offers(s).find((x) => x.id === id);
  if (!o) throw new Error("Unknown offer.");
  const { approvedBy: _b, approvedAt: _t, ...rest } = o;
  (s.catalog ??= {})[id] = { ...rest, status: "provisional" };
  log(s, c, "offer_revoked", id);
}
