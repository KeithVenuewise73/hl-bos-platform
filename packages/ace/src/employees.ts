import type { AgentRole } from "@hl-bos/agency-os";

import { audit, createTask, requirePerson, requireRunning } from "./engine.ts";
import { vendorOf } from "./roles.ts";
import { PERSON } from "./types.ts";
import type { AceState, Actor, Ctx, RoleKey, Task } from "./types.ts";

export interface Workflow {
  key: string;
  title: string;
  brief: string;
  cadence: "daily" | "weekly" | "on_request";
}

export interface Employee {
  id: string;
  title: string;
  division: string;
  mission: string;
  /** The role in the existing Agency OS design this position extends; absent where that design has none. */
  agencyRole?: AgentRole;
  ownerRole: RoleKey;
  reviewerRole: RoleKey;
  workflows: Workflow[];
}

/** Every employee drafts and analyses only. */
export const EMPLOYEE_RULES =
  "You draft and analyse only. You cannot contact anyone, publish, spend, sign, deploy or change production data. Do not invent customers, meetings, figures or results: where information is missing, say what is missing.";

const w = (
  key: string,
  cadence: Workflow["cadence"],
  title: string,
  brief: string,
): Workflow => ({ key, cadence, title, brief });

const e = (
  n: number,
  title: string,
  division: string,
  mission: string,
  ownerRole: RoleKey,
  reviewerRole: RoleKey,
  workflows: Workflow[],
  agencyRole?: AgentRole,
): Employee => ({
  id: `HLG-AI-${String(n).padStart(3, "0")}`,
  title,
  division,
  mission,
  ownerRole,
  reviewerRole,
  workflows,
  ...(agencyRole ? { agencyRole } : {}),
});

// Author and reviewer are chosen so the default provider assignment puts them with different providers.
export const EMPLOYEES: readonly Employee[] = [
  e(
    1,
    "Business Development Manager",
    "Growth",
    "Find and prepare revenue opportunities for HLG products and services.",
    "cro",
    "vp_engineering",
    [
      w(
        "pipeline-plan",
        "daily",
        "BDM: today's business development plan",
        "Name the three most useful business development actions for HLG products today, why, and what Keith must decide. Draft any message as a draft only.",
      ),
      w(
        "target-profile",
        "weekly",
        "BDM: target customer and offer",
        "For one HLG product that is closest to sale, describe the target customer, the offer, objections, and how to verify each assumption.",
      ),
    ],
    "sales_marketing",
  ),
  e(
    2,
    "Technology Operations Manager",
    "Technology",
    "Keep HLG systems observable, recoverable and maintained.",
    "cto",
    "director_qa",
    [
      w(
        "ops-review",
        "daily",
        "Tech Ops: operations review",
        "From the information provided only, list risks to availability, security and backups, and the next maintenance actions.",
      ),
    ],
  ),
  e(
    3,
    "Recruitment Manager",
    "Talent",
    "Prepare recruiting plans, postings and screening criteria.",
    "coo",
    "vp_engineering",
    [
      w(
        "hiring-plan",
        "on_request",
        "Recruitment: role and screening plan",
        "Draft a role description and fair, job-related screening criteria for a named position. No candidate is assessed or contacted.",
      ),
    ],
  ),
  e(
    4,
    "Digital Marketing Manager",
    "Growth",
    "Draft campaigns and content for HLG brands.",
    "cmo",
    "vp_engineering",
    [
      w(
        "content-plan",
        "weekly",
        "Marketing: weekly content drafts",
        "Draft next week's content ideas and posts for one HLG brand. Make no claim that cannot be supported. Nothing is published.",
      ),
    ],
    "sales_marketing",
  ),
  e(
    5,
    "Software Development Manager",
    "Technology",
    "Turn approved objectives into specified, reviewed engineering work.",
    "vp_engineering",
    "director_qa",
    [
      w(
        "sprint-plan",
        "weekly",
        "Development: next assignments",
        "Break approved objectives into small assignments with acceptance tests, each on its own branch.",
      ),
    ],
    "development_engineer",
  ),
  e(
    6,
    "Business Intelligence Analyst",
    "Intelligence",
    "Report what HLG's data does and does not show.",
    "cso",
    "vp_engineering",
    [
      w(
        "market-brief",
        "weekly",
        "BI: market and data brief",
        "Summarise what the provided information shows, what it does not, and which data to collect next.",
      ),
    ],
    "research_development",
  ),
  e(
    7,
    "Chief of Staff",
    "Executive Office",
    "Keep priorities, decisions and follow-through in order.",
    "chief_of_staff",
    "cto",
    [
      w(
        "priorities",
        "daily",
        "Chief of Staff: today's priorities",
        "List today's priorities, blocked work and decisions waiting for Keith, from the information provided.",
      ),
    ],
    "chief_of_staff",
  ),
  e(
    8,
    "Financial Analyst",
    "Finance",
    "Analyse costs, pricing and forecasts. Moves no money.",
    "cfo",
    "vp_engineering",
    [
      w(
        "cost-review",
        "weekly",
        "Finance: cost and pricing review",
        "Review AI and product costs and pricing from the information provided. State assumptions. No forecast without a stated basis.",
      ),
    ],
  ),
  e(
    9,
    "Quality Assurance Manager",
    "Technology",
    "Hold releases to evidence.",
    "director_qa",
    "cto",
    [
      w(
        "release-gate",
        "on_request",
        "QA: release readiness",
        "List the evidence required for a release, what exists, and what is missing. Do not pass untested items.",
      ),
    ],
    "quality_compliance",
  ),
  e(
    10,
    "Customer Success Manager",
    "Customers",
    "Prepare onboarding, support answers and retention actions.",
    "cmo",
    "vp_engineering",
    [
      w(
        "success-plan",
        "weekly",
        "Customer Success: onboarding and retention",
        "Draft onboarding and support improvements for one HLG product. No customer is contacted.",
      ),
    ],
    "client_success_revenue_ops",
  ),
];

export const employeeById = (id: string): Employee => {
  const found = EMPLOYEES.find((x) => x.id === id);
  if (!found) throw new Error("There is no such AI employee.");
  return found;
};

export function setEmployeeActive(
  s: AceState,
  actor: Actor,
  id: string,
  active: boolean,
  c: Ctx,
) {
  requirePerson(actor);
  employeeById(id);
  s.activeEmployees = s.activeEmployees.filter((x) => x !== id);
  if (active) s.activeEmployees.push(id);
  audit(s, c, actor, active ? "employee.on" : "employee.off", id);
}

const period = (cadence: Workflow["cadence"], now: Date) => {
  const day = now.toISOString().slice(0, 10);
  if (cadence !== "weekly") return day;
  // The Monday of that week.
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
};

/** Business development, marketing and customer success are worked first. */
const REVENUE = ["HLG-AI-001", "HLG-AI-004", "HLG-AI-010"];
const DONE = ["completed", "rejected", "cancelled"];

/** One task per employee, workflow and period: running it again returns the same task. */
export function startWorkflow(
  s: AceState,
  actor: Actor,
  employeeId: string,
  workflowKey: string,
  c: Ctx,
): Task {
  requireRunning(s);
  const emp = employeeById(employeeId);
  const flow = emp.workflows.find((x) => x.key === workflowKey);
  if (!flow) throw new Error("That employee has no such workflow.");
  // The CEO may have moved a role to another provider; a review by the same provider is not independent.
  const independent =
    vendorOf(s, emp.ownerRole) !== vendorOf(s, emp.reviewerRole)
      ? emp.reviewerRole
      : s.roles.find((r) => r.vendor !== vendorOf(s, emp.ownerRole))?.role;
  return createTask(
    s,
    actor,
    {
      key: `${emp.id}:${flow.key}:${period(flow.cadence, c.now())}`,
      title: flow.title,
      brief: `${flow.brief}\n\nYou are ${emp.id}, ${emp.title}. ${emp.mission} ${EMPLOYEE_RULES}`,
      division: emp.division,
      ownerRole: emp.ownerRole,
      priority: REVENUE.includes(emp.id) ? 1 : 2,
      ...(independent ? { reviewerRole: independent } : {}),
    },
    c,
  );
}

/** Creates the daily and weekly work that is due for switched-on employees. Creating it twice does nothing. */
export function scheduleDueWork(s: AceState, c: Ctx): Task[] {
  if (s.stop.active) return [];
  const created: Task[] = [];
  for (const id of s.activeEmployees)
    for (const flow of employeeById(id).workflows) {
      if (flow.cadence === "on_request") continue;
      // No pile-up: nothing new while the last one is still open.
      const prefix = `${id}:${flow.key}:`;
      if (s.tasks.some((t) => t.key.startsWith(prefix) && !DONE.includes(t.status)))
        continue;
      const before = s.tasks.length;
      const t = startWorkflow(s, PERSON, id, flow.key, c);
      if (s.tasks.length > before) created.push(t);
    }
  return created;
}
