/**
 * When does an approval still stand? Only while nothing about the facts or the résumé has
 * changed since the user approved. Words can be paraphrased, so ANY change asks for a new
 * review. The database counts changes and the count only moves forward.
 */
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
