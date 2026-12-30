import type { PoolClient } from "pg";
import { reviewGeneration } from "./resume-store.ts";

export interface Draft {
  workspaceId: string;
  opportunityId: string;
  body: string;
  factsUsed: readonly string[];
  resumeVersion: number | null;
}
/** What the page showed when the user asked for the draft. */
export interface Seen {
  basis: string;
  /** Empty when the page showed no letter. */
  revision: string;
  replace: boolean;
}

/**
 * Stores a new draft only if nothing moved since the page was shown: the facts are the
 * same, and an existing letter is replaced only if it is the very one the user saw.
 */
export async function storeDraft(
  c: PoolClient,
  d: Draft,
  seen: Seen,
): Promise<"saved" | "stale" | "conflict"> {
  if ((await reviewGeneration(c, d.workspaceId)) !== seen.basis) return "stale";
  const r = await c.query(
    `insert into prc.cover_letters as l (opportunity_id,workspace_id,body,facts_used,resume_version) values ($1,$2,$3,$4,$5)
     on conflict (opportunity_id) do update set body=excluded.body, facts_used=excluded.facts_used,
       resume_version=excluded.resume_version, approved_at=null, review_basis=null
     where $6 and l.updated_at::text = $7`,
    [
      d.opportunityId,
      d.workspaceId,
      d.body,
      JSON.stringify(d.factsUsed),
      d.resumeVersion,
      seen.replace,
      seen.revision,
    ],
  );
  return r.rowCount ? "saved" : "conflict";
}
