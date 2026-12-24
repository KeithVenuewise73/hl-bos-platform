import type { AiProvider } from "@hl-bos/agency-os";

import { scheduleDueWork } from "./employees.ts";
import { assign, unmetDependencies } from "./engine.ts";
import { executeConsultation, executeReview, executeTask } from "./providers.ts";
import { sweep } from "./operations.ts";
import { saveDueReport } from "./report.ts";
import { vendorOf } from "./roles.ts";
import type { FileAceRepository } from "./store.ts";
import type { AceState, Ctx, Vendor } from "./types.ts";

export interface WorkerOptions {
  /** A provider with no entry is served only by its connector; its work waits. There is no stand-in. */
  providers: Partial<Record<Vendor, AiProvider>>;
  ctx: Ctx;
  otherSpendCents?: number;
  reportHourUtc?: number;
  /** Upper bound on model requests in one cycle, whatever the budget would allow. */
  maxCalls?: number;
  isStopped?: () => Promise<boolean>;
}

export interface CycleResult {
  scheduled: number;
  assigned: number;
  calls: number;
  refusals: string[];
  stopped: boolean;
}

/** Hand approved work whose dependencies are met to its owner. */
export function deliverAssignments(s: AceState, c: Ctx): number {
  if (s.stop.active) return 0;
  let n = 0;
  for (const t of s.tasks)
    if (t.status === "approved" && !unmetDependencies(s, t).length) {
      assign(
        s,
        "chief_of_staff",
        t.id,
        { channel: "console", provenance: "Delivered automatically by the ACE worker" },
        c,
      );
      n++;
    }
  return n;
}

const nextCall = (
  s: AceState,
  providers: WorkerOptions["providers"],
  skip: Set<string>,
) => {
  for (const t of [...s.tasks].sort((a, b) => a.priority - b.priority)) {
    if (skip.has(t.id)) continue;
    if (t.status === "blocked" && t.consult) {
      const q = t.consult;
      const provider = providers[vendorOf(s, q.role)];
      if (provider && !q.answeredAt && !q.escalated)
        return { id: t.id, run: executeConsultation, provider };
    }
    const review = t.status === "under_review";
    if (!review && t.status !== "assigned" && t.status !== "revision_required")
      continue;
    const role = review ? t.reviewerRole : t.ownerRole;
    const provider = role && providers[vendorOf(s, role)];
    if (provider)
      return { id: t.id, run: review ? executeReview : executeTask, provider };
  }
  return undefined;
};

/**
 * One unattended pass: schedule due work, deliver it, run and cross-review what has an API provider, and save the
 * morning report. Each request is its own saved step, so a crash loses at most the request in flight, whose budget
 * hold was already saved. Running it again continues from the record.
 */
export async function runCycle(
  repo: FileAceRepository,
  o: WorkerOptions,
): Promise<CycleResult> {
  const result: CycleResult = {
    scheduled: 0,
    assigned: 0,
    calls: 0,
    refusals: [],
    stopped: false,
  };
  await repo.update((s) => {
    sweep(s, o.ctx);
    result.scheduled = scheduleDueWork(s, o.ctx).length;
    result.assigned = deliverAssignments(s, o.ctx);
  });
  // A refused or failed task is left for the next cycle, so one bad task cannot use up this one.
  const skip = new Set<string>();
  const max = o.maxCalls ?? 6;
  while (result.calls < max) {
    const more = await repo.update(async (s) => {
      if (s.stop.active || (await o.isStopped?.())) {
        result.stopped = true;
        return false;
      }
      const next = nextCall(s, o.providers, skip);
      if (!next) return false;
      const done = await next.run(s, next.id, next.provider, o.ctx, {
        persist: (x) => repo.save(x),
        otherSpendCents: o.otherSpendCents ?? 0,
        ...(o.isStopped ? { isStopped: o.isStopped } : {}),
      });
      result.calls++;
      if (!done.done) {
        skip.add(next.id);
        result.refusals.push(done.reason ?? "no answer");
      }
      result.assigned += deliverAssignments(s, o.ctx);
      return true;
    });
    if (!more) break;
  }
  await repo.update((s) => {
    saveDueReport(s, o.reportHourUtc ?? 11, o.ctx);
  });
  return result;
}
