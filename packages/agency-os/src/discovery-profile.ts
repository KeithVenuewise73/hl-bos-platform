/**
 * Read-only profile of a discovery export, to run BEFORE any import. It changes nothing and writes nothing.
 * Answers: how many records are really in the file, how many are valid, how many are duplicates of each other, where
 * they came from, how complete the evidence is, and which fields the file carries that we do not read (for example an
 * assessment history), so nobody assumes data was imported that was silently dropped.
 */
import {
  MAX_DISCOVERY_BATCH,
  parseDiscoveryCsv,
  parseDiscoveryJson,
  type DiscoveryParse,
} from "./discovery.ts";

export interface DiscoveryProfile {
  format: "json" | "csv";
  /** Records the file claims to hold (JSON array length, or CSV data rows). */
  rawRecords: number;
  valid: number;
  rejected: number;
  topRejectionReasons: { reason: string; count: number }[];
  /** Groups of valid records that look like the same company, by DOT number, website domain or normalized name. */
  duplicateGroups: {
    key: string;
    kind: "dot_number" | "domain" | "name";
    count: number;
  }[];
  duplicateRecords: number;
  uniqueCompanies: number;
  bySource: Record<string, number>;
  byPipeline: Record<string, number>;
  withSourceUrl: number;
  withEvidence: number;
  withContactEmail: number;
  /** Top-level record keys the importer does not read. A non-empty list means information in the file is not imported. */
  unreadFields: string[];
  /** True when a field name suggests assessment or score history is present in the file. */
  assessmentHistoryPresent: boolean;
  needsBatching: boolean;
  batchesNeeded: number;
  caveats: string[];
}

const READ = new Set([
  "source",
  "discoveredAt",
  "pipeline",
  "sourceType",
  "sourceUrl",
  "verifiedAt",
  "businessNeeds",
  "suggestedProducts",
  "verification",
  "company",
  "contacts",
  "facts",
]);
const norm = (n: string) =>
  n
    .toLowerCase()
    .replace(/\b(llc|inc|corp|co|ltd|incorporated|company)\b\.?/g, "")
    .replace(/[^a-z0-9]/g, "");
const domain = (w?: string) =>
  (w ?? "")
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .split("/")[0] ?? "";

export function profileDiscovery(
  text: string,
  format: "json" | "csv",
  today: string,
): DiscoveryProfile {
  let parse: DiscoveryParse;
  let raw: number;
  const unread = new Set<string>();
  if (format === "json") {
    parse = parseDiscoveryJson(text, today);
    try {
      const j = JSON.parse(text) as unknown;
      const arr = Array.isArray(j) ? j : (j as { records?: unknown[] }).records;
      raw = Array.isArray(arr) ? arr.length : 0;
      for (const r of (Array.isArray(arr) ? arr : []) as unknown[])
        if (r && typeof r === "object")
          for (const k of Object.keys(r)) if (!READ.has(k)) unread.add(k);
    } catch {
      raw = 0;
    }
  } else {
    parse = parseDiscoveryCsv(text, today);
    raw = parse.records.length + parse.rejected.length;
  }
  const reasons = new Map<string, number>();
  for (const r of parse.rejected)
    for (const e of r.errors) reasons.set(e, (reasons.get(e) ?? 0) + 1);
  const groups = new Map<
    string,
    { kind: "dot_number" | "domain" | "name"; n: number }
  >();
  const seen = new Map<string, string>(); // key -> first record id
  const canon: number[] = [];
  parse.records.forEach((r, idx) => {
    const keys: [string, "dot_number" | "domain" | "name"][] = [];
    for (const i of r.company.identifiers ?? [])
      if (i.kind === "dot_number") keys.push([`dot:${i.value}`, "dot_number"]);
    const d = domain(r.company.website);
    if (d) keys.push([`dom:${d}`, "domain"]);
    keys.push([
      `name:${norm(r.company.legalName)}|${(r.company.region ?? "").toLowerCase()}`,
      "name",
    ]);
    let dup = false;
    for (const [k, kind] of keys) {
      if (seen.has(k)) {
        dup = true;
        const g = groups.get(k) ?? { kind, n: 1 };
        g.n++;
        groups.set(k, g);
      } else seen.set(k, String(idx));
    }
    if (!dup) canon.push(idx);
  });
  const count = (
    f: (r: DiscoveryParse["records"][number]) => string | undefined,
    into: Record<string, number>,
  ) => {
    for (const r of parse.records) {
      const v = f(r) ?? "(none)";
      into[v] = (into[v] ?? 0) + 1;
    }
    return into;
  };
  const ass = [...unread].some((k) => /assess|score|history|review/i.test(k));
  const valid = parse.records.length;
  const caveats: string[] = [];
  if (unread.size)
    caveats.push(
      `Fields in the file that are NOT imported: ${[...unread].join(", ")}.`,
    );
  if (raw > MAX_DISCOVERY_BATCH)
    caveats.push(
      `The file has ${raw} records but one import takes at most ${MAX_DISCOVERY_BATCH}; it must be split.`,
    );
  if (format === "csv")
    caveats.push(
      "CSV carries no nested history; a JSON handoff is needed for assessment history.",
    );
  return {
    format,
    rawRecords: raw,
    valid,
    rejected: parse.rejected.length,
    topRejectionReasons: [...reasons]
      .map(([reason, count]) => ({ reason, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10),
    duplicateGroups: [...groups]
      .map(([key, g]) => ({ key, kind: g.kind, count: g.n }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 50),
    duplicateRecords: valid - canon.length,
    uniqueCompanies: canon.length,
    bySource: count((r) => r.source, {}),
    byPipeline: count((r) => r.pipeline, {}),
    withSourceUrl: parse.records.filter(
      (r) => r.sourceUrl || r.facts?.some((f) => f.sourceUrl),
    ).length,
    withEvidence: parse.records.filter((r) => (r.facts?.length ?? 0) > 0).length,
    withContactEmail: parse.records.filter((r) => r.contacts?.some((c) => c.email))
      .length,
    unreadFields: [...unread].sort(),
    assessmentHistoryPresent: ass,
    needsBatching: raw > MAX_DISCOVERY_BATCH,
    batchesNeeded: Math.max(1, Math.ceil(raw / MAX_DISCOVERY_BATCH)),
    caveats,
  };
}
