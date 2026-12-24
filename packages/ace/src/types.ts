import type { AiUsage } from "@hl-bos/agency-os";

/** Who makes the model. A role is assigned to one, and the assignment is configurable. */
export type Vendor = "openai" | "anthropic";

/**
 * How a message actually travelled. Every message carries one, so a rehearsal can never be read as a real exchange.
 * simulated: written by the engine or a mock, no AI service involved. github_bridge: carried by hand through files or
 * the console; authorship cannot be verified by software. connector: submitted to the ACE hub by a client holding that
 * provider's key, so the provider slot is authenticated but the model behind it is not. live_api: returned by a
 * provider API call.
 */
export type Channel =
  "simulated" | "github_bridge" | "connector" | "live_api" | "console";

export type RoleKey =
  | "chief_of_staff"
  | "coo"
  | "cso"
  | "cto"
  | "cfo"
  | "cmo"
  | "cro"
  | "vp_engineering"
  | "director_qa";

export interface RoleAssignment {
  role: RoleKey;
  vendor: Vendor;
}

/** "ceo" is the only person. Agents are named by role. */
export type Party = RoleKey | "ceo";

export interface Actor {
  kind: "person" | "agent" | "system";
  party: Party | "system";
}

export type TaskStatus =
  | "proposed"
  | "awaiting_approval"
  | "approved"
  | "assigned"
  | "in_progress"
  | "blocked"
  | "under_review"
  | "revision_required"
  | "completed"
  | "rejected"
  | "cancelled";

/** Actions that need the CEO before work may start. */
export type ApprovalCategory =
  | "new_product_build"
  | "production_deploy"
  | "production_db_change"
  | "financial_commitment"
  | "external_communication"
  | "purchase"
  | "spend_limit_increase"
  | "merge_to_main"
  | "access_change"
  | "destructive_production_action"
  | "repository_visibility"
  | "pricing_and_terms"
  | "business_decision"
  | "security_risk_decision"
  | "infrastructure_change"
  | "high_risk_production_change"
  | "unclassified";

export interface Reference {
  title: string;
  /** A repository path, pull request or URL. */
  uri: string;
  /** Commit the reference was read at, when it is a file or pull request. */
  commit?: string;
}

export type MessageType =
  | "assignment"
  | "acknowledgment"
  | "clarification_request"
  | "response"
  | "review"
  | "approval_request"
  | "decision"
  | "escalation"
  | "note";

export interface Message {
  id: string;
  threadId: string;
  taskId: string;
  from: Party;
  to: Party;
  type: MessageType;
  body: string;
  refs: Reference[];
  channel: Channel;
  /** Plain words: where this text really came from. */
  provenance: string;
  at: string;
}

export const REVIEW_DIMENSIONS = [
  "requirements",
  "technical_quality",
  "security",
  "financial",
  "commercial_readiness",
  "test_evidence",
  "unresolved_risks",
] as const;
export type ReviewDimension = (typeof REVIEW_DIMENSIONS)[number];
export type Rating = "pass" | "concern" | "fail" | "not_assessed";

export interface Review {
  by: RoleKey;
  vendor: Vendor;
  channel: Channel;
  verdict: "approve" | "revise" | "reject";
  findings: Record<ReviewDimension, { rating: Rating; note: string }>;
  at: string;
}

export interface Deliverable {
  body: string;
  refs: Reference[];
  by: RoleKey;
  vendor: Vendor;
  channel: Channel;
  at: string;
}

/**
 * How far a completion can be trusted. independent: another vendor reviewed it over the bridge or a live API.
 * simulated: the review or the work was a rehearsal. unreviewed: no review was required.
 */
export type Assurance = "independent" | "simulated" | "unreviewed";

export interface Task {
  id: string;
  /** Duplicate prevention: creating the same key again returns the first task. */
  key: string;
  title: string;
  brief: string;
  division: string;
  initiative?: string;
  productKey?: string;
  ownerRole: RoleKey;
  reviewerRole?: RoleKey;
  needs: ApprovalCategory[];
  /** Delegated changes that may finish only with tests, a rollback and an independent review. */
  safeguards?: string[];
  dependsOn: string[];
  status: TaskStatus;
  attempts: number;
  maxAttempts: number;
  revisions: number;
  maxRevisions: number;
  /** 1 is worked first. Revenue work is 1. */
  priority: number;
  /** One question per task goes to the other provider before Keith. */
  consult?: {
    role: RoleKey;
    question: string;
    at: string;
    answeredAt?: string;
    escalated?: boolean;
  };
  /** Already handed to the other provider once. */
  reassigned?: boolean;
  deliverable?: Deliverable;
  reviews: Review[];
  assurance?: Assurance;
  blockedReason?: string;
  /** The system that owns the underlying work. ACE tracks it and does not copy it. */
  links: Reference[];
  createdAt: string;
  updatedAt: string;
  history: {
    at: string;
    from: TaskStatus;
    to: TaskStatus;
    by: string;
    reason?: string;
  }[];
}

export interface Approval {
  id: string;
  taskId: string;
  categories: ApprovalCategory[];
  summary: string;
  recommendation?: string;
  evidence?: string[];
  status: "pending" | "approved" | "rejected";
  requestedAt: string;
  decidedAt?: string;
  reason?: string;
}

export interface Escalation {
  id: string;
  taskId: string;
  reason: string;
  at: string;
  resolvedAt?: string;
}

export type Visibility = "public" | "internal" | "restricted";

export interface KnowledgeItem {
  id: string;
  category:
    | "division"
    | "objective"
    | "specification"
    | "product"
    | "pricing"
    | "decision"
    | "standard";
  title: string;
  body: string;
  sources: Reference[];
  visibility: Visibility;
  version: number;
  updatedAt: string;
  history: { version: number; title: string; body: string; updatedAt: string }[];
}

export interface VendorSettings {
  model: string;
  inputCentsPerMTok: number;
  outputCentsPerMTok: number;
  monthlyCapCents: number;
}

export interface SpendSettings {
  /** Set only by recordSpendAuthorization, by the CEO. Without it no paid request is made. */
  authorizedMonthlyCents: number;
  authorizedAt?: string;
  perTaskCapCents: number;
  dailyCalls: number;
  maxOutputTokens: number;
  vendors: Record<Vendor, VendorSettings>;
}

export interface AuditEntry {
  seq: number;
  at: string;
  actor: string;
  action: string;
  ref: string;
  detail: string;
  prevHash: string;
  hash: string;
}

export interface AceState {
  version: 1;
  /** Bumped on every save; a stale save is refused. */
  revision: number;
  roles: RoleAssignment[];
  tasks: Task[];
  messages: Message[];
  approvals: Approval[];
  escalations: Escalation[];
  knowledge: KnowledgeItem[];
  usage: AiUsage[];
  spend: SpendSettings;
  stop: { active: boolean; at?: string; reason?: string };
  audit: AuditEntry[];
  /** Morning reports, one a day, newest last. */
  reports: { date: string; at: string; markdown: string }[];
  /** AI employee ids whose daily work is scheduled. */
  activeEmployees: string[];
}

export interface Ctx {
  now: () => Date;
  newId: () => string;
}

export const PERSON: Actor = { kind: "person", party: "ceo" };
export const SYSTEM: Actor = { kind: "system", party: "system" };
export const agent = (role: RoleKey): Actor => ({ kind: "agent", party: role });
