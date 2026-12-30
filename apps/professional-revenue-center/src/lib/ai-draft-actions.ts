"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { asService, asUser } from "./db.ts";
import { audit } from "./auth.ts";
import { loadConfig } from "./config.ts";
import { requireViewer } from "./session.ts";
import { resumeData } from "./resume-store.ts";
import { storeDraft } from "./save-draft.ts";
import { rankFacts } from "./cover-letter.ts";
import { draftProvider, redact, unsupported, withinBudget } from "./ai-draft.ts";

export async function aiDraftAction(f: FormData) {
  const v = await requireViewer(),
    id = String(f.get("id") ?? "");
  const provider = draftProvider();
  if (!provider || !/^[0-9a-f-]{36}$/i.test(id)) return;
  const back = (result: string): never =>
    redirect(`/opportunities/${id}?confirm=${result}#apply`);
  if (f.get("consent") !== "yes") back("ai-consent");

  const data = await resumeData(v, id);
  const o = await asUser(
    v.userId,
    async (c) =>
      (
        await c.query<{ employer: string; title: string; description: string | null }>(
          "select employer, title, description from prc.opportunities where id=$1 and workspace_id=$2",
          [id, v.workspaceId],
        )
      ).rows[0],
  );
  if (!data?.facts.length || !o) return;
  const seen = {
    basis: String(f.get("basis") ?? ""),
    revision: String(f.get("revision") ?? ""),
    replace: f.get("replace") === "yes",
  };
  // Refuse before drafting anything if the page is out of date.
  if (seen.basis !== data.basis) back("draft-stale");
  // The listing's description only chooses the facts; it is never sent.
  const chosen = rankFacts(
    data.facts.map((x) => x.fact),
    o.title,
    o.description ?? "",
    5,
  ).map((r) => r.fact);
  const input = {
    employer: o.employer.slice(0, 120),
    title: o.title.slice(0, 120),
    facts: chosen.map((text, i) => ({ ref: `F${i + 1}`, text: redact(text, v.name) })),
  };

  // Reserve the cost before calling, one request at a time per workspace.
  const cents = provider.estimateCents(input);
  const reserved = await asService(async (c) => {
    await c.query("select pg_advisory_xact_lock(hashtext($1))", [v.workspaceId]);
    const spent = Number(
      (
        await c.query<{ n: string }>(
          "select coalesce(sum((detail->>'cents')::numeric),0) n from prc.audit_logs where workspace_id=$1 and action='letter.ai_draft' and created_at >= date_trunc('month', now())",
          [v.workspaceId],
        )
      ).rows[0]!.n,
    );
    if (!withinBudget(cents, spent, loadConfig().aiBudgetCents)) return false;
    await audit(c, v.workspaceId, "letter.ai_draft", {
      provider: provider.id,
      cents,
      userId: v.userId,
    });
    return true;
  });
  if (!reserved) back("ai-budget");

  let paragraphs;
  try {
    paragraphs = await provider.draft(input);
  } catch {
    return back("ai-failed");
  }
  if (!paragraphs.length || unsupported(paragraphs, input).length) back("ai-rejected");

  const body = [
    `Dear ${input.employer} hiring team,`,
    ...paragraphs.map((p) => p.text),
    `Sincerely,\n${v.name}`,
  ]
    .join("\n\n")
    .slice(0, 6000);
  const used = chosen.filter((_, i) =>
    paragraphs.some((p) => p.factRefs.includes(`F${i + 1}`)),
  );
  const outcome = await asUser(v.userId, (c) =>
    storeDraft(
      c,
      {
        workspaceId: v.workspaceId,
        opportunityId: id,
        body,
        factsUsed: used,
        resumeVersion: data.resume?.filename ? data.resume.version : null,
      },
      seen,
    ),
  );
  revalidatePath("/", "layout");
  redirect(
    `/opportunities/${id}${outcome === "saved" ? "" : `?confirm=draft-${outcome}`}#apply`,
  );
}
