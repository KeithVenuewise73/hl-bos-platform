/**
 * AI employee runtime foundation.
 *
 * What this is: a persistent task queue with permissions, retries, cancellation, cost attribution, an audit trail and an
 * approval gate, for AI employees that do internal work (research, drafting, checking).
 *
 * What this cannot do, by construction: reach anyone outside the system. A task handler receives a context with no send,
 * publish, payment, deploy or migration capability, and `registerKind` refuses any kind that claims an external effect.
 * An AI employee's output becomes a record that a person approves or rejects. Nothing here contacts a real person.
 *
 * Persistence: tasks live in `AgencyState.agentTasks`, saved by the same repository as the rest of the engine (a file in
 * the console, the versioned per-tenant database document in database mode). A migration with relational tables is a
 * later step; it is not needed to run and prove this, and nothing here applies one.
 *
 * Money: every AI call a handler makes goes through `runAi`, so it is reserved before the call, settled after, counted
 * against the $50 monthly ceiling, attributed to the employee and to the task, and optionally capped per employee.
 */
import { budgetOf, maxPotentialCents, runAi, usageMonth } from "./ai.ts";
import type { AiOutcome, AiProvider, AiRequest } from "./ai.ts";
import type { Ctx } from "./import.ts";
import type { AgencyState } from "./types.ts";

export const AGENT_ROLES = [
  "research_development",
  "solutions_architect",
  "sales_marketing",
  "quality_compliance",
  "development_engineer",
  "client_success_revenue_ops",
  "chief_of_staff",
] as const;
export type AgentRole = (typeof AGENT_ROLES)[number];

export const PERM = {
  enqueue: "agent.task.enqueue",
  run: "agent.task.run",
  cancel: "agent.task.cancel",
  read: "agent.task.read",
  decide: "agent.approval.decide",
} as const;

export type AgentPermission = (typeof PERM)[keyof typeof PERM];

export interface Actor {
  id: string;
  kind: "person" | "agent" | "system";
  permissions: readonly string[];
  /** For an agent: the one role it works as. An agent can only run tasks of its own role. */
  role?: AgentRole;
}

export type TaskStatus =
  | "queued"
  | "running"
  | "awaiting_approval"
  | "approved"
  | "rejected"
  | "succeeded"
  | "failed"
  | "canceled";

const TERMINAL: TaskStatus[] = [
  "approved",
  "rejected",
  "succeeded",
  "failed",
  "canceled",
];
export const isTerminal = (s: TaskStatus) => TERMINAL.includes(s);

export interface QaCheck {
  name: string;
  passed: boolean;
  detail: string;
}
export interface QaReport {
  passed: boolean;
  checks: QaCheck[];
}

export interface AgentTask {
  id: string;
  role: AgentRole;
  kind: string;
  input: Record<string, unknown>;
  status: TaskStatus;
  priority: number;
  attempts: number;
  maxAttempts: number;
  /** Not run before this time (retry backoff). */
  notBefore: string;
  createdAt: string;
  createdBy: string;
  startedAt?: string;
  finishedAt?: string;
  /** A running task not finished by this time is treated as abandoned and re-queued. */
  leaseUntil?: string;
  cancelRequested?: boolean;
  /** What the employee produced. Present only once the quality gate has passed. */
  result?: Record<string, unknown>;
  qa?: QaReport;
  error?: string;
  decision?: {
    by: string;
    at: string;
    decision: "approved" | "rejected";
    reason?: string;
  };
}

/** Thrown by a handler for a failure that retrying will not fix. */
export class PermanentTaskError extends Error {}

export interface TaskContext {
  readonly state: AgencyState;
  readonly task: AgentTask;
  readonly now: () => Date;
  readonly ctx: Ctx;
  /** True once someone asked to cancel. Long handlers should check it between steps and stop. */
  isCancelRequested(): boolean;
  /** An AI call attributed to this employee and task, under the shared budget and the per-employee cap. */
  ai<T>(
    req: Omit<AiRequest, "agent" | "taskId">,
    parse: (text: string) => T,
    fallback: () => T,
  ): Promise<AiOutcome<T>>;
}

export interface TaskOutput {
  result: Record<string, unknown>;
}
export type TaskHandler = (t: TaskContext, io: unknown) => Promise<TaskOutput>;
export type QaGate = (
  state: AgencyState,
  task: AgentTask,
  result: Record<string, unknown>,
) => QaReport;

export interface KindSpec {
  kind: string;
  role: AgentRole;
  /** Every employee output starts at L1: a person approves each one. Kept explicit so L2 is a visible, owner-approved change. */
  requiresApproval: boolean;
  handler: TaskHandler;
  qa: QaGate;
  /** Must be false. Present so a kind that claims an external effect is refused loudly, not silently allowed. */
  external?: boolean;
}

export class AgentRuntime {
  private readonly kinds = new Map<string, KindSpec>();

  registerKind(spec: KindSpec): void {
    if (spec.external) {
      throw new Error(
        `Task kind "${spec.kind}" claims an external effect. The agent runtime has no way to contact anyone outside the system.`,
      );
    }
    if (!AGENT_ROLES.includes(spec.role))
      throw new Error(`Unknown role "${spec.role}".`);
    if (!spec.requiresApproval)
      throw new Error(
        `Task kind "${spec.kind}" skips approval. Every kind starts at L1 (a person approves each output); raising a role to L2 is an owner decision recorded in the decision register, not a flag.`,
      );
    if (this.kinds.has(spec.kind))
      throw new Error(`Task kind "${spec.kind}" is already registered.`);
    this.kinds.set(spec.kind, spec);
  }

  kindsFor(role: AgentRole): string[] {
    return [...this.kinds.values()].filter((k) => k.role === role).map((k) => k.kind);
  }

  spec(kind: string): KindSpec | undefined {
    return this.kinds.get(kind);
  }
}

const log = (
  s: AgencyState,
  c: { now: () => Date },
  actor: string,
  type: string,
  refId: string,
  detail?: string,
) =>
  s.events.push({
    at: c.now().toISOString(),
    actor,
    type,
    refId,
    ...(detail ? { detail: detail.slice(0, 300) } : {}),
  });

function need(a: Actor, p: AgentPermission, what: string): void {
  if (!a.permissions.includes(p)) throw new Error(`Not permitted: ${what} needs ${p}.`);
}

export const LEASE_MS = 10 * 60_000;
export const RETRY_BASE_MS = 60_000;

/** Put a task on the queue. Needs agent.task.enqueue; an agent may only queue work for its own role. */
export function enqueueTask(
  s: AgencyState,
  rt: AgentRuntime,
  a: Actor,
  spec: {
    role: AgentRole;
    kind: string;
    input?: Record<string, unknown>;
    priority?: number;
    maxAttempts?: number;
  },
  c: Ctx,
): AgentTask {
  need(a, PERM.enqueue, "queueing work");
  const k = rt.spec(spec.kind);
  if (!k) throw new Error(`Unknown task kind "${spec.kind}".`);
  if (k.role !== spec.role)
    throw new Error(`Task kind "${spec.kind}" belongs to ${k.role}, not ${spec.role}.`);
  if (a.kind === "agent" && a.role !== spec.role)
    throw new Error("An AI employee can only queue work for its own role.");
  const now = c.now().toISOString();
  const t: AgentTask = {
    id: c.newId(),
    role: spec.role,
    kind: spec.kind,
    input: spec.input ?? {},
    status: "queued",
    priority: spec.priority ?? 0,
    attempts: 0,
    maxAttempts: Math.max(1, Math.min(spec.maxAttempts ?? 3, 5)),
    notBefore: now,
    createdAt: now,
    createdBy: a.id,
  };
  (s.agentTasks ??= []).push(t);
  log(s, c, a.id, "agent_task_queued", t.id, `${t.role}/${t.kind}`);
  return t;
}

const find = (s: AgencyState, id: string): AgentTask => {
  const t = (s.agentTasks ?? []).find((x) => x.id === id);
  if (!t) throw new Error("That task does not exist.");
  return t;
};

/**
 * Cancel a task. Queued or awaiting approval: canceled now. Running: flagged, and canceled when the handler returns; its
 * result is discarded, but any AI spend it already caused stays recorded (the money was spent).
 */
export function cancelTask(
  s: AgencyState,
  a: Actor,
  taskId: string,
  reason: string,
  c: Ctx,
): AgentTask {
  need(a, PERM.cancel, "canceling a task");
  const t = find(s, taskId);
  if (isTerminal(t.status)) throw new Error(`The task is already ${t.status}.`);
  if (t.status === "running") {
    t.cancelRequested = true;
    log(s, c, a.id, "agent_task_cancel_requested", t.id, reason);
    return t;
  }
  t.status = "canceled";
  t.finishedAt = c.now().toISOString();
  log(s, c, a.id, "agent_task_canceled", t.id, reason);
  return t;
}

/**
 * A person decides on an output that passed the quality gate. Only a person can decide, whatever permissions an agent
 * is given. Approval records the decision; it does not send or publish anything.
 */
export function decideTask(
  s: AgencyState,
  a: Actor,
  taskId: string,
  decision: "approved" | "rejected",
  reason: string | undefined,
  c: Ctx,
): AgentTask {
  if (a.kind !== "person")
    throw new Error("Only a person can approve or reject AI employee output.");
  need(a, PERM.decide, "approving or rejecting output");
  const t = find(s, taskId);
  if (t.status !== "awaiting_approval")
    throw new Error(
      `Only a task awaiting approval can be decided; this one is ${t.status}.`,
    );
  if (decision === "rejected" && !reason?.trim())
    throw new Error("A rejection needs a reason.");
  t.status = decision;
  t.decision = {
    by: a.id,
    at: c.now().toISOString(),
    decision,
    ...(reason ? { reason } : {}),
  };
  t.finishedAt = c.now().toISOString();
  log(s, c, a.id, `agent_task_${decision}`, t.id, reason);
  return t;
}

/** Re-queue running tasks whose lease expired (the runner died). The attempt still counts; at the limit the task fails. */
export function recoverStale(s: AgencyState, c: Ctx): number {
  const now = c.now().getTime();
  let n = 0;
  for (const t of s.agentTasks ?? []) {
    if (t.status !== "running" || !t.leaseUntil || Date.parse(t.leaseUntil) > now)
      continue;
    n++;
    delete t.leaseUntil;
    if (t.cancelRequested) {
      t.status = "canceled";
      t.finishedAt = c.now().toISOString();
      log(
        s,
        c,
        "system",
        "agent_task_canceled",
        t.id,
        "runner stopped while a cancel was pending",
      );
    } else if (t.attempts >= t.maxAttempts) {
      t.status = "failed";
      t.error = "The runner stopped and no attempts are left.";
      t.finishedAt = c.now().toISOString();
      log(s, c, "system", "agent_task_failed", t.id, t.error);
    } else {
      t.status = "queued";
      t.notBefore = new Date(now + RETRY_BASE_MS * 2 ** (t.attempts - 1)).toISOString();
      log(s, c, "system", "agent_task_requeued", t.id, "lease expired");
    }
  }
  return n;
}

export interface RunDeps {
  rt: AgentRuntime;
  /** The AI provider. In this phase only the mock provider is ever passed. Undefined means the deterministic fallback answers. */
  provider: AiProvider | undefined;
  /** Whatever the handlers need (page reader, fetch). Passed through untouched. */
  io?: unknown;
  /** Save state. Called after the claim and after the outcome, so a crash never loses a decision. */
  persist: (s: AgencyState) => Promise<void>;
}

/** The month's AI spend (cents) already attributed to one employee, counting held and unsettled money. */
export function agentSpendCents(s: AgencyState, role: string, now: Date): number {
  return usageMonth(s, now)
    .filter((u) => u.agent === role)
    .reduce((a, u) => a + u.costCents, 0);
}

/**
 * Run the next due task. Needs agent.task.run. An agent actor only runs its own role's tasks. Order: higher priority
 * first, then oldest. Returns the task as it ended, or undefined if nothing was due.
 */
export async function runNext(
  s: AgencyState,
  a: Actor,
  deps: RunDeps,
  c: Ctx,
  only?: { role?: AgentRole },
): Promise<AgentTask | undefined> {
  need(a, PERM.run, "running tasks");
  const role = a.kind === "agent" ? a.role : only?.role;
  const now = c.now();
  const due = (s.agentTasks ?? [])
    .filter(
      (t) =>
        t.status === "queued" &&
        Date.parse(t.notBefore) <= now.getTime() &&
        (!role || t.role === role),
    )
    .sort((x, y) => y.priority - x.priority || x.createdAt.localeCompare(y.createdAt));
  const t = due[0];
  if (!t) return undefined;
  const k = deps.rt.spec(t.kind);
  if (!k) {
    t.status = "failed";
    t.error = `Unknown task kind "${t.kind}".`;
    t.finishedAt = now.toISOString();
    log(s, c, a.id, "agent_task_failed", t.id, t.error);
    await deps.persist(s);
    return t;
  }

  // CLAIM: durable before any work, so a second runner using the database repository is refused as stale.
  t.status = "running";
  t.attempts++;
  t.startedAt = now.toISOString();
  t.leaseUntil = new Date(now.getTime() + LEASE_MS).toISOString();
  log(s, c, a.id, "agent_task_started", t.id, `attempt ${t.attempts}/${t.maxAttempts}`);
  await deps.persist(s);

  const tc: TaskContext = {
    state: s,
    task: t,
    now: c.now,
    ctx: c,
    isCancelRequested: () => t.cancelRequested === true,
    ai: async (req, parse, fallback) => {
      const b = budgetOf(s);
      const cap = s.settings?.agentMonthlyCapCents?.[t.role];
      if (cap !== undefined) {
        const hold = maxPotentialCents(b, { ...req, agent: t.role });
        if (agentSpendCents(s, t.role, c.now()) + hold > cap) {
          (s.aiUsage ??= []).push({
            at: c.now().toISOString(),
            purpose: req.purpose,
            agent: t.role,
            taskId: t.id,
            provider: "none",
            model: b.model,
            inputTokens: 0,
            outputTokens: 0,
            costCents: 0,
            fellBack: `this employee's monthly AI cap (${cap} cents) would be exceeded`,
          });
          return {
            value: fallback(),
            by: "fallback",
            reason: "this employee's monthly AI cap would be exceeded",
          };
        }
      }
      return runAi(
        s,
        deps.provider,
        { ...req, agent: t.role, taskId: t.id },
        parse,
        fallback,
        c.now(),
        { persist: deps.persist },
      );
    },
  };

  const end = (status: TaskStatus, type: string, detail?: string) => {
    t.status = status;
    delete t.leaseUntil;
    t.finishedAt = c.now().toISOString();
    log(s, c, a.id, type, t.id, detail);
  };

  try {
    const out = await k.handler(tc, deps.io);
    if (t.cancelRequested) {
      end(
        "canceled",
        "agent_task_canceled",
        "canceled while running; result discarded",
      );
    } else {
      const qa = k.qa(s, t, out.result);
      t.qa = qa;
      if (!qa.passed) {
        // The output is NOT stored: a failed check never reaches the approval inbox.
        t.error = `Quality and compliance check failed: ${qa.checks
          .filter((x) => !x.passed)
          .map((x) => x.name)
          .join(", ")}`;
        end("failed", "agent_task_qa_failed", t.error);
      } else {
        t.result = out.result;
        end(
          "awaiting_approval",
          "agent_task_ready_for_approval",
          "passed quality and compliance checks",
        );
      }
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message.slice(0, 200) : "unknown error";
    t.error = msg;
    if (t.cancelRequested) {
      end("canceled", "agent_task_canceled", "canceled while running");
    } else if (e instanceof PermanentTaskError || t.attempts >= t.maxAttempts) {
      end("failed", "agent_task_failed", msg);
    } else {
      t.status = "queued";
      delete t.leaseUntil;
      t.notBefore = new Date(
        c.now().getTime() + RETRY_BASE_MS * 2 ** (t.attempts - 1),
      ).toISOString();
      log(
        s,
        c,
        a.id,
        "agent_task_retry_scheduled",
        t.id,
        `${msg} (next attempt after ${t.notBefore})`,
      );
    }
  }
  await deps.persist(s);
  return t;
}

/** What one task has cost, from the shared AI usage log. Counts held and unsettled money as well as settled. */
export function taskCostCents(
  s: AgencyState,
  taskId: string,
): { calls: number; costCents: number } {
  const u = (s.aiUsage ?? []).filter(
    (x) => x.taskId === taskId && x.provider !== "none" && x.status !== "released",
  );
  return { calls: u.length, costCents: u.reduce((a, x) => a + x.costCents, 0) };
}

/** The approval inbox: outputs that passed the quality gate and wait for a person, oldest first. */
export const approvalInbox = (s: AgencyState): AgentTask[] =>
  (s.agentTasks ?? [])
    .filter((t) => t.status === "awaiting_approval")
    .sort((x, y) => (x.finishedAt ?? "").localeCompare(y.finishedAt ?? ""));

/** The standing permission sets. A person with `owner` can do everything; an agent can never decide approvals. */
export const PERMISSION_SETS = {
  owner: [PERM.enqueue, PERM.run, PERM.cancel, PERM.read, PERM.decide],
  operator: [PERM.enqueue, PERM.run, PERM.cancel, PERM.read],
  viewer: [PERM.read],
  agent: [PERM.enqueue, PERM.run, PERM.read],
} as const;
