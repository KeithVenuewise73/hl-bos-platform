/**
 * Delegation of authority, as enforced. Source: the CEO's directive of 2026-12-24
 * (docs/ai-collaboration/DELEGATION_OF_AUTHORITY.md). Anything not listed here needs him: an unknown action is
 * refused by default.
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
  "website_maintenance",
  "troubleshooting",
  "monitoring",
  "employee_development",
  "backlog_execution",
  "engineering_decision",
] as const;
export type DelegatedAction = (typeof DELEGATED_ACTIONS)[number];

/** Delegated too, but only with tests, a rollback and an independent review on record. */
export const SAFEGUARDED_ACTIONS = [
  "merge_to_main",
  "production_deploy",
  "security_remediation",
  "emergency_containment",
  "reversible_config_change",
  "rollback",
] as const;
export type SafeguardedAction = (typeof SAFEGUARDED_ACTIONS)[number];

export const RESERVED_ACTIONS = [
  "new_product_build",
  "production_db_change",
  "destructive_production_action",
  "financial_commitment",
  "external_communication",
  "purchase",
  "spend_limit_increase",
  "access_change",
  "repository_visibility",
  "pricing_and_terms",
  "business_decision",
  "security_risk_decision",
  "infrastructure_change",
  "high_risk_production_change",
] as const;

export type ReservedAction = (typeof RESERVED_ACTIONS)[number] | "unclassified";

/** Executive revenue order. Earlier work is picked up first; all of it comes before unranked work. */
export const INITIATIVES = [
  "hscs_consulting",
  "hscs_driver_recruitment",
  "hlg_digital_services",
  "digital_product_factory",
  "homehuddle",
  "venuewise_hockey",
  "amazon_kdp",
  "personal_apps",
] as const;
export type Initiative = (typeof INITIATIVES)[number];

export const initiativePriority = (i: Initiative): number =>
  1 + INITIATIVES.indexOf(i) / 10;

export const isDelegated = (action: string): action is DelegatedAction =>
  (DELEGATED_ACTIONS as readonly string[]).includes(action);

export const safeguardedIn = (actions: readonly string[]): SafeguardedAction[] => [
  ...new Set(
    actions.filter((a): a is SafeguardedAction =>
      (SAFEGUARDED_ACTIONS as readonly string[]).includes(a),
    ),
  ),
];

/** The part of a request that only the CEO can decide. */
export const reservedIn = (actions: readonly string[]): ReservedAction[] => [
  ...new Set(
    actions
      .filter((a) => !isDelegated(a) && !safeguardedIn([a]).length)
      .map((a) =>
        (RESERVED_ACTIONS as readonly string[]).includes(a)
          ? (a as ReservedAction)
          : "unclassified",
      ),
  ),
];
