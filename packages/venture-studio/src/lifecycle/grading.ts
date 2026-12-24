/**
 * The four grades: Software Quality, HLG Strategic Fit, Development Feasibility, Commercial Potential.
 *
 * Rules that keep them honest:
 *  - a component with no evidence is null, is left out of the average, and lowers COVERAGE;
 *  - a grade with low coverage is "incomplete" and can never support an unconditional build recommendation;
 *  - popularity of source code is not an input anywhere here.
 */
import type { CommercialProduct } from "./commercial";

export type Confidence = "low" | "medium" | "high";

export interface GradeComponent {
  key: string;
  /** 0-100, or null when nothing supports a number. */
  score: number | null;
  weight: number;
  basis: string;
}

export interface Grade {
  score: number | null;
  /** Share of the grade's weight that had evidence, 0-1. */
  coverage: number;
  confidence: Confidence;
  complete: boolean;
  components: GradeComponent[];
}

export const MIN_COVERAGE = 0.6;

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

export function grade(components: GradeComponent[], confidence: Confidence): Grade {
  const total = components.reduce((t, c) => t + c.weight, 0);
  const known = components.filter((c) => c.score !== null);
  const kw = known.reduce((t, c) => t + c.weight, 0);
  const coverage = total ? kw / total : 0;
  const score = kw
    ? clamp(known.reduce((t, c) => t + (c.score as number) * c.weight, 0) / kw)
    : null;
  return {
    score,
    coverage: Math.round(coverage * 100) / 100,
    confidence: coverage < MIN_COVERAGE ? "low" : confidence,
    complete: coverage >= MIN_COVERAGE,
    components,
  };
}

const c = (
  key: string,
  weight: number,
  score: number | null,
  basis: string,
): GradeComponent => ({
  key,
  weight,
  score: score === null ? null : clamp(score),
  basis: score === null ? "No evidence." : basis,
});

export function median(values: number[]): number | null {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2
    ? (s[m] as number)
    : ((s[m - 1] as number) + (s[m] as number)) / 2;
}

/** Review-count-weighted satisfaction on 0-100, or null when no rating was found. */
export function satisfaction(
  p: CommercialProduct,
): { score: number; count: number } | null {
  const rs = p.reviews.filter((r) => r.rating !== null && r.outOf);
  if (!rs.length) return null;
  let w = 0;
  let t = 0;
  let count = 0;
  for (const r of rs) {
    const weight = Math.max(1, r.count ?? 1);
    w += weight;
    t += ((r.rating as number) / (r.outOf as number)) * 100 * weight;
    count += r.count ?? 0;
  }
  return { score: t / w, count };
}

/** Quality of one existing product, from what public sources show. */
export function gradeSoftwareQuality(
  p: CommercialProduct,
  categoryFeatures: number,
): Grade {
  const sat = satisfaction(p);
  return grade(
    [
      c(
        "functionality",
        20,
        p.features.length
          ? (p.features.length / Math.max(1, categoryFeatures)) * 100
          : null,
        `${p.features.length} of ${categoryFeatures} category features shown by sources.`,
      ),
      // 4.0/5 is ordinary on review sites, so the scale is stretched between 3.0 (0) and 5.0 (100).
      c(
        "customer_satisfaction",
        20,
        sat ? (sat.score - 60) * 2.5 : null,
        sat ? `${sat.score.toFixed(0)}/100 across ${sat.count} stated reviews.` : "",
      ),
      c(
        "maturity",
        10,
        sat && sat.count ? Math.log10(sat.count + 1) * 30 : null,
        sat ? `${sat.count} public reviews.` : "",
      ),
      c(
        "integrations",
        10,
        p.integrations.length ? Math.min(100, p.integrations.length * 20) : null,
        `${p.integrations.length} integrations named.`,
      ),
      c(
        "licensing",
        5,
        p.licensing ? (p.licensing === "open_source" ? 90 : 60) : null,
        `Licensing: ${p.licensing ?? ""}.`,
      ),
      c(
        "scalability",
        5,
        p.deployment === "cloud" ? 75 : p.deployment === "hybrid" ? 60 : null,
        `${p.deployment ?? ""} delivery.`,
      ),
      c("reliability", 10, null, ""),
      c("user_experience", 10, null, ""),
      c("security", 5, null, ""),
      c("maintainability", 5, null, ""),
    ],
    p.confidence,
  );
}

export interface FitInputs {
  /** HLG businesses that would use it themselves. */
  internalUsers: string[];
  /** Industries HLG serves that this addresses. */
  servedIndustries: string[];
  /** Existing HLG products it extends or cross-sells with. */
  relatedProducts: string[];
  /** Industries where the owner has stated operating experience. */
  expertise: string[];
}

export function gradeStrategicFit(f: FitInputs): Grade {
  const n = (items: string[], per: number) => Math.min(100, items.length * per);
  return grade(
    [
      c(
        "internal_usefulness",
        20,
        n(f.internalUsers, 50),
        `Used by: ${f.internalUsers.join(", ") || "no HLG business"}.`,
      ),
      c(
        "industries_served",
        25,
        n(f.servedIndustries, 40),
        `Serves: ${f.servedIndustries.join(", ") || "none"}.`,
      ),
      c(
        "existing_products",
        25,
        n(f.relatedProducts, 50),
        `Extends: ${f.relatedProducts.join(", ") || "nothing owned"}.`,
      ),
      c(
        "industry_expertise",
        20,
        n(f.expertise, 60),
        `Experience: ${f.expertise.join(", ") || "none stated"}.`,
      ),
      c(
        "cross_selling",
        10,
        n([...f.relatedProducts, ...f.internalUsers], 30),
        "Count of adjacent products and businesses.",
      ),
    ],
    "medium",
  );
}

export interface FeasibilityInputs {
  requiredFeatures: number;
  reusable: number;
  partial: number;
  missing: number;
  external: number;
  /** Engineering estimate in days. */
  days: [number, number];
  monthlyRunUsd: number | null;
  regulated: boolean;
}

export function gradeFeasibility(f: FeasibilityInputs): Grade {
  const n = Math.max(1, f.requiredFeatures);
  const mid = (f.days[0] + f.days[1]) / 2;
  return grade(
    [
      c(
        "reuse",
        35,
        ((f.reusable + f.partial * 0.5) / n) * 100,
        `${f.reusable} reusable, ${f.partial} partial, ${f.missing} to build.`,
      ),
      c(
        "integration",
        10,
        100 - f.external * 25,
        `${f.external} outside services required.`,
      ),
      c(
        "time_to_market",
        25,
        100 - mid * 2.5,
        `${f.days[0]}-${f.days[1]} estimated days.`,
      ),
      c(
        "operating_cost",
        15,
        f.monthlyRunUsd === null ? null : 100 - f.monthlyRunUsd / 3,
        `About $${f.monthlyRunUsd ?? "?"} a month to run.`,
      ),
      c(
        "regulatory",
        15,
        f.regulated ? 30 : 85,
        f.regulated ? "Carries regulatory duties." : "No special regime identified.",
      ),
    ],
    // Days and costs are engineering estimates, not measurements.
    "low",
  );
}

export function gradeCommercial(
  products: CommercialProduct[],
  requiredFeatures: string[],
): Grade {
  const priced = products.flatMap((p) => {
    const m = p.pricing.filter(
      (x) => x.amountUsd !== null && x.amountUsd > 0 && x.unit.includes("month"),
    );
    return m.length ? [Math.min(...m.map((x) => x.amountUsd as number))] : [];
  });
  const price = median(priced);
  const reviews = products.reduce((t, p) => t + (satisfaction(p)?.count ?? 0), 0);
  const recurring = products.filter((p) =>
    p.pricing.some((x) => /month|year/.test(x.unit)),
  ).length;
  const complaints = products.filter(
    (p) => p.weaknesses.length || p.customerComplaints?.length,
  ).length;
  const fullCover = products.filter((p) =>
    requiredFeatures.every((f) => p.features.includes(f)),
  ).length;
  const n = products.length;
  return grade(
    [
      c(
        "demand",
        25,
        reviews ? Math.log10(reviews + 1) * 22 : null,
        `${reviews} public reviews across ${n} competitors.`,
      ),
      c(
        "price_level",
        20,
        price === null ? null : 25 + Math.log10(price + 1) * 35,
        `Median entry price $${price ?? "?"} a month from ${priced.length} published.`,
      ),
      c(
        "recurring_revenue",
        15,
        n && recurring ? (recurring / n) * 100 : null,
        `${recurring} of ${n} charge by month or year.`,
      ),
      c(
        "differentiation",
        15,
        n && complaints ? (complaints / n) * 100 : null,
        `${complaints} of ${n} have reported weaknesses.`,
      ),
      c(
        "crowding",
        15,
        n ? 100 - (fullCover / n) * 100 : null,
        `${fullCover} of ${n} already offer every planned feature.`,
      ),
      c("market_size", 5, null, ""),
      c("acquisition_cost", 5, null, ""),
    ],
    n >= 10 ? "medium" : "low",
  );
}
