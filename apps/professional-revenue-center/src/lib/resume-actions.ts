"use server";
// Every action takes the workspace from the signed-in session, never from the form.
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { asService, asUser } from "./db.ts";
import { audit } from "./auth.ts";
import { requireViewer } from "./session.ts";
import { composeLetter } from "./cover-letter.ts";
import { resumeData } from "./resume-store.ts";
import {
  extractText,
  MAX_FACT,
  MAX_RESUME_BYTES,
  resumeProblem,
  safeFilename,
} from "./resume.ts";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const uuid = (s: string) => /^[0-9a-f-]{36}$/i.test(s);
/** Who did what to the file. Never the file name or its contents. */
const record = (ws: string, action: string, detail: Record<string, unknown>) =>
  asService((c) => audit(c, ws, action, detail));

function done(path: string, result: string): never {
  revalidatePath("/", "layout");
  redirect(`${path}?resume=${result}`);
}

export async function uploadResumeAction(f: FormData) {
  const v = await requireViewer();
  // Without the migration there is nowhere to put it; the page says so.
  if (!(await resumeData(v))) done("/profile", "off");
  const file = f.get("resume");
  if (!(file instanceof File) || !file.size) done("/profile", "empty");
  if (file.size > MAX_RESUME_BYTES) done("/profile", "too-large");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const problem = resumeProblem(bytes);
  if (problem) done("/profile", problem);
  const text = await extractText(bytes);
  const version = await asUser(
    v.userId,
    async (c) =>
      (
        await c.query<{ version: number }>(
          `insert into prc.resumes (workspace_id,version,filename,content,extracted_text,uploaded_by,uploaded_at)
           values ($1,1,$2,$3,$4,$5,now())
           on conflict (workspace_id) do update set version=prc.resumes.version+1, filename=excluded.filename,
             content=excluded.content, extracted_text=excluded.extracted_text, uploaded_by=excluded.uploaded_by, uploaded_at=excluded.uploaded_at
           returning version`,
          [v.workspaceId, safeFilename(file.name), Buffer.from(bytes), text, v.userId],
        )
      ).rows[0]!.version,
  );
  await record(v.workspaceId, "resume.uploaded", { version, userId: v.userId });
  done("/profile", text ? "saved" : "saved-no-text");
}

export async function deleteResumeAction(f: FormData) {
  const v = await requireViewer();
  if (str(f, "confirmed") !== "yes") return;
  const removed = await asUser(v.userId, (c) =>
    c.query(
      "update prc.resumes set filename=null, content=null, extracted_text=null, uploaded_at=null, uploaded_by=null where workspace_id=$1 and content is not null",
      [v.workspaceId],
    ),
  );
  if (removed.rowCount)
    await record(v.workspaceId, "resume.deleted", { userId: v.userId });
  done("/profile", "deleted");
}

/** Submitting a suggestion or typed line is the user's approval of it. */
export async function approveFactsAction(f: FormData) {
  const v = await requireViewer();
  const chosen = f
    .getAll("fact")
    .map((x) => String(x).replace(/\s+/g, " ").trim())
    .filter((x) => x && x.length <= MAX_FACT)
    .slice(0, 40);
  const given = str(f, "version");
  const version = /^[1-9]\d{0,8}$/.test(given) ? Number(given) : null;
  await asUser(v.userId, async (c) => {
    for (const fact of chosen)
      await c.query(
        "insert into prc.resume_facts (workspace_id,fact,resume_version) values ($1,$2,$3) on conflict (workspace_id,fact) do nothing",
        [v.workspaceId, fact, version],
      );
  });
  revalidatePath("/", "layout");
}

export async function removeFactAction(f: FormData) {
  const v = await requireViewer(),
    id = str(f, "id");
  if (!uuid(id)) return;
  await asUser(v.userId, async (c) => {
    const gone = (
      await c.query<{ fact: string }>(
        "delete from prc.resume_facts where id=$1 and workspace_id=$2 returning fact",
        [id, v.workspaceId],
      )
    ).rows[0]?.fact;
    // A letter that states a withdrawn fact is no longer approved.
    if (gone)
      await c.query(
        "update prc.cover_letters set approved_at=null where workspace_id=$1 and approved_at is not null and (strpos(body,$2)>0 or facts_used @> jsonb_build_array($2::text))",
        [v.workspaceId, gone],
      );
  });
  revalidatePath("/", "layout");
}

export async function draftLetterAction(f: FormData) {
  const v = await requireViewer(),
    id = str(f, "id");
  if (!uuid(id)) return;
  await asUser(v.userId, async (c) => {
    const o = (
      await c.query(
        "select employer, title, description from prc.opportunities where id=$1 and workspace_id=$2",
        [id, v.workspaceId],
      )
    ).rows[0];
    if (!o) return;
    const facts = (
      await c.query<{ fact: string }>(
        "select fact from prc.resume_facts where workspace_id=$1 order by created_at, id",
        [v.workspaceId],
      )
    ).rows.map((r) => r.fact);
    const letter = composeLetter({ name: v.name, ...o, facts });
    if (!letter) return;
    const version =
      (
        await c.query(
          "select version from prc.resumes where workspace_id=$1 and content is not null",
          [v.workspaceId],
        )
      ).rows[0]?.version ?? null;
    // An existing letter is replaced only when the user said so.
    const replace = str(f, "replace") === "yes";
    await c.query(
      `insert into prc.cover_letters (opportunity_id,workspace_id,body,facts_used,resume_version) values ($1,$2,$3,$4,$5)
       on conflict (opportunity_id) do ${replace ? "update set body=excluded.body, facts_used=excluded.facts_used, resume_version=excluded.resume_version, approved_at=null" : "nothing"}`,
      [id, v.workspaceId, letter.body, JSON.stringify(letter.factsUsed), version],
    );
  });
  revalidatePath("/", "layout");
}

/** Saving clears approval; approving saves exactly the text on screen. Nothing is sent. */
export async function saveLetterAction(f: FormData) {
  const v = await requireViewer(),
    id = str(f, "id"),
    body = str(f, "body").replaceAll("\r\n", "\n");
  if (!uuid(id) || !body || body.length > 6000) return;
  const approve = str(f, "intent") === "approve" && str(f, "reviewed") === "yes";
  await asUser(v.userId, (c) =>
    c.query(
      `update prc.cover_letters set body=$3,
         approved_at = case when $4 then now() when body = $3 then approved_at end,
         resume_version = case when $4 then (select version from prc.resumes where workspace_id=$2 and content is not null) else resume_version end
       where opportunity_id=$1 and workspace_id=$2`,
      [id, v.workspaceId, body, approve],
    ),
  );
  revalidatePath("/", "layout");
  const unticked = str(f, "intent") === "approve" && !approve;
  redirect(`/opportunities/${id}${unticked ? "?confirm=letter" : ""}#apply`);
}
