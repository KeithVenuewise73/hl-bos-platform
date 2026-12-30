import { asUser } from "./db.ts";
import { reviewBasis } from "./review.ts";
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

/** Null means the feature is not switched on in this database yet. */
export async function resumeData(v: Viewer, opportunityId?: string) {
  try {
    return await asUser(v.userId, async (c) => {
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
      const basis = reviewBasis(
        resume?.filename ? resume.version : null,
        facts.map((f) => f.id),
      );
      return { resume, facts, letter, basis };
    });
  } catch (e) {
    if (notInstalled(e)) return null;
    throw e;
  }
}
