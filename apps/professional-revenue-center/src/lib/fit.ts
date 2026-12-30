/**
 * How a listing compares with the facts the user approved. Word overlap, not judgement:
 * it shows which fact to look at for each requirement and says plainly when there is none.
 * It never states that someone holds, or lacks, a qualification.
 */
import { rankFacts } from "./cover-letter.ts";

const FAMILIES = {
  customer_success: [
    "Customer success / account management",
    /\b(customer success|client success|account (manag|executive|director)|customer experience|client services?|relationship manag|customer service)/i,
  ],
  operations_leadership: [
    "Director / operations",
    /\b(director|head of|vice president|vp|general manager|operations)\b/i,
  ],
  logistics: [
    "Logistics / supply chain / transportation",
    /\b(logistics|supply chain|transportation|distribution|warehouse|fleet|dispatch|last[- ]mile|freight)/i,
  ],
  consulting: ["Consulting / advisory", /\b(consult|advisor|advisory|expert network)/i],
  healthcare_admin: [
    "Healthcare administration",
    /\b(medical|health ?care|patient|clinic|hospital)/i,
  ],
  administrative: [
    "Administrative / office",
    /\b(administrat|office|reception|scheduling|coordinator|clerical)/i,
  ],
  education_support: ["Education support", /\b(school|classroom|teacher|education)/i],
  virtual_assistance: [
    "Virtual assistance",
    /\b(virtual assistant|executive assistant|personal assistant)/i,
  ],
  ai_data: ["AI / data work", /\b(ai|data annotation|data labell?ing|llm|rater)\b/i],
} as const;
export type Family = keyof typeof FAMILIES;

/** The role families each kind of dashboard is looking for. */
const WANTED: Record<string, readonly Family[]> = {
  keith: [
    "operations_leadership",
    "logistics",
    "customer_success",
    "consulting",
    "ai_data",
  ],
  michelle: [
    "healthcare_admin",
    "administrative",
    "customer_success",
    "education_support",
    "virtual_assistance",
    "ai_data",
  ],
};

export function familiesFor(kind: string, title: string): string[] {
  return (WANTED[kind] ?? (Object.keys(FAMILIES) as Family[]))
    .filter((f) => FAMILIES[f][1].test(title))
    .map((f) => FAMILIES[f][0]);
}

const ASKS =
  /\b(requir|must|years?\b|experience|degree|bachelor|master'?s|diploma|certif|licen[cs]e|proficien|knowledge of|ability to|skills?\b|preferred|qualif)/i;
/** Word overlap cannot establish these, so they are never shown as supported. */
const HARD =
  /\b(\d+\+?\s*(years?|yrs)|degree|bachelor|master'?s|mba|diploma|certif\w*|licen[cs]\w*|clearance)\b/i;

export function requirementsIn(description: string, limit = 12): string[] {
  const parts = description
    .slice(0, 20_000)
    .split(/\r?\n|(?<=[.;!?])\s+|[•●▪◦‣]/)
    .map((p) =>
      p
        .replace(/^\s*[-*]\s*/, "")
        .replace(/\s+/g, " ")
        .trim(),
    )
    .filter(
      (p) => p.length >= 12 && p.length <= 300 && !p.endsWith(":") && ASKS.test(p),
    );
  return [...new Set(parts)].slice(0, limit);
}

export interface Requirement {
  text: string;
  /** related: a fact shares words. check: a credential or length of service. gap: nothing found. */
  status: "related" | "check" | "gap";
  facts: string[];
}

export function assessFit(a: {
  description: string | null;
  facts: readonly string[];
}): Requirement[] {
  return requirementsIn(a.description ?? "").map((text) => {
    const facts = rankFacts(a.facts, "", text, 2)
      .filter((r) => r.shared.length >= 2)
      .map((r) => r.fact);
    const status = HARD.test(text) ? "check" : facts.length ? "related" : "gap";
    return { text, status, facts };
  });
}
