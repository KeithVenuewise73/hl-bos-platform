/** Minimal RFC 4180 CSV parser (quotes, escaped quotes, CRLF, embedded newlines). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let q = false;
  const s = text.replace(/^\uFEFF/, "");
  const endRow = () => {
    row.push(cell);
    cell = "";
    if (row.some((c) => c !== "")) rows.push(row);
    row = [];
  };
  for (let i = 0; i < s.length; i++) {
    const ch = s[i]!;
    if (q) {
      if (ch === '"') {
        if (s[i + 1] === '"') {
          cell += '"';
          i++;
        } else q = false;
      } else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && s[i + 1] === "\n") i++;
      endRow();
    } else cell += ch;
  }
  if (cell !== "" || row.length) endRow();
  return rows;
}

const NUMERIC = new Set(["comp_min", "comp_max", "estimated_hours", "fit_score"]);
const LISTS = new Set([
  "required_qualifications",
  "preferred_qualifications",
  "qualification_gaps",
  "required_credentials",
]);
const BOOLS = new Set(["relocation_required"]);

/**
 * CSV with a header row -> record objects. Empty cells are omitted (unknown stays
 * unknown). Header names are the v1 field names.
 */
export function csvToRecords(text: string): Record<string, unknown>[] {
  const [head, ...body] = parseCsv(text);
  if (!head) return [];
  const keys = head.map((h) => h.trim().toLowerCase().replace(/\s+/g, "_"));
  return body.map((cells) => {
    const o: Record<string, unknown> = {};
    keys.forEach((k, i) => {
      const v = (cells[i] ?? "").trim();
      if (!k || v === "") return;
      o[k] = NUMERIC.has(k)
        ? Number(v.replace(/[$,]/g, ""))
        : LISTS.has(k)
          ? v
              .split(/[;|]/)
              .map((x) => x.trim())
              .filter(Boolean)
          : BOOLS.has(k)
            ? /^(y|yes|true|1)$/i.test(v)
            : v;
    });
    return o;
  });
}
