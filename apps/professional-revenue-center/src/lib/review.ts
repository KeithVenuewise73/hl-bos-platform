/**
 * When does an approval still stand? Only while the résumé version and the set of approved
 * facts are exactly what the user was looking at when they approved. Words can be
 * paraphrased, so ANY change to the facts or the résumé asks for a new review.
 */
import { createHash } from "node:crypto";

export function reviewBasis(
  resumeVersion: number | null,
  factIds: readonly string[],
): string {
  return createHash("sha256")
    .update(JSON.stringify([resumeVersion, [...factIds].sort()]))
    .digest("hex");
}

export const isApproved = (
  letter: { approved_at: Date | null; review_basis: string | null },
  basis: string,
) => letter.approved_at !== null && letter.review_basis === basis;

const flat = (s: string) => s.replace(/\s+/g, " ").toLowerCase();

/** Facts the draft was built from that are no longer approved. */
export const withdrawnFacts = (used: readonly string[], current: readonly string[]) =>
  used.filter((f) => !current.includes(f));

/** Withdrawn facts the text still states word for word. These can never be approved. */
export const statedWithdrawn = (
  body: string,
  used: readonly string[],
  current: readonly string[],
) => withdrawnFacts(used, current).filter((f) => flat(body).includes(flat(f)));
