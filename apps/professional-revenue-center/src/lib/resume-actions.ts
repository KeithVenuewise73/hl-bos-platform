"use server";
// Every action takes the workspace from the signed-in session, never from the form.
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { asService, asUser } from "./db.ts";
import { audit } from "./auth.ts";
import { requireViewer } from "./session.ts";
import { composeLetter } from "./cover-letter.ts";
import { resumeData } from "./resume-store.ts";
import { readPdfText } from "./pdf-text.ts";
import { allow } from "./ratelimit.ts";
import { isApproved, statedWithdrawn, withdrawnFacts } from "./review.ts";
import { MAX_FACT, MAX_RESUME_BYTES, resumeProblem, safeFilename } from "./resume.ts";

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
  if (!allow(`resume:${v.userId}`, 10, 10 * 60_000)) done("/profile", "busy");
  const read = await readPdfText(bytes);
  // A file we cannot read safely is not stored; the one on file stays.
  if (!read.ok) done("/profile", read.reason);
  const text = read.text;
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
    // Approvals are judged against the current facts, so nothing else needs touching.
    await c.query("delete from prc.resume_facts where id=$1 and workspace_id=$2", [
      id,
      v.workspaceId,
    ]);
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
       on conflict (opportunity_id) do ${replace ? "update set body=excluded.body, facts_used=excluded.facts_used, resume_version=excluded.resume_version, approved_at=null, review_basis=null" : "nothing"}`,
      [id, v.workspaceId, letter.body, JSON.stringify(letter.factsUsed), version],
    );
  });
  revalidatePath("/", "layout");
}

/**
 * "Save draft" always clears approval. "Save and approve" approves exactly the text on
 * screen, against exactly the facts and résumé the page showed. Nothing is sent.
 */
export async function saveLetterAction(f: FormData) {
  const v = await requireViewer(),
    id = str(f, "id"),
    body = str(f, "body").replaceAll("\r\n", "\n");
  if (!uuid(id) || !body || body.length > 6000) return;
  const data = await resumeData(v, id);
  if (!data?.letter) return;
  const { letter, basis, facts } = data;
  const current = facts.map((x) => x.fact);
  const version = data.resume?.filename ? data.resume.version : null;
  const changedSinceDraft =
    letter.resume_version !== version ||
    withdrawnFacts(letter.facts_used, current).length > 0;

  let problem: string | null = null;
  if (str(f, "intent") === "approve") {
    if (str(f, "reviewed") !== "yes") problem = "unticked";
    else if (str(f, "basis") !== basis) problem = "stale";
    else if (statedWithdrawn(body, letter.facts_used, current).length)
      problem = "withdrawn";
    else if (
      changedSinceDraft &&
      !isApproved(letter, basis) &&
      str(f, "rechecked") !== "yes"
    )
      problem = "recheck";
  }
  const approve = str(f, "intent") === "approve" && !problem;
  // If the facts change after this read, the stored basis no longer matches and the
  // letter shows as not approved; no lock is needed for that.
  const saved = await asUser(v.userId, (c) =>
    c.query(
      `update prc.cover_letters set body=$3,
         approved_at = case when $4 then now() end,
         review_basis = case when $4 then $5::text end,
         resume_version = case when $4 then $6::int else resume_version end,
         facts_used = case when $4 then $7::jsonb else facts_used end
       where opportunity_id=$1 and workspace_id=$2 and updated_at::text=$8`,
      [
        id,
        v.workspaceId,
        body,
        approve,
        basis,
        version,
        JSON.stringify(letter.facts_used.filter((x) => current.includes(x))),
        str(f, "revision"),
      ],
    ),
  );
  // Someone (another tab) saved first: theirs is kept, this text is not stored.
  if (!saved.rowCount) problem = "conflict";
  revalidatePath("/", "layout");
  redirect(`/opportunities/${id}${problem ? `?confirm=${problem}` : ""}#apply`);
}
