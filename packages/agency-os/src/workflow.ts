import {
  allowedServices,
  blockedServiceNames,
  checkDraft,
  composeOutreach,
  renderForSending,
  type OutreachKind,
} from "./draft.ts";
import { priorityOf } from "./score.ts";
import type { Ctx } from "./import.ts";
import { emailOutreachReadiness } from "./compliance.ts";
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
  for (const ct of s.contacts)
    if (ct.email === e) cancelFollowUps(s, ct.companyId, "unsubscribed", c);
  log(s, c, "unsubscribed", e);
}

const FOLLOW_UP_KINDS: OutreachKind[] = [
  "follow_up",
  "meeting_request",
  "proposal_follow_up",
];
export const DEFAULT_FOLLOW_UP_DAYS = [3, 7, 14];
export const DEFAULT_DAILY_SEND_LIMIT = 10;
const MAX_FOLLOW_UPS = 3;

/**
 * Create a draft with the same guards as agency.create_draft, plus: no unverified claim, no price, no service that is
 * not cleared, and follow-ups only after a real send with no reply and no unsubscribe. A message written elsewhere
 * (the AI writer) is passed in with its subject, body, template and writer; it faces the same checks.
 */
export function createDraft(
  s: AgencyState,
  a: {
    companyId: string;
    contactId: string;
    kind?: OutreachKind;
    subject?: string;
    body?: string;
    template?: string;
    writer?: string;
  },
  c: Ctx,
): string {
  const kind: OutreachKind = a.kind ?? "initial_intro";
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
  const mine = s.drafts.filter((d) => d.contactId === ct.id);
  if (mine.some((d) => d.status === "draft" || d.status === "approved"))
    throw new Error("This contact already has a message waiting.");
  if (FOLLOW_UP_KINDS.includes(kind)) {
    const sent = mine.filter((d) => d.status === "sent");
    if (!sent.length)
      throw new Error(
        "Nothing has been sent to this contact yet, so there is nothing to follow up.",
      );
    const lastSent = Math.max(...sent.map((d) => Date.parse(d.sentAt ?? d.createdAt)));
    const replied = s.events.some(
      (e) =>
        e.type === "reply_logged" && e.refId === co.id && Date.parse(e.at) >= lastSent,
    );
    if (replied && kind === "follow_up")
      throw new Error(
        "They have replied since your last message. Reply to them rather than following up.",
      );
    if (
      sent.filter((d) => d.kind && FOLLOW_UP_KINDS.includes(d.kind as OutreachKind))
        .length >= MAX_FOLLOW_UPS
    )
      throw new Error(
        `That is already ${MAX_FOLLOW_UPS} follow-ups. Move this company to nurture instead.`,
      );
  } else if (
    mine.some(
      (d) =>
        d.status === "sent" && now - Date.parse(d.sentAt ?? d.createdAt) < 30 * DAY,
    )
  ) {
    throw new Error("This contact already has a message in the last 30 days.");
  }
  const st = s.settings ?? {};
  const composed =
    a.subject && a.body
      ? {
          subject: a.subject,
          body: a.body,
          template: a.template ?? "hand-edited",
          writer: a.writer ?? "person",
        }
      : {
          ...composeOutreach({
            company: co,
            contact: ct,
            kind,
            allowed: allowedServices(s),
            senderName: st.senderName ?? "Keith Herman",
            senderTitle: st.senderTitle ?? "founder of Herman Supply Chain Solutions",
          }),
          writer: "template",
        };
  const chk = checkDraft(composed.subject, composed.body, co, blockedServiceNames(s));
  if (!chk.ok) throw new Error(chk.problems.join(" "));
  const d: Draft = {
    id: c.newId(),
    companyId: co.id,
    contactId: ct.id,
    division: DIVISION_HSCS,
    subject: composed.subject,
    body: composed.body,
    template: composed.template,
    kind,
    writer: composed.writer,
    status: "draft",
    createdAt: c.now().toISOString(),
  };
  s.drafts.push(d);
  log(s, c, "draft_created", d.id, `${kind} by ${composed.writer}`);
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
    const chk = checkDraft(d.subject, d.body, co, blockedServiceNames(s));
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
/**
 * Real outreach is blocked until the legal reviewer has cleared every item that applies to emailing prospects
 * (settings.legalCleared). Drafting and approving stay open; this guards the step that produces text to send and the step
 * that records a send. Items for other work (for example employment-agency licensing) do not appear here.
 */
export function assertEmailOutreachCleared(s: AgencyState): void {
  const r = emailOutreachReadiness(s.settings?.legalCleared ?? []);
  if (!r.ready)
    throw new Error(
      `Outreach is blocked until a legal reviewer clears ${r.open.length} item(s) for emailing prospects: ${r.open
        .map((i) => `#${i.n} ${i.item}`)
        .join("; ")}. No reviewer has been appointed.`,
    );
}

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
  assertEmailOutreachCleared(s);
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

/** Keith says he sent it. Records who, when and any note; schedules the next follow-up step; enforces the daily limit. */
export function markSent(
  s: AgencyState,
  draftId: string,
  followUpInDays: number | undefined,
  c: Ctx,
  note = "",
): void {
  const d = must(
    s.drafts.find((x) => x.id === draftId),
    "That draft does not exist.",
  );
  if (d.status !== "approved")
    throw new Error("Only an approved message can be marked as sent.");
  assertEmailOutreachCleared(s);
  const ct = s.contacts.find((x) => x.id === d.contactId);
  if (ct?.email && s.suppressions.some((x) => x.email === ct.email))
    throw new Error("This contact is on the suppression list.");
  const today = c.now().toISOString().slice(0, 10);
  const limit = s.settings?.dailySendLimit ?? DEFAULT_DAILY_SEND_LIMIT;
  if (
    s.drafts.filter((x) => x.status === "sent" && x.sentAt?.slice(0, 10) === today)
      .length >= limit
  )
    throw new Error(
      `The daily sending limit of ${limit} is reached. Raise it in settings or send tomorrow.`,
    );
  d.status = "sent";
  d.sentAt = c.now().toISOString();
  d.sentNote = note.slice(0, 300);
  const steps = s.settings?.followUpDays ?? DEFAULT_FOLLOW_UP_DAYS;
  const n = s.drafts.filter(
    (x) => x.contactId === d.contactId && x.status === "sent",
  ).length;
  const days = followUpInDays ?? steps[n - 1];
  if (days !== undefined && n <= steps.length) {
    const due = new Date(c.now().getTime() + Math.max(1, days) * DAY)
      .toISOString()
      .slice(0, 10);
    s.followUps.push({
      id: c.newId(),
      companyId: d.companyId,
      due,
      note: `Follow-up ${n} of ${steps.length}: check for a reply, then follow up`,
    });
  }
  log(s, c, "marked_sent", d.id, "sent by hand");
}

/** Stop pending follow-ups for a company (they replied, unsubscribed, or the deal closed). */
export function cancelFollowUps(
  s: AgencyState,
  companyId: string,
  why: string,
  c: Ctx,
): void {
  for (const f of s.followUps)
    if (f.companyId === companyId && !f.doneAt) {
      f.doneAt = c.now().toISOString();
      f.note += ` (cancelled: ${why})`;
    }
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
  cancelFollowUps(s, companyId, "they replied", c);
  for (const o of s.opportunities ?? [])
    if (o.companyId === companyId && o.stage === "contacted") {
      o.stage = "responded";
      o.updatedAt = c.now().toISOString();
      log(s, c, "stage_changed", o.id, "contacted -> responded");
    }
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
  kind: "follow_up" | "approve_draft" | "send_approved" | "top_prospect" | "research";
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
  const live = s.scores.filter(
    (x) =>
      !contacted.has(x.companyId) &&
      !s.companies.find((c) => c.id === x.companyId)?.disqualified,
  );
  live
    .filter((x) => ["high", "medium"].includes(priorityOf(x)))
    .sort((a, b) => (b.value ?? 0) - (a.value ?? 0))
    .slice(0, 10)
    .forEach((x) =>
      out.push({
        priority: 4,
        kind: "top_prospect",
        companyId: x.companyId,
        detail: `${priorityOf(x)} priority, fit ${x.fit ?? "?"}, intent ${x.intent ?? "?"}`,
      }),
    );
  live
    .filter((x) => priorityOf(x) === "needs_research")
    .sort((a, b) => (b.fit ?? 0) - (a.fit ?? 0))
    .slice(0, 5)
    .forEach((x) =>
      out.push({
        priority: 5,
        kind: "research",
        companyId: x.companyId,
        detail: `Evidence ${x.completeness ?? 0}% complete: ${x.unknown.slice(0, 2).join("; ")}`,
      }),
    );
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
