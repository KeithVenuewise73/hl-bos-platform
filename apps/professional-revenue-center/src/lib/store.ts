import type { PoolClient } from "pg";
import {
  hashToken,
  type Credential,
  type IngestStore,
  type ImportPlan,
  scoreOpportunity,
  type OpportunityRecord,
} from "@hl-bos/prc-core";
import { asService, getPool } from "./db.ts";
import { audit, newToken, sha256 } from "./auth.ts";
import { prefsFor } from "./scoring-prefs.ts";
import { importedVerification } from "./verification.ts";

const CREDENTIAL_PREFIX = "prc_live_";

async function insertOpportunity(
  c: PoolClient,
  ws: string,
  batchId: string,
  rec: OpportunityRecord,
  fp: string,
  kind: string,
  now: Date,
) {
  // `record` below keeps what the source claimed; the row and its score do not rely on it.
  const verification = importedVerification(rec.verification_status);
  const score = scoreOpportunity(
    { ...rec, verification_status: verification },
    prefsFor(kind),
    { now, fingerprint: fp },
  );
  const fit = rec.fit_score ?? score.score;
  const { rows } = await c.query(
    `insert into prc.opportunities (workspace_id,batch_id,external_source_id,fingerprint,employer,title,category,description,source_url,application_url,location,work_mode,employment_type,posted_at,deadline,comp_min,comp_max,comp_unit,verification_status,fit_score,score_detail,priority,next_action,record)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24) returning id`,
    [
      ws,
      batchId,
      rec.external_source_id,
      fp,
      rec.employer,
      rec.title,
      rec.category,
      rec.description ?? null,
      rec.source_url ?? null,
      rec.application_url ?? null,
      rec.location ?? null,
      rec.work_mode,
      rec.employment_type,
      rec.posted_at ?? null,
      rec.deadline ?? null,
      rec.comp_min ?? null,
      rec.comp_max ?? null,
      rec.comp_unit,
      verification,
      fit,
      JSON.stringify(score),
      rec.priority ??
        (score.band === "exceptional" || score.band === "high_priority"
          ? "high"
          : null),
      rec.next_action ?? null,
      JSON.stringify(rec),
    ],
  );
  return { id: rows[0].id as string, score };
}

/** Postgres-backed ingestion store. Everything is scoped by the workspace of the authenticated CREDENTIAL. */
export const pgIngestStore: IngestStore = {
  async findCredentialByHash(hash) {
    return asService(async (c) => {
      const r = await c.query(
        "update prc.discovery_credentials set last_used_at = now() where token_hash=$1 returning id,workspace_id,scopes,expires_at,revoked_at",
        [hash],
      );
      const x = r.rows[0];
      return x
        ? ({
            id: x.id,
            workspaceId: x.workspace_id,
            scopes: x.scopes,
            expiresAt: x.expires_at,
            revokedAt: x.revoked_at,
          } satisfies Credential)
        : null;
    });
  },
  async findBatchByKey(ws, key) {
    const r = await getPool().query(
      "select id,request_hash,accepted,duplicates,rejected from prc.discovery_batches where workspace_id=$1 and idempotency_key=$2",
      [ws, key],
    );
    const x = r.rows[0];
    return x
      ? {
          id: x.id,
          requestHash: x.request_hash,
          counts: {
            accepted: x.accepted,
            duplicate: x.duplicates,
            rejected: x.rejected,
          },
        }
      : null;
  },
  async knownKeys(ws) {
    const r = await getPool().query(
      "select external_source_id, fingerprint from prc.opportunities where workspace_id=$1",
      [ws],
    );
    return {
      fingerprints: new Set<string>(r.rows.map((x) => x.fingerprint)),
      externalIds: new Set<string>(r.rows.map((x) => x.external_source_id)),
    };
  },
  async commit(ws, source, key, requestHash, plan: ImportPlan) {
    return commitPlan(ws, source, key, requestHash, plan);
  },
  async audit(ws, action, detail) {
    await asService(async (c) => audit(c, ws, action, detail));
  },
};

export async function commitPlan(
  ws: string,
  source: string,
  key: string | null,
  requestHash: string | null,
  plan: ImportPlan,
  label?: string,
): Promise<{ batchId: string }> {
  return asService(async (c) => {
    const kind =
      (await c.query("select profile_kind from prc.workspaces where id=$1", [ws]))
        .rows[0]?.profile_kind ?? "generic";
    const errors = plan.preview
      .filter((p) => p.status === "rejected")
      .map((p) => ({ index: p.index, errors: (p as { errors: string[] }).errors }));
    const b = await c.query(
      "insert into prc.discovery_batches (workspace_id,source,label,idempotency_key,request_hash,accepted,duplicates,rejected,errors) values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning id",
      [
        ws,
        source,
        label ?? null,
        key,
        requestHash,
        plan.counts.accepted,
        plan.counts.duplicate,
        plan.counts.rejected,
        JSON.stringify(errors),
      ],
    );
    const batchId = b.rows[0].id as string;
    const now = new Date();
    const highs: { id: string; title: string }[] = [];
    for (const p of plan.preview) {
      if (p.status !== "accepted") continue;
      const { id, score } = await insertOpportunity(
        c,
        ws,
        batchId,
        p.record,
        p.fingerprint,
        kind,
        now,
      );
      if (score.band === "exceptional" || score.band === "high_priority")
        highs.push({ id, title: `${p.record.employer} — ${p.record.title}` });
    }
    await notifyMembers(
      c,
      ws,
      "discovery_report",
      `Discovery report: ${plan.counts.accepted} new, ${plan.counts.duplicate} duplicates, ${plan.counts.rejected} rejected`,
      "/discover",
      `batch:${batchId}`,
    );
    for (const h of highs)
      await notifyMembers(
        c,
        ws,
        "high_priority",
        `High-priority opportunity: ${h.title}`,
        `/opportunities/${h.id}`,
        `opp:${h.id}`,
      );
    return { batchId };
  });
}

/** In-app notification for each member who has not switched that category off. Deduped per user by key. */
export async function notifyMembers(
  c: PoolClient,
  ws: string,
  category: string,
  title: string,
  link: string,
  dedupe: string,
) {
  await c.query(
    `insert into prc.notifications (workspace_id,user_id,category,title,link,dedupe_key)
     select m.workspace_id, m.user_id, $2, $3, $4, $5 from prc.workspace_members m
      where m.workspace_id=$1 and coalesce((select in_app from prc.notification_preferences p where p.workspace_id=m.workspace_id and p.user_id=m.user_id and p.category=$2), true)
     on conflict (user_id, dedupe_key) do nothing`,
    [ws, category, title, link, dedupe],
  );
}

export interface IssuedCredential {
  id: string;
  token: string;
  expiresAt: Date;
}
export async function issueCredential(
  ws: string,
  label: string,
  days: number,
  scopes: string[],
): Promise<IssuedCredential> {
  const token = CREDENTIAL_PREFIX + newToken();
  return asService(async (c) => {
    const r = await c.query(
      "insert into prc.discovery_credentials (workspace_id,label,token_hash,scopes,expires_at) values ($1,$2,$3,$4, now() + make_interval(days => $5)) returning id, expires_at",
      [ws, label, hashToken(token), scopes, days],
    );
    await audit(c, ws, "credential.issued", { id: r.rows[0].id, label, days });
    return { id: r.rows[0].id, token, expiresAt: r.rows[0].expires_at };
  });
}
export async function revokeCredential(ws: string, id: string) {
  await asService(async (c) => {
    await c.query(
      "update prc.discovery_credentials set revoked_at = now() where id=$1 and workspace_id=$2 and revoked_at is null",
      [id, ws],
    );
    await audit(c, ws, "credential.revoked", { id });
  });
}
export { sha256 };
