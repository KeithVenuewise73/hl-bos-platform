/**
 * "Verified" means the workspace owner checked the lead. A discovery source saying so is
 * evidence, kept on the record, never the verification itself. Each owner confirmation is
 * written to the append-only audit log, which signed-in users cannot write to.
 */
export const OWNER_VERIFIED = "opportunity.verified_by_owner";

/** What a new row stores. "expired" and "fraudulent" only restrict, so they are kept. */
export const importedVerification = <T extends string>(claimed: T) =>
  claimed === "verified" ? ("unverified" as const) : claimed;

/**
 * What a stored row is worth. Rows imported before this rule may say "verified" only
 * because the source did; they read as unverified until the owner confirms them.
 * Nothing stored is changed.
 */
export function effectiveVerification(
  stored: string,
  sourceSaidVerified: boolean,
  ownerConfirmed: boolean,
): string {
  return stored === "verified" && sourceSaidVerified && !ownerConfirmed
    ? "unverified"
    : stored;
}
