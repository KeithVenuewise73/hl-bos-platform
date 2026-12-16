import type { OpportunityRecord } from "./schema.ts";
import { toAnnual, toHourly } from "./compensation.ts";

export const WEIGHTS = {
  experience: 30,
  compensation: 20,
  eligibility: 20,
  geography: 10,
  schedule: 10,
  credibility: 10,
} as const;
export type Component = keyof typeof WEIGHTS;

export interface Preferences {
  /** Words describing the user's real, confirmed experience. */
  experienceKeywords: string[];
  minHourly?: number;
  targetHourlyLow?: number;
  targetHourlyHigh?: number;
  minAnnual?: number;
  targetAnnualLow?: number;
  targetAnnualHigh?: number;
  /** e.g. ["buffalo","western new york","wny","ny"] */
  homeRegionKeywords: string[];
  maxWeeklyHours?: number;
  /** Credentials the user has CONFIRMED holding. Never assumed. */
  confirmedCredentials: string[];
  excludedEmployers: string[];
}
export interface ScoreContext {
  now: Date;
  previouslyRejectedFingerprints?: ReadonlySet<string>;
  fingerprint?: string;
}

export type ScoreBand =
  | "exceptional"
  | "high_priority"
  | "qualified"
  | "stretch"
  | "low_priority"
  | "disqualified";
export interface ComponentResult {
  component: Component;
  weight: number;
  score: number | null;
  reason: string;
}
export interface ScoreResult {
  /** 0-100 over the components that could be assessed; null if nothing could. */
  score: number | null;
  band: ScoreBand;
  /** Share of the 100 weight points that were actually knowable. Low = treat score with caution. */
  confidence: number;
  disqualifiers: string[];
  unknowns: Component[];
  components: ComponentResult[];
}

export const bandFor = (s: number): Exclude<ScoreBand, "disqualified"> =>
  s >= 90
    ? "exceptional"
    : s >= 80
      ? "high_priority"
      : s >= 70
        ? "qualified"
        : s >= 60
          ? "stretch"
          : "low_priority";

const clamp = (n: number) => Math.max(0, Math.min(100, n));
const tokens = (s: string) =>
  new Set(
    s
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((t) => t.length > 2),
  );

function rangeScore(
  value: number,
  min?: number,
  lowTarget?: number,
  highTarget?: number,
): number {
  if (min !== undefined && value < min) return clamp(40 * (value / min));
  if (lowTarget !== undefined && value < lowTarget)
    return 60 + 25 * ((value - (min ?? 0)) / Math.max(1, lowTarget - (min ?? 0)));
  if (highTarget !== undefined && value < highTarget)
    return (
      85 +
      15 * ((value - (lowTarget ?? 0)) / Math.max(1, highTarget - (lowTarget ?? 0)))
    );
  return highTarget !== undefined || lowTarget !== undefined ? 100 : 70;
}

export function scoreOpportunity(
  r: OpportunityRecord,
  p: Preferences,
  ctx: ScoreContext,
): ScoreResult {
  const disq: string[] = [];
  const emp = r.employer.toLowerCase();
  if (p.excludedEmployers.some((e) => emp.includes(e.toLowerCase())))
    disq.push("Employer is on the user's exclusion list");
  if (r.relocation_required) disq.push("Requires relocation");
  if (r.new_york_eligible === "no") disq.push("Not open to New York residents");
  const held = new Set(p.confirmedCredentials.map((c) => c.toLowerCase()));
  for (const c of r.required_credentials ?? [])
    if (!held.has(c.toLowerCase()))
      disq.push(`Requires credential not confirmed: ${c}`);
  if (r.verification_status === "expired") disq.push("Opportunity is expired");
  if (r.verification_status === "fraudulent") disq.push("Flagged as fraudulent");
  if (r.deadline && new Date(r.deadline) < ctx.now)
    disq.push("Application deadline has passed");
  if (/^(closed|expired|filled)/i.test(r.external_status ?? ""))
    disq.push(`Source reports it as ${r.external_status}`);
  if (ctx.fingerprint && ctx.previouslyRejectedFingerprints?.has(ctx.fingerprint))
    disq.push("Identical opportunity was previously rejected");

  const c: ComponentResult[] = [];
  const add = (component: Component, score: number | null, reason: string) =>
    c.push({
      component,
      weight: WEIGHTS[component],
      score: score === null ? null : Math.round(clamp(score)),
      reason,
    });

  // 1. Experience alignment
  const text = [r.title, r.description, ...(r.required_qualifications ?? [])]
    .filter(Boolean)
    .join(" ");
  if (!r.description && !r.required_qualifications?.length) {
    const t = tokens(r.title),
      kw = p.experienceKeywords.filter(
        (k) => tokens(k).size && [...tokens(k)].some((x) => t.has(x)),
      );
    add(
      "experience",
      kw.length ? 40 + Math.min(60, kw.length * 30) : null,
      kw.length
        ? `Title matches: ${kw.join(", ")} (no description to confirm)`
        : "No description or requirements supplied",
    );
  } else {
    const t = tokens(text),
      hits = p.experienceKeywords.filter((k) => [...tokens(k)].some((x) => t.has(x)));
    add(
      "experience",
      Math.min(100, 30 + hits.length * 15),
      hits.length
        ? `Matches experience areas: ${hits.join(", ")}`
        : "No overlap with confirmed experience areas",
    );
  }

  // 2. Compensation
  const comp = {
    min: r.comp_min,
    max: r.comp_max,
    unit: r.comp_unit,
    estimatedHours: r.estimated_hours,
  };
  const val = r.comp_max ?? r.comp_min;
  const h = toHourly(comp),
    a = toAnnual(comp);
  const hasHourlyPref = p.minHourly !== undefined,
    hasAnnualPref = p.minAnnual !== undefined;
  if (val === undefined) add("compensation", null, "Compensation not stated");
  else if (r.comp_unit === "annual" && hasAnnualPref)
    add(
      "compensation",
      rangeScore(a!.max ?? a!.min!, p.minAnnual, p.targetAnnualLow, p.targetAnnualHigh),
      `Annual ${a!.min ?? "?"}–${a!.max ?? "?"} vs preferred minimum ${p.minAnnual}`,
    );
  else if (h && hasHourlyPref)
    add(
      "compensation",
      rangeScore(h.max ?? h.min!, p.minHourly, p.targetHourlyLow, p.targetHourlyHigh),
      `≈$${(h.max ?? h.min!).toFixed(0)}/hour vs minimum $${p.minHourly}`,
    );
  else if (a && hasAnnualPref)
    add(
      "compensation",
      rangeScore(a.max ?? a.min!, p.minAnnual, p.targetAnnualLow, p.targetAnnualHigh),
      "Converted to annual",
    );
  else add("compensation", null, `Cannot compare unit "${r.comp_unit}" without hours`);

  // 3. Qualification eligibility
  if (r.qualification_gaps === undefined)
    add("eligibility", null, "Qualification gaps not assessed");
  else
    add(
      "eligibility",
      100 - r.qualification_gaps.length * 25,
      r.qualification_gaps.length
        ? `Gaps: ${r.qualification_gaps.join("; ")}`
        : "No gaps reported",
    );

  // 4. Geography
  const loc = (r.location ?? "").toLowerCase(),
    local = p.homeRegionKeywords.some((k) => loc.includes(k.toLowerCase()));
  if (r.work_mode === "remote")
    add(
      "geography",
      r.new_york_eligible === "yes" ? 100 : null,
      r.new_york_eligible === "yes"
        ? "Remote and open to NY residents"
        : "Remote — NY eligibility not verified",
    );
  else if (r.work_mode === "unknown") add("geography", null, "Work mode unknown");
  else
    add(
      "geography",
      local ? 90 : 10,
      local ? `${r.work_mode} in home region` : `${r.work_mode} outside home region`,
    );

  // 5. Schedule
  if (r.estimated_hours === undefined || p.maxWeeklyHours === undefined)
    add("schedule", null, "Hours not stated");
  else
    add(
      "schedule",
      r.estimated_hours <= p.maxWeeklyHours ? 100 : 40,
      `Stated hours ${r.estimated_hours} vs limit ${p.maxWeeklyHours}`,
    );

  // 6. Credibility + freshness
  if (r.verification_status === "verified") {
    const age = r.posted_at
      ? (ctx.now.getTime() - new Date(r.posted_at).getTime()) / 86400000
      : undefined;
    add(
      "credibility",
      age === undefined ? 85 : age <= 7 ? 100 : age <= 30 ? 85 : age <= 60 ? 65 : 40,
      "Verified" + (age === undefined ? "" : `, posted ${Math.round(age)} days ago`),
    );
  } else add("credibility", 35, "Unverified — requires current verification");

  const known = c.filter((x) => x.score !== null);
  const kw = known.reduce((s, x) => s + x.weight, 0);
  const score = kw
    ? Math.round(known.reduce((s, x) => s + x.score! * x.weight, 0) / kw)
    : null;
  return {
    score,
    band: disq.length
      ? "disqualified"
      : score === null
        ? "low_priority"
        : bandFor(score),
    confidence: kw / 100,
    disqualifiers: disq,
    unknowns: c.filter((x) => x.score === null).map((x) => x.component),
    components: c,
  };
}
