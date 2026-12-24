import { createHash } from "node:crypto";

import { DEFAULT_ROLES, ROLE_TITLES, vendorOf } from "./roles.ts";
import { assertNoSecrets } from "./safety.ts";
import { PERSON, REVIEW_DIMENSIONS, SYSTEM } from "./types.ts";
import type {
  AceState,
  Actor,
  ApprovalCategory,
  Channel,
  Ctx,
  Deliverable,
  Message,
  MessageType,
  Party,
  Reference,
  Review,
  RoleKey,
  Task,
  TaskStatus,
  Vendor,
} from "./types.ts";

export const MAX_MESSAGES_PER_TASK = 40;

export const emptyState = (): AceState => ({
  version: 1,
  revision: 0,
  roles: DEFAULT_ROLES.map((r) => ({ ...r })),
  tasks: [],
  messages: [],
  approvals: [],
  escalations: [],
  knowledge: [],
  usage: [],
  spend: {
    authorizedMonthlyCents: 0,
    perTaskCapCents: 50,
    dailyCalls: 40,
    maxOutputTokens: 1200,
    vendors: {
      // Prices stay at zero until someone reads them from the provider's price page. A zero price blocks paid calls.
      openai: {
        model: "",
        inputCentsPerMTok: 0,
        outputCentsPerMTok: 0,
        monthlyCapCents: 2500,
      },
      anthropic: {
        model: "claude-haiku-5-5",
        inputCentsPerMTok: 0,
        outputCentsPerMTok: 0,
        monthlyCapCents: 2500,
      },
    },
  },
  stop: { active: false },
  audit: [],
  reports: [],
  activeEmployees: Array.from(
    { length: 10 },
    (_, i) => `HLG-AI-${String(i + 1).padStart(3, "0")}`,
  ),
});

const hashOf = (e: Omit<AceState["audit"][number], "hash">) =>
  createHash("sha256").update(JSON.stringify(e)).digest("hex");

export function audit(
  s: AceState,
  c: Ctx,
  actor: Actor,
  action: string,
  ref: string,
  detail = "",
): void {
  const prev = s.audit.at(-1);
  const e = {
    seq: (prev?.seq ?? 0) + 1,
    at: c.now().toISOString(),
    actor: actor.party,
    action,
    ref,
    detail,
    prevHash: prev?.hash ?? "",
  };
  s.audit.push({ ...e, hash: hashOf(e) });
}

/** True when no audit entry has been edited, removed from the middle or reordered. */
export function auditIntact(s: AceState): boolean {
  return s.audit.every((entry, i) => {
    const { hash, ...rest } = entry;
    return (
      rest.seq === i + 1 &&
      rest.prevHash === (s.audit[i - 1]?.hash ?? "") &&
      hashOf(rest) === hash
    );
  });
}

export function requirePerson(actor: Actor): void {
  if (actor.kind !== "person") throw new Error("Only Keith can do that.");
}

export function requireRunning(s: AceState): void {
  if (s.stop.active)
    throw new Error("Emergency stop is on. No AI work can start or continue.");
}

export function emergencyStop(s: AceState, actor: Actor, reason: string, c: Ctx) {
  requirePerson(actor);
  s.stop = { active: true, at: c.now().toISOString(), reason };
  audit(s, c, actor, "stop.on", "ace", reason);
}

export function resume(s: AceState, actor: Actor, c: Ctx) {
  requirePerson(actor);
  s.stop = { active: false };
  audit(s, c, actor, "stop.off", "ace");
}

export function assignVendor(
  s: AceState,
  actor: Actor,
  role: RoleKey,
  vendor: Vendor,
  c: Ctx,
) {
  requirePerson(actor);
  const a = s.roles.find((r) => r.role === role);
  if (!a) throw new Error("Unknown role.");
  a.vendor = vendor;
  audit(s, c, actor, "role.assign", role, vendor);
}

export const taskById = (s: AceState, id: string): Task => {
  const t = s.tasks.find((x) => x.id === id);
  if (!t) throw new Error("That task does not exist.");
  return t;
};

const NEXT: Record<TaskStatus, readonly TaskStatus[]> = {
  proposed: ["awaiting_approval", "approved", "rejected", "cancelled"],
  awaiting_approval: ["approved", "rejected", "cancelled"],
  approved: ["assigned", "blocked", "cancelled"],
  assigned: ["in_progress", "blocked", "cancelled"],
  in_progress: ["under_review", "completed", "blocked", "cancelled"],
  blocked: ["assigned", "rejected", "cancelled"],
  under_review: ["completed", "revision_required", "rejected", "blocked", "cancelled"],
  revision_required: ["in_progress", "blocked", "cancelled"],
  completed: [],
  rejected: [],
  cancelled: [],
};

export const isClosed = (t: Task) => NEXT[t.status].length === 0;

function move(
  s: AceState,
  t: Task,
  to: TaskStatus,
  actor: Actor,
  c: Ctx,
  reason?: string,
) {
  if (!NEXT[t.status].includes(to))
    throw new Error(
      `A task that is ${t.status.replace("_", " ")} cannot become ${to.replace("_", " ")}.`,
    );
  const at = c.now().toISOString();
  t.history.push({
    at,
    from: t.status,
    to,
    by: actor.party,
    ...(reason ? { reason } : {}),
  });
  audit(s, c, actor, `task.${to}`, t.id, reason ?? "");
  t.status = to;
  t.updatedAt = at;
  if (to !== "blocked") delete t.blockedReason;
  if (to === "rejected" || to === "cancelled")
    for (const d of s.tasks)
      if (d.dependsOn.includes(t.id) && NEXT[d.status].includes("blocked"))
        block(s, d, SYSTEM, `It depends on "${t.title}", which was ${to}.`, c);
}

export interface NewMessage {
  taskId: string;
  from: Party;
  to: Party;
  type: MessageType;
  body: string;
  refs?: Reference[];
  channel: Channel;
  provenance: string;
}

export function post(s: AceState, m: NewMessage, c: Ctx): Message {
  const t = taskById(s, m.taskId);
  assertNoSecrets(m.body);
  const agentSent = m.from !== "ceo" && m.type !== "escalation";
  if (agentSent) requireRunning(s);
  if (
    agentSent &&
    s.messages.filter((x) => x.taskId === t.id).length >= MAX_MESSAGES_PER_TASK
  )
    throw new Error("This task has reached its message limit and needs Keith.");
  const msg: Message = {
    ...m,
    id: c.newId(),
    threadId: `thread:${t.id}`,
    refs: m.refs ?? [],
    at: c.now().toISOString(),
  };
  s.messages.push(msg);
  audit(
    s,
    c,
    { kind: m.from === "ceo" ? "person" : "agent", party: m.from },
    `message.${m.type}`,
    t.id,
    m.channel,
  );
  return msg;
}

export const taskIdFor = (key: string) =>
  `task-${createHash("sha256").update(key).digest("hex").slice(0, 12)}`;

export interface NewTask {
  key: string;
  title: string;
  brief: string;
  division: string;
  ownerRole: RoleKey;
  reviewerRole?: RoleKey;
  needs?: ApprovalCategory[];
  dependsOn?: string[];
  initiative?: string;
  productKey?: string;
  links?: Reference[];
  maxAttempts?: number;
  maxRevisions?: number;
  priority?: number;
  recommendation?: string;
  evidence?: string[];
  safeguards?: string[];
}

/**
 * A task that needs no approval category is approved at once: it is analysis or drafting, and ACE has no ability to
 * deploy, pay or send. Anything with a category waits for Keith.
 */
export function createTask(s: AceState, actor: Actor, n: NewTask, c: Ctx): Task {
  const existing = s.tasks.find((t) => t.key === n.key);
  if (existing) {
    // Reusing a title must not get riskier work through on an earlier, lighter classification.
    if (
      (n.needs ?? []).some((x) => !existing.needs.includes(x)) ||
      (n.safeguards ?? []).some((x) => !existing.safeguards?.includes(x))
    )
      throw new Error(
        "That task already exists with fewer controls. Give this one a new title.",
      );
    return existing;
  }
  if (actor.kind !== "person") requireRunning(s);
  assertNoSecrets(
    [n.title, n.brief, n.recommendation ?? "", ...(n.evidence ?? [])].join("\n"),
  );
  for (const d of n.dependsOn ?? []) taskById(s, d);
  if (n.reviewerRole && vendorOf(s, n.reviewerRole) === vendorOf(s, n.ownerRole))
    throw new Error("The reviewer must use a different AI provider from the author.");
  const safeguards = n.safeguards ?? [];
  if (safeguards.length && !n.reviewerRole)
    throw new Error("A safeguarded change needs an independent reviewer.");
  const at = c.now().toISOString();
  const t: Task = {
    // Derived from the key, so a packet written on one machine can be answered into the record on another.
    id: taskIdFor(n.key),
    key: n.key,
    title: n.title,
    brief: safeguards.length
      ? `${n.brief}\n\nThis is a safeguarded change (${safeguards.join(", ")}). The deliverable must include a line starting "Tests:" and one starting "Rollback:".`
      : n.brief,
    ...(safeguards.length ? { safeguards: [...safeguards] } : {}),
    division: n.division,
    ...(n.initiative ? { initiative: n.initiative } : {}),
    ...(n.productKey ? { productKey: n.productKey } : {}),
    ownerRole: n.ownerRole,
    ...(n.reviewerRole ? { reviewerRole: n.reviewerRole } : {}),
    needs: [...(n.needs ?? [])],
    dependsOn: [...(n.dependsOn ?? [])],
    status: "proposed",
    attempts: 0,
    maxAttempts: Math.min(n.maxAttempts ?? 3, 5),
    priority: n.priority ?? 2,
    revisions: 0,
    maxRevisions: Math.min(n.maxRevisions ?? 2, 3),
    reviews: [],
    links: n.links ?? [],
    createdAt: at,
    updatedAt: at,
    history: [],
  };
  s.tasks.push(t);
  audit(s, c, actor, "task.proposed", t.id, t.title);
  if (t.needs.length) {
    move(s, t, "awaiting_approval", SYSTEM, c);
    s.approvals.push({
      id: c.newId(),
      taskId: t.id,
      categories: [...t.needs],
      summary: t.title,
      recommendation:
        n.recommendation ??
        "No recommendation was recorded. Nothing else stops while this waits.",
      evidence: n.evidence ?? (n.links ?? []).map((l) => `${l.title}: ${l.uri}`),
      status: "pending",
      requestedAt: at,
    });
    s.messages.push({
      id: c.newId(),
      threadId: `thread:${t.id}`,
      taskId: t.id,
      from: actor.party === "system" ? "chief_of_staff" : actor.party,
      to: "ceo",
      type: "approval_request",
      body: `Approval needed (${t.needs.join(", ").replaceAll("_", " ")}): ${t.title}`,
      refs: t.links,
      channel: "console",
      provenance: "Raised automatically by the engine",
      at,
    });
  } else move(s, t, "approved", SYSTEM, c, "no approval category");
  return t;
}

export function decide(
  s: AceState,
  actor: Actor,
  approvalId: string,
  approve: boolean,
  reason: string,
  c: Ctx,
) {
  requirePerson(actor);
  const a = s.approvals.find((x) => x.id === approvalId);
  if (!a || a.status !== "pending")
    throw new Error("That decision is no longer waiting.");
  if (!approve && !reason.trim()) throw new Error("Say why you are rejecting it.");
  a.status = approve ? "approved" : "rejected";
  a.decidedAt = c.now().toISOString();
  if (reason.trim()) a.reason = reason.trim();
  move(
    s,
    taskById(s, a.taskId),
    approve ? "approved" : "rejected",
    actor,
    c,
    reason.trim() || undefined,
  );
}

export interface Sent {
  channel: Channel;
  provenance: string;
}

export const unmetDependencies = (s: AceState, t: Task): Task[] =>
  t.dependsOn.map((d) => taskById(s, d)).filter((d) => d.status !== "completed");

export function assign(s: AceState, by: Party, taskId: string, sent: Sent, c: Ctx) {
  requireRunning(s);
  const t = taskById(s, taskId);
  const waiting = unmetDependencies(s, t);
  if (waiting.length)
    throw new Error(`It is waiting on: ${waiting.map((w) => w.title).join(", ")}.`);
  move(s, t, "assigned", by === "ceo" ? PERSON : { kind: "agent", party: by }, c);
  post(
    s,
    {
      taskId,
      from: by,
      to: t.ownerRole,
      type: "assignment",
      body: t.brief,
      refs: t.links,
      ...sent,
    },
    c,
  );
}

export function acknowledge(
  s: AceState,
  taskId: string,
  body: string,
  sent: Sent,
  c: Ctx,
) {
  requireRunning(s);
  const t = taskById(s, taskId);
  move(s, t, "in_progress", { kind: "agent", party: t.ownerRole }, c);
  post(
    s,
    {
      taskId,
      from: t.ownerRole,
      to: "chief_of_staff",
      type: "acknowledgment",
      body,
      ...sent,
    },
    c,
  );
}

export function block(s: AceState, t: Task, actor: Actor, reason: string, c: Ctx) {
  move(s, t, "blocked", actor, c, reason);
  t.blockedReason = reason;
}

export function requestClarification(
  s: AceState,
  taskId: string,
  question: string,
  sent: Sent,
  c: Ctx,
) {
  requireRunning(s);
  const t = taskById(s, taskId);
  // Otherwise a reviewer could ask in the author's name, answer itself and undo the review.
  if (t.status === "under_review")
    throw new Error("A reviewer raises questions in its review.");
  const owner = vendorOf(s, t.ownerRole);
  // Routine questions go to the other provider first. A second question on the same task goes to Keith.
  const other =
    t.reviewerRole ?? s.roles.find((r) => r.vendor !== owner)?.role ?? undefined;
  const consult = !t.consult && other;
  post(
    s,
    {
      taskId,
      from: t.ownerRole,
      to: consult ? other : "ceo",
      type: "clarification_request",
      body: question,
      ...sent,
    },
    c,
  );
  if (consult) t.consult = { role: other, question, at: c.now().toISOString() };
  block(
    s,
    t,
    { kind: "agent", party: t.ownerRole },
    `Waiting for an answer: ${question}`,
    c,
  );
  if (!consult)
    s.escalations.push({
      id: c.newId(),
      taskId,
      reason: question,
      at: c.now().toISOString(),
    });
}

/** The other provider's answer. It can also say the question is Keith's to decide. */
export function answerConsultation(
  s: AceState,
  taskId: string,
  answer: string,
  needsCeo: boolean,
  sent: Sent,
  c: Ctx,
) {
  requireRunning(s);
  const t = taskById(s, taskId);
  const q = t.consult;
  if (t.status !== "blocked" || !q || q.answeredAt || q.escalated)
    throw new Error("That task is not waiting for an answer.");
  post(
    s,
    { taskId, from: q.role, to: t.ownerRole, type: "response", body: answer, ...sent },
    c,
  );
  if (needsCeo) {
    q.escalated = true;
    escalate(s, t, `Needs your decision: ${q.question}`, c);
    return;
  }
  q.answeredAt = c.now().toISOString();
  audit(s, c, { kind: "agent", party: q.role }, "authority.consulted", t.id);
  move(s, t, "assigned", SYSTEM, c, "answered by the other AI");
}

/** Swap author and reviewer, so the other provider does the work and independence is kept. Once per task. */
export function reassign(s: AceState, t: Task, why: string, c: Ctx) {
  if (!t.reviewerRole) return;
  if (t.status === "in_progress") block(s, t, SYSTEM, why, c);
  [t.ownerRole, t.reviewerRole] = [t.reviewerRole, t.ownerRole];
  t.reassigned = true;
  t.attempts = 0;
  if (t.status === "blocked") move(s, t, "assigned", SYSTEM, c, why);
  t.updatedAt = c.now().toISOString();
  audit(s, c, SYSTEM, "task.reassigned", t.id, why);
  post(
    s,
    {
      taskId: t.id,
      from: "chief_of_staff",
      to: t.ownerRole,
      type: "assignment",
      body: t.brief,
      refs: t.links,
      channel: "console",
      provenance: "Reassigned automatically by the engine",
    },
    c,
  );
}

/** Put a blocked task back in the queue, with the answer or the fix recorded. */
export function unblock(
  s: AceState,
  actor: Actor,
  taskId: string,
  answer: string,
  c: Ctx,
) {
  requirePerson(actor);
  const t = taskById(s, taskId);
  if (t.status !== "blocked") throw new Error("That task is not blocked.");
  const waiting = unmetDependencies(s, t);
  if (waiting.length)
    throw new Error(
      `It is still waiting on: ${waiting.map((w) => w.title).join(", ")}.`,
    );
  post(
    s,
    {
      taskId,
      from: "ceo",
      to: t.ownerRole,
      type: "response",
      body: answer,
      channel: "console",
      provenance: "Typed in the local console",
    },
    c,
  );
  t.attempts = 0;
  for (const e of s.escalations)
    if (e.taskId === taskId && !e.resolvedAt) e.resolvedAt = c.now().toISOString();
  move(s, t, "assigned", actor, c, answer);
}

export function escalate(s: AceState, t: Task, reason: string, c: Ctx) {
  s.escalations.push({
    id: c.newId(),
    taskId: t.id,
    reason,
    at: c.now().toISOString(),
  });
  post(
    s,
    {
      taskId: t.id,
      from: "chief_of_staff",
      to: "ceo",
      type: "escalation",
      body: reason,
      channel: "console",
      provenance: "Raised automatically by the engine",
    },
    c,
  );
  if (NEXT[t.status].includes("blocked")) block(s, t, SYSTEM, reason, c);
}

/** A failed attempt. The task stays where it is until attempts run out, then it is blocked and escalated. */
export function recordFailure(s: AceState, taskId: string, why: string, c: Ctx) {
  const t = taskById(s, taskId);
  t.attempts++;
  audit(s, c, SYSTEM, "task.attempt_failed", t.id, why);
  if (t.attempts < t.maxAttempts) return;
  const working = t.status === "assigned" || t.status === "revision_required";
  if (working && !t.reassigned && t.reviewerRole)
    reassign(s, t, `Failed ${t.attempts} times: ${why}`, c);
  else escalate(s, t, `Failed ${t.attempts} times. Last reason: ${why}`, c);
}

/** Why this text cannot be delivered for this task, if it cannot. */
export function deliverableProblem(t: Task, body: string): string | undefined {
  if (!body.trim()) return "A deliverable cannot be empty.";
  if (
    t.safeguards?.length &&
    !(/^tests:[ \t]*\S/im.test(body) && /^rollback:[ \t]*\S/im.test(body))
  )
    return 'A safeguarded change must state "Tests:" and "Rollback:".';
  return undefined;
}

export function submitDeliverable(
  s: AceState,
  taskId: string,
  d: { body: string; refs?: Reference[] },
  sent: Sent,
  c: Ctx,
) {
  requireRunning(s);
  const t = taskById(s, taskId);
  const actor: Actor = { kind: "agent", party: t.ownerRole };
  const problem = deliverableProblem(t, d.body);
  if (problem) throw new Error(problem);
  if (t.status === "revision_required") move(s, t, "in_progress", actor, c);
  if (t.status !== "in_progress")
    throw new Error("Only work in progress can be delivered.");
  const deliverable: Deliverable = {
    body: d.body,
    refs: d.refs ?? [],
    by: t.ownerRole,
    vendor: vendorOf(s, t.ownerRole),
    channel: sent.channel,
    at: c.now().toISOString(),
  };
  post(
    s,
    {
      taskId,
      from: t.ownerRole,
      to: t.reviewerRole ?? "ceo",
      type: "response",
      body: d.body,
      refs: deliverable.refs,
      ...sent,
    },
    c,
  );
  t.deliverable = deliverable;
  if (t.reviewerRole) move(s, t, "under_review", actor, c);
  else {
    t.assurance = sent.channel === "simulated" ? "simulated" : "unreviewed";
    move(s, t, "completed", actor, c);
  }
}

export function submitReview(
  s: AceState,
  taskId: string,
  r: Pick<Review, "verdict" | "findings">,
  sent: Sent,
  c: Ctx,
) {
  requireRunning(s);
  const t = taskById(s, taskId);
  if (t.status !== "under_review" || !t.deliverable || !t.reviewerRole)
    throw new Error("That task is not waiting for a review.");
  const vendor = vendorOf(s, t.reviewerRole);
  if (vendor === t.deliverable.vendor)
    throw new Error("The reviewer must use a different AI provider from the author.");
  for (const k of REVIEW_DIMENSIONS)
    if (!r.findings[k])
      throw new Error(`The review does not address: ${k.replaceAll("_", " ")}.`);
  // A real approval has to have looked at everything. A rehearsal may say it did not, and is labelled as one.
  if (r.verdict === "approve") {
    const ratings = REVIEW_DIMENSIONS.map((k) => r.findings[k].rating);
    if (ratings.includes("fail"))
      throw new Error("Work with a failed check cannot be approved.");
    if (sent.channel !== "simulated" && ratings.includes("not_assessed"))
      throw new Error("An approval must assess every point.");
    if (
      t.safeguards?.length &&
      (sent.channel === "simulated" ||
        t.deliverable.channel === "simulated" ||
        r.findings.test_evidence.rating !== "pass" ||
        r.findings.security.rating !== "pass")
    )
      throw new Error(
        "A safeguarded change is approved only when a real review passes its test evidence and security.",
      );
  }
  const by = t.reviewerRole;
  const actor: Actor = { kind: "agent", party: by };
  const summary = `${r.verdict.toUpperCase()}. ${REVIEW_DIMENSIONS.map((k) => `${k.replaceAll("_", " ")}: ${r.findings[k].rating} (${r.findings[k].note})`).join("; ")}`;
  post(
    s,
    { taskId, from: by, to: t.ownerRole, type: "review", body: summary, ...sent },
    c,
  );
  t.reviews.push({
    ...r,
    by,
    vendor,
    channel: sent.channel,
    at: c.now().toISOString(),
  });
  if (r.verdict === "approve") {
    t.assurance =
      sent.channel === "simulated" || t.deliverable.channel === "simulated"
        ? "simulated"
        : "independent";
    move(s, t, "completed", actor, c);
  } else if (r.verdict === "reject")
    move(s, t, "rejected", actor, c, "rejected in review");
  else if (t.revisions >= t.maxRevisions)
    escalate(
      s,
      t,
      `Author and reviewer still disagree after ${t.revisions} revisions.`,
      c,
    );
  else {
    t.revisions++;
    move(s, t, "revision_required", actor, c);
  }
}

export function cancel(
  s: AceState,
  actor: Actor,
  taskId: string,
  reason: string,
  c: Ctx,
) {
  requirePerson(actor);
  const t = taskById(s, taskId);
  move(s, t, "cancelled", actor, c, reason);
  for (const a of s.approvals)
    if (a.taskId === taskId && a.status === "pending") {
      a.status = "rejected";
      a.reason = "Task cancelled";
      a.decidedAt = c.now().toISOString();
    }
}

export const titleOf = (p: Party) => (p === "ceo" ? "Keith (CEO)" : ROLE_TITLES[p]);
