/**
 * Delegation of authority, as enforced. No separate HLG policy document was found (2026-12-24), so this encodes
 * Keith's written directives. Anything not listed as delegated needs him: an unknown action is refused by default.
 */
export const DELEGATED_ACTIONS = [
  "research",
  "analysis",
  "planning",
  "drafting",
  "code_on_branch",
  "testing",
  "review",
  "staging_deploy",
] as const;
export type DelegatedAction = (typeof DELEGATED_ACTIONS)[number];

export const RESERVED_ACTIONS = [
  "new_product_build",
  "production_deploy",
  "production_db_change",
  "financial_commitment",
  "external_communication",
  "purchase",
  "spend_limit_increase",
  "merge_to_main",
  "access_change",
] as const;

export type ReservedAction = (typeof RESERVED_ACTIONS)[number] | "unclassified";

export const isDelegated = (action: string): action is DelegatedAction =>
  (DELEGATED_ACTIONS as readonly string[]).includes(action);

/** The part of a request that only Keith can decide. */
export const reservedIn = (actions: readonly string[]): ReservedAction[] => [
  ...new Set(
    actions
      .filter((a) => !isDelegated(a))
      .map((a) =>
        (RESERVED_ACTIONS as readonly string[]).includes(a)
          ? (a as ReservedAction)
          : "unclassified",
      ),
  ),
];
