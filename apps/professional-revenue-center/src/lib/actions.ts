"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  APPLICATION_STAGES,
  CONSULTING_STAGES,
  OPPORTUNITY_CATEGORIES,
  REVENUE_STATUSES,
  csvToRecords,
  OpportunityRecordSchema,
  planImport,
  bodyHash,
} from "@hl-bos/prc-core";
import { headers } from "next/headers";
import { applicationLink, PREPARABLE_STAGES } from "./assisted-application.ts";
import { asUser, asService } from "./db.ts";
import { effectiveVerification, OWNER_VERIFIED } from "./verification.ts";
import {
  acceptInvitation,
  audit,
  clearFailures,
  login,
  logout,
  noteFailure,
  throttled,
  SESSION_DAYS,
} from "./auth.ts";
import {
  clearSessionCookie,
  currentToken,
  requireViewer,
  setSessionCookie,
} from "./session.ts";
import { NOTIFICATION_CATEGORIES } from "./notification-categories.ts";
import { commitPlan, issueCredential, revokeCredential } from "./store.ts";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const opt = (f: FormData, k: string) => str(f, k) || null;
const uuid = (s: string) => /^[0-9a-f-]{36}$/i.test(s);

export async function loginAction(
  _: unknown,
  f: FormData,
): Promise<{ error: string; email: string } | undefined> {
  const email = str(f, "email").toLowerCase(),
    pw = String(f.get("password") ?? "");
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local",
    key = `${email}|${ip}`;
  if (throttled(key))
    return { error: "Too many attempts. Wait 15 minutes and try again.", email };
  const r = await login(email, pw);
  if (r && "locked" in r)
    return { error: "Too many attempts. Wait 15 minutes and try again.", email };
  if (!r) {
    noteFailure(key);
    return { error: "That email and password do not match an account.", email };
  }
  clearFailures(key);
  await setSessionCookie(r.token, SESSION_DAYS);
  redirect("/dashboard");
}
export async function logoutAction() {
  const t = await currentToken();
  if (t) await logout(t);
  await clearSessionCookie();
  redirect("/login");
}
export async function acceptInviteAction(
  token: string,
  _: unknown,
  f: FormData,
): Promise<{ error: string } | undefined> {
  const pw = String(f.get("password") ?? "");
  if (pw !== String(f.get("confirm") ?? ""))
    return { error: "The two passwords do not match." };
  try {
    const r = await acceptInvitation(token, pw);
    if (!r.ok) return { error: r.error };
  } catch {
    return { error: "This link could not be used. Ask for a new one." };
  }
  redirect("/login?set=1");
}

// ---------------------------------------------------------------- opportunities
export async function setStatusAction(f: FormData) {
  const v = await requireViewer(),
    id = str(f, "id"),
    status = str(f, "status");
  if (!uuid(id) || !(APPLICATION_STAGES as readonly string[]).includes(status)) return;
  const confirmed = str(f, "confirmed") === "yes";
  const refused = await asUser(v.userId, async (c) => {
    const current = (
      await c.query("select status from prc.opportunities where id=$1 for update", [id])
    ).rows[0]?.status;
    // Recording a submission always needs the user's own confirmation, by any route.
    if (status === "application_submitted" && current !== status && !confirmed)
      return true;
    await c.query("update prc.opportunities set status=$2 where id=$1", [id, status]);
    return false;
  });
  if (refused) redirect(`/opportunities/${id}?confirm=required#status`);
  revalidatePath("/", "layout");
  redirect(`/opportunities/${id}`);
}
// The user, not the application, confirms submission on the external site.
export async function assistedApplicationAction(f: FormData) {
  const v = await requireViewer(),
    id = str(f, "id"),
    intent = str(f, "intent");
  if (
    !uuid(id) ||
    str(f, "confirmed") !== "yes" ||
    !["prepare", "submitted"].includes(intent)
  )
    return;
  await asUser(v.userId, async (c) => {
    const result = await c.query(
      "select status, application_url, verification_status, coalesce(record->>'verification_status' = 'verified', false) as source_said_verified, dismissed_at, (deadline is not null and deadline < current_date) as past_deadline from prc.opportunities where id=$1 and workspace_id=$2 for update",
      [id, v.workspaceId],
    );
    const o = result.rows[0];
    if (!o || o.dismissed_at) return;
    if (intent === "prepare") {
      const ownerConfirmed = await asService(
        async (s) =>
          (
            await s.query(
              "select 1 from prc.audit_logs where workspace_id=$1 and action=$2 and detail->>'id'=$3 limit 1",
              [v.workspaceId, OWNER_VERIFIED, id],
            )
          ).rows.length > 0,
      );
      if (
        effectiveVerification(
          o.verification_status,
          o.source_said_verified,
          ownerConfirmed,
        ) !== "verified" ||
        o.past_deadline ||
        !applicationLink(o.application_url) ||
        !(PREPARABLE_STAGES as readonly string[]).includes(o.status)
      )
        return;
      await c.query(
        "update prc.opportunities set status='application_preparing' where id=$1 and workspace_id=$2",
        [id, v.workspaceId],
      );
    } else if (o.status === "application_preparing") {
      await c.query(
        "update prc.opportunities set status='application_submitted' where id=$1 and workspace_id=$2",
        [id, v.workspaceId],
      );
    }
  });
  revalidatePath("/", "layout");
}

export async function setVerificationAction(f: FormData) {
  const v = await requireViewer(),
    id = str(f, "id"),
    s = str(f, "verification");
  if (!uuid(id) || !["unverified", "verified", "expired", "fraudulent"].includes(s))
    return;
  // Service transaction so the change and its audit entry commit together.
  await asService(async (c) => {
    const changed = await c.query(
      "update prc.opportunities set verification_status=$2 where id=$1 and workspace_id=$3",
      [id, s, v.workspaceId],
    );
    if (s === "verified" && changed.rowCount)
      await audit(c, v.workspaceId, OWNER_VERIFIED, { id, userId: v.userId });
  });
  revalidatePath("/", "layout");
}
export async function saveOppNotesAction(f: FormData) {
  const v = await requireViewer(),
    id = str(f, "id");
  if (!uuid(id)) return;
  await asUser(v.userId, async (c) => {
    await c.query("update prc.opportunities set notes=$2, next_action=$3 where id=$1", [
      id,
      opt(f, "notes"),
      opt(f, "next_action"),
    ]);
  });
  revalidatePath("/", "layout");
}
export async function dismissAction(f: FormData) {
  const v = await requireViewer(),
    id = str(f, "id"),
    undo = str(f, "undo") === "1";
  if (!uuid(id)) return;
  await asUser(v.userId, async (c) => {
    await c.query(
      `update prc.opportunities set dismissed_at = ${undo ? "null" : "now()"} where id=$1`,
      [id],
    );
  });
  revalidatePath("/", "layout");
}
export async function addCommunicationAction(f: FormData) {
  const v = await requireViewer(),
    oid = opt(f, "opportunity_id"),
    eid = opt(f, "engagement_id"),
    dir = str(f, "direction"),
    summary = str(f, "summary");
  if (
    (!oid && !eid) ||
    (oid && !uuid(oid)) ||
    (eid && !uuid(eid)) ||
    !["inbound", "outbound", "note"].includes(dir) ||
    !summary
  )
    return;
  await asUser(v.userId, async (c) => {
    await c.query(
      "insert into prc.communications (workspace_id,opportunity_id,engagement_id,direction,channel,contact,summary,created_by) values ($1,$2,$3,$4,$5,$6,$7,$8)",
      [
        v.workspaceId,
        oid,
        eid,
        dir,
        str(f, "channel") || "other",
        opt(f, "contact"),
        summary.slice(0, 4000),
        v.userId,
      ],
    );
  });
  revalidatePath("/", "layout");
}
export async function createOpportunityAction(f: FormData) {
  const v = await requireViewer();
  const cat = str(f, "category");
  const raw = {
    external_source_id: `manual:${crypto.randomUUID()}`,
    employer: str(f, "employer"),
    title: str(f, "title"),
    category: cat,
    ...(opt(f, "application_url")
      ? { application_url: str(f, "application_url") }
      : {}),
    ...(opt(f, "source_url") ? { source_url: str(f, "source_url") } : {}),
    ...(opt(f, "location") ? { location: str(f, "location") } : {}),
    work_mode: str(f, "work_mode") || "unknown",
    ...(opt(f, "comp_min") ? { comp_min: Number(str(f, "comp_min")) } : {}),
    ...(opt(f, "comp_max") ? { comp_max: Number(str(f, "comp_max")) } : {}),
    comp_unit: str(f, "comp_unit") || "unknown",
    ...(opt(f, "deadline") ? { deadline: str(f, "deadline") } : {}),
  };
  const p = OpportunityRecordSchema.safeParse(raw);
  if (!p.success || !(OPPORTUNITY_CATEGORIES as readonly string[]).includes(cat))
    redirect(
      "/discover?error=Check%20the%20form:%20employer,%20title,%20category%20and%20links%20must%20be%20valid.",
    );
  const plan = planImport(
    { batch: { source: "manual" }, records: [p.data] },
    {
      workspaceId: v.workspaceId,
      knownFingerprints: await known(v.workspaceId, "fingerprint"),
      knownExternalIds: new Set(),
    },
  );
  if (!plan.ok || plan.plan.counts.accepted === 0)
    redirect(
      "/discover?error=That%20looks%20like%20a%20duplicate%20of%20something%20already%20here.",
    );
  await commitPlan(v.workspaceId, "manual", null, null, plan.plan, "Manual entry");
  revalidatePath("/", "layout");
  redirect("/discover?added=1");
}
async function known(ws: string, col: "fingerprint" | "external_source_id") {
  return asService(
    async (c) =>
      new Set<string>(
        (
          await c.query(`select ${col} from prc.opportunities where workspace_id=$1`, [
            ws,
          ])
        ).rows.map((r) => r[col] as string),
      ),
  );
}

// ---------------------------------------------------------------- import (JSON / CSV)
export interface ImportState {
  error?: string;
  counts?: { accepted: number; duplicate: number; rejected: number };
  report?: { index: number; status: string; detail: string }[];
  committed?: boolean;
}
export async function importAction(_: unknown, f: FormData): Promise<ImportState> {
  const v = await requireViewer();
  const text = String(f.get("data") ?? ""),
    format = str(f, "format"),
    commit = str(f, "intent") === "commit";
  if (!text.trim()) return { error: "Paste some data first." };
  if (text.length > 2_000_000)
    return { error: "That is too large. Split it into smaller imports." };
  let records: unknown[];
  try {
    if (format === "csv") records = csvToRecords(text);
    else {
      const j = JSON.parse(text) as unknown;
      records = Array.isArray(j) ? j : ((j as { records?: unknown[] }).records ?? [j]);
    }
  } catch {
    return { error: "That is not valid " + (format === "csv" ? "CSV." : "JSON.") };
  }
  if (!records.length) return { error: "No rows found." };
  const body = {
    batch: { source: `manual-${format}`, label: str(f, "label") || "Manual import" },
    records,
  };
  const r = planImport(body, {
    workspaceId: v.workspaceId,
    knownFingerprints: await known(v.workspaceId, "fingerprint"),
    knownExternalIds: await known(v.workspaceId, "external_source_id"),
  });
  if (!r.ok) return { error: r.errors.slice(0, 3).join("; ") };
  const report = r.plan.preview
    .filter((p) => p.status !== "accepted")
    .map((p) => ({
      index: p.index + 1,
      status: p.status,
      detail: p.status === "rejected" ? p.errors.join("; ") : `duplicate (${p.reason})`,
    }));
  if (!commit) return { counts: r.plan.counts, report };
  try {
    await commitPlan(
      v.workspaceId,
      body.batch.source,
      `manual:${bodyHash(body)}`,
      bodyHash(body),
      r.plan,
      body.batch.label,
    );
  } catch (e) {
    console.error("import commit failed", e instanceof Error ? e.message : e);
    return {
      error:
        "Nothing was saved. If you already imported this exact data, it is already here.",
    };
  }
  revalidatePath("/", "layout");
  return { counts: r.plan.counts, report, committed: true };
}

// ---------------------------------------------------------------- consulting
export async function createEngagementAction(f: FormData) {
  const v = await requireViewer(),
    network = str(f, "network"),
    topic = str(f, "topic");
  if (!network || !topic) return;
  const rate = (k: string) => (opt(f, k) ? Math.round(Number(str(f, k)) * 100) : null);
  const r = await asUser(
    v.userId,
    async (c) =>
      (
        await c.query(
          "insert into prc.consulting_engagements (workspace_id,network,recruiter,topic,client_description,proposed_rate_cents,accepted_rate_cents,compliance_notes,notes) values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning id",
          [
            v.workspaceId,
            network,
            opt(f, "recruiter"),
            topic,
            opt(f, "client_description"),
            rate("proposed_rate"),
            rate("accepted_rate"),
            opt(f, "compliance_notes"),
            opt(f, "notes"),
          ],
        )
      ).rows[0].id as string,
  );
  revalidatePath("/", "layout");
  redirect(`/consulting/${r}`);
}
export async function setEngagementStageAction(f: FormData) {
  const v = await requireViewer(),
    id = str(f, "id"),
    stage = str(f, "stage");
  if (!uuid(id) || !(CONSULTING_STAGES as readonly string[]).includes(stage)) return;
  await asUser(v.userId, async (c) => {
    await c.query("update prc.consulting_engagements set stage=$2 where id=$1", [
      id,
      stage,
    ]);
  });
  revalidatePath("/", "layout");
}
export async function saveEngagementAction(f: FormData) {
  const v = await requireViewer(),
    id = str(f, "id");
  if (!uuid(id)) return;
  const cents = (k: string) => (opt(f, k) ? Math.round(Number(str(f, k)) * 100) : null);
  const int = (k: string) => (opt(f, k) ? Math.round(Number(str(f, k))) : null);
  await asUser(v.userId, async (c) => {
    await c.query(
      "update prc.consulting_engagements set recruiter=$2, proposed_rate_cents=$3, accepted_rate_cents=$4, actual_billable_minutes=$5, notes=$6 where id=$1",
      [
        id,
        opt(f, "recruiter"),
        cents("proposed_rate"),
        cents("accepted_rate"),
        int("actual_minutes"),
        opt(f, "notes"),
      ],
    );
  });
  revalidatePath("/", "layout");
}

// ---------------------------------------------------------------- revenue
export async function addRevenueAction(f: FormData) {
  const v = await requireViewer(),
    status = str(f, "status"),
    amount = Number(str(f, "amount"));
  if (
    !(REVENUE_STATUSES as readonly string[]).includes(status) ||
    !Number.isFinite(amount) ||
    amount < 0 ||
    !str(f, "stream") ||
    !/^\d{4}-\d{2}-\d{2}$/.test(str(f, "date"))
  )
    return;
  await asUser(v.userId, async (c) => {
    await c.query(
      "insert into prc.revenue_records (workspace_id,stream,platform,client,status,amount_cents,hours,occurred_on,note) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)",
      [
        v.workspaceId,
        str(f, "stream"),
        opt(f, "platform"),
        opt(f, "client"),
        status,
        Math.round(amount * 100),
        opt(f, "hours") ? Number(str(f, "hours")) : null,
        str(f, "date"),
        opt(f, "note"),
      ],
    );
  });
  revalidatePath("/", "layout");
}
export async function setRevenueStatusAction(f: FormData) {
  const v = await requireViewer(),
    id = str(f, "id"),
    status = str(f, "status");
  if (!uuid(id) || !(REVENUE_STATUSES as readonly string[]).includes(status)) return;
  await asUser(v.userId, async (c) => {
    await c.query("update prc.revenue_records set status=$2 where id=$1", [id, status]);
  });
  revalidatePath("/", "layout");
}
export async function deleteRevenueAction(f: FormData) {
  const v = await requireViewer(),
    id = str(f, "id");
  if (!uuid(id)) return;
  await asUser(v.userId, async (c) => {
    await c.query("delete from prc.revenue_records where id=$1", [id]);
  });
  revalidatePath("/", "layout");
}

// ---------------------------------------------------------------- directory, profile, notifications, credentials
export async function savePlatformAction(f: FormData) {
  const v = await requireViewer(),
    id = str(f, "id");
  if (!uuid(id)) return;
  await asUser(v.userId, async (c) => {
    await c.query(
      "update prc.platforms set registration_status=$2, legitimacy=$3, notes=$4, website=$5, last_reviewed_on=current_date where id=$1",
      [
        id,
        str(f, "registration_status"),
        str(f, "legitimacy"),
        opt(f, "notes"),
        opt(f, "website"),
      ],
    );
  });
  revalidatePath("/", "layout");
}
export async function saveProfileAction(f: FormData) {
  const v = await requireViewer();
  const target = opt(f, "target") ? Math.round(Number(str(f, "target")) * 100) : null;
  await asUser(v.userId, async (c) => {
    await c.query(
      "insert into prc.profiles (workspace_id,headline,summary,revenue_target_cents) values ($1,$2,$3,$4) on conflict (workspace_id) do update set headline=excluded.headline, summary=excluded.summary, revenue_target_cents=excluded.revenue_target_cents",
      [v.workspaceId, opt(f, "headline"), opt(f, "summary"), target],
    );
  });
  revalidatePath("/", "layout");
}
export async function savePrefsAction(f: FormData) {
  const v = await requireViewer();
  await asUser(v.userId, async (c) => {
    for (const cat of NOTIFICATION_CATEGORIES)
      await c.query(
        "insert into prc.notification_preferences (workspace_id,user_id,category,in_app,email) values ($1,$2,$3,$4,$5) on conflict (workspace_id,user_id,category) do update set in_app=excluded.in_app, email=excluded.email",
        [
          v.workspaceId,
          v.userId,
          cat,
          f.get(`in_${cat}`) === "on",
          f.get(`em_${cat}`) === "on",
        ],
      );
  });
  revalidatePath("/", "layout");
}
export async function markReadAction() {
  const v = await requireViewer();
  await asUser(v.userId, async (c) => {
    await c.query("update prc.notifications set read_at = now() where read_at is null");
  });
  revalidatePath("/", "layout");
}
export interface CredState {
  token?: string;
  expiresAt?: string;
  error?: string;
}
export async function issueCredentialAction(
  _: unknown,
  f: FormData,
): Promise<CredState> {
  const v = await requireViewer();
  if (!["owner", "admin"].includes(v.role))
    return { error: "Only an owner can issue credentials." };
  const days = Math.min(365, Math.max(1, Number(str(f, "days")) || 90));
  const scopes = [
    "discovery:import",
    ...(f.get("read") === "on" ? ["discovery:read_batches"] : []),
  ];
  const c = await issueCredential(
    v.workspaceId,
    str(f, "label") || "Discovery",
    days,
    scopes,
  );
  revalidatePath("/settings");
  return { token: c.token, expiresAt: c.expiresAt.toISOString() };
}
export async function revokeCredentialAction(f: FormData) {
  const v = await requireViewer();
  if (!["owner", "admin"].includes(v.role) || !uuid(str(f, "id"))) return;
  await revokeCredential(v.workspaceId, str(f, "id"));
  revalidatePath("/settings");
}
export async function rotateCredentialAction(
  _: unknown,
  f: FormData,
): Promise<CredState> {
  const v = await requireViewer();
  if (!["owner", "admin"].includes(v.role) || !uuid(str(f, "id")))
    return { error: "Not allowed." };
  const label = str(f, "label") || "Discovery";
  const c = await issueCredential(v.workspaceId, `${label} (rotated)`, 90, [
    "discovery:import",
  ]);
  // The old credential is NOT revoked here: update the automation first, verify an import, then revoke the old one.
  revalidatePath("/settings");
  return { token: c.token, expiresAt: c.expiresAt.toISOString() };
}
