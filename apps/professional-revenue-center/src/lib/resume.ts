/** The private résumé: what may be stored, and what may be read out of it. */
import { MAX_RESUME_BYTES } from "./resume-limits.ts";

export { MAX_RESUME_BYTES };
export const MAX_FACT = 600;

/** Keep a readable name; drop paths and anything that could break a header. */
export function safeFilename(name: string): string {
  const base = (name.split(/[/\\]/).pop() ?? "")
    .replace(/\.pdf$/i, "")
    .replace(/[^\p{L}\p{N} ._()-]+/gu, "_")
    .replace(/^[ ._]+/, "")
    .slice(0, 120)
    .trim();
  return `${base || "resume"}.pdf`;
}

/** Judged by the bytes, not by the name or the type the browser claims. */
export function resumeProblem(bytes: Uint8Array): string | null {
  if (!bytes.length) return "empty";
  if (bytes.length > MAX_RESUME_BYTES) return "too-large";
  const ascii = (from: number, to?: number) =>
    Buffer.from(bytes.subarray(from, to)).toString("latin1");
  if (!ascii(0, 5).startsWith("%PDF-")) return "not-pdf";
  if (!ascii(Math.max(0, bytes.length - 2048)).includes("%%EOF")) return "damaged";
  return null;
}

const BULLET = /^\s*[•●▪◦‣∙·*-]\s*/;
const CONTACT = /@|https?:|www\.|linkedin|\(\d{3}\)|\d{3}[-. ]\d{3}[-. ]\d{4}/i;

/**
 * Lines the user might approve as facts. Wrapped lines are rejoined. These are only
 * suggestions, shown unticked: nothing becomes a fact without the user choosing it.
 */
export function factSuggestions(text: string, limit = 30): string[] {
  const joined: string[] = [];
  let open = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/\s+/g, " ").trim();
    if (!line) {
      open = false;
      continue;
    }
    const bullet = BULLET.test(line);
    const last = joined.at(-1);
    if (!bullet && open && last && /^[a-z0-9$(&]/.test(line))
      joined[joined.length - 1] = `${last} ${line}`;
    else joined.push(line.replace(BULLET, ""));
    open = !/[.!?]$/.test(line);
  }
  return [
    ...new Set(
      joined.filter(
        (l) =>
          l.length >= 40 &&
          l.length <= MAX_FACT &&
          l.split(" ").length >= 7 &&
          !CONTACT.test(l),
      ),
    ),
  ].slice(0, limit);
}
