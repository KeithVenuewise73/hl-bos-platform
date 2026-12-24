import { createTask } from "./engine.ts";
import type {
  AceState,
  Actor,
  ApprovalCategory,
  Ctx,
  Reference,
  RoleKey,
  Task,
} from "./types.ts";

interface Stage {
  id: string;
  title: string;
  owner: RoleKey;
  reviewer?: RoleKey;
  needs?: ApprovalCategory[];
  /** The existing HL-BOS system that does this work. ACE tracks it; it does not replace it. */
  system: Reference;
}

const VENTURE = { title: "Venture Studio", uri: "packages/venture-studio" };
const FACTORY = { title: "Software Factory", uri: "packages/catalog/src/factory.ts" };
const CATALOG_REF = {
  title: "Enterprise Catalog",
  uri: "packages/catalog/src/registry.ts",
};
const AGENCY = { title: "Agency OS and Revenue Center", uri: "packages/agency-os" };

/** The opportunity-to-revenue path. Authors and reviewers are on different providers by default. */
export const FACTORY_STAGES: readonly Stage[] = [
  { id: "discovery", title: "Opportunity discovery", owner: "cso", system: VENTURE },
  { id: "commercial", title: "Commercial evaluation", owner: "cfo", system: VENTURE },
  {
    id: "feasibility",
    title: "Technical feasibility",
    owner: "cto",
    reviewer: "director_qa",
    system: FACTORY,
  },
  {
    id: "recommendation",
    title: "Joint recommendation",
    owner: "chief_of_staff",
    reviewer: "cto",
    system: VENTURE,
  },
  {
    id: "development",
    title: "Software development",
    owner: "vp_engineering",
    needs: ["new_product_build"],
    system: FACTORY,
  },
  {
    id: "qa",
    title: "Independent QA",
    owner: "director_qa",
    reviewer: "cto",
    system: FACTORY,
  },
  { id: "catalog", title: "Catalog registration", owner: "coo", system: CATALOG_REF },
  { id: "marketing", title: "Marketing plan", owner: "cmo", system: AGENCY },
  {
    id: "launch",
    title: "Commercial launch",
    owner: "cro",
    needs: ["production_deploy", "external_communication"],
    system: AGENCY,
  },
  { id: "revenue", title: "Revenue monitoring", owner: "cro", system: AGENCY },
];

/** The console page that holds a venture's research, prospectus and CEO decision. */
export const ventureUri = (key: string): string => `/ventures/${key}`;

/**
 * One initiative as a chain of dependent tasks. "CEO approval" is not a task anyone can do: it is the approval gate on
 * the development task, which only Keith can open.
 */
export function createInitiative(
  s: AceState,
  actor: Actor,
  i: {
    key: string;
    name: string;
    productKey?: string;
    /** A Venture Studio opportunity: every step points back to its record. */
    ventureKey?: string;
    division: string;
  },
  c: Ctx,
): Task[] {
  const venture = i.ventureKey
    ? [{ title: "Venture record", uri: ventureUri(i.ventureKey) }]
    : [];
  // createTask hands back an existing task unchanged, which would silently keep the other venture's link.
  const first = s.tasks.find((t) => t.key === `${i.key}:discovery`);
  if (
    first &&
    first.links.find((l) => l.title === "Venture record")?.uri !== venture[0]?.uri
  )
    throw new Error(
      "An initiative with that name already exists for a different record. Choose another name.",
    );
  const tasks: Task[] = [];
  for (const st of FACTORY_STAGES) {
    const prev = tasks.at(-1);
    tasks.push(
      createTask(
        s,
        actor,
        {
          key: `${i.key}:${st.id}`,
          initiative: i.key,
          title: `${i.name}: ${st.title}`,
          brief: `${st.title} for ${i.name}. The work of record lives in ${st.system.title}; report findings and what you could not verify.`,
          division: i.division,
          ...(i.productKey ? { productKey: i.productKey } : {}),
          ownerRole: st.owner,
          ...(st.reviewer ? { reviewerRole: st.reviewer } : {}),
          ...(st.needs ? { needs: st.needs } : {}),
          ...(prev ? { dependsOn: [prev.id] } : {}),
          links: [st.system, ...venture],
        },
        c,
      ),
    );
  }
  return tasks;
}
