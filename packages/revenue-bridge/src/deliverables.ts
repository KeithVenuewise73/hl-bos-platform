// The demo page and the proposal draft for one assessed prospect. The demo is
// the existing site builder with its template writer (no AI call, no spend).
// The proposal is text for Keith to edit; there is no code here that sends it.

import { effectiveQualification } from "@hl-bos/presence-scanner";
import { buildDraft, renderSite, type SiteDraft } from "@hl-bos/site-builder";

import type { Assessment } from "./assess.ts";

/** Supplied by the caller: figures are not kept in this repository. */
export interface PlanningPrices {
  build: number;
  hosting: number;
  managed: number;
}

export const MAX_PRICE = 1_000_000;

export function checkPrices(prices: PlanningPrices): void {
  for (const n of [prices.build, prices.hosting, prices.managed])
    if (!(Number.isFinite(n) && n > 0 && n <= MAX_PRICE))
      throw new RangeError(`Each price must be above 0 and at most ${MAX_PRICE}.`);
}

export class NotEligibleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NotEligibleError";
  }
}

/**
 * Names one scan of one version of a record, so a newer scan or a changed
 * record gets its own demo and proposal and the older ones are left alone.
 */
export function demoVersion(a: Assessment): string {
  let h = 0x811c9dc5;
  for (const c of `${a.input}|${a.assessedAt}`)
    h = Math.imul(h ^ c.codePointAt(0)!, 0x01000193) >>> 0;
  return `v-${a.assessedAt.slice(0, 10)}-${h.toString(16).padStart(8, "0")}`;
}

export async function buildDemo(
  a: Assessment,
  deps: {
    now: () => Date;
    newId: () => string;
    actor: string;
    previous: SiteDraft | undefined;
  },
): Promise<{ draft: SiteDraft; html: string }> {
  if (a.status !== "assessed" || !a.prospect)
    throw new NotEligibleError("Scan this prospect before building a demo.");
  if (effectiveQualification(a.prospect.qualification) !== "qualified")
    throw new NotEligibleError("Only a qualified prospect gets a demo.");
  if (!a.websiteOpportunity)
    throw new NotEligibleError(
      "The evidence does not show a website need for this prospect.",
    );
  const draft = await buildDraft(a.prospect, { ...deps, writer: null });
  return { draft, html: renderSite(draft) };
}

export function proposalDraft(
  a: Assessment,
  hasDemo: boolean,
  prices?: PlanningPrices,
): string {
  if (prices) checkPrices(prices);
  const p = a.prospect;
  if (a.status !== "assessed" || !p)
    throw new NotEligibleError("Scan this prospect before drafting a proposal.");
  // Only what was seen on the website or Google goes to the prospect. What our
  // own list says about them is for the notes below, in Keith's words.
  const seen = a.deficiencies
    .filter((f) => f.source === "website" || f.source === "google_places")
    .slice(0, 6)
    .map((f) => `- ${f.label}: ${f.evidence}`);
  const onFile = a.deficiencies
    .filter((f) => f.source === "import" || f.source === "reviewer")
    .map((f) => `- ${f.label}: ${f.evidence}`);
  const services = p.services.map(
    (s) => `- ${s.service} (${s.priority}): ${s.rationale}`,
  );
  return [
    `# DRAFT, NOT SENT: ${p.name} (prospect ${a.prospectId})`,
    "",
    "## Message to edit",
    "",
    `Hello ${p.name},`,
    "",
    seen.length
      ? "I looked at how your business appears online. This is what I noticed (please correct anything I missed):"
      : "I looked at how your business appears online.",
    "",
    ...seen,
    "",
    hasDemo
      ? "I put together a private sample page to show one way this could look. It is not published, and anything marked SAMPLE is a placeholder."
      : "",
    "",
    "Would a short conversation be useful?",
    "",
    "Herman Legacy Group",
    "",
    "## Internal notes (delete before sending)",
    "",
    "Check each finding before using it. Only the homepage is inspected.",
    ...(onFile.length
      ? ["", "From our own records, confirm before mentioning:", ...onFile, ""]
      : []),
    a.unknowns.length
      ? `Not established: ${a.unknowns.map((f) => f.label).join("; ")}.`
      : "",
    "",
    prices
      ? `Planning prices, NOT approved for sale: $${prices.build} build; $${prices.hosting}/month basic hosting, or optional $${prices.managed}/month managed service. An estimate, not booked or collected revenue.`
      : "Prices: none supplied, so none are suggested.",
    "",
    "Suggested services:",
    ...(services.length ? services : ["- None supported by the evidence."]),
    "",
  ]
    .filter((l, i, all) => l !== "" || all[i - 1] !== "")
    .join("\n");
}
