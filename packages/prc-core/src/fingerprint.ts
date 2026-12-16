import { createHash } from "node:crypto";
import type { OpportunityRecord } from "./schema.ts";

const norm = (s: string | undefined) =>
  (s ?? "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/\b(inc|llc|ltd|corp|co)\b\.?/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/**
 * Duplicate-detection key. Employer + title + work mode + location: a posting that
 * reappears under a new external id is still the same opportunity, while a materially
 * different one (different location or mode) is not.
 */
export function fingerprint(
  r: Pick<OpportunityRecord, "employer" | "title" | "work_mode" | "location">,
): string {
  return createHash("sha256")
    .update([norm(r.employer), norm(r.title), r.work_mode, norm(r.location)].join("|"))
    .digest("hex");
}

/** Idempotency key for a whole request: same key + same body = same result, no re-insert. */
export function bodyHash(body: unknown): string {
  return createHash("sha256").update(JSON.stringify(body)).digest("hex");
}
