// Reading the export. A record needs the Revenue Center's own ID and a name.
// Anything else left blank stays unknown; "none" as the website records that
// the business is known to have no website.

import { VERTICALS, splitDelimited, type Vertical } from "@hl-bos/presence-scanner";

export interface RevenueRecord {
  id: string;
  name: string;
  vertical: string | undefined;
  /** The Revenue Center's own sector name, kept when the export supplies one. */
  sector?: string;
  website: string | undefined;
  phone: string | undefined;
  email: string | undefined;
  address: string | undefined;
  town: string | undefined;
}

export interface ReadResult {
  records: RevenueRecord[];
  rejected: { row: number; reason: string }[];
}

const FIELDS = [
  "id",
  "name",
  "vertical",
  "website",
  "phone",
  "email",
  "address",
  "town",
] as const;

const clean = (v: unknown): string | undefined => {
  const s = typeof v === "number" ? String(v) : typeof v === "string" ? v.trim() : "";
  return s === "" ? undefined : s;
};

/** An exact vertical key or its label. Anything else is not guessed at. */
export function matchVertical(value: string | undefined): Vertical | undefined {
  const want = value?.trim().toLowerCase();
  if (!want) return undefined;
  return (Object.keys(VERTICALS) as Vertical[]).find(
    (k) => k === want || VERTICALS[k].label.toLowerCase() === want,
  );
}

function csvRows(text: string): Record<string, string>[] {
  const lines = text.split(/\r?\n/).filter((l) => l.trim() !== "");
  const head = splitDelimited(lines[0] ?? "", ",").map((h) => h.toLowerCase());
  return lines.slice(1).map((line) => {
    const cells = splitDelimited(line, ",");
    return Object.fromEntries(head.map((h, i) => [h, cells[i] ?? ""]));
  });
}

/**
 * A sector becomes a scanner vertical only through the export's own "sectors"
 * table. A sector missing from the table is left unscored, never guessed.
 */
export function withSector(
  r: RevenueRecord,
  sector: string | undefined,
  sectors: Record<string, unknown>,
): RevenueRecord {
  if (!sector) return r;
  const mapped = Object.hasOwn(sectors, sector) ? clean(sectors[sector]) : undefined;
  return { ...r, sector, vertical: r.vertical ?? mapped };
}

/**
 * JSON (an array, or {"records": [...]}) or CSV with a header row. Multi-line
 * CSV cells are not supported; use JSON for those.
 */
export function readExport(text: string): ReadResult {
  const trimmed = text.replace(/^\uFEFF/, "").trim();
  let rows: unknown[];
  let sectors: Record<string, unknown> = {};
  if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
    const parsed = JSON.parse(trimmed) as unknown;
    const list = Array.isArray(parsed)
      ? parsed
      : (parsed as { records?: unknown }).records;
    if (!Array.isArray(parsed))
      sectors = (parsed as { sectors?: Record<string, unknown> }).sectors ?? {};
    if (!Array.isArray(list)) throw new Error('The export has no "records" list.');
    rows = list;
  } else rows = csvRows(trimmed);

  const out: ReadResult = { records: [], rejected: [] };
  const seen = new Set<string>();
  rows.forEach((raw, i) => {
    const r = (raw ?? {}) as Record<string, unknown>;
    const v = Object.fromEntries(FIELDS.map((f) => [f, clean(r[f])]));
    const reason = !v["id"]
      ? "no prospect ID"
      : !v["name"]
        ? "no business name"
        : seen.has(v["id"])
          ? "this prospect ID appears more than once"
          : undefined;
    if (reason) out.rejected.push({ row: i + 1, reason });
    else {
      seen.add(v["id"]!);
      out.records.push(
        withSector(v as unknown as RevenueRecord, clean(r["sector"]), sectors),
      );
    }
  });
  return out;
}
