/**
 * The CEO's decision. It is the only thing that can start a build: research and recommendations have no path to it.
 */
import { randomUUID } from "node:crypto";

import type { Prospectus } from "./prospectus";
import { record, type Decision, type DecisionKind, type LifecycleState } from "./state";

export const DECISION_LABEL: Record<DecisionKind, string> = {
  approve: "Approve",
  research: "Request additional research",
  revisions: "Request revisions",
  defer: "Defer",
  reject: "Reject",
};

export const currentProspectus = (
  s: LifecycleState,
  key: string,
): Prospectus | undefined => s.prospectuses.filter((p) => p.key === key).at(-1);

export const latestDecision = (s: LifecycleState, key: string): Decision | undefined =>
  s.decisions.filter((d) => d.opportunityKey === key).at(-1);

/** Adds a new version only when the content changed, so re-running research does not disturb a decision. */
export function saveProspectus(s: LifecycleState, p: Prospectus, now: Date): boolean {
  if (currentProspectus(s, p.key)?.hash === p.hash) return false;
  s.prospectuses.push(p);
  record(s, now, "research", "prospectus_generated", p.key, p.hash);
  return true;
}

export interface DecideInput {
  key: string;
  decision: DecisionKind;
  by: string;
  /** The reference shown on the page the person decided from. */
  prospectusHash: string;
  note?: string;
}

export function decide(
  s: LifecycleState,
  a: DecideInput,
  approvers: string[],
  now: Date,
): { message: string; jobId: string | null } {
  if (!approvers.includes(a.by))
    throw new Error("Only the CEO can make this decision.");
  const p = currentProspectus(s, a.key);
  if (!p) throw new Error("There is no prospectus for that opportunity.");
  if (p.hash !== a.prospectusHash)
    throw new Error(
      "The prospectus changed since you opened it. Read the new version first.",
    );
  const decision: Decision = {
    id: randomUUID(),
    opportunityKey: a.key,
    prospectusHash: p.hash,
    decision: a.decision,
    by: a.by,
    at: now.toISOString(),
    note: (a.note ?? "").trim().slice(0, 500),
  };
  const open = s.jobs.find((j) => j.opportunityKey === a.key && j.status !== "failed");
  if (a.decision === "approve" && open)
    return {
      message: "Already approved. No second build was started.",
      jobId: open.id,
    };
  s.decisions.push(decision);
  record(s, now, a.by, `ceo_${a.decision}`, a.key, p.hash);
  if (a.decision !== "approve") {
    // Changing one's mind stops whatever has not been released yet.
    let stopped = 0;
    for (const j of s.jobs) {
      if (
        j.opportunityKey !== a.key ||
        j.status === "failed" ||
        j.status === "released"
      )
        continue;
      j.status = "failed";
      j.issues = [`Stopped: the CEO chose ${DECISION_LABEL[a.decision]}.`];
      j.updatedAt = now.toISOString();
      record(s, now, "factory", "job_stopped", j.id, a.key);
      stopped += 1;
    }
    return {
      message: `Recorded: ${DECISION_LABEL[a.decision]}.${stopped ? " The build was stopped." : ""}`,
      jobId: null,
    };
  }
  const job = {
    id: randomUUID(),
    opportunityKey: a.key,
    decisionId: decision.id,
    prospectusHash: p.hash,
    status: "queued" as const,
    steps: [],
    attempts: 0,
    issues: [],
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    nonproduction: p.nonproduction,
  };
  s.jobs.push(job);
  record(s, now, "factory", "job_queued", job.id, a.key);
  return { message: "Approved. The Factory has the job.", jobId: job.id };
}
