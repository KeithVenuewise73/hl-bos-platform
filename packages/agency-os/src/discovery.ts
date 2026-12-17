import { parseCsv } from "./csv.ts";
import {
  applyImport,
  normalizeDomain,
  type Ctx,
  type ImportReport,
  type ProspectRow,
} from "./import.ts";
import { createOpportunity } from "./pipeline.ts";
import { SERVICES } from "./services.ts";
import {
  PIPELINES,
  type AgencyState,
  type Fact,
  type Identifier,
  type Pipeline,
} from "./types.ts";

export const DISCOVERY_SCHEMA = "hlg-discovery-v1";
export const MAX_DISCOVERY_BATCH = 1000;

/** Fact areas a discovery may carry. The scorer reads some of them; the rest are kept for the person reviewing. */
export const FACT_AREAS = [
  "vertical",
  "fleet",
  "trigger",
  "vacancy",
  "expansion",
  "announcement",
  "contract",
  "hiring",
  "technology_change",
  "pain",
  "review",
  "inefficiency",
  "technology",
  "competitor",
  "location",
  "service",
  "website",
  "other",
] as const;

/** Kinds of source a discovery may come from. */
export const SOURCE_TYPES = [
  "fmcsa",
  "website",
  "job_posting",
  "directory",
  "linkedin",
  "safety_compliance",
  "government_contract",
  "expansion_announcement",
  "industry_publication",
  "chatgpt_export",
  "manual",
  "other",
] as const;

export interface DiscoveryFact {
  area: string;
  statement: string;
  sourceUrl?: string;
  data?: Record<string, string | number | boolean>;
}

export interface DiscoveryRecord {
  /** Where this came from, e.g. "hlg_discovery_ai_reviews", "transportation_operations_brief", "fmcsa_census". */
  source: string;
  /** Date the source found it (YYYY-MM-DD). */
  discoveredAt: string;
  /** Which commercial pipeline the opportunity belongs to. */
  pipeline: Pipeline;
  /** Kind of source. Defaults to "other" when not given. */
  sourceType: string;
  /** Link to the source page, if it has one. */
  sourceUrl?: string;
  /** Date the source last checked these facts. */
  verifiedAt?: string;
  /** Needs the source says the company has. Stored as inferred claims. */
  businessNeeds?: string[];
  /** Catalog ids the source suggests. A suggestion never makes a service advertisable. */
  suggestedProducts?: string[];
  /** What the source says about its own verification. Kept as a claim; a person verifies each fact in the app. */
  verification: "verified" | "inferred";
  company: {
    legalName: string;
    website?: string;
    city?: string;
    region?: string;
    identifiers?: Identifier[];
  };
  contacts?: { fullName?: string; roleTitle?: string; email?: string }[];
  /** Supporting evidence: each statement with its source link. */
  facts?: DiscoveryFact[];
}

export interface DiscoveryParse {
  records: DiscoveryRecord[];
  rejected: { index: number; errors: string[] }[];
}

const SAFE_LABEL = /^[A-Za-z0-9 /+._#-]{1,60}$/;
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const ID_KINDS = ["dot_number", "domain", "phone", "email_domain", "other"];

/** Validate one record. Returns the cleaned record or the reasons it was refused. Never invents a value. */
export function validateDiscovery(
  raw: unknown,
  today: string,
): { record?: DiscoveryRecord; errors: string[] } {
  const errors: string[] = [];
  const r = (raw ?? {}) as Record<string, unknown>;
  const co = (r["company"] ?? {}) as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const source = str(r["source"]);
  if (!SAFE_LABEL.test(source))
    errors.push(
      "source must be a short label (letters, numbers, spaces and . _ - / + #).",
    );
  const discoveredAt = str(r["discoveredAt"]);
  if (!DATE.test(discoveredAt) || Number.isNaN(Date.parse(discoveredAt)))
    errors.push("discoveredAt must be a date like 2026-12-17.");
  else if (discoveredAt > today) errors.push("discoveredAt is in the future.");
  const pipeline = str(r["pipeline"]);
  if (!(PIPELINES as string[]).includes(pipeline))
    errors.push(`pipeline must be one of: ${PIPELINES.join(", ")}.`);
  const verification = str(r["verification"]);
  if (verification !== "verified" && verification !== "inferred")
    errors.push('verification must be "verified" or "inferred".');
  const sourceType = str(r["sourceType"]) || "other";
  if (!(SOURCE_TYPES as readonly string[]).includes(sourceType))
    errors.push(`sourceType must be one of: ${SOURCE_TYPES.join(", ")}.`);
  const recUrl = str(r["sourceUrl"]);
  if (recUrl && !/^https:\/\//.test(recUrl))
    errors.push("sourceUrl must start with https://.");
  const verifiedAt = str(r["verifiedAt"]);
  if (verifiedAt && (!DATE.test(verifiedAt) || Number.isNaN(Date.parse(verifiedAt))))
    errors.push("verifiedAt must be a date like 2026-12-17.");
  else if (verifiedAt > today) errors.push("verifiedAt is in the future.");
  const needs = (
    Array.isArray(r["businessNeeds"]) ? (r["businessNeeds"] as unknown[]) : []
  )
    .map((x) => str(x))
    .filter(Boolean);
  if (needs.length > 10 || needs.some((x) => x.length > 300))
    errors.push("businessNeeds: 10 at most, 300 characters each.");
  const suggested = (
    Array.isArray(r["suggestedProducts"]) ? (r["suggestedProducts"] as unknown[]) : []
  )
    .map((x) => str(x))
    .filter(Boolean);
  const unknownProducts = suggested.filter((x) => !SERVICES.some((sv) => sv.id === x));
  if (unknownProducts.length)
    errors.push(
      `suggestedProducts has ids not in the catalog: ${unknownProducts.slice(0, 3).join(", ")}.`,
    );
  const legalName = str(co["legalName"]);
  if (!legalName) errors.push("company.legalName is required.");

  const facts: DiscoveryFact[] = [];
  const rawFacts = Array.isArray(r["facts"]) ? (r["facts"] as unknown[]) : [];
  rawFacts.forEach((f, i) => {
    const o = (f ?? {}) as Record<string, unknown>;
    const area = str(o["area"]);
    const statement = str(o["statement"]);
    const url = str(o["sourceUrl"]);
    if (!(FACT_AREAS as readonly string[]).includes(area))
      errors.push(`facts[${i}].area "${area.slice(0, 30)}" is not a known area.`);
    else if (!statement || statement.length > 500)
      errors.push(`facts[${i}].statement is required (500 characters at most).`);
    else if (url && !/^https:\/\//.test(url))
      errors.push(`facts[${i}].sourceUrl must start with https://.`);
    else
      facts.push({
        area,
        statement,
        ...(url ? { sourceUrl: url } : {}),
        ...(o["data"] && typeof o["data"] === "object"
          ? { data: o["data"] as Record<string, string | number | boolean> }
          : {}),
      });
  });
  if (verification === "verified" && !recUrl && !facts.some((f) => f.sourceUrl))
    errors.push(
      'verification "verified" needs at least one fact with a sourceUrl as evidence.',
    );

  const identifiers: Identifier[] = [];
  for (const id of Array.isArray(co["identifiers"])
    ? (co["identifiers"] as unknown[])
    : []) {
    const o = (id ?? {}) as Record<string, unknown>;
    if (ID_KINDS.includes(str(o["kind"])) && str(o["value"]))
      identifiers.push({
        kind: str(o["kind"]) as Identifier["kind"],
        value: str(o["value"]),
      });
    else errors.push("an identifier has an unknown kind or no value.");
  }
  const domain = normalizeDomain(str(co["website"]));
  if (domain && !identifiers.some((x) => x.kind === "domain"))
    identifiers.push({ kind: "domain", value: domain });

  const contacts: NonNullable<DiscoveryRecord["contacts"]> = [];
  for (const c of Array.isArray(r["contacts"]) ? (r["contacts"] as unknown[]) : []) {
    const o = (c ?? {}) as Record<string, unknown>;
    const email = str(o["email"]).toLowerCase();
    if (email && !EMAIL.test(email)) {
      errors.push("a contact email is not a valid address.");
      continue;
    }
    contacts.push({
      ...(str(o["fullName"]) ? { fullName: str(o["fullName"]) } : {}),
      ...(str(o["roleTitle"]) ? { roleTitle: str(o["roleTitle"]) } : {}),
      ...(email ? { email } : {}),
    });
  }
  if (errors.length) return { errors };
  return {
    errors,
    record: {
      source,
      discoveredAt,
      sourceType,
      ...(recUrl ? { sourceUrl: recUrl } : {}),
      ...(verifiedAt ? { verifiedAt } : {}),
      ...(needs.length ? { businessNeeds: needs } : {}),
      ...(suggested.length ? { suggestedProducts: suggested } : {}),
      pipeline: pipeline as Pipeline,
      verification: verification as "verified" | "inferred",
      company: {
        legalName,
        ...(domain ? { website: domain } : {}),
        ...(str(co["city"]) ? { city: str(co["city"]) } : {}),
        ...(str(co["region"]) ? { region: str(co["region"]).toUpperCase() } : {}),
        identifiers,
      },
      contacts,
      facts,
    },
  };
}

/** A JSON file: either an array of records or {"schema":"hlg-discovery-v1","records":[...]}. */
export function parseDiscoveryJson(text: string, today: string): DiscoveryParse {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return {
      records: [],
      rejected: [{ index: 0, errors: ["The file is not valid JSON."] }],
    };
  }
  const list = Array.isArray(raw)
    ? raw
    : (raw as { schema?: string; records?: unknown })?.records;
  if (!Array.isArray(list))
    return {
      records: [],
      rejected: [
        {
          index: 0,
          errors: [
            `Expected an array of records or {"schema":"${DISCOVERY_SCHEMA}","records":[...]}.`,
          ],
        },
      ],
    };
  if (!Array.isArray(raw) && (raw as { schema?: string }).schema !== DISCOVERY_SCHEMA)
    return {
      records: [],
      rejected: [{ index: 0, errors: [`schema must be "${DISCOVERY_SCHEMA}".`] }],
    };
  if (list.length > MAX_DISCOVERY_BATCH)
    return {
      records: [],
      rejected: [
        { index: 0, errors: [`At most ${MAX_DISCOVERY_BATCH} records per file.`] },
      ],
    };
  const out: DiscoveryParse = { records: [], rejected: [] };
  list.forEach((x, index) => {
    const v = validateDiscovery(x, today);
    if (v.record) out.records.push(v.record);
    else out.rejected.push({ index, errors: v.errors });
  });
  return out;
}

const COLS = [
  "source",
  "discovered_at",
  "pipeline",
  "verification",
  "company",
  "website",
  "city",
  "state",
  "dot_number",
  "contact_name",
  "contact_title",
  "contact_email",
  "evidence_area",
  "evidence_statement",
  "evidence_url",
  "source_type",
  "source_url",
  "verified_at",
  "business_need",
  "suggested_products",
];

/**
 * A CSV with one row per piece of evidence. Rows with the same source, date, pipeline and company are merged into one
 * record, so a company with three findings is three rows. Header names are exactly the ones listed in COLS.
 */
export function parseDiscoveryCsv(text: string, today: string): DiscoveryParse {
  const t = parseCsv(text);
  if (t.length < 2)
    return {
      records: [],
      rejected: [
        { index: 0, errors: ["The file needs a header row and at least one record."] },
      ],
    };
  const h = t[0]!.map((x) => x.trim().toLowerCase());
  const missing = [
    "source",
    "discovered_at",
    "pipeline",
    "verification",
    "company",
  ].filter((x) => !h.includes(x));
  if (missing.length)
    return {
      records: [],
      rejected: [
        {
          index: 0,
          errors: [
            `Missing required column(s): ${missing.join(", ")}. Known columns: ${COLS.join(", ")}.`,
          ],
        },
      ],
    };
  const groups = new Map<string, Record<string, unknown>>();
  const order: string[] = [];
  for (let r = 1; r < t.length; r++) {
    const g = (k: string) => (t[r]![h.indexOf(k)] ?? "").trim();
    const key = [
      g("source"),
      g("discovered_at"),
      g("pipeline"),
      g("company").toLowerCase(),
      g("dot_number"),
    ].join("|");
    let rec = groups.get(key);
    if (!rec) {
      rec = {
        source: g("source"),
        discoveredAt: g("discovered_at"),
        pipeline: g("pipeline"),
        verification: g("verification").toLowerCase(),
        sourceType: g("source_type"),
        sourceUrl: g("source_url"),
        verifiedAt: g("verified_at"),
        businessNeeds: [],
        suggestedProducts: [],
        company: {
          legalName: g("company"),
          website: g("website"),
          city: g("city"),
          region: g("state"),
          identifiers: g("dot_number")
            ? [{ kind: "dot_number", value: g("dot_number").replace(/\D/g, "") }]
            : [],
        },
        contacts: [],
        facts: [],
      };
      groups.set(key, rec);
      order.push(key);
    }
    if (g("contact_name") || g("contact_email"))
      (rec["contacts"] as unknown[]).push({
        fullName: g("contact_name"),
        roleTitle: g("contact_title"),
        email: g("contact_email"),
      });
    if (g("business_need")) (rec["businessNeeds"] as string[]).push(g("business_need"));
    for (const p of g("suggested_products").split(/[;|]/))
      if (p.trim() && !(rec["suggestedProducts"] as string[]).includes(p.trim()))
        (rec["suggestedProducts"] as string[]).push(p.trim());
    if (g("evidence_statement"))
      (rec["facts"] as unknown[]).push({
        area: g("evidence_area") || "other",
        statement: g("evidence_statement"),
        sourceUrl: g("evidence_url"),
      });
  }
  const out: DiscoveryParse = { records: [], rejected: [] };
  order.forEach((k, index) => {
    const v = validateDiscovery(groups.get(k), today);
    if (v.record) out.records.push(v.record);
    else out.rejected.push({ index, errors: v.errors });
  });
  return out;
}

export interface DiscoveryReport extends ImportReport {
  opportunitiesCreated: number;
  opportunitiesExisting: number;
}

/**
 * Import validated records. One company record per business however many sources mention it; each record's source,
 * date, claimed verification and pipeline are kept on the company, its facts are stored as INFERRED (the source's
 * claim is shown beside them, a person confirms), and an opportunity is opened in the named pipeline at "discovered".
 */
export function importDiscoveries(
  state: AgencyState,
  records: DiscoveryRecord[],
  ctx: Ctx,
): DiscoveryReport {
  const tot: DiscoveryReport = {
    created: 0,
    matchedExisting: 0,
    skipped: 0,
    contactsAdded: 0,
    contactsSuppressed: 0,
    factsAdded: 0,
    opportunitiesCreated: 0,
    opportunitiesExisting: 0,
  };
  for (const rec of records) {
    const asFact = (area: string, statement: string, url?: string): Fact => ({
      area,
      statement,
      kind: "inferred",
      sourceDate: rec.verifiedAt ?? rec.discoveredAt,
      source: rec.source,
      claimed: rec.verification,
      ...(url ? { sourceUrl: url } : {}),
    });
    const needFacts = (rec.businessNeeds ?? []).map((n) =>
      asFact("pain", n, rec.sourceUrl),
    );
    const facts: Fact[] = (rec.facts ?? []).map((f) => ({
      area: f.area,
      statement: f.statement,
      kind: "inferred",
      sourceDate: rec.verifiedAt ?? rec.discoveredAt,
      source: rec.source,
      claimed: rec.verification,
      ...(f.sourceUrl ? { sourceUrl: f.sourceUrl } : {}),
      ...(f.data ? { data: f.data } : {}),
    }));
    const row: ProspectRow = {
      legalName: rec.company.legalName,
      identifiers: rec.company.identifiers ?? [],
      facts: [...facts, ...needFacts],
      ...(rec.company.website ? { website: rec.company.website } : {}),
      ...(rec.company.city ? { city: rec.company.city } : {}),
      ...(rec.company.region ? { region: rec.company.region } : {}),
    };
    let rep = applyImport(state, [row], rec.source, ctx);
    const co =
      state.companies.find((c) =>
        c.identifiers.some((i) =>
          row.identifiers.some((x) => x.kind === i.kind && x.value === i.value),
        ),
      ) ?? state.companies.find((c) => c.legalName === row.legalName.trim());
    if (!co) continue;
    for (const ct of rec.contacts ?? []) {
      const r2 = applyImport(
        state,
        [{ ...row, facts: [], contact: { ...ct, source: rec.source } }],
        rec.source,
        ctx,
      );
      rep = {
        ...rep,
        contactsAdded: rep.contactsAdded + r2.contactsAdded,
        contactsSuppressed: rep.contactsSuppressed + r2.contactsSuppressed,
      };
    }
    (co.discoveries ??= []).push({
      source: rec.source,
      discoveredAt: rec.discoveredAt,
      claimedVerification: rec.verification,
      pipeline: rec.pipeline,
      sourceType: rec.sourceType,
      ...(rec.verifiedAt ? { verifiedAt: rec.verifiedAt } : {}),
      ...(rec.businessNeeds?.length ? { businessNeeds: rec.businessNeeds } : {}),
      ...(rec.suggestedProducts?.length
        ? { suggestedProducts: rec.suggestedProducts }
        : {}),
    });
    try {
      createOpportunity(state, { companyId: co.id, pipeline: rec.pipeline }, ctx);
      tot.opportunitiesCreated++;
    } catch {
      tot.opportunitiesExisting++;
    }
    tot.created += rep.created;
    tot.matchedExisting += rep.matchedExisting;
    tot.contactsAdded += rep.contactsAdded;
    tot.contactsSuppressed += rep.contactsSuppressed;
    tot.factsAdded += rep.factsAdded;
  }
  return tot;
}

const TEMPLATE_RECORDS = [
  {
    source: "SAMPLE_not_real",
    sourceType: "chatgpt_export",
    sourceUrl: "https://samplefreight.example/about",
    discoveredAt: "2026-12-01",
    verifiedAt: "2026-12-02",
    pipeline: "hscs_consulting",
    verification: "inferred",
    company: {
      legalName: "Sample Freight Example LLC",
      website: "samplefreight.example",
      city: "Buffalo",
      region: "NY",
    },
    contacts: [
      {
        fullName: "Pat Sample",
        roleTitle: "Operations Director",
        email: "pat@samplefreight.example",
      },
    ],
    businessNeeds: ["Sample row: dispatch appears to be handled manually"],
    suggestedProducts: ["transportation_consulting"],
    facts: [
      {
        area: "trigger",
        statement: "Sample row: new operations director announced",
        sourceUrl: "https://samplefreight.example/news",
      },
      {
        area: "fleet",
        statement: "Sample row: about 40 trucks",
        sourceUrl: "https://samplefreight.example/about",
      },
    ],
  },
  {
    source: "SAMPLE_not_real",
    sourceType: "job_posting",
    sourceUrl: "https://samplehaulers.example/careers",
    discoveredAt: "2026-12-02",
    verifiedAt: "2026-12-02",
    pipeline: "hscs_driver_recruitment",
    verification: "verified",
    company: {
      legalName: "Sample Haulers Example Inc",
      website: "samplehaulers.example",
      city: "Rochester",
      region: "NY",
    },
    contacts: [],
    businessNeeds: ["Sample row: several CDL openings posted"],
    suggestedProducts: ["driver_recruitment"],
    facts: [
      {
        area: "hiring",
        statement: "Sample row: careers page lists CDL driver openings",
        sourceUrl: "https://samplehaulers.example/careers",
      },
    ],
  },
];

/** A downloadable JSON template. Fictional records only: `.example` domains and source "SAMPLE_not_real". */
export const discoveryTemplateJson = (): string =>
  JSON.stringify({ schema: DISCOVERY_SCHEMA, records: TEMPLATE_RECORDS }, null, 2);

const csvCell = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

/** A downloadable CSV template with the same fictional records, one row per piece of evidence. */
export function discoveryTemplateCsv(): string {
  const rows: string[][] = [COLS];
  for (const r of TEMPLATE_RECORDS) {
    const base = (): Record<string, string> => ({
      source: r.source,
      discovered_at: r.discoveredAt,
      pipeline: r.pipeline,
      verification: r.verification,
      company: r.company.legalName,
      website: r.company.website,
      city: r.company.city,
      state: r.company.region,
      source_type: r.sourceType,
      source_url: r.sourceUrl,
      verified_at: r.verifiedAt,
    });
    const items = Math.max(r.facts.length, r.businessNeeds.length, 1);
    for (let i = 0; i < items; i++) {
      const row = base();
      const f = r.facts[i];
      if (f) {
        row["evidence_area"] = f.area;
        row["evidence_statement"] = f.statement;
        row["evidence_url"] = f.sourceUrl;
      }
      if (r.businessNeeds[i]) row["business_need"] = r.businessNeeds[i]!;
      if (i === 0) {
        row["suggested_products"] = r.suggestedProducts.join(";");
        const c = r.contacts[0];
        if (c) {
          row["contact_name"] = c.fullName;
          row["contact_title"] = c.roleTitle;
          row["contact_email"] = c.email;
        }
      }
      rows.push(COLS.map((k) => row[k] ?? ""));
    }
  }
  return rows.map((r) => r.map(csvCell).join(",")).join("\n") + "\n";
}
