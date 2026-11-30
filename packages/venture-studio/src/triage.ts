/**
 * CEO triage — turns the raw discovery corpus into per-area review shortlists.
 *
 * It REUSES the existing scoring (scoring.ts) and the existing portfolio
 * definitions (portfolios.ts); it invents neither. Two things are added:
 *
 *  1. A "not a product" flag for reading lists, courses, books and the like.
 *     It FLAGS, with the reason; it never deletes. The raw corpus is untouched.
 *  2. Per-area shortlists. Core areas rank by HLG suitability; "outside core"
 *     ranks by popularity. There is deliberately NO blended score — see the
 *     header of scoring.ts for why.
 *
 * Everything is deterministic and re-derivable. Suitability is `estimated`,
 * never `measured`, and the market questions stay NOT YET RESEARCHED.
 */
import type { FoundOpportunity } from "./discovery-runner";
import {
  ALL_PORTFOLIOS,
  CORE_PORTFOLIOS,
  containsTerm,
  matchPortfolio,
  QUALIFICATION_THRESHOLD,
  type MatchSubject,
} from "./portfolios";
import { popularityScore, suitabilityScore, type ScoringInput } from "./scoring";

export const TRIAGE_VERSION = "2026-11-28-v1" as const;

/** Name/description/topic signals that a repository is learning material or a list, not software. */
export const NOT_A_PRODUCT_TERMS = [
  "awesome",
  "awesome-list",
  "curated list",
  "list of",
  "cheatsheet",
  "cheat sheet",
  "tutorial",
  "tutorials",
  "courses",
  "curriculum",
  "interview",
  "interview-questions",
  "free books",
  "ebook",
  "ebooks",
  "handbook",
  "study guide",
  "leetcode",
  "dotfiles",
  "resources",
  "collection of",
  "boilerplate list",
  "public apis",
  "bootcamp",
  "lecture",
  "lectures",
  "textbook",
  "workshop",
] as const;

export function notAProduct(
  r: Pick<FoundOpportunity, "fullName" | "description" | "topics">,
): string[] {
  const hay = [r.fullName, r.description ?? "", ...r.topics]
    .join(" ")
    .toLowerCase()
    .replace(/[_/\\]+/g, " ");
  return NOT_A_PRODUCT_TERMS.filter((t) => containsTerm(hay, t));
}

export interface TriagedRepo {
  fullName: string;
  url: string;
  description: string | null;
  stars: number;
  language: string | null;
  license: string | null;
  popularity: number | null;
  suitability: number | null;
  /** Best-matching HLG area, or "outside-core". */
  area: string;
  areaBasis: string;
  /** 0–1 strength of that area match (0 for outside-core). */
  areaValue: number;
  topics: string[];
  pushedAt: string | null;
  archived: boolean;
  forks: number;
  /** How many separate searches turned this up. */
  foundByCount: number;
  categories: string[];
  notAProductReasons: string[];
}

export interface Triage {
  version: string;
  asOf: string;
  total: number;
  flaggedNotProduct: number;
  considered: number;
  areas: Record<
    string,
    { label: string; rankedBy: string; count: number; top: TriagedRepo[] }
  >;
}

function percentileWithin(values: number[], v: number): number {
  if (values.length <= 1) return 0.5;
  let below = 0;
  for (const x of values) if (x < v) below++;
  return below / (values.length - 1);
}

export function triage(
  corpus: readonly FoundOpportunity[],
  asOf: string,
  topN = 100,
): Triage {
  const products = corpus.filter((r) => notAProduct(r).length === 0);

  // Percentiles are computed within each repository's first-found category.
  const byCat = new Map<string, { stars: number[]; forks: number[] }>();
  for (const r of products) {
    const c = r.foundBy[0]!.categoryKey;
    const e = byCat.get(c) ?? { stars: [], forks: [] };
    e.stars.push(r.stars);
    e.forks.push(r.forks ?? 0);
    byCat.set(c, e);
  }

  const scored: TriagedRepo[] = products.map((r) => {
    const cats = [...new Set(r.foundBy.map((f) => f.categoryKey))];
    const primary = r.foundBy[0]!;
    const e = byCat.get(primary.categoryKey)!;
    const base: ScoringInput = {
      stars: r.stars,
      forks: r.forks ?? null,
      openIssues: r.openIssues ?? null,
      pushedAt: r.pushedAt,
      archived: r.archived ?? false,
      topics: r.topics,
      license: r.license,
      language: r.language,
      category: primary.categoryKey,
      searchPattern: primary.pattern,
      starsPercentileInCategory: percentileWithin(e.stars, r.stars),
      forksPercentileInCategory: percentileWithin(e.forks, r.forks ?? 0),
      asOf,
    };

    // Best core area across every category that found this repository.
    let area = "outside-core";
    let areaValue = 0;
    let areaBasis = "no overlap with HLG's current domains";
    for (const def of CORE_PORTFOLIOS) {
      for (const cat of cats) {
        const subject: MatchSubject = {
          category: cat,
          title: r.fullName,
          summary: r.description ?? "",
          topics: r.topics,
        };
        const m = matchPortfolio(subject, def);
        if (m.value > areaValue) {
          areaValue = m.value;
          area = def.key;
          areaBasis = m.basis;
        }
      }
    }
    if (areaValue < QUALIFICATION_THRESHOLD) {
      area = "outside-core";
      areaValue = 0;
      areaBasis = "no overlap with HLG's current domains";
    }

    return {
      fullName: r.fullName,
      url: r.repositoryUrl,
      description: r.description,
      stars: r.stars,
      language: r.language,
      license: r.license,
      popularity: popularityScore(base).score,
      suitability: suitabilityScore(base, { value: areaValue, basis: areaBasis }).score,
      area,
      areaBasis,
      areaValue,
      topics: r.topics,
      pushedAt: r.pushedAt,
      archived: r.archived ?? false,
      forks: r.forks ?? 0,
      foundByCount: r.foundBy.length,
      categories: cats,
      notAProductReasons: [],
    };
  });

  const areas: Triage["areas"] = {};
  for (const def of ALL_PORTFOLIOS) {
    const members = scored.filter((s) => s.area === def.key);
    const key: "suitability" | "popularity" =
      def.rankBy === "popularity" ? "popularity" : "suitability";
    members.sort((a, b) => (b[key] ?? -1) - (a[key] ?? -1) || b.stars - a.stars);
    areas[def.key] = {
      label: def.label,
      rankedBy: key,
      count: members.length,
      top: members.slice(0, topN),
    };
  }
  return {
    version: TRIAGE_VERSION,
    asOf,
    total: corpus.length,
    flaggedNotProduct: corpus.length - products.length,
    considered: products.length,
    areas,
  };
}
