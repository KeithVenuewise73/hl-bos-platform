/**
 * The original WNY Operations Job Scan format:
 *   title, employer, location, base, mode, relocation, source, low, high, comp,
 *   requirements, gaps, notes
 * Mapped onto the v1 contract. Nothing is invented: unknown fields stay unknown,
 * and every legacy record starts UNVERIFIED because the scan output is not proof.
 */
export interface LegacyScanRow {
  title: string;
  employer: string;
  location?: string;
  base?: string;
  mode?: string;
  relocation?: boolean | string;
  source?: string;
  low?: number | string;
  high?: number | string;
  comp?: string;
  requirements?: string | string[];
  gaps?: string | string[];
  notes?: string;
}

const list = (v: string | string[] | undefined): string[] | undefined =>
  v === undefined
    ? undefined
    : Array.isArray(v)
      ? v
      : v
          .split(/[;\n]+/)
          .map((s) => s.trim())
          .filter(Boolean);
const num = (v: number | string | undefined): number | undefined => {
  if (v === undefined || v === "") return undefined;
  const n = typeof v === "number" ? v : Number(String(v).replace(/[$,\s]/g, ""));
  return Number.isFinite(n) ? n : undefined;
};

export function legacyToRecord(row: LegacyScanRow, index: number): unknown {
  const mode = (row.mode ?? "").toLowerCase();
  const work_mode = mode.includes("remote")
    ? "remote"
    : mode.includes("hybrid")
      ? "hybrid"
      : mode.includes("site")
        ? "onsite"
        : "unknown";
  const reloc =
    typeof row.relocation === "string"
      ? /^(y|yes|true|required)/i.test(row.relocation)
      : row.relocation;
  const low = num(row.low),
    high = num(row.high);
  const rec: Record<string, unknown> = {
    external_source_id:
      `wny-scan:${row.employer}|${row.title}|${row.location ?? ""}`.slice(0, 200) ||
      `wny-scan:${index}`,
    employer: row.employer,
    title: row.title,
    category: "employment",
    location: row.location ?? row.base,
    work_mode,
    employment_type: "w2",
    comp_min: low,
    comp_max: high,
    comp_unit: low !== undefined || high !== undefined ? "annual" : "unknown",
    required_qualifications: list(row.requirements),
    qualification_gaps: list(row.gaps),
    relocation_required: reloc,
    verification_status: "unverified",
    evidence: [
      {
        note:
          [
            row.source && `source: ${row.source}`,
            row.comp && `comp text: ${row.comp}`,
            row.notes,
          ]
            .filter(Boolean)
            .join(" | ") || "legacy WNY scan row",
      },
    ],
  };
  for (const k of Object.keys(rec)) if (rec[k] === undefined) delete rec[k];
  return rec;
}

export const looksLegacy = (r: unknown): r is LegacyScanRow =>
  typeof r === "object" &&
  r !== null &&
  "title" in r &&
  "employer" in r &&
  !("external_source_id" in r);
