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
}

export interface Contact {
  id: string;
  companyId: string;
  fullName?: string;
  roleTitle?: string;
  email?: string;
  /** Where the contact came from, e.g. "FMCSA census filing". */
  source?: string;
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

export interface Score {
  companyId: string;
  version: string;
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
  /** Sender details a person has set. Without a postal address nothing can be prepared for sending. */
  settings?: { senderName?: string; senderTitle?: string; postalAddress?: string };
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
