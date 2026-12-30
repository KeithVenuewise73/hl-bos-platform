/** Domain types for the local Agency OS working store. Mirrors the `agency.*` database rules (0062-0066). */

export type FactKind = "verified" | "inferred";

export interface Fact {
  area: string;
  statement: string;
  kind: FactKind;
  sourceUrl?: string;
  /** ISO date the source was read. */
  sourceDate?: string;
  /** Structured value the scorer reads (e.g. powerUnits, vertical), kept next to the readable statement. */
  data?: Record<string, string | number | boolean>;
  /** Which discovery source supplied it (e.g. "fmcsa_census", "chatgpt_discovery"). */
  source?: string;
  /** What the source CLAIMED about its own verification. Never trusted: kind stays inferred until a person verifies. */
  claimed?: "verified" | "inferred";
}

export interface Identifier {
  kind: "dot_number" | "domain" | "phone" | "email_domain" | "other";
  value: string;
}

export interface Company {
  id: string;
  legalName: string;
  website?: string;
  city?: string;
  region?: string;
  identifiers: Identifier[];
  facts: Fact[];
  source: string;
  importedAt: string;
  /** Division holding the single active claim, if any. */
  claimedBy?: string;
  /** Set by a person: not a fit, with a reason. */
  disqualified?: string;
  /** Latest service recommendations (rules or AI), each citing recorded facts. */
  /** Latest AI or template research notes by kind. Advisory only: they never change a score, a stage or an approval. */
  briefs?: Record<string, { at: string; writer: string; text: string }>;
  recommendations?: {
    serviceId: string;
    confidence: "verified" | "inferred";
    reason: string;
    evidence: number[];
    advertisable: boolean;
    source: "rules" | "ai";
  }[];
  /** Every discovery record that mentioned this company, kept as received. */
  discoveries?: {
    source: string;
    discoveredAt: string;
    claimedVerification: string;
    pipeline: Pipeline;
    /** Kind of source: fmcsa, website, job_posting, directory, linkedin, safety_compliance, government_contract, expansion_announcement, industry_publication, chatgpt_export, manual, other. */
    sourceType?: string;
    /** Date the source last checked the facts. */
    verifiedAt?: string;
    /** Needs the source claims the company has. Claims, not findings. */
    businessNeeds?: string[];
    /** Catalog ids the source suggests. A suggestion is never an approval to advertise. */
    suggestedProducts?: string[];
  }[];
}

export type Pipeline =
  | "hscs_consulting"
  | "hscs_driver_recruitment"
  | "herman_legacy_digital"
  | "hlg_bti"
  | "venuewise_sports_intelligence"
  | "five_star_sports_media";
export const PIPELINES: Pipeline[] = [
  "hscs_consulting",
  "hscs_driver_recruitment",
  "herman_legacy_digital",
  "hlg_bti",
  "venuewise_sports_intelligence",
  "five_star_sports_media",
];

export interface Contact {
  id: string;
  companyId: string;
  fullName?: string;
  roleTitle?: string;
  email?: string;
  /** Where the contact came from, e.g. "FMCSA census filing". */
  source?: string;
  /** A person confirmed this contact's role from a public source. */
  roleVerified?: boolean;
}

export type DraftStatus = "draft" | "approved" | "rejected" | "sent";

export interface Draft {
  id: string;
  companyId: string;
  contactId: string;
  division: string;
  subject: string;
  body: string;
  /** Which approved wording this draft came from. */
  template?: string;
  /** What kind of message this is. */
  kind?: string;
  /** "template" or the AI provider that wrote it. */
  writer?: string;
  status: DraftStatus;
  createdAt: string;
  decidedBy?: string;
  decidedAt?: string;
  rejectReason?: string;
  sentAt?: string;
  sentNote?: string;
}

export interface FollowUp {
  id: string;
  companyId: string;
  due: string;
  note: string;
  doneAt?: string;
}

export interface Suppression {
  email: string;
  reason: string;
  at: string;
}

export interface AuditEvent {
  at: string;
  actor: string;
  type: string;
  refId: string;
  detail?: string;
}

export interface ScorePart {
  rule: string;
  points: number;
  max: number;
  evidence: string;
}

export type Priority = "high" | "medium" | "low" | "needs_research" | "excluded";

export interface Score {
  companyId: string;
  version: string;
  /** Company fit, purchasing intent and evidence completeness, each 0-100 or null when nothing behind them is known. */
  fit?: number | null;
  intent?: number | null;
  completeness?: number;
  /** How well the facts behind the score are proven: 100 = all verified, 50 = all inferred, null = no facts used. */
  confidence?: number | null;
  /** Basic eligibility, judged apart from commercial opportunity. */
  eligibility?: { status: "eligible" | "ineligible" | "unknown"; reason: string };
  priority?: Priority;
  /** A person's override of the computed priority, with a reason. */
  override?: { priority: Priority; reason: string; by: string; at: string };
  /** 0-100 over the rules that could be checked; null when too little is known. */
  value: number | null;
  points: number;
  checkedMax: number;
  parts: ScorePart[];
  /** Rules that could not be checked, never scored as zero. */
  unknown: string[];
  scoredAt: string;
}

export interface AgencyState {
  companies: Company[];
  contacts: Contact[];
  drafts: Draft[];
  followUps: FollowUp[];
  suppressions: Suppression[];
  scores: Score[];
  events: AuditEvent[];
  opportunities?: Opportunity[];
  revenue?: RevenueEntry[];
  /** Driver-recruitment research queue, by company id. Employers only. See recruitment.ts. */
  recruiting?: Record<string, import("./recruitment.ts").RecruitRecord>;
  aiUsage?: AiUsage[];
  /** AI employee work: queued, running, awaiting approval, done. See agents.ts. */
  agentTasks?: import("./agents.ts").AgentTask[];
  /** Owner edits and approvals of launch offers, by offer id. Environment-local; activates nothing in production. */
  catalog?: Record<string, import("./catalog.ts").Offer>;
  proposals?: Proposal[];
  /** Offers for HLG's own software, added when a product passes release validation. */
  productOffers?: import("./catalog.ts").Offer[];
  /** Money spent on a product. */
  expenses?: import("./software.ts").Expense[];
  /** Opportunities whose subscription ended (churn). */
  churned?: { opportunityId: string; at: string }[];
  /** Sender details a person has set. Without a postal address nothing can be prepared for sending. */
  settings?: {
    senderName?: string;
    senderTitle?: string;
    postalAddress?: string;
    /** Scoring weights and thresholds, edited in the console. Missing values use the defaults. */
    scoring?: Partial<ScoringConfig>;
    /** Messages a person may mark sent per day. */
    dailySendLimit?: number;
    /** Days after a send for each follow-up step. */
    followUpDays?: number[];
    /** Services a person has cleared for mention in outreach (by catalog id). */
    outreachServices?: string[];
    ai?: Partial<AiBudget>;
    /** Owner-edited close probabilities by stage (0 to 1). Missing stages use the planning defaults. */
    stageProbability?: Partial<Record<Stage, number>>;
    /** Monthly AI spend cap per AI employee, in cents. Missing means only the overall AI budget applies. */
    agentMonthlyCapCents?: Record<string, number>;
    /** Legal-matrix item numbers a named reviewer has cleared (compliance.ts). Empty until a reviewer is appointed. */
    legalCleared?: number[];
  };
}

export const emptyState = (): AgencyState => ({
  companies: [],
  contacts: [],
  drafts: [],
  followUps: [],
  suppressions: [],
  scores: [],
  events: [],
});

/** Persistence seam: a file in the console, memory in tests, the database later. */
export interface AgencyRepository {
  load(): Promise<AgencyState>;
  save(state: AgencyState): Promise<void>;
}

export class MemoryRepository implements AgencyRepository {
  private s: AgencyState;
  constructor(initial: AgencyState = emptyState()) {
    this.s = structuredClone(initial);
  }
  load() {
    return Promise.resolve(structuredClone(this.s));
  }
  save(state: AgencyState) {
    this.s = structuredClone(state);
    return Promise.resolve();
  }
}

export interface ScoringConfig {
  weights: {
    need: number;
    pain: number;
    alignment: number;
    /** Company and fleet profile. */
    profile: number;
    revenue: number;
    access: number;
    geo: number;
  };
  /** Overall score needed for "high". */
  highPriority: number;
  mediumPriority: number;
  /** Estimated first-year opportunity value that earns the full revenue-potential score. A placeholder until sales history exists. */
  targetValueCents: number;
  /** Evidence completeness (0-100) below which a company is "needs research", whatever its score. */
  minCompleteness: number;
  targetStates: string[];
}

export const STAGES = [
  "discovered",
  "researching",
  "qualified",
  "outreach_approved",
  "contacted",
  "responded",
  "meeting_scheduled",
  "proposal_submitted",
  "negotiation",
  "verbal_agreement",
  "closed_won",
  "closed_lost",
  "nurture",
] as const;
export type Stage = (typeof STAGES)[number];

export interface Opportunity {
  id: string;
  companyId: string;
  pipeline: Pipeline;
  /** Service catalog id this opportunity is for, if known. */
  service?: string;
  /** HLG software product key, when this opportunity sells one. */
  product?: string;
  stage: Stage;
  /** Expected revenue in cents over the first year. Unset means not estimated, never zero. */
  valueCents?: number;
  /** Probability 0-1 set by a person; otherwise the stage default applies. */
  probability?: number;
  createdAt: string;
  updatedAt: string;
  closedReason?: string;
  /** Where valueCents comes from: typed by a person, or worked out from the lines below. */
  valueBasis?: "manual" | "lines";
  /** Expected close date (YYYY-MM-DD). Unset means unknown. */
  expectedClose?: string;
  /** Structured estimate. An ESTIMATE only: not a quotation, not contracted, not earned, not collected. */
  lines?: OpportunityLine[];
}

/**
 * One product or service within an opportunity. Every money field is optional: unset means UNKNOWN, never zero.
 * Placement and commission are alternative ways of being paid for the same service, so a line holds only one of them.
 */
export interface OpportunityLine {
  id: string;
  serviceId: string;
  quantity: number;
  /** One-time or setup revenue, per unit. */
  oneTimeCents?: number;
  /** Recurring revenue per unit per month. */
  recurringMonthlyCents?: number;
  /** Months of recurring revenue counted in the estimate (default 12). */
  recurringMonths?: number;
  /** Placement fee per placement. */
  placementCents?: number;
  /** Expected commission in total for this line. */
  commissionCents?: number;
  /** What this estimate assumes. At least one is required. */
  assumptions: string[];
  /** Recorded facts or sources it rests on. */
  evidence: string[];
}

export type BillingKind =
  "one_time" | "setup" | "subscription" | "retainer" | "commission" | "placement_fee";
/** "invoiced" is billed but not paid. Only "received" is collected money. */
export type RevenueKind = "contracted" | "invoiced" | "earned" | "received";

export interface RevenueEntry {
  id: string;
  opportunityId: string;
  kind: RevenueKind;
  billing: BillingKind;
  amountCents: number;
  /** Where the money was recognised: "agency_os", "driver_recruitment", etc. */
  platform: string;
  /** Invoice, payment or placement reference. A reference can be recognised once, whatever the platform. */
  ref: string;
  at: string;
  recordedBy: string;
}

export interface AiBudget {
  enabled: boolean;
  dailyCalls: number;
  dailyCostCents: number;
  /** Hard monthly spend limit in cents. Never above APPROVED_MONTHLY_CEILING_CENTS. */
  monthlyCostCents: number;
  /** Percent of the monthly limit at which a warning shows. */
  alertAtPercent: number;
  maxOutputTokens: number;
  model: string;
  /** What the provider charges, in cents per million tokens. Set by a person; AI stays off until both are set so cost can be tracked. */
  inputCentsPerMTok: number;
  outputCentsPerMTok: number;
}

export interface AiUsage {
  at: string;
  purpose: string;
  /** Which AI employee (or tool) caused this spend. Unattributed spend shows as "unassigned". */
  agent?: string;
  provider: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  costCents: number;
  /** True when the template or rules answered instead, with the reason. */
  fellBack?: string;
  /** Unique id so a person can resolve an unsettled entry. */
  id?: string;
  /**
   * reserved: the worst-case cost is held before the request is made. settled: actual tokens recorded.
   * unsettled: the request failed in a way where billing is unknown; the reservation stays counted until a person
   * resolves it. released: the provider confirmed it did not process the request; nothing is counted.
   * Entries from before this field existed have no status and count their recorded cost.
   */
  status?: "reserved" | "settled" | "unsettled" | "released";
  /** The worst-case cost held for this request, in cents. */
  reservedCents?: number;
  /** The agent task that caused this spend, so cost can be attributed to one piece of work. */
  taskId?: string;
}

export type ProposalStatus = "draft" | "approved" | "sent" | "accepted" | "declined";
export interface Proposal {
  id: string;
  opportunityId: string;
  title: string;
  body: string;
  lines: {
    serviceId: string;
    description: string;
    amountCents: number;
    billing: BillingKind;
  }[];
  /** True when it prices anything not yet approved for use. Such a proposal cannot be approved. */
  provisionalPricing: boolean;
  totalCents: number;
  status: ProposalStatus;
  createdAt: string;
  approvedBy?: string;
}
