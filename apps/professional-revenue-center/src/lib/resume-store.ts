import type { PoolClient } from "pg";
import { asUser } from "./db.ts";
import type { Viewer } from "./auth-types.ts";

/** Metadata only; the file bytes are read by the download route alone. */
export interface ResumeInfo {
  version: number;
  filename: string | null;
  size: number | null;
  uploaded_at: Date | null;
  extracted_text: string | null;
}
export interface Fact {
  id: string;
  fact: string;
  resume_version: number | null;
}
export interface Letter {
  body: string;
  facts_used: string[];
  resume_version: number | null;
  approved_at: Date | null;
  review_basis: string | null;
  updated_at: Date;
  /** Exact stored time, to detect an edit made elsewhere since the page loaded. */
  revision: string;
}

/** Migration prc_0003 has not been applied: undefined_table. */
const notInstalled = (e: unknown) => (e as { code?: string } | null)?.code === "42P01";

/** How many times this workspace's facts or résumé have changed. */
export const reviewGeneration = async (c: PoolClient, workspaceId: string) =>
  (
    await c.query<{ generation: string }>(
      "select generation::text from prc.review_generations where workspace_id=$1",
      [workspaceId],
    )
  ).rows[0]?.generation ?? "0";

/** Null means the feature is not switched on in this database yet. */
export async function resumeData(v: Viewer, opportunityId?: string) {
  try {
    return await asUser(v.userId, async (c) => {
      // Read the monotonic generation BEFORE facts and résumé. Under READ COMMITTED
      // a concurrent change between reads can otherwise label old facts with the
      // newer generation and let an approval appear current. Reading first
      // makes any intervening write invalidate this snapshot conservatively.
      const basis = await reviewGeneration(c, v.workspaceId);
      const resume =
        (
          await c.query<ResumeInfo>(
            "select version, filename, octet_length(content) as size, uploaded_at, extracted_text from prc.resumes where workspace_id=$1",
            [v.workspaceId],
          )
        ).rows[0] ?? null;
      const facts = (
        await c.query<Fact>(
          "select id, fact, resume_version from prc.resume_facts where workspace_id=$1 order by created_at, id",
          [v.workspaceId],
        )
      ).rows;
      const letter = opportunityId
        ? ((
            await c.query<Letter>(
              "select body, facts_used, resume_version, approved_at, review_basis, updated_at, updated_at::text as revision from prc.cover_letters where opportunity_id=$1 and workspace_id=$2",
              [opportunityId, v.workspaceId],
            )
          ).rows[0] ?? null)
        : null;
      return { resume, facts, letter, basis };
    });
  } catch (e) {
    if (notInstalled(e)) return null;
    throw e;
  }
}
