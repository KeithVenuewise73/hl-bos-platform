import type { AceState, RoleAssignment, RoleKey, Vendor } from "./types.ts";

export const ROLE_TITLES: Record<RoleKey, string> = {
  chief_of_staff: "Chief of Staff",
  coo: "Chief Operating Officer",
  cso: "Chief Strategy Officer",
  cto: "Chief Technology Officer",
  cfo: "Chief Financial Officer",
  cmo: "Chief Marketing Officer",
  cro: "Chief Revenue Officer",
  vp_engineering: "VP of Engineering",
  director_qa: "Director of Quality Assurance",
};

export const ROLE_KEYS = Object.keys(ROLE_TITLES) as RoleKey[];

/** A starting point, not a fixed wiring: the CEO can move any role to either vendor. */
export const DEFAULT_ROLES: readonly RoleAssignment[] = [
  { role: "chief_of_staff", vendor: "openai" },
  { role: "coo", vendor: "openai" },
  { role: "cso", vendor: "openai" },
  { role: "cto", vendor: "anthropic" },
  { role: "cfo", vendor: "openai" },
  { role: "cmo", vendor: "openai" },
  { role: "cro", vendor: "openai" },
  { role: "vp_engineering", vendor: "anthropic" },
  { role: "director_qa", vendor: "openai" },
];

export function vendorOf(s: AceState, role: RoleKey): Vendor {
  const a = s.roles.find((r) => r.role === role);
  if (!a) throw new Error(`No provider is assigned to ${ROLE_TITLES[role]}.`);
  return a.vendor;
}
