/**
 * Researched evaluation factors — the six dimensions discovery data cannot score.
 *
 * Market pain, revenue potential, time to revenue, competitive pressure and AI
 * leverage are facts about a MARKET, not about a repository, so they come from
 * written research with cited sources (research-data.ts). Acquisition
 * suitability is about one project's maintainers and licence, and is computed by
 * a written rule from facts measured on GitHub.
 *
 * Honesty rules, enforced by `validateResearch` and its tests:
 *  - a rating is 1–5 on a published rubric, mapped to 0–100 by a fixed table;
 *  - a rating with no source is rejected, so nothing unsourced can be scored;
 *  - "not found" is a null rating, which stays UNSCORED (absent is not zero);
 *  - every score is `estimated` (never `measured`), with the lowest source
 *    confidence carried through, and the research date shown.
 */
import type { Confidence } from "./types";
import { PERMISSIVE_LICENCES, COPYLEFT_LICENCES } from "./scoring";

export interface Source {
  title: string;
  url: string;
  supports: string;
}

export const MARKET_FACTORS = [
  "market_pain",
  "revenue_potential",
  "time_to_revenue",
  "competitive_pressure",
  "ai_leverage",
] as const;
export type MarketFactorKey = (typeof MARKET_FACTORS)[number];

/** A 1–5 rating on the published rubric, mapped to a 0–100 score. Higher is always better for HLG. */
export const RATING_TO_SCORE: Record<number, number> = {
  1: 10,
  2: 30,
  3: 50,
  4: 70,
  5: 90,
};

/** The scale each factor was rated on, shown next to every score. */
export const FACTOR_RUBRIC: Record<
  MarketFactorKey | "acquisition_suitability",
  string
> = {
  market_pain:
    "1 = no evidence buyers have or pay for this problem; 5 = severe, widespread, and buyers already pay substantial money.",
  revenue_potential:
    "From prices of named comparable paid products: 1 = under about $10/month or mostly free; 3 = about $30–100/month; 5 = $300+/month or per-location contracts.",
  time_to_revenue:
    "1 = 12+ months (enterprise sales, heavy build or compliance); 3 = 3–6 months; 5 = under a month (open-source base to deploy, small buyers self-serve). Mostly judgement.",
  competitive_pressure:
    "5 = LEAST pressure: 1 = crowded with five or more well-funded incumbents; 3 = several established players but niches open; 5 = few or none.",
  ai_leverage:
    "1 = AI adds little; 3 = some useful AI features possible; 5 = AI could be central, with clear headroom and competitors already doing it.",
  acquisition_suitability:
    "From measured facts: starts at 3; +1 permissive licence, −1 copyleft or none; +1 active in the last year, −2 stale over two years or archived; +1 a single owner, −1 a company-run commercial product; −1 if more than 30 contributors are stated. 1–5, mapped to 0–100.",
};

export interface ObservedPrice {
  vendor: string;
  plan: string;
  price: string;
  unit: string;
  url: string;
}
export interface Competitor {
  name: string;
  url: string;
  note: string;
}
export interface FactorResearch {
  /**
   * "sourced" (default) needs at least one evidence link. "judgement" is allowed
   * ONLY for time to revenue, which cannot really be sourced: it is shown as a
   * judgement, never as a finding, and is always low confidence.
   */
  basis?: "sourced" | "judgement";
  rating: number | null;
  confidence: Confidence;
  summary: string;
  sources: Source[];
  observedPrices?: ObservedPrice[];
  competitors?: Competitor[];
}
export interface MarketResearch {
  key: string;
  label: string;
  appliesTo: string[];
  factors: Record<MarketFactorKey, FactorResearch>;
}

/** What public pages say about one candidate's maintainers. Never inferred. */
export interface CandidateResearch {
  repo: string;
  maintainerStructure: string;
  contributorEvidence: string;
  /** A number only when a source states one; otherwise null. */
  contributorsStated: number | null;
  commercialOffering: string;
  /** True only when a source shows a paid or hosted commercial offering by the project's owner. */
  commercialEntity: boolean;
  funding: string;
  licenceNote: string;
  openness: string;
  /** Things the CEO should know that a score cannot show. */
  cautions: { text: string; blocksBuild: boolean }[];
  sources: Source[];
}

/** A claim re-checked independently after the research was written. */
export interface SpotCheck {
  claim: string;
  outcome: "confirmed" | "contradicted" | "unresolved";
  note: string;
  url: string;
}

/** Measured on GitHub through its search interface on the research date. */
export interface RepoFacts {
  fullName: string;
  ownerType: "User" | "Organization";
  archived: boolean;
  pushedAt: string;
  license: string | null;
  homepage: string | null;
  forks: number;
  stars: number;
}

export interface ResearchData {
  researchedOn: string;
  markets: MarketResearch[];
  candidates: CandidateResearch[];
  repoFacts: RepoFacts[];
  limitations: string[];
  spotChecks: SpotCheck[];
}

export const EMPTY_RESEARCH: ResearchData = {
  researchedOn: "",
  markets: [],
  candidates: [],
  repoFacts: [],
  limitations: [],
  spotChecks: [],
};

// ---------------------------------------------------------------------------
// Validation — the guard that keeps unsourced or malformed research out.
// ---------------------------------------------------------------------------
const isHttps = (u: string): boolean => /^https:\/\/[^\s]+\.[^\s]+/.test(u);

export function validateResearch(d: ResearchData): string[] {
  const problems: string[] = [];
  const seenRepos = new Set<string>();

  for (const m of d.markets) {
    for (const repo of m.appliesTo) {
      if (seenRepos.has(repo)) problems.push(`${repo} appears in more than one market`);
      seenRepos.add(repo);
    }
    for (const key of MARKET_FACTORS) {
      const f = m.factors[key] as FactorResearch | undefined;
      if (!f) {
        problems.push(`${m.key}: missing factor ${key}`);
        continue;
      }
      if (f.rating !== null) {
        if (!Number.isInteger(f.rating) || f.rating < 1 || f.rating > 5)
          problems.push(`${m.key}.${key}: rating ${String(f.rating)} is not 1-5`);
        if (f.summary.trim().length < 20)
          problems.push(`${m.key}.${key}: rated but has no explanation`);
        const links =
          f.sources.length +
          (f.observedPrices ?? []).length +
          (f.competitors ?? []).length;
        if (f.basis === "judgement") {
          if (key !== "time_to_revenue")
            problems.push(`${m.key}.${key}: only time_to_revenue may be a judgement`);
          if (f.confidence !== "low")
            problems.push(`${m.key}.${key}: a judgement must be low confidence`);
        } else if (links === 0) {
          problems.push(`${m.key}.${key}: rated ${f.rating} but has NO source`);
        }
      }
      for (const s of f.sources)
        if (!isHttps(s.url))
          problems.push(`${m.key}.${key}: source is not an https link: ${s.url}`);
      if (
        key === "revenue_potential" &&
        f.rating !== null &&
        (f.observedPrices ?? []).length === 0
      )
        problems.push(`${m.key}.revenue_potential: rated without any observed price`);
      if (
        key === "competitive_pressure" &&
        f.rating !== null &&
        (f.competitors ?? []).length === 0
      )
        problems.push(
          `${m.key}.competitive_pressure: rated without naming any competitor`,
        );
    }
  }

  const factRepos = new Set(d.repoFacts.map((f) => f.fullName));
  for (const repo of seenRepos)
    if (!factRepos.has(repo)) problems.push(`${repo} has no measured repository facts`);
  const candRepos = new Set(d.candidates.map((c) => c.repo));
  for (const repo of seenRepos)
    if (!candRepos.has(repo)) problems.push(`${repo} has no candidate research`);
  for (const c of d.candidates) {
    if (c.sources.length === 0)
      problems.push(`${c.repo}: candidate facts have no source`);
    for (const s of c.sources)
      if (!isHttps(s.url))
        problems.push(`${c.repo}: source is not an https link: ${s.url}`);
  }
  if (d.markets.length > 0 && !/^\d{4}-\d{2}-\d{2}$/.test(d.researchedOn))
    problems.push("researchedOn is not a date");
  return problems;
}

// ---------------------------------------------------------------------------
// Acquisition suitability — a written rule over measured facts. No opinion.
// ---------------------------------------------------------------------------
export interface AcquisitionResult {
  rating: number; // 1-5
  score: number; // 0-100
  basis: string;
}

export function acquisitionSuitability(
  facts: RepoFacts,
  research:
    Pick<CandidateResearch, "commercialEntity" | "contributorsStated"> | undefined,
  asOf: string,
): AcquisitionResult {
  let r = 3;
  const parts: string[] = [];

  if (
    facts.license &&
    (PERMISSIVE_LICENCES as readonly string[]).includes(facts.license)
  ) {
    r += 1;
    parts.push(`${facts.license} licence (+1)`);
  } else if (
    !facts.license ||
    facts.license === "NOASSERTION" ||
    (COPYLEFT_LICENCES as readonly string[]).includes(facts.license)
  ) {
    r -= 1;
    parts.push(`${facts.license ?? "no"} licence (−1)`);
  } else {
    parts.push(`${facts.license} licence (0)`);
  }

  const days = (Date.parse(asOf) - Date.parse(facts.pushedAt)) / 86_400_000;
  if (facts.archived) {
    r -= 2;
    parts.push("archived (−2)");
  } else if (days <= 365) {
    r += 1;
    parts.push("active in the last year (+1)");
  } else if (days > 730) {
    r -= 2;
    parts.push("stale over two years (−2)");
  }

  if (research?.commercialEntity) {
    r -= 1;
    parts.push("a company runs it as a commercial product (−1)");
  } else if (facts.ownerType === "User") {
    r += 1;
    parts.push("a single owner (+1)");
  } else {
    parts.push("an organisation, no commercial product found (0)");
  }

  if (research?.contributorsStated != null && research.contributorsStated > 30) {
    r -= 1;
    parts.push(`${research.contributorsStated} contributors stated (−1)`);
  }

  const rating = Math.max(1, Math.min(5, r));
  return { rating, score: RATING_TO_SCORE[rating]!, basis: parts.join("; ") };
}

// ---------------------------------------------------------------------------
// Lookup
// ---------------------------------------------------------------------------
export interface ResearchFor {
  market: MarketResearch;
  candidate: CandidateResearch | undefined;
  facts: RepoFacts | undefined;
  researchedOn: string;
}

export function researchFor(repo: string, data: ResearchData): ResearchFor | null {
  const market = data.markets.find((m) => m.appliesTo.includes(repo));
  if (!market) return null;
  return {
    market,
    candidate: data.candidates.find((c) => c.repo === repo),
    facts: data.repoFacts.find((f) => f.fullName === repo),
    researchedOn: data.researchedOn,
  };
}
