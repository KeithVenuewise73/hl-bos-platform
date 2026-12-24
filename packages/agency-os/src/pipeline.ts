import type { Ctx } from "./import.ts";
import { priorityOf } from "./score.ts";
import {
  PIPELINES,
  STAGES,
  type AgencyState,
  type BillingKind,
  type Opportunity,
  type Pipeline,
  type RevenueEntry,
  type RevenueKind,
  type Stage,
} from "./types.ts";

/**
 * Initial planning probabilities, set by the owner on 2026-12-18. They are planning assumptions, NOT measured conversion
 * rates: there is no sales history yet. Stages the owner's list does not name take the nearest named stage's value.
 * Editable per environment through `setStageProbability`; a person can still set a probability on each opportunity.
 */
export const DEFAULT_STAGE_PROBABILITY: Record<Stage, number> = {
  discovered: 0.05,
  researching: 0.05, // not on the owner's list: same as Discovered
  qualified: 0.15,
  outreach_approved: 0.15, // not on the owner's list: nothing sent yet, same as Qualified
  contacted: 0.25,
  responded: 0.4, // owner's "Engaged"
  meeting_scheduled: 0.5, // owner's "Discovery meeting"
  proposal_submitted: 0.65,
  negotiation: 0.8,
  verbal_agreement: 0.9,
  closed_won: 1,
  closed_lost: 0,
  nurture: 0.05, // not on the owner's list: same as Discovered
};

/** The probabilities in force: defaults with the owner's edits applied. */
export const stageProbabilities = (s: AgencyState): Record<Stage, number> => ({
  ...DEFAULT_STAGE_PROBABILITY,
  ...(s.settings?.stageProbability ?? {}),
});

export function setStageProbability(s: AgencyState, stage: Stage, p: number): void {
  if (!STAGES.includes(stage)) throw new Error("Unknown stage.");
  if (stage === "closed_won" || stage === "closed_lost")
    throw new Error("A closed stage is always 100% or 0%.");
  if (!(p >= 0 && p <= 1)) throw new Error("Probability must be between 0 and 1.");
  ((s.settings ??= {}).stageProbability ??= {})[stage] = p;
}

export const STAGE_LABEL: Record<Stage, string> = {
  discovered: "Discovered",
  researching: "Researching",
  qualified: "Qualified",
  outreach_approved: "Outreach approved",
  contacted: "Contacted",
  responded: "Responded",
  meeting_scheduled: "Meeting scheduled",
  proposal_submitted: "Proposal submitted",
  negotiation: "Negotiation",
  verbal_agreement: "Verbal agreement",
  closed_won: "Closed won",
  closed_lost: "Closed lost",
  nurture: "Nurture",
};

const isClosed = (s: Stage) => s === "closed_won" || s === "closed_lost";
const log = (s: AgencyState, c: Ctx, type: string, refId: string, detail?: string) =>
  s.events.push({
    at: c.now().toISOString(),
    actor: c.actor,
    type,
    refId,
    ...(detail ? { detail } : {}),
  });

export function createOpportunity(
  s: AgencyState,
  a: { companyId: string; pipeline: string; service?: string; valueCents?: number },
  c: Ctx,
): string {
  if (!(PIPELINES as string[]).includes(a.pipeline))
    throw new Error(
      "Personal 1099 and other professional work belongs in the Professional Revenue Center, not here.",
    );
  const co = s.companies.find((x) => x.id === a.companyId);
  if (!co) throw new Error("That company does not exist.");
  if (co.disqualified) throw new Error("This company is marked not a fit.");
  if (
    a.valueCents !== undefined &&
    (!Number.isInteger(a.valueCents) || a.valueCents < 0)
  )
    throw new Error("Value must be a whole number of cents.");
  s.opportunities ??= [];
  if (
    s.opportunities.some(
      (o) =>
        o.companyId === a.companyId &&
        o.pipeline === a.pipeline &&
        o.service === a.service &&
        !isClosed(o.stage),
    )
  )
    throw new Error(
      "This company already has an open opportunity for that pipeline and service.",
    );
  const at = c.now().toISOString();
  const o: Opportunity = {
    id: c.newId(),
    companyId: a.companyId,
    pipeline: a.pipeline as Pipeline,
    stage: "discovered",
    createdAt: at,
    updatedAt: at,
    ...(a.service ? { service: a.service } : {}),
    ...(a.valueCents !== undefined ? { valueCents: a.valueCents } : {}),
  };
  s.opportunities.push(o);
  log(
    s,
    c,
    "opportunity_created",
    o.id,
    `${a.pipeline}${a.service ? ` / ${a.service}` : ""}`,
  );
  return o.id;
}

/** Move an opportunity. Gates stop a company jumping ahead of its evidence or its actual contact history. */
export function moveStage(
  s: AgencyState,
  id: string,
  to: Stage,
  c: Ctx,
  reason = "",
): void {
  if (!STAGES.includes(to)) throw new Error("Unknown stage.");
  const o = s.opportunities?.find((x) => x.id === id);
  if (!o) throw new Error("That opportunity does not exist.");
  if (o.stage === "closed_won") throw new Error("A won opportunity cannot be moved.");
  if (o.stage === "closed_lost" && to !== "nurture")
    throw new Error("A lost opportunity can only move to nurture.");
  const sc = s.scores.find((x) => x.companyId === o.companyId);
  const pr = sc ? priorityOf(sc) : "needs_research";
  if (to === "qualified" && (pr === "excluded" || !sc))
    throw new Error("Score this company before qualifying it.");
  if (to === "outreach_approved" && pr !== "high" && pr !== "medium")
    throw new Error(
      "This company has not been researched enough for outreach. Add evidence, or override the priority with a reason.",
    );
  if (
    to === "contacted" &&
    !s.drafts.some((d) => d.companyId === o.companyId && d.status === "sent")
  )
    throw new Error("Nothing has been sent to this company yet.");
  if (
    to === "closed_won" &&
    !s.revenue?.some((r) => r.opportunityId === id && r.kind === "contracted")
  )
    throw new Error("Record the contracted revenue before closing as won.");
  if (to === "closed_lost" && !reason.trim()) throw new Error("Say why it was lost.");
  const from = o.stage;
  o.stage = to;
  o.updatedAt = c.now().toISOString();
  if (isClosed(to) && reason.trim()) o.closedReason = reason.trim().slice(0, 300);
  log(s, c, "stage_changed", id, `${from} -> ${to}`);
}

export function setValue(
  s: AgencyState,
  id: string,
  valueCents: number | undefined,
  probability: number | undefined,
  c: Ctx,
): void {
  const i = s.opportunities?.findIndex((x) => x.id === id) ?? -1;
  const o = s.opportunities?.[i];
  if (!o || !s.opportunities) throw new Error("That opportunity does not exist.");
  if (valueCents !== undefined && o.valueBasis === "lines")
    throw new Error(
      "This opportunity's value comes from its lines. Edit the lines instead of typing a number over them.",
    );
  if (valueCents !== undefined && (!Number.isInteger(valueCents) || valueCents < 0))
    throw new Error("Value must be a whole number of cents.");
  if (probability !== undefined && !(probability >= 0 && probability <= 1))
    throw new Error("Probability must be between 0 and 1.");
  const { valueCents: _v, probability: _p, ...rest } = o;
  s.opportunities[i] = {
    ...rest,
    ...(valueCents !== undefined ? { valueCents, valueBasis: "manual" as const } : {}),
    ...(probability !== undefined ? { probability } : {}),
    updatedAt: c.now().toISOString(),
  };
  log(s, c, "opportunity_valued", id);
}

const PLATFORMS = ["agency_os", "driver_recruitment"];

/**
 * Record revenue at one of three stages: contracted (signed), earned (work or placement milestone delivered), received
 * (cash in). A reference can be recognised once per stage across every platform, so the same invoice or placement can
 * never be counted twice by Agency OS and the recruitment platform. For subscriptions and retainers the amount is the
 * monthly amount.
 */
export function recordRevenue(
  s: AgencyState,
  a: {
    opportunityId: string;
    kind: RevenueKind;
    billing: BillingKind;
    amountCents: number;
    platform: string;
    ref: string;
  },
  c: Ctx,
): string {
  const o = s.opportunities?.find((x) => x.id === a.opportunityId);
  if (!o) throw new Error("That opportunity does not exist.");
  if (!Number.isInteger(a.amountCents) || a.amountCents <= 0)
    throw new Error("Amount must be a positive whole number of cents.");
  if (!PLATFORMS.includes(a.platform))
    throw new Error(
      "Unknown platform. Revenue may be recognised by Agency OS or the recruitment platform only.",
    );
  const ref = a.ref.trim();
  if (!ref || ref.length > 80 || !/^[A-Za-z0-9 _./:#-]+$/.test(ref))
    throw new Error("A short invoice, payment or placement reference is required.");
  s.revenue ??= [];
  const dup = s.revenue.find(
    (r) => r.kind === a.kind && r.ref.toLowerCase() === ref.toLowerCase(),
  );
  if (dup)
    throw new Error(
      `This reference has already been recognised as ${a.kind}, so it cannot be counted again.`,
    );
  const e: RevenueEntry = {
    id: c.newId(),
    opportunityId: a.opportunityId,
    kind: a.kind,
    billing: a.billing,
    amountCents: a.amountCents,
    platform: a.platform,
    ref,
    at: c.now().toISOString(),
    recordedBy: c.actor,
  };
  s.revenue.push(e);
  log(s, c, "revenue_recorded", e.id, `${a.kind} ${a.billing} ${a.amountCents}`);
  return e.id;
}

export interface Forecast {
  /** Open opportunities with a value estimate. Opportunities without one are counted, never valued at zero. */
  potentialCents: number;
  weightedCents: number;
  unestimated: number;
  contractedCents: number;
  invoicedCents: number;
  earnedCents: number;
  receivedCents: number;
  /** Monthly recurring revenue from contracted subscriptions and retainers on won opportunities. */
  mrrCents: number;
  openOpportunities: number;
  /** Approved or sent proposals on open opportunities. A quotation is not an estimate and is never added to potential. */
  quotedCents: number;
  /** Probability-weighted estimate by expected close month (YYYY-MM). Opportunities with no date are "unscheduled". */
  byCloseMonth: Record<string, number>;
  byStage: Record<Stage, number>;
  byPipeline: Record<
    string,
    { open: number; potentialCents: number; weightedCents: number }
  >;
}

export function forecast(
  s: AgencyState,
  probs: Record<Stage, number> = stageProbabilities(s),
): Forecast {
  const f: Forecast = {
    potentialCents: 0,
    weightedCents: 0,
    unestimated: 0,
    contractedCents: 0,
    invoicedCents: 0,
    earnedCents: 0,
    receivedCents: 0,
    mrrCents: 0,
    openOpportunities: 0,
    quotedCents: 0,
    byCloseMonth: {},
    byStage: Object.fromEntries(STAGES.map((x) => [x, 0])) as Record<Stage, number>,
    byPipeline: {},
  };
  for (const o of s.opportunities ?? []) {
    f.byStage[o.stage]++;
    if (isClosed(o.stage)) continue;
    f.openOpportunities++;
    const p = (f.byPipeline[o.pipeline] ??= {
      open: 0,
      potentialCents: 0,
      weightedCents: 0,
    });
    p.open++;
    if (o.valueCents === undefined) {
      f.unestimated++;
      continue;
    }
    const w = Math.round(o.valueCents * (o.probability ?? probs[o.stage]));
    f.potentialCents += o.valueCents;
    f.weightedCents += w;
    const mk = o.expectedClose ? o.expectedClose.slice(0, 7) : "unscheduled";
    f.byCloseMonth[mk] = (f.byCloseMonth[mk] ?? 0) + w;
    p.potentialCents += o.valueCents;
    p.weightedCents += w;
  }
  const openIds = new Set(
    (s.opportunities ?? []).filter((o) => !isClosed(o.stage)).map((o) => o.id),
  );
  for (const pr of s.proposals ?? [])
    if (
      openIds.has(pr.opportunityId) &&
      (pr.status === "approved" || pr.status === "sent")
    )
      f.quotedCents += pr.totalCents;
  const won = new Set(
    (s.opportunities ?? []).filter((o) => o.stage === "closed_won").map((o) => o.id),
  );
  for (const r of s.revenue ?? []) {
    if (r.kind === "contracted") {
      f.contractedCents += r.amountCents;
      if (
        won.has(r.opportunityId) &&
        (r.billing === "subscription" || r.billing === "retainer")
      )
        f.mrrCents += r.amountCents;
    } else if (r.kind === "invoiced") f.invoicedCents += r.amountCents;
    else if (r.kind === "earned") f.earnedCents += r.amountCents;
    else f.receivedCents += r.amountCents;
  }
  return f;
}

export const dollars = (cents: number) =>
  `$${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
