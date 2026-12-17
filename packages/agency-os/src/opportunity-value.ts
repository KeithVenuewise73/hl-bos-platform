import type { Ctx } from "./import.ts";
import { serviceById } from "./services.ts";
import type { AgencyState, Opportunity, OpportunityLine } from "./types.ts";

const MAX_QTY = 10_000;
const MAX_MONTHS = 36;
const MAX_CENTS = 100_000_000_00; // $100M, a sanity limit

export interface LineInput {
  serviceId: string;
  quantity: number;
  oneTimeCents?: number;
  recurringMonthlyCents?: number;
  recurringMonths?: number;
  placementCents?: number;
  commissionCents?: number;
  assumptions: string[];
  evidence?: string[];
}

export interface OpportunityValue {
  /** Estimated total over the stated term, from the known components only. Undefined when nothing is known. */
  estimatedCents?: number;
  oneTimeCents: number;
  recurringCents: number;
  placementCents: number;
  commissionCents: number;
  /** Monthly recurring revenue the estimate assumes, per month. Never added to one-time. */
  monthlyRecurringCents: number;
  /** Lines with no money component set: unknown, left out, never zero. */
  unknownLines: number;
}

const money = (v: number | undefined, what: string) => {
  if (v === undefined) return;
  if (!Number.isInteger(v) || v < 0 || v > MAX_CENTS)
    throw new Error(`${what} must be a whole number of cents, zero or more.`);
};

export function validateLine(l: LineInput): void {
  if (!serviceById(l.serviceId))
    throw new Error("That product or service is not in the catalog.");
  if (!Number.isInteger(l.quantity) || l.quantity < 1 || l.quantity > MAX_QTY)
    throw new Error(`Quantity must be a whole number from 1 to ${MAX_QTY}.`);
  money(l.oneTimeCents, "One-time revenue");
  money(l.recurringMonthlyCents, "Monthly recurring revenue");
  money(l.placementCents, "Placement fee");
  money(l.commissionCents, "Commission");
  if (
    l.recurringMonths !== undefined &&
    (!Number.isInteger(l.recurringMonths) ||
      l.recurringMonths < 1 ||
      l.recurringMonths > MAX_MONTHS)
  )
    throw new Error(`Recurring months must be 1 to ${MAX_MONTHS}.`);
  if (l.placementCents !== undefined && l.commissionCents !== undefined)
    throw new Error(
      "A line is paid by a placement fee or by a commission, not both. Use two lines only if they are two different services.",
    );
  if (l.recurringMonths !== undefined && l.recurringMonthlyCents === undefined)
    throw new Error("Recurring months were given without a monthly amount.");
  const a = l.assumptions.map((x) => x.trim()).filter(Boolean);
  if (!a.length) throw new Error("State at least one assumption behind the estimate.");
  if (a.some((x) => x.length > 300))
    throw new Error("Assumptions are 300 characters at most.");
}

/** Value from lines. Each component is counted once; recurring is monthly x months, never added to one-time again. */
export function valueOf(lines: OpportunityLine[] | undefined): OpportunityValue {
  const v: OpportunityValue = {
    oneTimeCents: 0,
    recurringCents: 0,
    placementCents: 0,
    commissionCents: 0,
    monthlyRecurringCents: 0,
    unknownLines: 0,
  };
  let known = false;
  for (const l of lines ?? []) {
    const has =
      l.oneTimeCents !== undefined ||
      l.recurringMonthlyCents !== undefined ||
      l.placementCents !== undefined ||
      l.commissionCents !== undefined;
    if (!has) {
      v.unknownLines++;
      continue;
    }
    known = true;
    v.oneTimeCents += (l.oneTimeCents ?? 0) * l.quantity;
    v.recurringCents +=
      (l.recurringMonthlyCents ?? 0) * l.quantity * (l.recurringMonths ?? 12);
    v.monthlyRecurringCents += (l.recurringMonthlyCents ?? 0) * l.quantity;
    v.placementCents += (l.placementCents ?? 0) * l.quantity;
    v.commissionCents += l.commissionCents ?? 0;
  }
  if (known)
    v.estimatedCents =
      v.oneTimeCents + v.recurringCents + v.placementCents + v.commissionCents;
  return v;
}

/**
 * Replace an opportunity's structured estimate. Sets valueCents from the lines (so every report reads one number),
 * the probability and the expected close date. Nothing here is a quotation or a contract.
 */
export function setOpportunityLines(
  s: AgencyState,
  id: string,
  lines: LineInput[],
  extra: { probability?: number; expectedClose?: string },
  c: Ctx,
): OpportunityValue {
  const o: Opportunity | undefined = s.opportunities?.find((x) => x.id === id);
  if (!o) throw new Error("That opportunity does not exist.");
  if (o.stage === "closed_won" || o.stage === "closed_lost")
    throw new Error("A closed opportunity's estimate cannot be changed.");
  if (lines.length > 20) throw new Error("At most 20 lines per opportunity.");
  lines.forEach(validateLine);
  if (
    extra.probability !== undefined &&
    !(extra.probability >= 0 && extra.probability <= 1)
  )
    throw new Error("Probability must be between 0 and 1.");
  if (extra.expectedClose !== undefined) {
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(extra.expectedClose) ||
      Number.isNaN(Date.parse(extra.expectedClose))
    )
      throw new Error("Expected close must be a date like 2027-03-31.");
    if (extra.expectedClose < c.now().toISOString().slice(0, 10))
      throw new Error("Expected close is in the past.");
  }
  const seen = new Set<string>();
  const built: OpportunityLine[] = lines.map((l) => {
    const key = `${l.serviceId}|${l.oneTimeCents}|${l.recurringMonthlyCents}|${l.placementCents}|${l.commissionCents}`;
    if (seen.has(key))
      throw new Error(
        "Two identical lines would count the same revenue twice. Raise the quantity instead.",
      );
    seen.add(key);
    return {
      id: c.newId(),
      serviceId: l.serviceId,
      quantity: l.quantity,
      ...(l.oneTimeCents !== undefined ? { oneTimeCents: l.oneTimeCents } : {}),
      ...(l.recurringMonthlyCents !== undefined
        ? { recurringMonthlyCents: l.recurringMonthlyCents }
        : {}),
      ...(l.recurringMonths !== undefined
        ? { recurringMonths: l.recurringMonths }
        : {}),
      ...(l.placementCents !== undefined ? { placementCents: l.placementCents } : {}),
      ...(l.commissionCents !== undefined
        ? { commissionCents: l.commissionCents }
        : {}),
      assumptions: l.assumptions.map((x) => x.trim()).filter(Boolean),
      evidence: (l.evidence ?? []).map((x) => x.trim()).filter(Boolean),
    };
  });
  const val = valueOf(built);
  o.lines = built;
  o.valueBasis = "lines";
  if (val.estimatedCents !== undefined) o.valueCents = val.estimatedCents;
  else delete o.valueCents;
  if (extra.probability !== undefined) o.probability = extra.probability;
  if (extra.expectedClose !== undefined) o.expectedClose = extra.expectedClose;
  o.updatedAt = c.now().toISOString();
  s.events.push({
    at: c.now().toISOString(),
    actor: c.actor,
    type: "opportunity_estimate_set",
    refId: id,
    detail: `${built.length} line(s), ${val.unknownLines} unknown`,
  });
  return val;
}
