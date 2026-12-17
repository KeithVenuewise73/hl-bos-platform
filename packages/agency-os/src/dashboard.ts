import { forecast, type Forecast } from "./pipeline.ts";
import { priorityOf } from "./score.ts";
import type { AgencyState, BillingKind, Pipeline, Stage } from "./types.ts";

export interface DashboardFilter {
  /** Business division (commercial pipeline). */
  pipeline?: Pipeline;
  /** Product or service, by catalog id. */
  service?: string;
  stage?: Stage;
}

export interface Dashboard {
  filter: DashboardFilter;
  /** Opportunities at "discovered". */
  newProspects: number;
  qualified: number;
  needsResearch: number;
  awaitingApproval: number;
  followUpsDue: number;
  responses: number;
  meetings: number;
  proposalsOutstanding: number;
  forecast: Forecast;
  /** Amounts by money kind for placement fees and commissions, kept separate from other revenue. */
  placementFees: Record<"contracted" | "earned" | "received", number>;
  commissions: Record<"contracted" | "earned" | "received", number>;
  /** Plain statement of what the numbers cover. */
  scope: string;
}

/**
 * The owner's revenue action center. Counts come from recorded opportunities, drafts, follow-ups, proposals and
 * revenue entries only; nothing is estimated or filled in. A filter narrows every figure to the matching opportunities
 * (and to the companies they belong to).
 */
export function dashboard(
  state: AgencyState,
  filter: DashboardFilter,
  now: Date,
): Dashboard {
  const all = state.opportunities ?? [];
  const opps = all.filter(
    (o) =>
      (!filter.pipeline || o.pipeline === filter.pipeline) &&
      (!filter.service || o.service === filter.service) &&
      (!filter.stage || o.stage === filter.stage),
  );
  const filtered = !!(filter.pipeline || filter.service || filter.stage);
  const ids = new Set(opps.map((o) => o.id));
  const companyIds = new Set(
    filtered ? opps.map((o) => o.companyId) : state.companies.map((c) => c.id),
  );
  const at = (st: Stage) => opps.filter((o) => o.stage === st).length;

  const sub: AgencyState = {
    ...state,
    opportunities: opps,
    revenue: (state.revenue ?? []).filter((r) => ids.has(r.opportunityId)),
  };
  const sum = (billing: BillingKind) => {
    const out = { contracted: 0, earned: 0, received: 0 };
    for (const r of sub.revenue ?? [])
      if (r.billing === billing) out[r.kind] += r.amountCents;
    return out;
  };

  return {
    filter,
    newProspects: at("discovered"),
    qualified: at("qualified"),
    needsResearch: state.scores.filter(
      (s) => companyIds.has(s.companyId) && priorityOf(s) === "needs_research",
    ).length,
    awaitingApproval: state.drafts.filter(
      (d) => d.status === "draft" && companyIds.has(d.companyId),
    ).length,
    followUpsDue: state.followUps.filter(
      (f) => !f.doneAt && f.due <= now.toISOString() && companyIds.has(f.companyId),
    ).length,
    responses: at("responded"),
    meetings: at("meeting_scheduled"),
    proposalsOutstanding: (state.proposals ?? []).filter(
      (p) =>
        ids.has(p.opportunityId) &&
        (p.status === "draft" || p.status === "approved" || p.status === "sent"),
    ).length,
    forecast: forecast(sub),
    placementFees: sum("placement_fee"),
    commissions: sum("commission"),
    scope: filtered
      ? "Filtered: only the matching opportunities and their companies."
      : "All opportunities and companies.",
  };
}
