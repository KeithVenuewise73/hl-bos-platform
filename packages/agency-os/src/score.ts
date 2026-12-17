import type { AgencyState, Company, Contact, Score, ScorePart } from "./types.ts";

export const SCORE_VERSION = "hscs-fit-0.1.0";
/** Below this share of the rubric being checkable, no number is given: "not enough known". */
export const MIN_CHECKED = 40;

const TARGET_STATES = ["NY"];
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

const bestContact = (cs: Contact[]) =>
  cs.find((c) => c.roleTitle && DECISION_ROLES.some((r) => r.test(c.roleTitle!)));

/**
 * HSCS fit, from the approved ideal customer profile (docs/products/hscs-commercial-foundation §5.2).
 * Rule based and explainable: every point names its evidence. A rule whose input is unknown is listed as unknown and
 * is NOT scored as zero; the value is points over the rules that could be checked. Too little known gives no number.
 * No AI is involved. Weights are the first draft and need Keith's review.
 */
export function scoreCompany(company: Company, contacts: Contact[], now: Date): Score {
  const parts: ScorePart[] = [];
  const unknown: string[] = [];
  const mine = contacts.filter((c) => c.companyId === company.id);

  // 1. Location: where Keith's operating proof is strongest.
  if (company.region) {
    const ok = TARGET_STATES.includes(company.region);
    parts.push({
      rule: "Located in a target state",
      points: ok ? 15 : 0,
      max: 15,
      evidence: `State: ${company.region}`,
    });
  } else unknown.push("Located in a target state");

  // 2. Vertical.
  const v = company.facts.find((f) => f.area === "vertical");
  if (v) {
    const text = `${String(v.data?.["vertical"] ?? "")} ${v.statement}`.toLowerCase();
    const passenger = /passenger|school|bus\b/.test(
      String(v.data?.["classdef"] ?? "").toLowerCase(),
    );
    const hit = !passenger && VERTICAL_WORDS.some((w) => text.includes(w));
    parts.push({
      rule: "Transportation, logistics or distribution operator",
      points: hit ? 25 : 0,
      max: 25,
      evidence: v.statement,
    });
  } else unknown.push("Transportation, logistics or distribution operator");

  // 3. Size: mid-market proxy via fleet size (the profile's revenue band cannot be read from public data).
  const fleet = company.facts.find(
    (f) => f.area === "fleet" && typeof f.data?.["powerUnits"] === "number",
  );
  if (fleet) {
    const n = fleet.data!["powerUnits"] as number;
    const pts = n >= 20 && n <= 500 ? 20 : n > 500 ? 10 : 0;
    parts.push({
      rule: "Fleet size in the mid-market band (20-500 power units)",
      points: pts,
      max: 20,
      evidence: fleet.statement,
    });
  } else unknown.push("Fleet size in the mid-market band (20-500 power units)");

  // 4. Someone who can buy.
  if (mine.length) {
    const dm = bestContact(mine);
    parts.push({
      rule: "A decision-maker is on file",
      points: dm ? 20 : mine.some((c) => c.email) ? 5 : 0,
      max: 20,
      evidence: dm
        ? `${dm.fullName ?? "Contact"}, ${dm.roleTitle}`
        : "Contact on file, but no buying role recorded",
    });
  } else unknown.push("A decision-maker is on file");

  // 5. Trigger events (verified counts double an inference). Absence of a recorded trigger is unknown, not zero.
  const triggers = company.facts.filter((f) => f.area === "trigger");
  if (triggers.length) {
    const pts = Math.min(
      20,
      triggers.reduce((a, f) => a + (f.kind === "verified" ? 10 : 5), 0),
    );
    parts.push({
      rule: "A trigger event is recorded",
      points: pts,
      max: 20,
      evidence: triggers
        .map((f) => f.statement)
        .join(" | ")
        .slice(0, 300),
    });
  } else unknown.push("A trigger event is recorded");

  const points = parts.reduce((a, p) => a + p.points, 0);
  const checkedMax = parts.reduce((a, p) => a + p.max, 0);
  return {
    companyId: company.id,
    version: SCORE_VERSION,
    value:
      checkedMax >= MIN_CHECKED && !company.disqualified
        ? Math.round((100 * points) / checkedMax)
        : null,
    points,
    checkedMax,
    parts,
    unknown,
    scoredAt: now.toISOString(),
  };
}

export function scoreAll(state: AgencyState, now: Date): number {
  state.scores = state.companies.map((c) => scoreCompany(c, state.contacts, now));
  return state.scores.length;
}

/** Plain-English reason a person can read next to the number. */
export function explainScore(s: Score, disqualified?: string): string {
  if (disqualified) return `Marked not a fit: ${disqualified}`;
  if (s.value === null)
    return `Not enough is known to give a score (${s.checkedMax} of 100 points could be checked; ${MIN_CHECKED} needed). Unknown: ${s.unknown.join("; ") || "none"}.`;
  const lines = s.parts.map((p) => `${p.points}/${p.max} ${p.rule} (${p.evidence})`);
  return `${s.value}/100 from ${s.checkedMax} checkable points. ${lines.join(". ")}.${s.unknown.length ? ` Not checked, not counted against it: ${s.unknown.join("; ")}.` : ""}`;
}
