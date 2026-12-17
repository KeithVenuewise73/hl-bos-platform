import { checkDraft, composeIntro, renderForSending } from "./draft.ts";
import type { Ctx } from "./import.ts";
import type { AgencyState, Draft } from "./types.ts";

const DAY = 86_400_000;
export const DIVISION_HSCS = "hscs_consulting";

const must = <T>(v: T | undefined, msg: string): T => {
  if (v === undefined) throw new Error(msg);
  return v;
};

const log = (s: AgencyState, c: Ctx, type: string, refId: string, detail?: string) =>
  s.events.push({
    at: c.now().toISOString(),
    actor: c.actor,
    type,
    refId,
    ...(detail ? { detail } : {}),
  });

/** One division holds a company at a time. */
export function claimCompany(
  s: AgencyState,
  companyId: string,
  division: string,
  c: Ctx,
): void {
  const co = must(
    s.companies.find((x) => x.id === companyId),
    "That company does not exist.",
  );
  if (co.disqualified) throw new Error("This company is marked not a fit.");
  if (co.claimedBy && co.claimedBy !== division)
    throw new Error(`Another division (${co.claimedBy}) already holds this company.`);
  co.claimedBy = division;
  log(s, c, "claimed", companyId, division);
}

export function disqualify(
  s: AgencyState,
  companyId: string,
  reason: string,
  c: Ctx,
): void {
  const co = must(
    s.companies.find((x) => x.id === companyId),
    "That company does not exist.",
  );
  if (!reason.trim()) throw new Error("Say why this company is not a fit.");
  co.disqualified = reason.trim().slice(0, 300);
  log(s, c, "disqualified", companyId, co.disqualified);
}

/** Put an address on the suppression list (and keep it there). */
export function recordUnsubscribe(
  s: AgencyState,
  email: string,
  reason: string,
  c: Ctx,
): void {
  const e = email.trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e))
    throw new Error("That is not an email address.");
  if (!s.suppressions.some((x) => x.email === e))
    s.suppressions.push({
      email: e,
      reason: reason.slice(0, 200) || "unsubscribe",
      at: c.now().toISOString(),
    });
  // Anything waiting for this person is rejected by the system, not approved.
  for (const d of s.drafts) {
    const ct = s.contacts.find((x) => x.id === d.contactId);
    if (ct?.email === e && (d.status === "draft" || d.status === "approved")) {
      d.status = "rejected";
      d.rejectReason = "Contact unsubscribed";
      d.decidedBy = "system";
      d.decidedAt = c.now().toISOString();
    }
  }
  log(s, c, "unsubscribed", e);
}

/** Create a draft with the same guards as agency.create_draft. Returns the draft id. */
export function createDraft(
  s: AgencyState,
  a: { companyId: string; contactId: string; subject?: string; body?: string },
  c: Ctx,
): string {
  const co = must(
    s.companies.find((x) => x.id === a.companyId),
    "That company does not exist.",
  );
  const ct = s.contacts.find(
    (x) => x.id === a.contactId && x.companyId === a.companyId,
  );
  if (!ct?.email)
    throw new Error(
      "That contact does not belong to this company or has no email address.",
    );
  if (s.suppressions.some((x) => x.email === ct.email))
    throw new Error("This contact is on the suppression list.");
  if (co.disqualified) throw new Error("This company is marked not a fit.");
  if (co.claimedBy !== DIVISION_HSCS)
    throw new Error("Claim this company for HSCS consulting first.");
  const now = c.now().getTime();
  if (
    s.drafts.some(
      (d) =>
        d.contactId === ct.id &&
        d.status !== "rejected" &&
        now - Date.parse(d.createdAt) < 30 * DAY,
    )
  )
    throw new Error("This contact already has a message in the last 30 days.");
  const st = s.settings ?? {};
  const composed =
    a.subject && a.body
      ? { subject: a.subject, body: a.body, template: "hand-edited" }
      : composeIntro({
          company: co,
          contact: ct,
          senderName: st.senderName ?? "Keith Herman",
          senderTitle: st.senderTitle ?? "founder of Herman Supply Chain Solutions",
        });
  const chk = checkDraft(composed.subject, composed.body, co);
  if (!chk.ok) throw new Error(chk.problems.join(" "));
  const d: Draft = {
    id: c.newId(),
    companyId: co.id,
    contactId: ct.id,
    division: DIVISION_HSCS,
    subject: composed.subject,
    body: composed.body,
    template: composed.template,
    status: "draft",
    createdAt: c.now().toISOString(),
  };
  s.drafts.push(d);
  log(s, c, "draft_created", d.id, composed.template);
  return d.id;
}

/** Only a named person can approve; the system may only reject. */
export function decideDraft(
  s: AgencyState,
  draftId: string,
  approve: boolean,
  c: Ctx,
  reason?: string,
): void {
  const d = must(
    s.drafts.find((x) => x.id === draftId),
    "That draft does not exist.",
  );
  if (d.status !== "draft") throw new Error(`This draft is already ${d.status}.`);
  const ct = s.contacts.find((x) => x.id === d.contactId);
  if (approve) {
    if (!c.actor || c.actor === "system")
      throw new Error("A named person must approve.");
    if (ct?.email && s.suppressions.some((x) => x.email === ct.email))
      throw new Error("This contact is on the suppression list.");
    const co = must(
      s.companies.find((x) => x.id === d.companyId),
      "That company does not exist.",
    );
    const chk = checkDraft(d.subject, d.body, co);
    if (!chk.ok) throw new Error(chk.problems.join(" "));
    d.status = "approved";
  } else {
    d.status = "rejected";
    d.rejectReason = (reason ?? "").slice(0, 300) || "Rejected";
  }
  d.decidedBy = c.actor;
  d.decidedAt = c.now().toISOString();
  log(s, c, approve ? "draft_approved" : "draft_rejected", d.id);
}

/**
 * The text Keith copies into his own mailbox. The system sends nothing; this only prepares an approved draft.
 * Refuses unless approved, unsuppressed, and a postal address is on file.
 */
export function prepareForSending(
  s: AgencyState,
  draftId: string,
): { to: string; subject: string; body: string } {
  const d = must(
    s.drafts.find((x) => x.id === draftId),
    "That draft does not exist.",
  );
  if (d.status !== "approved")
    throw new Error("Only an approved message can be prepared for sending.");
  const ct = must(
    s.contacts.find((x) => x.id === d.contactId),
    "Contact missing.",
  );
  if (!ct.email || s.suppressions.some((x) => x.email === ct.email))
    throw new Error("This contact is on the suppression list.");
  return {
    to: ct.email,
    subject: d.subject,
    body: renderForSending(d.body, s.settings ?? {}),
  };
}

/** Keith says he sent it. Records who, when and any note; schedules the follow-up. */
export function markSent(
  s: AgencyState,
  draftId: string,
  followUpInDays: number,
  c: Ctx,
  note = "",
): void {
  const d = must(
    s.drafts.find((x) => x.id === draftId),
    "That draft does not exist.",
  );
  if (d.status !== "approved")
    throw new Error("Only an approved message can be marked as sent.");
  d.status = "sent";
  d.sentAt = c.now().toISOString();
  d.sentNote = note.slice(0, 300);
  const due = new Date(c.now().getTime() + Math.max(1, followUpInDays) * DAY)
    .toISOString()
    .slice(0, 10);
  s.followUps.push({
    id: c.newId(),
    companyId: d.companyId,
    due,
    note: "Follow up on the introduction",
  });
  log(s, c, "marked_sent", d.id, "sent by hand");
}

export function logReply(
  s: AgencyState,
  companyId: string,
  summary: string,
  c: Ctx,
): void {
  must(
    s.companies.find((x) => x.id === companyId),
    "That company does not exist.",
  );
  log(s, c, "reply_logged", companyId, summary.slice(0, 500));
}

export function completeFollowUp(s: AgencyState, id: string, c: Ctx): void {
  const f = must(
    s.followUps.find((x) => x.id === id),
    "That follow-up does not exist.",
  );
  f.doneAt = c.now().toISOString();
  log(s, c, "follow_up_done", id);
}

export interface Action {
  priority: number;
  kind: "follow_up" | "approve_draft" | "send_approved" | "top_prospect";
  companyId: string;
  detail: string;
  due?: string;
}

/** What to do today. Only things that exist in the store; nothing is invented. */
export function dailyActions(s: AgencyState, today: string): Action[] {
  const out: Action[] = [];
  for (const f of s.followUps)
    if (!f.doneAt && f.due <= today)
      out.push({
        priority: 1,
        kind: "follow_up",
        companyId: f.companyId,
        detail: f.note,
        due: f.due,
      });
  for (const d of s.drafts) {
    if (d.status === "draft")
      out.push({
        priority: 2,
        kind: "approve_draft",
        companyId: d.companyId,
        detail: d.subject,
      });
    if (d.status === "approved")
      out.push({
        priority: 3,
        kind: "send_approved",
        companyId: d.companyId,
        detail: d.subject,
      });
  }
  const contacted = new Set(s.drafts.map((d) => d.companyId));
  s.scores
    .filter((x) => x.value !== null && !contacted.has(x.companyId))
    .sort((a, b) => (b.value ?? 0) - (a.value ?? 0))
    .slice(0, 10)
    .forEach((x) => {
      const co = s.companies.find((c) => c.id === x.companyId);
      if (co && !co.disqualified)
        out.push({
          priority: 4,
          kind: "top_prospect",
          companyId: co.id,
          detail: `Fit ${x.value}/100`,
        });
    });
  return out.sort(
    (a, b) => a.priority - b.priority || (a.due ?? "").localeCompare(b.due ?? ""),
  );
}

export interface Funnel {
  companies: number;
  scored: number;
  claimed: number;
  drafts: number;
  approved: number;
  sent: number;
  replies: number;
  suppressed: number;
}

export function funnel(s: AgencyState): Funnel {
  return {
    companies: s.companies.length,
    scored: s.scores.filter((x) => x.value !== null).length,
    claimed: s.companies.filter((c) => c.claimedBy).length,
    drafts: s.drafts.filter((d) => d.status === "draft").length,
    approved: s.drafts.filter((d) => d.status === "approved").length,
    sent: s.drafts.filter((d) => d.status === "sent").length,
    replies: s.events.filter((e) => e.type === "reply_logged").length,
    suppressed: s.suppressions.length,
  };
}
