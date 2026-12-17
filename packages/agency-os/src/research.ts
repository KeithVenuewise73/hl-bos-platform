import { FACT_AREAS } from "./discovery.ts";
import type { Ctx } from "./import.ts";
import type { AgencyState, Company, Contact, Fact } from "./types.ts";

export type Known = "verified" | "inferred" | "unknown";

export interface ChecklistItem {
  topic: string;
  state: Known;
  detail: string;
}

/** One topic per research area the owner listed, and where its answer lives. */
const TOPICS: { topic: string; areas: string[] }[] = [
  { topic: "Website and digital presence", areas: ["website"] },
  { topic: "Operating locations", areas: ["location"] },
  { topic: "Transportation services", areas: ["vertical", "service"] },
  { topic: "Fleet size", areas: ["fleet"] },
  { topic: "Driver recruitment activity", areas: ["hiring"] },
  { topic: "Management vacancies", areas: ["vacancy"] },
  { topic: "Business expansion", areas: ["expansion"] },
  { topic: "Recent announcements and contracts", areas: ["announcement", "contract"] },
  { topic: "Public customer reviews", areas: ["review"] },
  {
    topic: "Technology and software in use",
    areas: ["technology", "technology_change"],
  },
  {
    topic: "Possible operational inefficiencies (hypotheses, not findings)",
    areas: ["pain", "inefficiency"],
  },
  { topic: "Relevant competitors", areas: ["competitor"] },
];

/** What is known, inferred and still unknown about a company, topic by topic. Never presents an inference as a fact. */
export function researchChecklist(
  company: Company,
  contacts: Contact[],
): ChecklistItem[] {
  const items: ChecklistItem[] = TOPICS.map(({ topic, areas }) => {
    const fs = company.facts.filter((f) => areas.includes(f.area));
    if (areas.includes("website") && company.website && !fs.length)
      return {
        topic,
        state: "inferred",
        detail: `Website on file: ${company.website}. Not yet inspected.`,
      };
    if (!fs.length) return { topic, state: "unknown", detail: "Not researched." };
    const verified = fs.every((f) => f.kind === "verified");
    return {
      topic,
      state: verified ? "verified" : "inferred",
      detail: fs
        .map((f) => `${f.kind}: ${f.statement}`)
        .join(" | ")
        .slice(0, 240),
    };
  });
  const dm = contacts.filter((c) => c.companyId === company.id);
  items.push({
    topic: "Identifiable decision-makers and public contact information",
    state: !dm.length
      ? "unknown"
      : dm.some((c) => c.roleVerified)
        ? "verified"
        : "inferred",
    detail: dm.length
      ? `${dm.length} contact(s) on file${dm.some((c) => c.roleVerified) ? "" : "; no role confirmed from a public source"}.`
      : "No contact on file.",
  });
  return items;
}

/** Record one piece of evidence a person or a collector found. It is stored as inferred until a person verifies it. */
export function addEvidence(
  s: AgencyState,
  a: {
    companyId: string;
    area: string;
    statement: string;
    sourceUrl?: string;
    source: string;
  },
  c: Ctx,
): void {
  const co = s.companies.find((x) => x.id === a.companyId);
  if (!co) throw new Error("That company does not exist.");
  if (!(FACT_AREAS as readonly string[]).includes(a.area))
    throw new Error("Unknown evidence area.");
  const statement = a.statement.trim().slice(0, 500);
  if (!statement) throw new Error("Write what you found.");
  if (a.sourceUrl && !/^https:\/\//.test(a.sourceUrl))
    throw new Error("The source link must start with https://.");
  if (co.facts.some((f) => f.area === a.area && f.statement === statement))
    throw new Error("That evidence is already recorded.");
  co.facts.push({
    area: a.area,
    statement,
    kind: "inferred",
    source: a.source.slice(0, 60),
    sourceDate: c.now().toISOString().slice(0, 10),
    ...(a.sourceUrl ? { sourceUrl: a.sourceUrl } : {}),
  });
  s.events.push({
    at: c.now().toISOString(),
    actor: c.actor,
    type: "evidence_added",
    refId: co.id,
    detail: a.area,
  });
}

export interface PageIo {
  /** Fetch a page through a safe client that refuses private addresses and honours robots.txt. */
  fetchPage: (
    url: string,
  ) => Promise<{ status: number; finalUrl: string; body: string }>;
}

const TECH = [
  "samsara",
  "motive",
  "keeptruckin",
  "geotab",
  "omnitracs",
  "trimble",
  "mcleod",
  "tms",
  "wms",
  "routific",
  "onfleet",
  "fleetio",
  "verizon connect",
  "azuga",
];

/**
 * Public-source evidence from a company's own website: that it responds, whether it advertises hiring, and which
 * fleet or logistics software it names. Everything is inferred (a web page is a claim, not a verification), carries its
 * source link, and absence of a mention is never recorded as absence of the thing.
 */
export async function collectWebsite(
  company: Company,
  io: PageIo,
  today: string,
): Promise<Fact[]> {
  if (!company.website) return [];
  const url = `https://${company.website}/`;
  let res: Awaited<ReturnType<PageIo["fetchPage"]>>;
  try {
    res = await io.fetchPage(url);
  } catch (e) {
    return [
      {
        area: "website",
        statement: `Website could not be reached from here (${e instanceof Error ? e.message.slice(0, 80) : "error"}). That says nothing about the business.`,
        kind: "inferred",
        source: "website_scan",
        sourceDate: today,
        sourceUrl: url,
      },
    ];
  }
  if (res.status < 200 || res.status >= 400)
    return [
      {
        area: "website",
        statement: `Website answered with status ${res.status}.`,
        kind: "inferred",
        source: "website_scan",
        sourceDate: today,
        sourceUrl: url,
      },
    ];
  const t = res.body.toLowerCase();
  const base = {
    kind: "inferred" as const,
    source: "website_scan",
    sourceDate: today,
    sourceUrl: res.finalUrl,
  };
  const out: Fact[] = [
    { ...base, area: "website", statement: `Website responds (${company.website}).` },
  ];
  if (
    /(now hiring|drivers wanted|driver positions|join our (team|fleet)|careers?\b|employment opportunit)/.test(
      t,
    )
  )
    out.push({
      ...base,
      area: "hiring",
      statement: "Website mentions hiring or careers.",
    });
  const tech = TECH.filter((x) => new RegExp(`\\b${x}\\b`).test(t));
  if (tech.length)
    out.push({
      ...base,
      area: "technology",
      statement: `Website names these fleet or logistics tools: ${tech.join(", ")}.`,
    });
  const loc = t.match(/(\d{1,3})\s+(locations|terminals|facilities|warehouses)/);
  if (loc)
    out.push({
      ...base,
      area: "location",
      statement: `Website mentions ${loc[1]} ${loc[2]}.`,
    });
  return out;
}

/** Collect and store evidence for one company. Returns how many new facts were added. */
export async function runResearch(
  s: AgencyState,
  companyId: string,
  io: PageIo,
  c: Ctx,
): Promise<number> {
  const co = s.companies.find((x) => x.id === companyId);
  if (!co) throw new Error("That company does not exist.");
  const found = await collectWebsite(co, io, c.now().toISOString().slice(0, 10));
  let n = 0;
  for (const f of found) {
    if (co.facts.some((x) => x.area === f.area && x.statement === f.statement))
      continue;
    co.facts.push(f);
    n++;
  }
  s.events.push({
    at: c.now().toISOString(),
    actor: c.actor,
    type: "research_run",
    refId: co.id,
    detail: `${n} new`,
  });
  return n;
}
