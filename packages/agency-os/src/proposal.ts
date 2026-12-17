import type { Ctx } from "./import.ts";
import { dollars, moveStage, recordRevenue } from "./pipeline.ts";
import { priceApproved } from "./catalog.ts";
import { advertisable, serviceById } from "./services.ts";
import type { AgencyState, BillingKind, Proposal } from "./types.ts";

export interface ProposalLine {
  serviceId: string;
  description: string;
  amountCents: number;
  billing: BillingKind;
}

const BILLING_LABEL: Record<BillingKind, string> = {
  one_time: "one time",
  setup: "setup fee",
  subscription: "per month",
  retainer: "per month, retainer",
  commission: "commission",
  placement_fee: "per placement",
};

const log = (s: AgencyState, c: Ctx, type: string, refId: string, detail?: string) =>
  s.events.push({
    at: c.now().toISOString(),
    actor: c.actor,
    type,
    refId,
    ...(detail ? { detail } : {}),
  });

/**
 * Build a proposal document from the lines a person enters. Prices are typed by a person for this proposal; nothing is
 * pulled from a catalog price. If any line is for a service not yet cleared (provisional), the proposal is marked
 * provisional and cannot be approved until that service is cleared in settings. The terms are a placeholder: a
 * counsel-approved agreement template is still needed before a proposal is sent.
 */
export function buildProposal(
  s: AgencyState,
  a: {
    opportunityId: string;
    title: string;
    lines: ProposalLine[];
    preparedBy: string;
  },
  c: Ctx,
): string {
  const o = s.opportunities?.find((x) => x.id === a.opportunityId);
  if (!o) throw new Error("That opportunity does not exist.");
  const co = s.companies.find((x) => x.id === o.companyId);
  if (!co) throw new Error("That company does not exist.");
  if (!a.lines.length || a.lines.length > 20)
    throw new Error("A proposal needs between 1 and 20 lines.");
  for (const l of a.lines) {
    if (!serviceById(l.serviceId))
      throw new Error("Unknown service on a proposal line.");
    if (!Number.isInteger(l.amountCents) || l.amountCents <= 0)
      throw new Error("Each line needs a price in whole cents above zero.");
    if (!l.description.trim()) throw new Error("Each line needs a description.");
  }
  const provisional = a.lines.some(
    (l) => !advertisable(s, l.serviceId) && !priceApproved(s, l.serviceId),
  );
  const total = a.lines.reduce((x, l) => x + l.amountCents, 0);
  const body = [
    `# ${a.title.trim()}`,
    "",
    `Prepared for: ${co.legalName}`,
    `Prepared by: ${a.preparedBy}`,
    `Date: ${c.now().toISOString().slice(0, 10)}`,
    provisional
      ? "\n> DRAFT. Contains pricing that has not been approved for use. Not for sending."
      : "",
    "",
    "## Scope and fees",
    "",
    ...a.lines.map(
      (l) =>
        `- ${serviceById(l.serviceId)!.name}: ${l.description.trim()}. ${dollars(l.amountCents)} (${BILLING_LABEL[l.billing]}).`,
    ),
    "",
    `Total of the listed fees: ${dollars(total)} (recurring lines are monthly amounts).`,
    "",
    "## Terms",
    "",
    "Terms to be provided in the agreement. A counsel-approved agreement is required before work starts.",
  ]
    .filter((x) => x !== undefined)
    .join("\n");
  const p: Proposal = {
    id: c.newId(),
    opportunityId: o.id,
    title: a.title.trim().slice(0, 150),
    body,
    lines: a.lines.map((l) => ({ ...l })),
    provisionalPricing: provisional,
    totalCents: total,
    status: "draft",
    createdAt: c.now().toISOString(),
  };
  (s.proposals ??= []).push(p);
  log(s, c, "proposal_drafted", p.id);
  return p.id;
}

/** A named person approves. Refused while the proposal prices anything not yet cleared. */
export function approveProposal(s: AgencyState, id: string, c: Ctx): void {
  const p = s.proposals?.find((x) => x.id === id);
  if (!p) throw new Error("That proposal does not exist.");
  if (p.status !== "draft") throw new Error(`This proposal is already ${p.status}.`);
  if (!c.actor || c.actor === "system") throw new Error("A named person must approve.");
  if (p.provisionalPricing)
    throw new Error(
      "This proposal uses pricing that has not been approved for use. Clear those services in settings first.",
    );
  p.status = "approved";
  p.approvedBy = c.actor;
  log(s, c, "proposal_approved", id);
}

/** Keith says he sent it. The opportunity moves to "proposal submitted". */
export function markProposalSent(s: AgencyState, id: string, c: Ctx): void {
  const p = s.proposals?.find((x) => x.id === id);
  if (!p) throw new Error("That proposal does not exist.");
  if (p.status !== "approved")
    throw new Error("Only an approved proposal can be marked as sent.");
  moveStage(s, p.opportunityId, "proposal_submitted", c);
  p.status = "sent";
  log(s, c, "proposal_sent", id, "sent by hand");
}

/** Accepted: each line becomes contracted revenue (once, by reference), and the opportunity closes as won. */
export function acceptProposal(
  s: AgencyState,
  id: string,
  platform: string,
  c: Ctx,
): void {
  const p = s.proposals?.find((x) => x.id === id);
  if (!p) throw new Error("That proposal does not exist.");
  if (p.status !== "sent") throw new Error("Only a sent proposal can be accepted.");
  const n = (s.revenue ?? []).filter((r) => r.ref.startsWith(`proposal:${id}:`)).length;
  if (n) throw new Error("This proposal's revenue has already been recorded.");
  p.lines.forEach((l, i) => {
    recordRevenue(
      s,
      {
        opportunityId: p.opportunityId,
        kind: "contracted",
        billing: l.billing,
        amountCents: l.amountCents,
        platform,
        ref: `proposal:${id}:${i + 1}`,
      },
      c,
    );
  });
  moveStage(s, p.opportunityId, "closed_won", c);
  p.status = "accepted";
  log(s, c, "proposal_accepted", id);
}

export function declineProposal(
  s: AgencyState,
  id: string,
  reason: string,
  c: Ctx,
): void {
  const p = s.proposals?.find((x) => x.id === id);
  if (!p) throw new Error("That proposal does not exist.");
  if (p.status !== "sent") throw new Error("Only a sent proposal can be declined.");
  moveStage(s, p.opportunityId, "closed_lost", c, reason);
  p.status = "declined";
  log(s, c, "proposal_declined", id, reason.slice(0, 200));
}
