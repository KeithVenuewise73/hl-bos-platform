/**
 * Build candidates — which discovered software HLG could build and implement,
 * scored, with an ADVISORY call (build / partner / watch) for the CEO to decide.
 *
 * It reuses the Studio's own design: the 11 evaluation dimensions and their
 * weights (evaluation.ts), the "unscored is not zero" aggregation, and the
 * advisory-vs-decision boundary (recommendation.ts). It scores ONLY the five
 * dimensions that can be measured or soundly estimated from what discovery
 * collected. The other six need research nobody has done, and are listed as
 * "not yet researched" — never filled in with a guess.
 *
 * So the score answers "how buildable and strategically fitting is this, given
 * what HLG already has?". It does NOT answer "will it earn money?". Everything
 * here is deterministic and re-derivable.
 */
import { CAPABILITIES, type Capability } from "@hl-bos/catalog";
import {
  EVALUATION_DIMENSIONS,
  summarizeEvaluation,
  type DimensionKey,
  type DimensionScore,
} from "./evaluation";
import { containsTerm } from "./portfolios";
import { advisory, type AdvisoryRecommendation } from "./recommendation";
import {
  buildabilityValue,
  COPYLEFT_LICENCES,
  licenceValue,
  stackValue,
} from "./scoring";
import type { Triage, TriagedRepo } from "./triage";

export const CANDIDATES_VERSION = "2026-11-30-v1" as const;

// ---------------------------------------------------------------------------
// What HL-BOS already has toward this: a VISIBLE keyword map onto the catalog.
// "Related" means the catalog lists a capability in the same territory. It is
// not a promise that code can be lifted out, and a PLANNED capability is not
// built yet. The map is data so it can be read, argued with and corrected.
// ---------------------------------------------------------------------------
export const CAPABILITY_KEYWORDS: readonly {
  capability: string;
  terms: readonly string[];
}[] = [
  // Only SPECIFIC terms. Words like "dashboard", "automation", "workflow",
  // "integration", "email" or "analytics" appear in nearly every project, so
  // matching on them made everything look like it leveraged HL-BOS and inflated
  // every score. A term belongs here only if it points to ONE territory.
  {
    capability: "Billing & Payments",
    terms: [
      "invoice",
      "invoicing",
      "billing",
      "subscription billing",
      "payment processing",
      "checkout",
      "accounting",
    ],
  },
  {
    capability: "Scheduling",
    terms: [
      "scheduling",
      "calendar",
      "booking",
      "appointment",
      "appointments",
      "availability",
      "reservation",
      "reservations",
    ],
  },
  {
    capability: "Event Management",
    terms: ["event management", "ticketing", "event registration", "attendees"],
  },
  {
    capability: "Digital Visibility & SEO",
    terms: [
      "seo",
      "website builder",
      "site builder",
      "landing page builder",
      "headless cms",
    ],
  },
  {
    capability: "Reputation & Review Management",
    terms: ["review management", "reputation management", "online reviews"],
  },
  {
    capability: "Storage & Document Management",
    terms: [
      "document management",
      "file storage",
      "photo gallery",
      "photo galleries",
      "media library",
    ],
  },
  {
    capability: "Document Extraction",
    terms: ["ocr", "document extraction", "data extraction"],
  },
  {
    capability: "AI Receptionist",
    terms: ["receptionist", "voice agent", "phone agent", "call answering"],
  },
  {
    capability: "Communications",
    terms: ["sms", "newsletter", "email marketing", "push notifications"],
  },
  {
    capability: "Route Assessment",
    terms: ["routing", "vehicle routing", "route optimization", "fleet", "dispatch"],
  },
  {
    capability: "Event Bus / Automation Backbone",
    terms: ["workflow automation", "webhooks"],
  },
  {
    capability: "Human Approval / Workflow Gate",
    terms: ["approval workflow", "approvals"],
  },
  {
    capability: "Business Discovery",
    terms: ["lead generation", "lead capture", "crm"],
  },
  {
    capability: "Identity & Access",
    terms: ["multi-tenant", "multi tenant", "rbac", "single sign-on"],
  },
  { capability: "Integrations Framework", terms: ["ipaas", "api integrations"] },
  {
    capability: "AI Gateway",
    terms: ["llm", "ai agent", "ai agents", "openai", "anthropic"],
  },
];

/** How much a related capability helps NOW, by how built it is. */
export const MATURITY_WEIGHT: Record<Capability["maturity"], number> = {
  implemented: 100,
  partial: 60,
  planned: 25,
  deprecated: 0,
};

export interface RelatedCapability {
  name: string;
  maturity: Capability["maturity"];
  matched: string[];
}

function capabilityByName(name: string): Capability | undefined {
  return CAPABILITIES.find((c) => c.displayName === name);
}

export function relatedCapabilities(
  r: Pick<TriagedRepo, "fullName" | "description" | "topics">,
): RelatedCapability[] {
  const hay = [r.fullName, r.description ?? "", ...r.topics]
    .join(" ")
    .toLowerCase()
    .replace(/[_/\\-]+/g, " ");
  const out: RelatedCapability[] = [];
  for (const entry of CAPABILITY_KEYWORDS) {
    const cap = capabilityByName(entry.capability);
    // A deprecated capability is not something HLG has to build on.
    if (!cap || MATURITY_WEIGHT[cap.maturity] === 0) continue;
    const matched = entry.terms.filter((t) => containsTerm(hay, t));
    if (matched.length > 0)
      out.push({ name: cap.displayName, maturity: cap.maturity, matched });
  }
  // Most useful first: most built, then most keywords.
  const weight = (m: RelatedCapability["maturity"]) => MATURITY_WEIGHT[m] ?? 0;
  return out
    .sort(
      (a, b) =>
        weight(b.maturity) - weight(a.maturity) || b.matched.length - a.matched.length,
    )
    .slice(0, 3);
}

// ---------------------------------------------------------------------------
// The five dimensions we can score, each with its method written down.
// ---------------------------------------------------------------------------
const LABEL: Record<DimensionKey, string> = Object.fromEntries(
  EVALUATION_DIMENSIONS.map((d) => [d.key, d.label]),
) as Record<DimensionKey, string>;

export const SCORED_DIMENSIONS: readonly DimensionKey[] = [
  "strategic_fit",
  "cross_product_leverage",
  "regulatory_risk",
  "implementation_difficulty",
  "evidence_quality",
];

/** Plain names for the score breakdown. Every number is "higher is better". */
export const SHORT_LABEL: Partial<Record<DimensionKey, string>> = {
  strategic_fit: "Fit",
  cross_product_leverage: "Leverage",
  regulatory_risk: "Legal safety",
  implementation_difficulty: "Ease",
  evidence_quality: "Evidence",
};

export const NOT_RESEARCHED: readonly DimensionKey[] = EVALUATION_DIMENSIONS.map(
  (d) => d.key,
).filter((k) => !SCORED_DIMENSIONS.includes(k));

const DAY_MS = 86_400_000;

/** Measured: how much real evidence we hold about this project (0–100). */
export function evidenceQuality(
  r: Pick<
    TriagedRepo,
    "description" | "license" | "pushedAt" | "stars" | "forks" | "foundByCount"
  >,
  asOf: string,
): { score: number; basis: string } {
  const parts: string[] = [];
  let score = 0;
  if ((r.description ?? "").trim().length >= 40) {
    score += 20;
    parts.push("clear description");
  }
  if (r.license && r.license !== "NOASSERTION") {
    score += 20;
    parts.push("licence declared");
  }
  const pushed = r.pushedAt ? Date.parse(r.pushedAt) : NaN;
  const now = Date.parse(asOf);
  if (!Number.isNaN(pushed) && !Number.isNaN(now)) {
    const days = (now - pushed) / DAY_MS;
    if (days <= 365) {
      score += 20;
      parts.push("updated in the last year");
    } else if (days <= 730) {
      score += 10;
      parts.push("updated in the last two years");
    }
  }
  if (r.stars >= 50) {
    score += 20;
    parts.push("50+ stars");
  } else if (r.stars >= 10) {
    score += 10;
    parts.push("10+ stars");
  }
  if (r.forks >= 5) {
    score += 10;
    parts.push("5+ forks");
  }
  if (r.foundByCount >= 2) {
    score += 10;
    parts.push("found by several searches");
  }
  return { score, basis: parts.length ? parts.join(", ") : "very little evidence" };
}

export interface ScoredDimension {
  key: DimensionKey;
  label: string;
  score: number;
  status: DimensionScore["status"];
  confidence: DimensionScore["confidence"];
  methodology: string;
  basis: string;
}

export function scoreDimensions(r: TriagedRepo, asOf: string): ScoredDimension[] {
  const out: ScoredDimension[] = [];
  const add = (
    key: DimensionKey,
    score: number,
    status: DimensionScore["status"],
    confidence: DimensionScore["confidence"],
    methodology: string,
    basis: string,
  ) =>
    out.push({
      key,
      label: LABEL[key],
      score: Math.round(score),
      status,
      confidence,
      methodology,
      basis,
    });

  add(
    "strategic_fit",
    r.areaValue * 100,
    "estimated",
    "medium",
    "Strength of the match to the areas HLG works in (discovery category plus domain vocabulary).",
    r.areaBasis,
  );

  // Absent is not zero: with no related capability found, leverage is simply not scored.
  const related = relatedCapabilities(r);
  if (related.length > 0) {
    const best = Math.max(...related.map((c) => MATURITY_WEIGHT[c.maturity]));
    add(
      "cross_product_leverage",
      best,
      "estimated",
      "low",
      "Best related HL-BOS capability by how built it is (implemented 100, partial 60, planned 25). Keyword-based.",
      related.map((c) => `${c.name} (${c.maturity})`).join(", "),
    );
  }

  const lic = licenceValue(r.license);
  add(
    "regulatory_risk",
    lic.value * 100,
    "estimated",
    "medium",
    "Legal safety of reusing or building on it, from its licence (100 = permissive, low = unclear or copyleft). A signal, not legal advice.",
    lic.basis,
  );

  const stack = stackValue(r.language);
  const build = buildabilityValue(r.stars);
  add(
    "implementation_difficulty",
    (stack.value * 0.5 + build.value * 0.5) * 100,
    "estimated",
    "low",
    "Ease to build: how much of it is in HLG's own stack, and whether its size is one a small team could match. A rough proxy.",
    `${stack.basis}; ${build.basis}`,
  );

  const ev = evidenceQuality(r, asOf);
  add(
    "evidence_quality",
    ev.score,
    "measured",
    "medium",
    "How much real evidence we hold: description, licence, recent updates, traction, and how many searches found it.",
    ev.basis,
  );
  return out;
}

// ---------------------------------------------------------------------------
// The advisory call. A recommendation, NEVER a decision (authoritative: false).
// ---------------------------------------------------------------------------
/**
 * The advisory call. Principles, stated so they can be argued with:
 *  - BUILD is the strongest case, so it needs ALL of: a strong fit, a permissive
 *    licence, a real HL-BOS building block to start from (leverage), AND some
 *    proof of an audience (demand). A great fit nobody has asked for is a watch.
 *  - PARTNER is for projects that already have a real audience (or whose
 *    licence stops HLG copying them) and fit HLG's areas.
 *  - WATCH is everything else, including anything archived or unlicensed.
 * It is a recommendation, NEVER a decision (authoritative: false).
 */
export function adviceFor(
  r: Pick<TriagedRepo, "archived" | "license" | "popularity">,
  d: { fit: number; ease: number; leverage: number | null },
): AdvisoryRecommendation {
  const lic = licenceValue(r.license);
  const strongCopyleft =
    r.license !== null && (COPYLEFT_LICENCES as readonly string[]).includes(r.license);
  const demand = r.popularity ?? 0;

  if (r.archived)
    return advisory(
      "watch",
      "Its maintainers have archived it. Watch for a fork, or for the audience it left behind.",
      "low",
    );
  if (!r.license || r.license === "NOASSERTION")
    return advisory(
      "watch",
      "No licence is declared, so HLG has no clear right to reuse its code. Watch it, or contact the owner.",
      "low",
    );
  if (strongCopyleft && d.fit >= 60)
    return advisory(
      "partner",
      `A good fit, but its ${r.license} licence limits commercial reuse. Partner with it or study it rather than copy it.`,
      "low",
    );
  if (
    d.fit >= 70 &&
    d.ease >= 55 &&
    lic.value >= 1 &&
    (d.leverage ?? 0) >= 60 &&
    demand >= 55
  )
    return advisory(
      "build",
      "A strong fit, the licence lets HLG build on it, HL-BOS already has a building block for it, and people are using it. Worth a closer look.",
      "low",
    );
  if (demand >= 65 && d.fit >= 55)
    return advisory(
      "partner",
      "It already has a real audience and fits HLG's areas. Consider partnering with it or acquiring it.",
      "low",
    );
  if (d.fit >= 70 && lic.value >= 1)
    return advisory(
      "watch",
      "A strong fit and free to build on, but little proof yet that people want it, or no HL-BOS building block to start from. Research the market before committing.",
      "low",
    );
  return advisory(
    "watch",
    "Some fit, but nothing yet that makes it urgent. Keep an eye on it.",
    "low",
  );
}

export interface BuildCandidate {
  repo: TriagedRepo;
  areaKey: string;
  areaLabel: string;
  /** Weighted mean of the dimensions actually scored, or null when none were. */
  buildScore: number | null;
  scoredCount: number;
  totalDimensions: number;
  dimensions: ScoredDimension[];
  /** The dimensions nobody has researched yet. Never given a number. */
  notResearched: { key: DimensionKey; label: string }[];
  related: RelatedCapability[];
  advice: AdvisoryRecommendation;
}

export function scoreCandidate(
  r: TriagedRepo,
  areaLabel: string,
  asOf: string,
): BuildCandidate {
  const dimensions = scoreDimensions(r, asOf);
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
  const by = (k: DimensionKey) => dimensions.find((d) => d.key === k)?.score ?? 0;
  return {
    repo: r,
    areaKey: r.area,
    areaLabel,
    buildScore: summary.composite,
    scoredCount: summary.scoredCount,
    totalDimensions: summary.totalDimensions,
    dimensions,
    notResearched: NOT_RESEARCHED.map((key) => ({ key, label: LABEL[key] })),
    related: relatedCapabilities(r),
    advice: adviceFor(r, {
      fit: by("strategic_fit"),
      ease: by("implementation_difficulty"),
      leverage:
        dimensions.find((x) => x.key === "cross_product_leverage")?.score ?? null,
    }),
  };
}

/**
 * The best candidates per HLG area, ranked by build score. "Outside core" is
 * left out on purpose: it is by definition not what HLG works in.
 */
export function buildCandidates(
  t: Triage,
  opts: { perArea?: number } = {},
): Record<string, BuildCandidate[]> {
  const perArea = opts.perArea ?? 5;
  const out: Record<string, BuildCandidate[]> = {};
  for (const [key, area] of Object.entries(t.areas)) {
    if (key === "outside-core") continue;
    out[key] = area.top
      .map((r) => scoreCandidate(r, area.label, t.asOf))
      .sort(
        (a, b) =>
          (b.buildScore ?? -1) - (a.buildScore ?? -1) ||
          (b.repo.suitability ?? -1) - (a.repo.suitability ?? -1) ||
          b.repo.stars - a.repo.stars,
      )
      .slice(0, perArea);
  }
  return out;
}
