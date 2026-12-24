import { dashboard, priorityOf, type AgencyState } from "@hl-bos/agency-os";

export interface BdmBrief {
  /** False when the Agency holds nothing to work from. */
  hasData: boolean;
  counts: [label: string, n: number][];
  unclaimed: string[];
  followUps: string[];
  drafts: string[];
}

/** The Business Development Manager's daily brief, from Agency records only. No AI is used and nothing is sent. */
export function bdmBrief(state: AgencyState, now: Date): BdmBrief {
  const d = dashboard(state, {}, now);
  const name = new Map(state.companies.map((c) => [c.id, c.legalName]));
  const of = (id: string) => name.get(id) ?? "Unknown company";
  const high = new Set(
    state.scores.filter((s) => priorityOf(s) === "high").map((s) => s.companyId),
  );
  return {
    hasData: state.companies.length > 0,
    counts: [
      ["Companies on record", state.companies.length],
      ["Qualified opportunities", d.qualified],
      ["Need research", d.needsResearch],
      ["Drafts waiting for your approval", d.awaitingApproval],
      ["Follow-ups due", d.followUpsDue],
      ["Responses", d.responses],
      ["Meetings scheduled", d.meetings],
    ],
    unclaimed: state.companies
      .filter((c) => high.has(c.id) && !c.claimedBy && !c.disqualified)
      .slice(0, 5)
      .map((c) => c.legalName),
    followUps: state.followUps
      .filter((f) => !f.doneAt && f.due <= now.toISOString())
      .sort((a, b) => a.due.localeCompare(b.due))
      .slice(0, 5)
      .map((f) => `${of(f.companyId)}: ${f.note} (due ${f.due.slice(0, 10)})`),
    drafts: state.drafts
      .filter((x) => x.status === "draft")
      .slice(0, 5)
      .map((x) => `${of(x.companyId)}: ${x.subject}`),
  };
}
