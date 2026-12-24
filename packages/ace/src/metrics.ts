import { auditIntact } from "./engine.ts";
import { spentThisMonth } from "./providers.ts";
import type { AceState, Task, TaskStatus } from "./types.ts";

const HOUR = 60 * 60 * 1000;

/** Hours a task spent in any of these states, from its own history. */
const hoursIn = (t: Task, states: TaskStatus[], now: Date) =>
  t.history.reduce((sum, h, i) => {
    if (!states.includes(h.to)) return sum;
    const until = t.history[i + 1]?.at;
    return (
      sum + ((until ? Date.parse(until) : now.getTime()) - Date.parse(h.at)) / HOUR
    );
  }, 0);

/**
 * Everything here is counted from the record. "Hours in work" is elapsed time, not compute time. Revenue is not here:
 * ACE has no way to know that any money came from its work.
 */
export function performance(s: AceState, now: Date) {
  const total = (states: TaskStatus[]) =>
    Math.round(s.tasks.reduce((a, t) => a + hoursIn(t, states, now), 0) * 10) / 10;
  const count = (...actions: string[]) =>
    s.audit.filter((a) => actions.includes(a.action)).length;
  const weekAgo = new Date(now.getTime() - 7 * 24 * HOUR).toISOString();
  return {
    hoursInWork: total(["in_progress", "under_review", "revision_required"]),
    hoursAwaitingApproval: total(["awaiting_approval"]),
    hoursBlocked: total(["blocked"]),
    unnecessaryRequests: count("authority.unnecessary_request"),
    autonomousDecisions: count(
      "authority.delegated",
      "authority.unnecessary_request",
      "authority.consulted",
      "task.reassigned",
    ),
    blockedNow: s.tasks.filter((t) => t.status === "blocked").length,
    completed: s.tasks.filter((t) => t.status === "completed").length,
    completedLast7Days: s.tasks.filter(
      (t) => t.status === "completed" && t.updatedAt >= weekAgo,
    ).length,
  };
}

/** The few things that should not wait for a briefing. There is no alert channel yet: they head the report. */
export function emergencies(s: AceState, now: Date): string[] {
  const out: string[] = [];
  if (!auditIntact(s)) out.push("The history log has been altered.");
  const limit = s.spend.authorizedMonthlyCents;
  if (limit > 0 && spentThisMonth(s, now) >= limit * 0.8)
    out.push("AI spending has passed 80% of this month's limit.");
  const dayAgo = new Date(now.getTime() - 24 * HOUR).toISOString();
  const failures = s.escalations.filter((e) => !e.resolvedAt && e.at >= dayAgo);
  if (failures.length >= 3)
    out.push(`${failures.length} tasks failed or stalled in the last 24 hours.`);
  return out;
}
