import { parseCsv } from "./csv.ts";
import type { AgencyState, Company, Contact, Fact, Identifier } from "./types.ts";

/** Same ceiling as agency.import_prospects. */
export const MAX_BATCH = 1000;

export interface ProspectRow {
  legalName: string;
  website?: string;
  city?: string;
  region?: string;
  identifiers: Identifier[];
  contact?: { fullName?: string; roleTitle?: string; email?: string; source?: string };
  facts: Fact[];
}

export interface ParseResult {
  rows: ProspectRow[];
  skipped: { line: number; reason: string }[];
  /** Columns in the file that were not recognised, so nothing is silently dropped. */
  ignoredColumns: string[];
}

const ALIASES: Record<string, string[]> = {
  name: [
    "name",
    "company",
    "company_name",
    "legal_name",
    "business",
    "business_name",
    "organization",
  ],
  website: ["website", "url", "site", "web", "domain"],
  city: ["city", "town"],
  region: ["state", "region", "province", "st"],
  email: ["email", "email_address", "contact_email"],
  contactName: [
    "contact",
    "contact_name",
    "owner",
    "decision_maker",
    "person",
    "full_name",
  ],
  title: ["title", "role", "job_title", "contact_title", "position"],
  dot: ["dot", "dot_number", "usdot", "us_dot"],
  vertical: ["vertical", "industry", "segment", "sector", "type"],
  powerUnits: ["power_units", "trucks", "fleet", "fleet_size", "vehicles"],
  sourceUrl: ["source_url", "source", "evidence_url", "link"],
  note: ["note", "notes", "why", "reason", "summary", "trigger"],
};

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function normalizeDomain(v: string | undefined): string | undefined {
  if (!v) return undefined;
  const t = v.trim().toLowerCase();
  if (!t || t === "none" || t === "n/a") return undefined;
  const host =
    t
      .replace(/^[a-z]+:\/\//, "")
      .replace(/^www\./, "")
      .split(/[/?#]/)[0] ?? "";
  return /^[a-z0-9.-]+\.[a-z]{2,}$/.test(host) ? host : undefined;
}

function headerKey(h: string): string | undefined {
  const k = h
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  for (const [canon, names] of Object.entries(ALIASES))
    if (names.includes(k)) return canon;
  return undefined;
}

/** Read a CSV (any export with a header row) into prospect rows. Nothing is stored. */
export function parseProspectCsv(
  text: string,
  sourceLabel: string,
  today: string,
): ParseResult {
  const table = parseCsv(text);
  const out: ParseResult = { rows: [], skipped: [], ignoredColumns: [] };
  if (table.length < 2) {
    out.skipped.push({
      line: 1,
      reason: "The file needs a header row and at least one prospect.",
    });
    return out;
  }
  const header = table[0]!;
  const keys = header.map(headerKey);
  header.forEach((h, i) => {
    if (!keys[i] && h.trim()) out.ignoredColumns.push(h.trim());
  });
  if (!keys.includes("name")) {
    out.skipped.push({
      line: 1,
      reason: "No name column found. Use one of: " + ALIASES["name"]!.join(", "),
    });
    return out;
  }
  for (let r = 1; r < table.length; r++) {
    const cells = table[r]!;
    const g = (k: string) => {
      const i = keys.indexOf(k);
      const v = i >= 0 ? (cells[i] ?? "").trim() : "";
      return v === "" ? undefined : v;
    };
    const name = g("name");
    if (!name) {
      out.skipped.push({ line: r + 1, reason: "No company name." });
      continue;
    }
    const domain = normalizeDomain(g("website"));
    const identifiers: Identifier[] = [];
    if (domain) identifiers.push({ kind: "domain", value: domain });
    const dot = g("dot")?.replace(/\D/g, "");
    if (dot) identifiers.push({ kind: "dot_number", value: dot });
    const email = g("email")?.toLowerCase();
    if (email && !EMAIL.test(email)) {
      out.skipped.push({ line: r + 1, reason: "Email is not a valid address." });
      continue;
    }
    const sourceUrl = g("sourceUrl");
    const facts: Fact[] = [];
    const base = {
      kind: "inferred" as const,
      sourceDate: today,
      ...(sourceUrl?.startsWith("http") ? { sourceUrl } : {}),
    };
    const vertical = g("vertical");
    if (vertical)
      facts.push({
        ...base,
        area: "vertical",
        statement: `Industry: ${vertical} (${sourceLabel})`,
        data: { vertical },
      });
    const pu = Number(g("powerUnits")?.replace(/[^\d.]/g, ""));
    if (g("powerUnits") && Number.isFinite(pu)) {
      facts.push({
        ...base,
        area: "fleet",
        statement: `Fleet size: ${pu} (${sourceLabel})`,
        data: { powerUnits: pu },
      });
    }
    const note = g("note");
    if (note) facts.push({ ...base, area: "trigger", statement: note.slice(0, 500) });
    const fullName = g("contactName");
    out.rows.push({
      legalName: name,
      ...(domain ? { website: domain } : {}),
      ...(g("city") ? { city: g("city")! } : {}),
      ...(g("region") ? { region: g("region")!.toUpperCase() } : {}),
      identifiers,
      ...(email || fullName
        ? {
            contact: {
              ...(fullName ? { fullName } : {}),
              ...(g("title") ? { roleTitle: g("title")! } : {}),
              ...(email ? { email } : {}),
              source: sourceLabel,
            },
          }
        : {}),
      facts,
    });
  }
  return out;
}

export interface ImportReport {
  created: number;
  matchedExisting: number;
  skipped: number;
  contactsAdded: number;
  contactsSuppressed: number;
  factsAdded: number;
  /** Companies created although they look like one already on file. Nothing is merged; a person decides. */
  possibleDuplicates?: string[];
}

export interface Ctx {
  now: () => Date;
  newId: () => string;
  actor: string;
}

const nameKey = (n: string) =>
  n
    .toLowerCase()
    .replace(
      /\b(llc|inc|incorporated|corp|corporation|co|company|ltd|l\.l\.c)\b\.?/g,
      "",
    )
    .replace(/[^a-z0-9]/g, "");

function findCompany(s: AgencyState, row: ProspectRow): Company | undefined {
  for (const id of row.identifiers) {
    const hit = s.companies.find((c) =>
      c.identifiers.some((x) => x.kind === id.kind && x.value === id.value),
    );
    if (hit) return hit;
  }
  const k = nameKey(row.legalName);
  if (!k) return undefined;
  return s.companies.find(
    (c) =>
      nameKey(c.legalName) === k &&
      (c.region ?? "") === (row.region ?? "") &&
      c.identifiers.length === 0,
  );
}

/** Why a row about to become a new company may be one already on file, in plain words. */
function lookalike(s: AgencyState, row: ProspectRow): string | undefined {
  const k = nameKey(row.legalName);
  const sameName = s.companies.find(
    (c) =>
      k !== "" &&
      nameKey(c.legalName) === k &&
      (!c.region || !row.region || c.region === row.region) &&
      // Two different DOT numbers are two different carriers, whatever they are called.
      !row.identifiers.some(
        (id) =>
          id.kind === "dot_number" &&
          c.identifiers.some((x) => x.kind === id.kind && x.value !== id.value),
      ),
  );
  if (sameName) return `${row.legalName.trim()} (same name as ${sameName.legalName})`;
  const email = row.contact?.email;
  const owner = email
    ? s.contacts.find((x) => x.email === email)?.companyId
    : undefined;
  const sameEmail = s.companies.find((c) => c.id === owner);
  return sameEmail
    ? `${row.legalName.trim()} (same contact email as ${sameEmail.legalName})`
    : undefined;
}

/**
 * Add rows to the working store. One company per business: a matching identifier (or, for rows with none, the same
 * name and state) updates the existing record. Facts from an import are ALWAYS inferred; only a person can verify one.
 */
export function applyImport(
  state: AgencyState,
  rows: ProspectRow[],
  source: string,
  ctx: Ctx,
): ImportReport {
  if (rows.length < 1 || rows.length > MAX_BATCH)
    throw new Error(`An import takes 1 to ${MAX_BATCH} prospects at a time.`);
  const rep: ImportReport = {
    created: 0,
    matchedExisting: 0,
    skipped: 0,
    contactsAdded: 0,
    contactsSuppressed: 0,
    factsAdded: 0,
  };
  const at = ctx.now().toISOString();
  for (const row of rows) {
    if (!row.legalName.trim()) {
      rep.skipped++;
      continue;
    }
    let c = findCompany(state, row);
    if (c) {
      rep.matchedExisting++;
      for (const id of row.identifiers)
        if (!c.identifiers.some((x) => x.kind === id.kind && x.value === id.value))
          c.identifiers.push(id);
      if (!c.website && row.website) c.website = row.website;
      if (!c.city && row.city) c.city = row.city;
      if (!c.region && row.region) c.region = row.region;
    } else {
      const warning = lookalike(state, row);
      if (warning) (rep.possibleDuplicates ??= []).push(warning);
      c = {
        id: ctx.newId(),
        legalName: row.legalName.trim(),
        ...(row.website ? { website: row.website } : {}),
        ...(row.city ? { city: row.city } : {}),
        ...(row.region ? { region: row.region } : {}),
        identifiers: [...row.identifiers],
        facts: [],
        source,
        importedAt: at,
      };
      state.companies.push(c);
      rep.created++;
      state.events.push({
        at,
        actor: ctx.actor,
        type: "company_imported",
        refId: c.id,
        detail: source,
      });
    }
    for (const f of row.facts) {
      if (c.facts.some((x) => x.area === f.area && x.statement === f.statement))
        continue;
      c.facts.push({ ...f, kind: "inferred" });
      rep.factsAdded++;
    }
    const em = row.contact?.email;
    if (row.contact && (em || row.contact.fullName)) {
      if (em && state.suppressions.some((x) => x.email === em)) {
        rep.contactsSuppressed++;
      } else if (!(
        em && state.contacts.some((x) => x.companyId === c.id && x.email === em)
      )) {
        const ct: Contact = { id: ctx.newId(), companyId: c.id, ...row.contact };
        state.contacts.push(ct);
        rep.contactsAdded++;
      }
    }
  }
  return rep;
}

/** A person upgrades one fact to verified. A source URL is mandatory, as in the database. */
export function verifyFact(
  state: AgencyState,
  companyId: string,
  factIndex: number,
  sourceUrl: string,
  ctx: Ctx,
): void {
  const c = state.companies.find((x) => x.id === companyId);
  const f = c?.facts[factIndex];
  if (!c || !f) throw new Error("That fact does not exist.");
  if (!/^https?:\/\//.test(sourceUrl))
    throw new Error("A verified fact needs a source link (https://…).");
  f.kind = "verified";
  f.sourceUrl = sourceUrl;
  f.sourceDate = ctx.now().toISOString().slice(0, 10);
  state.events.push({
    at: ctx.now().toISOString(),
    actor: ctx.actor,
    type: "fact_verified",
    refId: c.id,
    detail: f.area,
  });
}

export function chunk<T>(rows: T[], n = MAX_BATCH): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < rows.length; i += n) out.push(rows.slice(i, i + n));
  return out;
}
