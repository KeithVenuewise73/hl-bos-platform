/**
 * Sales & Marketing employee (level L1: a person approves every output). It starts only after research exists.
 *
 *   sm.outreach_draft      write ONE first-touch or follow-up message for a company and contact, and STAGE it
 *   sm.simulated_campaign  a dry run: who could be written to right now, and why the rest could not. Creates nothing.
 *
 * Neither contacts anyone. The employee has no way to send. Staging a draft is still two human steps away from a
 * send: (1) a person approves the staged output and applies it, which creates an ordinary draft, (2) a person approves
 * that draft, then prepares it and marks it sent. Step 2 is refused until a legal reviewer clears the outreach items
 * (`assertEmailOutreachCleared`).
 *
 * Every guard of `createDraft` is kept, not copied: the handler runs it on a throwaway copy of the state, and applying
 * runs it again on the real state, so a suppression, a reply, a claim, or the 30-day rule that changed in between is
 * respected.
 */
import {
  AgentRuntime,
  PERM,
  type Actor,
  type QaCheck,
  type QaGate,
  type QaReport,
  type TaskHandler,
  type AgentTask,
  PermanentTaskError,
} from "./agents.ts";
import {
  allowedServices,
  blockedServiceNames,
  checkDraft,
  type OutreachKind,
} from "./draft.ts";
import { createDraft } from "./workflow.ts";
import type { Ctx } from "./import.ts";
import type { AgencyState } from "./types.ts";

const report = (checks: QaCheck[]): QaReport => ({
  checks,
  passed: checks.every((c) => c.passed),
});

const str = (v: unknown): string => (typeof v === "string" ? v : "");

const KINDS: OutreachKind[] = ["initial_intro", "follow_up"];

/** Clone enough of the state to rehearse a draft without touching the real one. */
const rehearsal = (s: AgencyState): AgencyState => structuredClone(s);

const draftHandler: TaskHandler = (t) => {
  const i = t.task.input;
  const companyId = str(i["companyId"]);
  const contactId = str(i["contactId"]);
  const kind = (i["kind"] as OutreachKind | undefined) ?? "initial_intro";
  if (!KINDS.includes(kind))
    throw new PermanentTaskError(`Unsupported message kind "${String(kind)}".`);
  const trial = rehearsal(t.state);
  let draftId: string;
  try {
    draftId = createDraft(trial, { companyId, contactId, kind }, t.ctx);
  } catch (e) {
    // A refused guard will not pass on retry. Say why, plainly.
    throw new PermanentTaskError(e instanceof Error ? e.message : "Draft refused.");
  }
  const d = trial.drafts.find((x) => x.id === draftId)!;
  return Promise.resolve({
    result: {
      companyId,
      contactId,
      kind,
      subject: d.subject,
      body: d.body,
      template: d.template,
      writer: d.writer,
    },
  });
};

const draftQa: QaGate = (s, _task, r) => {
  const co = s.companies.find((x) => x.id === r["companyId"]);
  const subject = str(r["subject"]);
  const body = str(r["body"]);
  const chk = co
    ? checkDraft(subject, body, co, blockedServiceNames(s))
    : { ok: false, problems: ["the company is not on file"] };
  let guards = false;
  let guardDetail: string;
  try {
    createDraft(
      rehearsal(s),
      {
        companyId: str(r["companyId"]),
        contactId: str(r["contactId"]),
        kind: r["kind"] as OutreachKind,
        subject,
        body,
        template: str(r["template"]),
        writer: str(r["writer"]),
      },
      { now: () => new Date(), newId: () => "qa", actor: "qa" },
    );
    guards = true;
    guardDetail = "all create-draft guards pass";
  } catch (e) {
    guardDetail = e instanceof Error ? e.message : "refused";
  }
  return report([
    { name: "company_exists", passed: !!co, detail: co ? "found" : "not on file" },
    {
      name: "claims_and_services_clean",
      passed: chk.ok,
      detail: chk.ok
        ? "no price, guarantee, unverified claim or uncleared service"
        : chk.problems.join(" "),
    },
    { name: "send_guards_pass", passed: guards, detail: guardDetail },
    {
      name: "bounded",
      passed: JSON.stringify(r).length < 64_000,
      detail: "result size within limit",
    },
  ]);
};

/** Count who could be written to now and why the rest could not. Creates nothing and does not change the state. */
const simulateHandler: TaskHandler = (t) => {
  const s = t.state;
  const cap = Math.min(Number(t.task.input["limit"] ?? 200), 500);
  const reasons: Record<string, number> = {};
  const eligible: { companyId: string; contactId: string }[] = [];
  for (const co of s.companies.slice(0, cap)) {
    const ct = s.contacts.find((c) => c.companyId === co.id && c.email);
    if (!ct) {
      reasons["no contact with an email address"] =
        (reasons["no contact with an email address"] ?? 0) + 1;
      continue;
    }
    try {
      createDraft(rehearsal(s), { companyId: co.id, contactId: ct.id }, t.ctx);
      eligible.push({ companyId: co.id, contactId: ct.id });
    } catch (e) {
      const why = e instanceof Error ? e.message : "refused";
      reasons[why] = (reasons[why] ?? 0) + 1;
    }
  }
  return Promise.resolve({
    result: {
      examined: Math.min(s.companies.length, cap),
      eligibleCount: eligible.length,
      eligible: eligible.slice(0, 50),
      reasons,
      allowedServices: allowedServices(s).length,
      note: "A rehearsal. No draft exists and nobody was contacted.",
    },
  });
};

const simulateQa: QaGate = (_s, _t, r) =>
  report([
    {
      name: "counts_add_up",
      passed:
        Number(r["eligibleCount"]) +
          Object.values((r["reasons"] as Record<string, number>) ?? {}).reduce(
            (a, b) => a + b,
            0,
          ) ===
        Number(r["examined"]),
      detail: "eligible plus refused equals examined",
    },
  ]);

export function registerSmKinds(rt: AgentRuntime): void {
  rt.registerKind({
    kind: "sm.outreach_draft",
    role: "sales_marketing",
    requiresApproval: true,
    handler: draftHandler,
    qa: draftQa,
  });
  rt.registerKind({
    kind: "sm.simulated_campaign",
    role: "sales_marketing",
    requiresApproval: true,
    handler: simulateHandler,
    qa: simulateQa,
  });
}

/**
 * Turn an approved staged message into an ordinary draft. The draft is NOT approved and nothing is sent: it enters the
 * existing review, which only a named person can pass, and sending is blocked until the legal items are cleared.
 * Runs every create-draft guard against the live state, so anything that changed since staging is respected.
 */
export function applyApprovedDraft(
  s: AgencyState,
  a: Actor,
  taskId: string,
  c: Ctx,
): string {
  if (a.kind !== "person")
    throw new Error("Only a person can apply an approved message.");
  if (!a.permissions.includes(PERM.decide))
    throw new Error(`Not permitted: applying a message needs ${PERM.decide}.`);
  const t: AgentTask | undefined = (s.agentTasks ?? []).find((x) => x.id === taskId);
  if (!t || t.kind !== "sm.outreach_draft")
    throw new Error("That is not a staged message.");
  if (t.status !== "approved" || !t.result)
    throw new Error("Only an approved message can be applied.");
  if (t.result["appliedAt"]) throw new Error("This message was already applied.");
  const r = t.result;
  const id = createDraft(
    s,
    {
      companyId: str(r["companyId"]),
      contactId: str(r["contactId"]),
      kind: r["kind"] as OutreachKind,
      subject: str(r["subject"]),
      body: str(r["body"]),
      template: str(r["template"]),
      writer: `sales_marketing (${str(r["writer"])})`,
    },
    c,
  );
  r["appliedAt"] = c.now().toISOString();
  r["draftId"] = id;
  s.events.push({
    at: c.now().toISOString(),
    actor: a.id,
    type: "agent_output_applied",
    refId: t.id,
    detail: `draft ${id} created for review`,
  });
  return id;
}
