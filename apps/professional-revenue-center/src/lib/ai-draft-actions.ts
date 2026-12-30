"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { asService, asUser } from "./db.ts";
import { audit } from "./auth.ts";
import { loadConfig } from "./config.ts";
import { requireViewer } from "./session.ts";
import { resumeData } from "./resume-store.ts";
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
  const replace = f.get("replace") === "yes";
  await asUser(v.userId, (c) =>
    c.query(
      `insert into prc.cover_letters (opportunity_id,workspace_id,body,facts_used,resume_version) values ($1,$2,$3,$4,$5)
       on conflict (opportunity_id) do ${replace ? "update set body=excluded.body, facts_used=excluded.facts_used, resume_version=excluded.resume_version, approved_at=null, review_basis=null" : "nothing"}`,
      [
        id,
        v.workspaceId,
        body,
        JSON.stringify(used),
        data.resume?.filename ? data.resume.version : null,
      ],
    ),
  );
  revalidatePath("/", "layout");
  redirect(`/opportunities/${id}#apply`);
}
