/** The lifecycle record: what was found, what was proposed, what the CEO decided, and what the Factory did. */
import type { CommercialProduct } from "./commercial";
import type { Prospectus } from "./prospectus";

export type DecisionKind = "approve" | "research" | "revisions" | "defer" | "reject";

export interface Decision {
  id: string;
  opportunityKey: string;
  /** The exact prospectus that was decided on. */
  prospectusHash: string;
  decision: DecisionKind;
  by: string;
  at: string;
  note: string;
}

export type StepName =
  | "specification"
  | "reconciliation"
  | "scaffold"
  | "assemble"
  | "unit_tests"
  | "integration_tests"
  | "security"
  | "acceptance"
  | "artifacts"
  | "documentation"
  | "report";

export type JobStatus =
  | "queued"
  | "running"
  /** The assembled part works, but requirements remain that need a developer. Not a completed product. */
  | "needs_development"
  | "failed"
  /** Built and every check passed; waiting for release validation. */
  | "ready_for_release"
  | "released";

export interface StepRecord {
  step: StepName;
  status: "passed" | "failed";
  at: string;
  attempt: number;
  detail: string;
}

export interface FactoryJob {
  id: string;
  opportunityKey: string;
  decisionId: string;
  prospectusHash: string;
  status: JobStatus;
  steps: StepRecord[];
  attempts: number;
  /** While set and in the future, another worker must not pick the job up. */
  leaseUntil?: string;
  workspace?: string;
  branch?: string;
  commit?: string;
  issues: string[];
  createdAt: string;
  updatedAt: string;
  nonproduction: boolean;
}

export interface ProductRelease {
  key: string;
  name: string;
  jobId: string;
  version: string;
  releasedAt: string;
  developed: boolean;
  tested: boolean;
  deployed: boolean;
  commerciallyAvailable: boolean;
  nonproduction: boolean;
}

export interface LogEntry {
  at: string;
  actor: string;
  type: string;
  ref: string;
  detail: string;
}

export interface LifecycleState {
  products: CommercialProduct[];
  prospectuses: Prospectus[];
  decisions: Decision[];
  jobs: FactoryJob[];
  releases: ProductRelease[];
  log: LogEntry[];
}

export const emptyLifecycle = (): LifecycleState => ({
  products: [],
  prospectuses: [],
  decisions: [],
  jobs: [],
  releases: [],
  log: [],
});

export interface LifecycleRepository {
  load(): Promise<LifecycleState>;
  save(state: LifecycleState): Promise<void>;
}

export const record = (
  s: LifecycleState,
  now: Date,
  actor: string,
  type: string,
  ref: string,
  detail = "",
): void => {
  s.log.push({ at: now.toISOString(), actor, type, ref, detail });
};
