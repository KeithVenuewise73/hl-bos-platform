import { createHash, timingSafeEqual } from "node:crypto";
import { bodyHash } from "./fingerprint.ts";
import { planImport, type ImportPlan } from "./ingest.ts";

export interface Credential {
  id: string;
  workspaceId: string;
  scopes: readonly string[];
  expiresAt: Date;
  revokedAt: Date | null;
}
export interface PriorBatch {
  id: string;
  requestHash: string;
  counts: ImportPlan["counts"];
}
/** Persistence boundary. The production implementation (Supabase, service role, server-side only) is NOT built yet. */
export interface IngestStore {
  findCredentialByHash(hash: string): Promise<Credential | null>;
  findBatchByKey(workspaceId: string, key: string): Promise<PriorBatch | null>;
  knownKeys(
    workspaceId: string,
  ): Promise<{ fingerprints: Set<string>; externalIds: Set<string> }>;
  commit(
    workspaceId: string,
    source: string,
    key: string | null,
    requestHash: string,
    plan: ImportPlan,
  ): Promise<{ batchId: string }>;
  audit(
    workspaceId: string | null,
    action: string,
    detail: Record<string, unknown>,
  ): Promise<void>;
}

export const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");
export const safeEqual = (a: string, b: string) =>
  a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export interface ApiResult {
  status: number;
  body: Record<string, unknown>;
}

/** POST /api/v1/discovery/import. `dryRun` returns the import preview and writes nothing. */
export async function handleImport(
  store: IngestStore,
  now: Date,
  req: {
    authorization: string | null;
    idempotencyKey: string | null;
    dryRun: boolean;
    body: unknown;
  },
): Promise<ApiResult> {
  const m = /^Bearer (\S{20,200})$/.exec(req.authorization ?? "");
  if (!m) return { status: 401, body: { error: "missing_or_malformed_credential" } };
  const cred = await store.findCredentialByHash(hashToken(m[1]!));
  if (!cred) {
    await store.audit(null, "import.denied", { reason: "unknown_credential" });
    return { status: 401, body: { error: "invalid_credential" } };
  }
  if (cred.revokedAt || cred.expiresAt <= now) {
    await store.audit(cred.workspaceId, "import.denied", {
      reason: "expired_or_revoked",
      credential: cred.id,
    });
    return { status: 401, body: { error: "invalid_credential" } };
  }
  if (!cred.scopes.includes("discovery:import")) {
    await store.audit(cred.workspaceId, "import.denied", {
      reason: "scope",
      credential: cred.id,
    });
    return { status: 403, body: { error: "insufficient_scope" } };
  }

  const hash = bodyHash(req.body);
  const key =
    req.idempotencyKey && req.idempotencyKey.length <= 200 ? req.idempotencyKey : null;
  if (key) {
    const prior = await store.findBatchByKey(cred.workspaceId, key);
    if (prior)
      return prior.requestHash === hash
        ? {
            status: 200,
            body: { replayed: true, batch_id: prior.id, counts: prior.counts },
          }
        : {
            status: 422,
            body: { error: "idempotency_key_reused_with_different_body" },
          };
  }
  const known = await store.knownKeys(cred.workspaceId);
  const r = planImport(req.body, {
    workspaceId: cred.workspaceId,
    knownFingerprints: known.fingerprints,
    knownExternalIds: known.externalIds,
  });
  if (!r.ok)
    return { status: 400, body: { error: "invalid_request", details: r.errors } };
  const report = r.plan.preview
    .filter((p) => p.status !== "accepted")
    .map((p) => ({
      index: p.index,
      status: p.status,
      ...(p.status === "rejected"
        ? { errors: p.errors }
        : { reason: (p as { reason: string }).reason }),
    }));
  if (req.dryRun)
    return { status: 200, body: { dry_run: true, counts: r.plan.counts, report } };
  const { batchId } = await store.commit(
    cred.workspaceId,
    (req.body as { batch: { source: string } }).batch.source,
    key,
    hash,
    r.plan,
  );
  await store.audit(cred.workspaceId, "import.committed", {
    batch: batchId,
    ...r.plan.counts,
    credential: cred.id,
  });
  return {
    status: r.plan.counts.accepted === 0 && r.plan.counts.rejected > 0 ? 422 : 201,
    body: { batch_id: batchId, counts: r.plan.counts, report },
  };
}
