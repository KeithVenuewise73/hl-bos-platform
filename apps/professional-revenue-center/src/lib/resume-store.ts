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
  updated_at: Date;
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
              "select body, facts_used, resume_version, approved_at, updated_at from prc.cover_letters where opportunity_id=$1 and workspace_id=$2",
              [opportunityId, v.workspaceId],
            )
          ).rows[0] ?? null)
        : null;
      return { resume, facts, letter };
    });
  } catch (e) {
    if (notInstalled(e)) return null;
    throw e;
  }
}
