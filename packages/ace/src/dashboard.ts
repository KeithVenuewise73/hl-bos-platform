import { auditIntact, isClosed, titleOf, unmetDependencies } from "./engine.ts";
import { spendByVendor, spentThisMonth } from "./providers.ts";
import { ROLE_TITLES, vendorOf } from "./roles.ts";
import type { AceState, Task } from "./types.ts";

/** Everything the Command Center shows, derived from the records. Nothing here is stored or invented. */
export function commandCenter(s: AceState, now: Date) {
  const open = s.tasks.filter((t) => !isClosed(t));
  const working = (t: Task) =>
    ["assigned", "in_progress", "under_review", "revision_required"].includes(t.status);
  const count = <K extends string>(keys: K[]) =>
    keys.reduce<Record<string, number>>((m, k) => ((m[k] = (m[k] ?? 0) + 1), m), {});
  return {
    stop: s.stop,
    auditIntact: auditIntact(s),
    agents: s.roles.map((r) => ({
      role: r.role,
      title: ROLE_TITLES[r.role],
      vendor: vendorOf(s, r.role),
      active: s.tasks.filter(
        (t) =>
          working(t) &&
          (t.ownerRole === r.role ||
            (t.status === "under_review" && t.reviewerRole === r.role)),
      ).length,
    })),
    assignments: s.tasks.filter(working),
    notStarted: s.tasks
      .filter((t) => t.status === "approved")
      .map((t) => ({
        task: t,
        waitingOn: unmetDependencies(s, t).map((d) => d.title),
      })),
    decisions: s.approvals.filter((a) => a.status === "pending"),
    blocked: s.tasks.filter((t) => t.status === "blocked"),
    completed: s.tasks.filter((t) => t.status === "completed"),
    escalations: s.escalations.filter((e) => !e.resolvedAt),
    divisions: count(open.map((t) => t.division)),
    projects: [
      ...new Set(s.tasks.flatMap((t) => (t.initiative ? [t.initiative] : []))),
    ].map((id) => {
      const ts = s.tasks.filter((t) => t.initiative === id);
      return {
        id,
        total: ts.length,
        completed: ts.filter((t) => t.status === "completed").length,
        statuses: count(ts.map((t) => t.status)),
      };
    }),
    log: [...s.messages]
      .reverse()
      .slice(0, 50)
      .map((m) => ({
        ...m,
        fromTitle: titleOf(m.from),
        toTitle: titleOf(m.to),
        task: s.tasks.find((t) => t.id === m.taskId)?.title ?? "",
      })),
    spend: {
      authorizedCents: s.spend.authorizedMonthlyCents,
      spentCents: spentThisMonth(s, now),
      byVendor: spendByVendor(s, now),
    },
  };
}
