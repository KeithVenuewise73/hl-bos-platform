/**
 * Market-side opportunities — niches found from evidence of PAIN, not from
 * popular open-source projects.
 *
 * A niche is a named buyer segment plus a specific problem. It is researched
 * the same way the candidates were (cited sources, 1–5 published rubric, mapped
 * to 0–100), scored on the same 11 evaluation dimensions, and then matched to
 * the open-source projects discovery already found and to HL-BOS's own
 * building blocks. Everything is deterministic and re-derivable.
 *
 * Honesty rules, enforced by `validateNiches` and its tests:
 *  - a niche needs at least 3 pieces of pain evidence from at least 2 sites;
 *  - a sourced rating needs a source, price or competitor link, else it is null;
 *  - only time to revenue, implementation difficulty and strategic fit may be judgements;
 *  - "not found" is null and stays unscored (absent is not zero);
 *  - acquisition suitability is not scored: there is no existing project.
 */
import { containsTerm } from "./portfolios";
import {
  EVALUATION_DIMENSIONS,
  summarizeEvaluation,
  type DimensionKey,
  type DimensionScore,
} from "./evaluation";
import { advisory, type AdvisoryRecommendation } from "./recommendation";
import {
  FACTOR_RUBRIC,
  RATING_TO_SCORE,
  type FactorResearch,
  type Source,
} from "./research";
import { CAPABILITY_KEYWORDS, MATURITY_WEIGHT } from "./candidates";
import { CAPABILITIES } from "@hl-bos/catalog";

export const NICHE_FACTORS = [
  "market_pain",
  "revenue_potential",
  "competitive_pressure",
  "ai_leverage",
  "strategic_fit",
  "regulatory_risk",
  "time_to_revenue",
  "implementation_difficulty",
] as const;
export type NicheFactorKey = (typeof NICHE_FACTORS)[number];

/**
 * Only these may be an openly labelled judgement with no source. Strategic fit is
 * a judgement against HLG's own stated businesses, which no web page can support
 * (a researcher once "sourced" it to the brief itself, which is not evidence).
 */
export const JUDGEMENT_FACTORS: readonly NicheFactorKey[] = [
  "time_to_revenue",
  "implementation_difficulty",
  "strategic_fit",
];

export const PAIN_TYPES = [
  "complaint",
  "price_change",
  "shutdown_or_acquisition",
  "underserved_segment",
  "unanswered_request",
  "survey_or_report",
] as const;
export type PainType = (typeof PAIN_TYPES)[number];

export interface PainEvidence {
  claim: string;
  url: string;
  type: PainType;
}

export interface Niche {
  key: string;
  area: string;
  label: string;
  buyer: string;
  productConcept: string;
  gap: string;
  compliance: string;
  ossKeywords: string[];
  painEvidence: PainEvidence[];
  factors: Record<NicheFactorKey, FactorResearch>;
}

export interface NicheSpotCheck {
  claim: string;
  outcome: "confirmed" | "contradicted" | "unresolved";
  note: string;
  url: string;
}

export interface NicheData {
  researchedOn: string;
  niches: Niche[];
  limitations: string[];
  spotChecks: NicheSpotCheck[];
}

export const EMPTY_NICHES: NicheData = {
  researchedOn: "",
  niches: [],
  limitations: [],
  spotChecks: [],
};

/** Rubric text for the two factors only niches have; the rest come from research.ts. */
export const NICHE_RUBRIC: Partial<Record<NicheFactorKey, string>> = {
  strategic_fit:
    "1 = outside HLG's businesses; 3 = adjacent; 5 = squarely one of HLG's five businesses.",
  regulatory_risk:
    "5 = SAFEST: 1 = heavy legal exposure (children's data or photos, payments, licensing, medical, gambling, music rights); 3 = manageable obligations; 5 = none notable.",
  implementation_difficulty:
    "5 = EASIEST: 1 = a very hard build (large, hard integrations, scarce data); 3 = a few months for a small team; 5 = a small MVP in weeks. A judgement.",
};

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------
const isHttps = (u: string): boolean => /^https:\/\/[^\s]+\.[^\s]+/.test(u);
const host = (u: string): string => {
  try {
    return new URL(u).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
};

export function validateNiches(d: NicheData): string[] {
  const problems: string[] = [];
  const keys = new Set<string>();
  for (const n of d.niches) {
    if (keys.has(n.key)) problems.push(`${n.key}: duplicate key`);
    keys.add(n.key);
    if (n.productConcept.trim().length < 20)
      problems.push(`${n.key}: no product concept`);
    if (n.ossKeywords.length < 3 || n.ossKeywords.length > 6)
      problems.push(`${n.key}: needs 3-6 open-source keywords`);

    if (n.painEvidence.length < 3)
      problems.push(`${n.key}: needs at least 3 pieces of pain evidence`);
    const hosts = new Set(n.painEvidence.map((p) => host(p.url)).filter(Boolean));
    if (hosts.size < 2)
      problems.push(`${n.key}: pain evidence must come from at least 2 sites`);
    for (const p of n.painEvidence) {
      if (!isHttps(p.url))
        problems.push(`${n.key}: pain evidence is not an https link: ${p.url}`);
      if (!(PAIN_TYPES as readonly string[]).includes(p.type))
        problems.push(`${n.key}: unknown pain type ${p.type}`);
      if (p.claim.trim().length < 15)
        problems.push(`${n.key}: pain evidence has no claim`);
    }

    for (const key of NICHE_FACTORS) {
      const f = n.factors[key] as FactorResearch | undefined;
      if (!f) {
        problems.push(`${n.key}: missing factor ${key}`);
        continue;
      }
      for (const u of [
        ...f.sources.map((x) => x.url),
        ...(f.observedPrices ?? []).map((x) => x.url),
        ...(f.competitors ?? []).map((x) => x.url),
      ])
        if (!isHttps(u)) problems.push(`${n.key}.${key}: not an https link: ${u}`);
      if (f.rating === null) continue;
      if (!Number.isInteger(f.rating) || f.rating < 1 || f.rating > 5)
        problems.push(`${n.key}.${key}: rating ${String(f.rating)} is not 1-5`);
      if (f.summary.trim().length < 20)
        problems.push(`${n.key}.${key}: rated but unexplained`);
      const links =
        f.sources.length +
        (f.observedPrices ?? []).length +
        (f.competitors ?? []).length;
      if (f.basis === "judgement") {
        if (!JUDGEMENT_FACTORS.includes(key))
          problems.push(
            `${n.key}.${key}: only time to revenue, implementation difficulty and strategic fit may be judgements`,
          );
        if (f.confidence !== "low")
          problems.push(`${n.key}.${key}: a judgement must be low confidence`);
      } else if (links === 0) {
        problems.push(`${n.key}.${key}: rated ${f.rating} but has NO source`);
      }
      if (key === "revenue_potential" && (f.observedPrices ?? []).length === 0)
        problems.push(`${n.key}.revenue_potential: rated without any observed price`);
      if (key === "competitive_pressure" && (f.competitors ?? []).length === 0)
        problems.push(
          `${n.key}.competitive_pressure: rated without naming any competitor`,
        );
    }
  }
  if (d.niches.length > 0 && !/^\d{4}-\d{2}-\d{2}$/.test(d.researchedOn))
    problems.push("researchedOn is not a date");
  return problems;
}

// ---------------------------------------------------------------------------
// Scoring: the same 11 dimensions, minus acquisition (no existing project).
// ---------------------------------------------------------------------------
export interface NicheDimension {
  key: DimensionKey;
  label: string;
  score: number;
  status: DimensionScore["status"];
  confidence: DimensionScore["confidence"];
  methodology: string;
  basis: string;
  researched: boolean;
  judgement: boolean;
  sources: Source[];
}

const LABEL = Object.fromEntries(
  EVALUATION_DIMENSIONS.map((d) => [d.key, d.label]),
) as Record<DimensionKey, string>;

/**
 * Evidence is capped below the top of the scale. The count of sources says how much
 * was found, not how good it is: no page could be opened, and the researchers report
 * that most pain evidence is written by the vendors who compete in the segment. A
 * niche should not score a perfect "evidence" mark on that footing.
 */
export const EVIDENCE_CAP = 70;

/** Measured: how much independent evidence backs this niche (0-100, capped). */
export function nicheEvidenceQuality(n: Niche): { score: number; basis: string } {
  const parts: string[] = [];
  let score = 0;
  const items = n.painEvidence.length;
  if (items >= 5) {
    score += 40;
    parts.push(`${items} pieces of pain evidence`);
  } else if (items >= 3) {
    score += 30;
    parts.push(`${items} pieces of pain evidence`);
  }
  const hosts = new Set(n.painEvidence.map((p) => host(p.url)).filter(Boolean)).size;
  if (hosts >= 4) {
    score += 30;
    parts.push(`${hosts} different sites`);
  } else if (hosts >= 2) {
    score += 20;
    parts.push(`${hosts} different sites`);
  }
  const types = new Set(n.painEvidence.map((p) => p.type)).size;
  if (types >= 2) {
    score += 10;
    parts.push(`${types} kinds of evidence`);
  }
  if ((n.factors.revenue_potential.observedPrices ?? []).length > 0) {
    score += 10;
    parts.push("observed prices");
  }
  if ((n.factors.competitive_pressure.competitors ?? []).length > 0) {
    score += 10;
    parts.push("named competitors");
  }
  const capped = Math.min(EVIDENCE_CAP, score);
  return {
    score: capped,
    basis:
      (parts.length ? parts.join(", ") : "very little evidence") +
      (score > EVIDENCE_CAP
        ? ` (capped at ${EVIDENCE_CAP}: most evidence is written by competing vendors)`
        : ""),
  };
}

/** HL-BOS building blocks related to a piece of text, via the same visible keyword map. */
export function relatedCapabilitiesForText(text: string): {
  name: string;
  maturity: (typeof CAPABILITIES)[number]["maturity"];
  matched: string[];
}[] {
  const hay = text.toLowerCase().replace(/[_/\\-]+/g, " ");
  const out: {
    name: string;
    maturity: (typeof CAPABILITIES)[number]["maturity"];
    matched: string[];
  }[] = [];
  for (const entry of CAPABILITY_KEYWORDS) {
    const cap = CAPABILITIES.find((c) => c.displayName === entry.capability);
    if (!cap || MATURITY_WEIGHT[cap.maturity] === 0) continue;
    const matched = entry.terms.filter((t) => containsTerm(hay, t));
    if (matched.length > 0)
      out.push({ name: cap.displayName, maturity: cap.maturity, matched });
  }
  return out
    .sort(
      (a, b) =>
        MATURITY_WEIGHT[b.maturity] - MATURITY_WEIGHT[a.maturity] ||
        b.matched.length - a.matched.length,
    )
    .slice(0, 3);
}

/** Each link once: a competitor's page can also be the source of a price. */
export function dedupeSources(list: readonly Source[]): Source[] {
  const seen = new Map<string, Source>();
  for (const x of list) {
    const have = seen.get(x.url);
    if (!have) seen.set(x.url, { ...x });
    else if (x.supports && !have.supports.includes(x.supports))
      have.supports = `${have.supports}; ${x.supports}`.slice(0, 200);
  }
  return [...seen.values()];
}

export function scoreNicheDimensions(n: Niche): NicheDimension[] {
  const out: NicheDimension[] = [];
  const add = (
    key: DimensionKey,
    score: number,
    status: DimensionScore["status"],
    confidence: DimensionScore["confidence"],
    methodology: string,
    basis: string,
    extra: { researched?: boolean; judgement?: boolean; sources?: Source[] } = {},
  ) =>
    out.push({
      key,
      label: LABEL[key],
      score: Math.round(score),
      status,
      confidence,
      methodology,
      basis,
      researched: extra.researched ?? false,
      judgement: extra.judgement ?? false,
      sources: extra.sources ?? [],
    });

  for (const key of NICHE_FACTORS) {
    const f = n.factors[key];
    if (f.rating === null) continue;
    const rubric =
      (FACTOR_RUBRIC as Record<string, string>)[key] ?? NICHE_RUBRIC[key] ?? "";
    add(
      key,
      RATING_TO_SCORE[f.rating]!,
      "estimated",
      f.basis === "judgement"
        ? "low"
        : f.confidence === "high"
          ? "medium"
          : f.confidence,
      `${rubric} Researched for this niche.`,
      f.summary,
      {
        researched: true,
        judgement: f.basis === "judgement",
        sources: dedupeSources([
          ...f.sources,
          ...(f.observedPrices ?? []).map((p) => ({
            title: `${p.vendor} ${p.plan}`.trim(),
            url: p.url,
            supports: `observed price: ${p.price} ${p.unit}`.trim(),
          })),
          ...(f.competitors ?? []).map((c) => ({
            title: c.name,
            url: c.url,
            supports: `competitor: ${c.note}`,
          })),
        ]),
      },
    );
  }

  const related = relatedCapabilitiesForText(
    `${n.label} ${n.productConcept} ${n.buyer}`,
  );
  if (related.length > 0) {
    add(
      "cross_product_leverage",
      Math.max(...related.map((c) => MATURITY_WEIGHT[c.maturity])),
      "estimated",
      "low",
      "Best related HL-BOS capability by how built it is (implemented 100, partial 60, planned 25). Keyword-based.",
      related.map((c) => `${c.name} (${c.maturity})`).join(", "),
    );
  }

  const ev = nicheEvidenceQuality(n);
  add(
    "evidence_quality",
    ev.score,
    "measured",
    "medium",
    "How much independent evidence backs the niche: pieces of pain evidence, different sites, kinds of evidence, observed prices and named competitors.",
    ev.basis,
  );
  return out;
}

// ---------------------------------------------------------------------------
// The advisory call for a niche. Thresholds are fixed here, in advance.
// ---------------------------------------------------------------------------
export function adviceForNiche(s: {
  pain: number | null;
  revenue: number | null;
  competition: number | null;
  regulatory: number | null;
  fit: number | null;
  ease: number | null;
}): AdvisoryRecommendation {
  const g = (v: number | null) => v ?? 100; // an unrated factor does not block
  if (g(s.regulatory) <= 30)
    return advisory(
      "watch",
      "Heavy legal exposure (for example children's data, payments or licensing). Do not start without legal advice.",
      "low",
    );
  if (g(s.fit) <= 30)
    return advisory("watch", "Research puts this outside HLG's businesses.", "low");
  if (g(s.pain) <= 30 || g(s.revenue) <= 30)
    return advisory(
      "watch",
      "Research found weak pain or low prices, so the economics look poor.",
      "low",
    );
  const strong = (s.pain ?? 0) >= 70 && (s.revenue ?? 0) >= 50;
  if (strong && g(s.competition) >= 50 && g(s.ease) >= 50)
    return advisory(
      "build",
      "Real pain, buyers already pay, few strong incumbents, and a small first version is possible. Worth a closer look.",
      "low",
    );
  if (strong && g(s.competition) < 50)
    return advisory(
      "partner",
      "Real pain and buyers pay, but the segment is crowded. Differentiate sharply, or partner or white-label.",
      "low",
    );
  if (strong)
    return advisory(
      "watch",
      "Real pain and buyers pay, but a first version looks hard to build. Research the effort first.",
      "low",
    );
  return advisory(
    "watch",
    "Some pain, but not yet a clear case. Keep watching.",
    "low",
  );
}

// ---------------------------------------------------------------------------
// Open-source coverage, from the discovery corpus (measured).
// ---------------------------------------------------------------------------
export interface CorpusRepo {
  /** Optional precomputed lower-cased search text, so a large corpus is read once. */
  hay?: string;
  /** Optional precomputed whole words of `hay`, to skip repositories cheaply. */
  tokens?: ReadonlySet<string>;
  fullName: string;
  url: string;
  description: string | null;
  topics: readonly string[];
  license: string | null;
  stars: number;
}
export interface OssMatch {
  fullName: string;
  url: string;
  description: string | null;
  license: string | null;
  stars: number;
  /** How many of the niche's keywords matched. */
  hits: number;
  /** Phrase matches count 2, single-word matches 1. */
  points: number;
}
export interface OssCoverage {
  /** How many repositories are RELATED (at least MIN_RELATED_POINTS). */
  total: number;
  /** The closest few, by points, then stars. */
  top: OssMatch[];
}

/**
 * A repository is "related" only with enough evidence. One generic word such as
 * "invoice" or "calendar" appears in thousands of unrelated projects, so a single
 * word match is never enough: a phrase (2 points) plus anything else, or three
 * single words, is.
 */
export const MIN_RELATED_POINTS = 3;

const wordsOf = (s: string): string[] => s.split(/[^a-z0-9]+/).filter(Boolean);

export function ossCoverage(
  keywords: readonly string[],
  corpus: readonly CorpusRepo[],
): OssCoverage {
  const kws = keywords
    .map((k) => k.toLowerCase().replace(/[-_]+/g, " ").trim())
    .filter(Boolean)
    .map((k) => ({ k, words: wordsOf(k), points: wordsOf(k).length >= 2 ? 2 : 1 }));
  if (kws.length === 0) return { total: 0, top: [] };
  const matches: OssMatch[] = [];
  for (const r of corpus) {
    const hay =
      r.hay ??
      [r.fullName, r.description ?? "", ...r.topics]
        .join(" ")
        .toLowerCase()
        .replace(/[_/\\-]+/g, " ");
    const tokens = r.tokens ?? new Set(wordsOf(hay));
    let hits = 0;
    let points = 0;
    for (const kw of kws) {
      if (!kw.words.every((w) => tokens.has(w))) continue; // cheap skip
      if (!containsTerm(hay, kw.k)) continue; // and the words must be together
      hits++;
      points += kw.points;
    }
    if (points >= MIN_RELATED_POINTS)
      matches.push({
        fullName: r.fullName,
        url: r.url,
        description: r.description,
        license: r.license,
        stars: r.stars,
        hits,
        points,
      });
  }
  matches.sort((a, b) => b.points - a.points || b.stars - a.stars);
  return { total: matches.length, top: matches.slice(0, 3) };
}

// ---------------------------------------------------------------------------
// Ranking
// ---------------------------------------------------------------------------
/**
 * Scores built from different numbers of factors are not comparable: a niche with
 * unknown factors is not penalised for them. Below this many scored factors a niche
 * is ranked after the rest, and labelled so.
 */
export const COMPARABLE_MIN_FACTORS = 9;

export interface ScoredNiche {
  niche: Niche;
  /** Enough factors were scored for the score to be compared with the others. */
  comparable: boolean;
  score: number | null;
  scoredCount: number;
  totalDimensions: number;
  dimensions: NicheDimension[];
  notScored: { key: DimensionKey; label: string }[];
  related: ReturnType<typeof relatedCapabilitiesForText>;
  advice: AdvisoryRecommendation;
}

export function scoreNiche(n: Niche): ScoredNiche {
  const dimensions = scoreNicheDimensions(n);
  const summary = summarizeEvaluation(
    dimensions.map((d) => ({
      dimension: d.key,
      score: d.score,
      status: d.status,
      confidence: d.confidence,
      methodology: d.methodology,
      evidenceBasis: d.basis,
    })),
  );
  const get = (k: DimensionKey): number | null =>
    dimensions.find((d) => d.key === k)?.score ?? null;
  const scored = new Set(dimensions.map((d) => d.key));
  return {
    niche: n,
    comparable: summary.scoredCount >= COMPARABLE_MIN_FACTORS,
    score: summary.composite,
    scoredCount: summary.scoredCount,
    totalDimensions: summary.totalDimensions,
    dimensions,
    notScored: EVALUATION_DIMENSIONS.filter((d) => !scored.has(d.key)).map((d) => ({
      key: d.key,
      label: d.label,
    })),
    related: relatedCapabilitiesForText(`${n.label} ${n.productConcept} ${n.buyer}`),
    advice: adviceForNiche({
      pain: get("market_pain"),
      revenue: get("revenue_potential"),
      competition: get("competitive_pressure"),
      regulatory: get("regulatory_risk"),
      fit: get("strategic_fit"),
      ease: get("implementation_difficulty"),
    }),
  };
}

export function rankNiches(data: NicheData): ScoredNiche[] {
  return data.niches
    .map(scoreNiche)
    .sort(
      (a, b) =>
        Number(b.comparable) - Number(a.comparable) ||
        (b.score ?? -1) - (a.score ?? -1) ||
        (b.dimensions.find((d) => d.key === "market_pain")?.score ?? 0) -
          (a.dimensions.find((d) => d.key === "market_pain")?.score ?? 0),
    );
}
