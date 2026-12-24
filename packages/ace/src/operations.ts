import { initiativePriority, reservedIn, safeguardedIn } from "./authority.ts";
import type { Initiative } from "./authority.ts";
import { audit, createTask, escalate, reassign, requireRunning } from "./engine.ts";
import type { NewTask } from "./engine.ts";
import { vendorOf } from "./roles.ts";
import { agent, SYSTEM } from "./types.ts";
import type { AceState, Ctx, RoleKey, Task, Vendor } from "./types.ts";

export const MAX_PROPOSALS_PER_DAY = 10;
const HOUR = 60 * 60 * 1000;
export const STALE_HOURS = 24;
export const CONSULT_HOURS = 12;

export interface Proposal {
  title: string;
  brief: string;
  ownerRole: RoleKey;
  /** What doing it involves. Delegated actions start at once; anything else waits for Keith. */
  actions: string[];
  recommendation?: string;
  evidence?: string[];
  /** Which revenue initiative this serves; it sets the order work is picked up in. */
  initiative?: Initiative;
  /** The AI believed it needed Keith. Recorded when the policy says it did not. */
  askCeo?: boolean;
}

export function proposeWork(s: AceState, vendor: Vendor, p: Proposal, c: Ctx): Task {
  requireRunning(s);
  const me = s.roles.find((r) => r.vendor === vendor)?.role;
  if (!me) throw new Error("No role is assigned to you.");
  if (!p.actions.length) throw new Error("Say what the work involves.");
  const day = c.now().toISOString().slice(0, 10);
  const made = s.audit.filter(
    (a) => a.action === "proposal.made" && a.detail === vendor && a.at.startsWith(day),
  ).length;
  if (made >= MAX_PROPOSALS_PER_DAY)
    throw new Error("The daily limit for proposed work is reached.");
  const needs = reservedIn(p.actions);
  if (needs.length && (!p.recommendation?.trim() || !p.evidence?.length))
    throw new Error("A decision for Keith needs a recommendation and evidence.");
  const safeguards = safeguardedIn(p.actions);
  const reviewer = s.roles.find((r) => r.vendor !== vendorOf(s, p.ownerRole));
  const t = createTask(
    s,
    agent(me),
    {
      key: `proposal:${vendor}:${p.title}`,
      title: p.title,
      brief: p.brief,
      division: "Proposed by an AI",
      ownerRole: p.ownerRole,
      needs,
      safeguards,
      ...(p.initiative
        ? { initiative: p.initiative, priority: initiativePriority(p.initiative) }
        : {}),
      ...(reviewer ? { reviewerRole: reviewer.role } : {}),
      ...(p.recommendation ? { recommendation: p.recommendation } : {}),
      ...(p.evidence ? { evidence: p.evidence } : {}),
    } satisfies NewTask,
    c,
  );
  audit(s, c, agent(me), "proposal.made", t.id, vendor);
  if (!needs.length)
    audit(
      s,
      c,
      SYSTEM,
      p.askCeo ? "authority.unnecessary_request" : "authority.delegated",
      t.id,
      p.actions.join(", "),
    );
  return t;
}

/**
 * Keep work moving with nobody watching: hand stalled work to the other provider once, and turn an unanswered
 * consultation into a queued decision. Neither ever approves anything.
 */
export function sweep(s: AceState, c: Ctx): void {
  if (s.stop.active) return;
  const age = (at: string) => (c.now().getTime() - Date.parse(at)) / HOUR;
  for (const t of s.tasks) {
    if (
      (t.status === "assigned" || t.status === "in_progress") &&
      !t.reassigned &&
      t.reviewerRole &&
      age(t.updatedAt) >= STALE_HOURS
    )
      reassign(s, t, `No result in ${STALE_HOURS} hours.`, c);
    else if (
      t.status === "blocked" &&
      t.consult &&
      !t.consult.answeredAt &&
      !t.consult.escalated &&
      age(t.consult.at) >= CONSULT_HOURS
    ) {
      t.consult.escalated = true;
      escalate(s, t, `The other AI did not answer: ${t.consult.question}`, c);
    }
  }
}
