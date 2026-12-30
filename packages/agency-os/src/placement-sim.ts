/**
 * TEST-ONLY model of referral and placement milestones. Synthetic tokens only ("TEST-..."), so no real candidate can be
 * recorded. Nothing is stored, invoiced or paid. The employer keeps the hiring, CDL verification, qualification file,
 * drug and alcohol testing and safety decisions; none of that data is held here.
 */

export type Trigger =
  "activation" | "start" | "retention_30" | "retention_60" | "retention_90";

export interface FeeSchedule {
  id: string;
  /** Every schedule here is a proposal. There is deliberately no "approved" value. */
  status: "proposed";
  items: { trigger: Trigger; amountCents: number }[];
}

export const SCHEDULES: FeeSchedule[] = [
  {
    id: "activation_start_30",
    status: "proposed",
    items: [
      { trigger: "activation", amountCents: 50_000 },
      { trigger: "start", amountCents: 100_000 },
      { trigger: "retention_30", amountCents: 50_000 },
    ],
  },
  {
    id: "start_30_90",
    status: "proposed",
    items: [
      { trigger: "start", amountCents: 50_000 },
      { trigger: "retention_30", amountCents: 100_000 },
      { trigger: "retention_90", amountCents: 50_000 },
    ],
  },
];

export const STEPS = [
  "consented",
  "screened",
  "interviewed",
  "offered",
  "started",
] as const;
export type Step = (typeof STEPS)[number];

export type InvoiceState = "due" | "paid" | "void" | "refunded";

export interface SimPlacement {
  carrierDot: string;
  candidateToken: string;
  schedule: FeeSchedule;
  steps: Partial<Record<Step, string>>;
  leftOn?: string;
  invoices: Partial<Record<Trigger, InvoiceState>>;
}

export interface SimOrder {
  carrierDot: string;
  bonaFide: boolean;
  approved: boolean;
  feeAgreementSigned: boolean;
}

const day = (d: string) => {
  const t = Date.parse(`${d}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || Number.isNaN(t))
    throw new Error("Dates must be YYYY-MM-DD.");
  return t / 86_400_000;
};

/** A referral needs consent and an approved, genuine job order. One per carrier and candidate. */
export function refer(
  book: SimPlacement[],
  order: SimOrder,
  candidateToken: string,
  schedule: FeeSchedule,
  consentedOn: string,
): SimPlacement {
  if (!/^TEST-[A-Za-z0-9_-]{4,58}$/.test(candidateToken))
    throw new Error('Test mode takes synthetic tokens only, starting with "TEST-".');
  if (!order.bonaFide || !order.approved || !order.feeAgreementSigned)
    throw new Error(
      "Needs an approved, genuine job order and a signed employer agreement.",
    );
  day(consentedOn);
  if (
    book.some(
      (p) => p.carrierDot === order.carrierDot && p.candidateToken === candidateToken,
    )
  )
    throw new Error("This candidate is already referred to this carrier.");
  const p: SimPlacement = {
    carrierDot: order.carrierDot,
    candidateToken,
    schedule: structuredClone(schedule),
    steps: { consented: consentedOn },
    invoices: {},
  };
  book.push(p);
  return p;
}

/** Steps happen once, in order, and never go back in time. */
export function advance(p: SimPlacement, step: Step, on: string): void {
  if (p.leftOn) throw new Error("This placement has ended.");
  const i = STEPS.indexOf(step);
  const prev = p.steps[STEPS[i - 1]!];
  if (p.steps[step]) throw new Error(`Already recorded: ${step}.`);
  if (!prev) throw new Error(`Record ${STEPS[i - 1]} first.`);
  if (day(on) < day(prev))
    throw new Error("A step cannot be dated before the one before it.");
  p.steps[step] = on;
}

export function endEmployment(p: SimPlacement, on: string): void {
  if (!p.steps.started) throw new Error("This driver has not started.");
  if (day(on) < day(p.steps.started))
    throw new Error("Cannot end before the start date.");
  p.leftOn = on;
}

export function reached(p: SimPlacement, trigger: Trigger, asOf: string): boolean {
  if (trigger === "activation") return Boolean(p.steps.consented);
  const start = p.steps.started;
  if (!start) return false;
  if (trigger === "start") return day(asOf) >= day(start);
  const due = day(start) + Number(trigger.split("_")[1]);
  // Retention is only met if the driver was still employed on the due date.
  return day(asOf) >= due && (!p.leftOn || day(p.leftOn) >= due);
}

/** Mark a simulated invoice due. One per placement and milestone. */
export function raiseInvoice(p: SimPlacement, trigger: Trigger, asOf: string): void {
  if (!p.schedule.items.some((x) => x.trigger === trigger))
    throw new Error("That milestone is not in this schedule.");
  if (!reached(p, trigger, asOf))
    throw new Error("That milestone has not been reached.");
  if (p.invoices[trigger]) throw new Error("This milestone has already been invoiced.");
  p.invoices[trigger] = "due";
}

export function settleInvoice(
  p: SimPlacement,
  trigger: Trigger,
  to: Exclude<InvoiceState, "due">,
): void {
  const now = p.invoices[trigger];
  const ok =
    (now === "due" && (to === "paid" || to === "void")) ||
    (now === "paid" && to === "refunded");
  if (!ok) throw new Error(`Cannot move an invoice from ${now ?? "none"} to ${to}.`);
  p.invoices[trigger] = to;
}

/** Each milestone's money sits in exactly one bucket, so nothing is counted twice. */
export interface SimRevenue {
  potentialCents: number;
  contractedCents: number;
  earnedCents: number;
  invoicedCents: number;
  receivedCents: number;
  refundedCents: number;
}

export function simRevenue(book: SimPlacement[], asOf: string): SimRevenue {
  const out: SimRevenue = {
    potentialCents: 0,
    contractedCents: 0,
    earnedCents: 0,
    invoicedCents: 0,
    receivedCents: 0,
    refundedCents: 0,
  };
  for (const p of book)
    for (const { trigger, amountCents } of p.schedule.items) {
      const inv = p.invoices[trigger];
      if (inv === "paid") out.receivedCents += amountCents;
      else if (inv === "due") out.invoicedCents += amountCents;
      else if (inv === "refunded") out.refundedCents += amountCents;
      else if (inv === "void") continue;
      else if (reached(p, trigger, asOf)) out.earnedCents += amountCents;
      else if (p.leftOn) continue;
      else if (p.steps.started) out.contractedCents += amountCents;
      else out.potentialCents += amountCents;
    }
  return out;
}
