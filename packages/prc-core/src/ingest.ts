import {
  ImportRequestSchema,
  OpportunityRecordSchema,
  type OpportunityRecord,
} from "./schema.ts";
import { legacyToRecord, looksLegacy } from "./legacy.ts";
import { fingerprint } from "./fingerprint.ts";

export interface ImportContext {
  /** Workspace the CREDENTIAL is scoped to. The body can never override it. */
  workspaceId: string;
  /** Fingerprints / external ids already held, supplied by the caller from the database. */
  knownFingerprints: ReadonlySet<string>;
  knownExternalIds: ReadonlySet<string>;
}
export type RowOutcome =
  | {
      index: number;
      status: "accepted";
      record: OpportunityRecord;
      fingerprint: string;
    }
  | {
      index: number;
      status: "duplicate";
      reason: "external_id" | "fingerprint" | "in_batch";
      fingerprint: string;
    }
  | { index: number; status: "rejected"; errors: string[] };

export interface ImportPlan {
  preview: RowOutcome[];
  counts: { accepted: number; duplicate: number; rejected: number };
}

/** Pure planning step: validates, normalises legacy rows, detects duplicates. Writes nothing (import preview). */
export function planImport(
  input: unknown,
  ctx: ImportContext,
): { ok: true; plan: ImportPlan } | { ok: false; errors: string[] } {
  const req = ImportRequestSchema.safeParse(input);
  if (!req.success)
    return {
      ok: false,
      errors: req.error.issues.map(
        (i) => `${i.path.join(".") || "body"}: ${i.message}`,
      ),
    };
  const seenFp = new Set<string>(),
    seenId = new Set<string>();
  const preview: RowOutcome[] = req.data.records.map((raw, index) => {
    const candidate = looksLegacy(raw) ? legacyToRecord(raw, index) : raw;
    const parsed = OpportunityRecordSchema.safeParse(candidate);
    if (!parsed.success)
      return {
        index,
        status: "rejected",
        errors: parsed.error.issues.map(
          (i) => `${i.path.join(".") || "record"}: ${i.message}`,
        ),
      };
    const rec = parsed.data;
    if (rec.workspace_id && rec.workspace_id !== ctx.workspaceId)
      return {
        index,
        status: "rejected",
        errors: ["workspace_id: does not match the credential's workspace"],
      };
    const fp = fingerprint(rec);
    if (
      ctx.knownExternalIds.has(rec.external_source_id) ||
      seenId.has(rec.external_source_id)
    )
      return {
        index,
        status: "duplicate",
        reason: ctx.knownExternalIds.has(rec.external_source_id)
          ? "external_id"
          : "in_batch",
        fingerprint: fp,
      };
    if (ctx.knownFingerprints.has(fp))
      return { index, status: "duplicate", reason: "fingerprint", fingerprint: fp };
    if (seenFp.has(fp))
      return { index, status: "duplicate", reason: "in_batch", fingerprint: fp };
    seenId.add(rec.external_source_id);
    seenFp.add(fp);
    return { index, status: "accepted", record: rec, fingerprint: fp };
  });
  const counts = { accepted: 0, duplicate: 0, rejected: 0 };
  for (const p of preview) counts[p.status]++;
  return { ok: true, plan: { preview, counts } };
}
