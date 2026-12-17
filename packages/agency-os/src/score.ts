import type {
  AgencyState,
  Company,
  Contact,
  Fact,
  Opportunity,
  Priority,
  Score,
  ScorePart,
  ScoringConfig,
} from "./types.ts";

export const SCORE_VERSION = "hscs-qualification-0.3.0";

export const DEFAULT_SCORING: ScoringConfig = {
  weights: {
    need: 20,
    pain: 25,
    alignment: 15,
    profile: 15,
    revenue: 10,
    access: 10,
    geo: 5,
  },
  highPriority: 70,
  mediumPriority: 50,
  targetValueCents: 1_000_000,
  minCompleteness: 60,
  targetStates: ["NY"],
};

/** Fact areas that count as active need or buying signals. */
export const NEED_AREAS = [
  "trigger",
  "vacancy",
  "expansion",
  "announcement",
  "contract",
  "hiring",
  "technology_change",
];
/** Fact areas for operational pain points. Inferred pain is a hypothesis, never an established fact. */
export const PAIN_AREAS = ["pain", "review", "inefficiency"];

const VERTICAL_WORDS = [
  "transport",
  "logistic",
  "freight",
  "trucking",
  "distribution",
  "warehous",
  "last-mile",
  "last mile",
  "fleet",
  "delivery",
  "3pl",
  "fulfillment",
  "cold chain",
  "cold-chain",
];
const DECISION_ROLES = [
  /\b(owner|founder|president|ceo|chief executive|principal|partner)\b/i,
  /\b(coo|chief operating)\b/i,
  /\b(vp|vice president)\b.*\b(operations|transportation|logistics|supply)/i,
  /\bdirector\b.*\b(operations|transportation|logistics|fleet|warehouse|distribution)/i,
  /\b(fleet|transportation|warehouse|distribution|plant) manager\b/i,
  /\bcompany officer\b/i,
];

/**
 * Basic eligibility, kept apart from the commercial score: is this the kind of business HLG can serve at all?
 * Unknown is not ineligible.
 */
export function eligibilityOf(
  company: Company,
  vertical?: Fact,
): NonNullable<Score["eligibility"]> {
  if (company.disqualified)
    return {
      status: "ineligible",
      reason: `Marked not a fit: ${company.disqualified}`,
    };
  if (!vertical)
    return { status: "unknown", reason: "Business type not yet established." };
  const passenger = /passenger|school|bus\b/.test(
    String(vertical.data?.["classdef"] ?? "").toLowerCase(),
  );
  if (passenger)
    return { status: "ineligible", reason: "Passenger or school-bus carrier." };
  return { status: "eligible", reason: vertical.statement };
}

/** Validate and normalise a config; throws a plain-English reason when it cannot be used. */
export function resolveConfig(partial?: Partial<ScoringConfig>): ScoringConfig {
  const c: ScoringConfig = {
    ...DEFAULT_SCORING,
    ...partial,
    weights: { ...DEFAULT_SCORING.weights },
  };
  for (const k of Object.keys(
    DEFAULT_SCORING.weights,
  ) as (keyof ScoringConfig["weights"])[]) {
    const v = partial?.weights?.[k];
    if (v !== undefined) c.weights[k] = v;
  }
  const w = Object.values(c.weights);
  if (w.some((x) => !Number.isFinite(x) || x < 0))
    throw new Error("Scoring weights must be numbers of zero or more.");
  const total = w.reduce((a, b) => a + b, 0);
  if (total <= 0) throw new Error("At least one scoring weight must be above zero.");
  for (const k of Object.keys(c.weights) as (keyof ScoringConfig["weights"])[])
    c.weights[k] = (c.weights[k] * 100) / total;
  if (!Number.isInteger(c.targetValueCents) || c.targetValueCents < 1)
    throw new Error(
      "The target opportunity value must be a positive whole number of cents.",
    );
  for (const k of ["highPriority", "mediumPriority", "minCompleteness"] as const)
    if (!Number.isFinite(c[k]) || c[k] < 0 || c[k] > 100)
      throw new Error("Thresholds must be between 0 and 100.");
  if (c.mediumPriority > c.highPriority)
    throw new Error("The medium threshold cannot be above the high threshold.");
  c.targetStates = c.targetStates
    .map((s) => s.trim().toUpperCase())
    .filter((s) => /^[A-Z]{2}$/.test(s));
  return c;
}

const signalStrength = (fs: Fact[]) =>
  Math.min(1, fs.reduce((a, f) => a + (f.kind === "verified" ? 1 : 0.5), 0) / 2);
const isDm = (c: Contact) =>
  !!c.roleTitle && DECISION_ROLES.some((r) => r.test(c.roleTitle!));

type CompKey = keyof ScoringConfig["weights"];
interface Comp {
  key: CompKey;
  rule: string;
  /** 0-1, or null when it cannot be checked. */
  ratio: number | null;
  evidence: string;
}

/**
 * Opportunity score, from the owner's weighted model: operational pain and business needs 25, purchase intent and trigger
 * events 20, service alignment 15, company and fleet profile 15, revenue potential 10, decision-maker access 10, geography
 * 5 (configurable). Basic eligibility is judged separately and an evidence-confidence figure is reported beside the score. Every point names its evidence. A component whose
 * input is unknown is "not checked" and is never counted as zero. Three separate measures come out:
 * company fit (alignment, revenue, access, geography), purchasing intent (need, pain) and evidence completeness (the
 * share of the model that could be checked). A company with too little evidence is "needs research" however high it
 * scores, and "high" additionally needs at least one verified buying signal. No AI is involved.
 */
export function scoreCompany(
  company: Company,
  contacts: Contact[],
  now: Date,
  cfgIn?: Partial<ScoringConfig>,
  opportunities: Opportunity[] = [],
): Score {
  const cfg = resolveConfig(cfgIn);
  const mine = contacts.filter((c) => c.companyId === company.id);
  const need = company.facts.filter((f) => NEED_AREAS.includes(f.area));
  const pain = company.facts.filter((f) => PAIN_AREAS.includes(f.area));
  const v = company.facts.find((f) => f.area === "vertical");
  const fleet = company.facts.find(
    (f) => f.area === "fleet" && typeof f.data?.["powerUnits"] === "number",
  );
  const dm = mine.find(isDm);

  const comps: Comp[] = [
    {
      key: "need",
      rule: "Purchase intent and trigger events",
      ratio: need.length ? signalStrength(need) : null,
      evidence: need
        .map((f) => `${f.kind}: ${f.statement}`)
        .join(" | ")
        .slice(0, 300),
    },
    {
      key: "pain",
      rule: "Operational pain and business needs (inferred pain is a hypothesis, not a finding)",
      ratio: pain.length ? signalStrength(pain) : null,
      evidence: pain
        .map((f) => `${f.kind}: ${f.statement}`)
        .join(" | ")
        .slice(0, 300),
    },
    (() => {
      if (!v)
        return {
          key: "alignment" as const,
          rule: "Service alignment: freight, logistics or distribution operator",
          ratio: null,
          evidence: "",
        };
      const text = `${String(v.data?.["vertical"] ?? "")} ${v.statement}`.toLowerCase();
      const passenger = /passenger|school|bus\b/.test(
        String(v.data?.["classdef"] ?? "").toLowerCase(),
      );
      return {
        key: "alignment" as const,
        rule: "Service alignment: freight, logistics or distribution operator",
        ratio: !passenger && VERTICAL_WORDS.some((w) => text.includes(w)) ? 1 : 0,
        evidence: v.statement,
      };
    })(),
    (() => {
      const rule =
        "Company and fleet profile: fleet size (mid-market 20-500 power units)";
      if (!fleet) return { key: "profile" as const, rule, ratio: null, evidence: "" };
      const n = fleet.data!["powerUnits"] as number;
      return {
        key: "profile" as const,
        rule,
        ratio: n >= 20 && n <= 500 ? 1 : n > 500 ? 0.6 : 0.3,
        evidence: fleet.statement,
      };
    })(),
    (() => {
      const rule =
        "Revenue potential: estimated first-year value of this company's best open opportunity";
      const best = opportunities
        .filter(
          (o) =>
            o.companyId === company.id &&
            o.stage !== "closed_won" &&
            o.stage !== "closed_lost" &&
            o.valueCents !== undefined,
        )
        .sort((x, y) => y.valueCents! - x.valueCents!)[0];
      if (!best) return { key: "revenue" as const, rule, ratio: null, evidence: "" };
      const basis =
        best.valueBasis === "lines" ? "structured estimate" : "typed estimate";
      const usd = (c: number) => `$${(c / 100).toLocaleString("en-US")}`;
      return {
        key: "revenue" as const,
        rule,
        ratio: Math.min(1, best.valueCents! / cfg.targetValueCents),
        evidence: `${usd(best.valueCents!)} (${basis}, not a quotation) against a ${usd(cfg.targetValueCents)} target`,
      };
    })(),
    {
      key: "access",
      rule: "Decision-maker accessibility",
      ratio: mine.length ? (dm ? 1 : mine.some((c) => c.email) ? 0.3 : 0) : null,
      evidence: dm
        ? `${dm.fullName ?? "Contact"}, ${dm.roleTitle}${dm.roleVerified ? " (role verified)" : " (role not verified)"}`
        : mine.length
          ? "Contact on file, no buying role recorded"
          : "",
    },
    {
      key: "geo",
      rule: "Geographic alignment",
      ratio: company.region
        ? cfg.targetStates.includes(company.region)
          ? 1
          : 0
        : null,
      evidence: company.region ? `State: ${company.region}` : "",
    },
  ];

  const parts: ScorePart[] = [];
  const unknown: string[] = [];
  for (const c of comps) {
    const max = cfg.weights[c.key];
    if (c.ratio === null) unknown.push(c.rule);
    else
      parts.push({
        rule: c.rule,
        points: Math.round(max * c.ratio * 10) / 10,
        max: Math.round(max * 10) / 10,
        evidence: c.evidence,
      });
  }
  const sum = (keys: CompKey[], pick: "points" | "max") =>
    comps
      .filter((c) => keys.includes(c.key) && c.ratio !== null)
      .reduce(
        (a, c) =>
          a + (pick === "max" ? cfg.weights[c.key] : cfg.weights[c.key] * c.ratio!),
        0,
      );
  const norm = (keys: CompKey[]) => {
    const m = sum(keys, "max");
    return m > 0 ? Math.round((100 * sum(keys, "points")) / m) : null;
  };
  const points = Math.round(parts.reduce((a, p) => a + p.points, 0) * 10) / 10;
  const checkedMax = Math.round(parts.reduce((a, p) => a + p.max, 0) * 10) / 10;
  const completeness = Math.round(checkedMax);
  const overall = checkedMax > 0 ? Math.round((100 * points) / checkedMax) : null;
  const used = [...need, ...pain, ...(v ? [v] : []), ...(fleet ? [fleet] : [])];
  const confidence = used.length
    ? Math.round(
        (100 * used.reduce((a, f) => a + (f.kind === "verified" ? 1 : 0.5), 0)) /
          used.length,
      )
    : null;
  const eligibility = eligibilityOf(company, v);
  const verifiedSignal = [...need, ...pain].some((f) => f.kind === "verified");

  let priority: Priority;
  if (company.disqualified || eligibility.status === "ineligible")
    priority = "excluded";
  else if (overall === null || completeness < cfg.minCompleteness)
    priority = "needs_research";
  else if (overall >= cfg.highPriority)
    priority = verifiedSignal ? "high" : "needs_research";
  else if (overall >= cfg.mediumPriority) priority = "medium";
  else priority = "low";

  return {
    companyId: company.id,
    version: SCORE_VERSION,
    fit: norm(["alignment", "profile", "revenue", "access", "geo"]),
    intent: norm(["need", "pain"]),
    completeness,
    confidence,
    eligibility,
    priority,
    value: company.disqualified ? null : overall,
    points,
    checkedMax,
    parts,
    unknown,
    scoredAt: now.toISOString(),
  };
}

/** Effective priority: a person's override (with a reason) wins over the computed one. */
export const priorityOf = (s: Score): Priority =>
  s.override?.priority ?? s.priority ?? "needs_research";

export function scoreAll(state: AgencyState, now: Date): number {
  const prev = new Map(state.scores.map((s) => [s.companyId, s.override]));
  const cfg = resolveConfig(state.settings?.scoring);
  state.scores = state.companies.map((c) => {
    const s = scoreCompany(c, state.contacts, now, cfg, state.opportunities ?? []);
    const o = prev.get(c.id);
    if (o) s.override = o;
    return s;
  });
  return state.scores.length;
}

/** A person sets or clears a priority, with a reason. This is the manual review capability. */
export function overridePriority(
  state: AgencyState,
  companyId: string,
  priority: Priority | null,
  reason: string,
  by: string,
  now: Date,
): void {
  const s = state.scores.find((x) => x.companyId === companyId);
  if (!s) throw new Error("Score this company first.");
  if (priority === null) delete s.override;
  else {
    if (!reason.trim()) throw new Error("Say why you are changing the priority.");
    s.override = {
      priority,
      reason: reason.trim().slice(0, 300),
      by,
      at: now.toISOString(),
    };
  }
  state.events.push({
    at: now.toISOString(),
    actor: by,
    type: priority ? "priority_override" : "priority_override_cleared",
    refId: companyId,
    ...(priority ? { detail: `${priority}: ${reason.trim().slice(0, 200)}` } : {}),
  });
}

const LABEL: Record<Priority, string> = {
  high: "High priority",
  medium: "Medium priority",
  low: "Low priority",
  needs_research: "Needs research before outreach",
  excluded: "Not a fit",
};

/** Plain-English reason a person can read next to the numbers. */
export function explainScore(s: Score, disqualified?: string): string {
  if (disqualified) return `Marked not a fit: ${disqualified}`;
  const head = `${LABEL[priorityOf(s)]}${s.override ? ` (set by ${s.override.by}: ${s.override.reason})` : ""}. Fit ${s.fit ?? "unknown"}, purchasing intent ${s.intent ?? "unknown"}, evidence ${s.completeness ?? 0}% complete, evidence confidence ${s.confidence ?? "unknown"}.${s.eligibility && s.eligibility.status !== "eligible" ? ` Eligibility: ${s.eligibility.status} (${s.eligibility.reason}).` : ""}`;
  const lines = s.parts.map(
    (p) => `${p.points}/${p.max} ${p.rule}${p.evidence ? ` (${p.evidence})` : ""}`,
  );
  return `${head} ${lines.join(". ")}.${s.unknown.length ? ` Not yet researched, not counted against it: ${s.unknown.join("; ")}.` : ""}`;
}
