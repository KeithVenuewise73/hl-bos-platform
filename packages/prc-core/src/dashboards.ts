import type { OpportunityCategory } from "./stages.ts";

/** Which opportunity groups each person's dashboard shows. Independent by design. */
export interface DashboardSection {
  key: string;
  label: string;
  categories: readonly OpportunityCategory[];
}
export const DASHBOARD_SECTIONS: Record<
  "keith" | "michelle" | "generic",
  readonly DashboardSection[]
> = {
  keith: [
    { key: "employment", label: "Traditional employment", categories: ["employment"] },
    { key: "ai", label: "AI expert contracts", categories: ["ai_expert_contract"] },
    {
      key: "expert",
      label: "Expert network consulting",
      categories: ["expert_network"],
    },
    { key: "hscs", label: "HSCS consulting", categories: ["independent_consulting"] },
    { key: "recruit", label: "Driver recruitment", categories: ["driver_recruitment"] },
  ],
  michelle: [
    {
      key: "health",
      label: "Healthcare administration",
      categories: ["healthcare_admin"],
    },
    { key: "ai", label: "AI contracts", categories: ["ai_expert_contract"] },
    { key: "edu", label: "Educational support", categories: ["education"] },
    { key: "va", label: "Virtual assistance", categories: ["virtual_assistance"] },
    {
      key: "admin",
      label: "Administrative & business support",
      categories: ["business_ops_support", "employment"],
    },
  ],
  generic: [
    {
      key: "all",
      label: "All opportunities",
      categories: [
        "ai_expert_contract",
        "expert_network",
        "employment",
        "independent_consulting",
        "driver_recruitment",
        "healthcare_admin",
        "education",
        "virtual_assistance",
        "business_ops_support",
        "other",
      ],
    },
  ],
};

/** Stage groups used by the inbox and dashboard. */
export const STAGE_GROUPS = {
  inbox: ["discovered", "under_review"],
  interview: [
    "assessment_invited",
    "assessment_scheduled",
    "interview_invited",
    "interview_scheduled",
  ],
  submitted: [
    "application_submitted",
    "awaiting_response",
    "assessment_completed",
    "interview_completed",
  ],
  closed: ["not_selected", "declined", "withdrawn", "expired", "archived", "completed"],
} as const;

export function money(cents: number): string {
  return (cents / 100).toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });
}

export function compText(min: number | null, max: number | null, unit: string): string {
  if (min === null && max === null) return "Compensation not stated";
  const f = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
  const range =
    min !== null && max !== null && min !== max
      ? `${f(min)}–${f(max)}`
      : f((max ?? min)!);
  const u: Record<string, string> = {
    hourly: "/hour",
    annual: "/year",
    monthly: "/month",
    weekly: "/week",
    per_project: "/project",
    per_consultation: "/consultation",
    per_placement: "/placement",
    commission: " commission",
    unknown: " (unit unknown)",
  };
  return range + (u[unit] ?? "");
}
