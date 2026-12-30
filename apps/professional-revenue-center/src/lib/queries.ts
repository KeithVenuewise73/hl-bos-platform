import { asService, asUser } from "./db.ts";
import { effectiveVerification, OWNER_VERIFIED } from "./verification.ts";
import { summarize, STAGE_GROUPS, type RevenueRecord } from "@hl-bos/prc-core";
import type { Viewer } from "./auth-types.ts";

export interface Opp {
  id: string;
  employer: string;
  title: string;
  category: string;
  status: string;
  priority: string | null;
  fit_score: number | null;
  score_detail: {
    band: string;
    disqualifiers: string[];
    unknowns: string[];
    confidence: number;
    components: {
      component: string;
      weight: number;
      score: number | null;
      reason: string;
    }[];
  } | null;
  /** Effective value: see `verification.ts`. */
  verification_status: string;
  source_said_verified: boolean;
  comp_min: string | null;
  comp_max: string | null;
  comp_unit: string;
  work_mode: string;
  location: string | null;
  deadline: Date | null;
  application_url: string | null;
  source_url: string | null;
  next_action: string | null;
  created_at: Date;
  description?: string | null;
  notes?: string | null;
  dismissed_at?: Date | null;
  employment_type?: string;
  posted_at?: Date | null;
}
const COLS =
  "id,employer,title,category,status,priority,fit_score,score_detail,verification_status,comp_min,comp_max,comp_unit,work_mode,location,deadline,application_url,source_url,next_action,created_at,coalesce(record->>'verification_status' = 'verified', false) as source_said_verified";
export const numOrNull = (v: string | null) => (v === null ? null : Number(v));

/** Replace each stored verification with what it is actually worth. */
async function withOwnerVerification<T extends Opp>(
  v: Viewer,
  rows: T[],
): Promise<T[]> {
  if (!rows.some((o) => o.source_said_verified)) return rows;
  const confirmed = await asService(
    async (c) =>
      new Set<string>(
        (
          await c.query(
            "select detail->>'id' as id from prc.audit_logs where workspace_id=$1 and action=$2",
            [v.workspaceId, OWNER_VERIFIED],
          )
        ).rows.map((r) => r.id as string),
      ),
  );
  return rows.map((o) => ({
    ...o,
    verification_status: effectiveVerification(
      o.verification_status,
      o.source_said_verified,
      confirmed.has(o.id),
    ),
  }));
}

export async function listOpportunities(
  v: Viewer,
  f: {
    statuses?: readonly string[];
    category?: readonly string[];
    q?: string;
    dismissed?: boolean;
  } = {},
): Promise<Opp[]> {
  return asUser(v.userId, async (c) => {
    const w = [
        "workspace_id = $1",
        f.dismissed ? "dismissed_at is not null" : "dismissed_at is null",
      ],
      p: unknown[] = [v.workspaceId];
    if (f.statuses) {
      p.push(f.statuses);
      w.push(`status = any($${p.length})`);
    }
    if (f.category) {
      p.push(f.category);
      w.push(`category = any($${p.length})`);
    }
    if (f.q) {
      p.push(`%${f.q}%`);
      w.push(`(employer ilike $${p.length} or title ilike $${p.length})`);
    }
    const r = await c.query<Opp>(
      `select ${COLS} from prc.opportunities where ${w.join(" and ")} order by (priority in ('urgent','high')) desc nulls last, fit_score desc nulls last, created_at desc limit 300`,
      p,
    );
    return withOwnerVerification(v, r.rows);
  });
}
export async function descriptions(v: Viewer, ids: readonly string[]) {
  return asUser(
    v.userId,
    async (c) =>
      new Map(
        (
          await c.query<{ id: string; description: string | null }>(
            "select id, description from prc.opportunities where workspace_id=$1 and id = any($2)",
            [v.workspaceId, ids],
          )
        ).rows.map((r) => [r.id, r.description]),
      ),
  );
}
export async function getOpportunity(v: Viewer, id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  return asUser(v.userId, async (c) => {
    const o = await c.query<Opp>(
      `select ${COLS},description,notes,dismissed_at,employment_type,posted_at from prc.opportunities where id=$1`,
      [id],
    );
    if (!o.rows[0]) return null;
    const comms = await c.query(
      "select id,direction,channel,contact,summary,occurred_at from prc.communications where opportunity_id=$1 order by occurred_at desc",
      [id],
    );
    const hist = await c.query(
      "select from_status,to_status,note,created_at from prc.opportunity_status_history where opportunity_id=$1 order by created_at desc",
      [id],
    );
    const [opp] = await withOwnerVerification(v, o.rows);
    return { opp: opp!, comms: comms.rows, hist: hist.rows };
  });
}

export interface RevRow {
  id: string;
  stream: string;
  platform: string | null;
  client: string | null;
  status: RevenueRecord["status"];
  amount_cents: string;
  hours: string | null;
  occurred_on: string;
  note: string | null;
}
export async function listRevenue(v: Viewer) {
  return asUser(
    v.userId,
    async (c) =>
      (
        await c.query<RevRow>(
          "select id,stream,platform,client,status,amount_cents,hours,to_char(occurred_on,'YYYY-MM-DD') as occurred_on,note from prc.revenue_records order by occurred_on desc, created_at desc",
        )
      ).rows,
  );
}
export const toRecords = (rows: RevRow[]): RevenueRecord[] =>
  rows.map((r) => ({
    id: r.id,
    stream: r.stream,
    ...(r.platform ? { platform: r.platform } : {}),
    ...(r.client ? { client: r.client } : {}),
    status: r.status,
    amountCents: Number(r.amount_cents),
    ...(r.hours ? { hours: Number(r.hours) } : {}),
    date: r.occurred_on,
  }));

export async function dashboard(v: Viewer) {
  return asUser(v.userId, async (c) => {
    const opps = await withOwnerVerification(
      v,
      (
        await c.query<Opp & { is_seed: boolean }>(
          `select ${COLS}, coalesce((record->>'seed')::boolean, false) as is_seed from prc.opportunities where dismissed_at is null`,
        )
      ).rows,
    );
    const eng = (
      await c.query(
        "select id,network,topic,stage,accepted_rate_cents,proposed_rate_cents,recruiter,updated_at from prc.consulting_engagements where stage not in ('closed','not_selected') order by updated_at desc",
      )
    ).rows;
    const comms = (
      await c.query(
        "select c.id,c.summary,c.contact,c.occurred_at,c.opportunity_id,o.employer from prc.communications c left join prc.opportunities o on o.id=c.opportunity_id where c.direction='inbound' and c.occurred_at > now() - interval '14 days' order by c.occurred_at desc limit 10",
      )
    ).rows;
    const rev = await c.query<RevRow>(
      "select id,stream,platform,client,status,amount_cents,hours,to_char(occurred_on,'YYYY-MM-DD') as occurred_on,note from prc.revenue_records",
    );
    const unread = (
      await c.query(
        "select count(*)::int n from prc.notifications where read_at is null",
      )
    ).rows[0].n as number;
    const now = Date.now(),
      day = 86400000,
      open = (o: Opp) => !(STAGE_GROUPS.closed as readonly string[]).includes(o.status);
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const revenue = summarize(toRecords(rev.rows));
    const year = String(new Date().getFullYear()),
      month = new Date().toISOString().slice(0, 7);
    const received = toRecords(rev.rows).filter((r) => r.status === "received");
    return {
      opps,
      engagements: eng,
      comms,
      unread,
      revenue,
      monthReceivedCents: received
        .filter((r) => r.date.startsWith(month))
        .reduce((a, r) => a + r.amountCents, 0),
      ytdReceivedCents: received
        .filter((r) => r.date.startsWith(year))
        .reduce((a, r) => a + r.amountCents, 0),
      m: {
        // Historical starting leads are not 'discovered today', even though they were loaded today.
        newToday: opps.filter((o) => !o.is_seed && o.created_at >= startOfDay).length,
        newWeek: opps.filter(
          (o) => !o.is_seed && now - o.created_at.getTime() < 7 * day,
        ).length,
        qualified: opps.filter(
          (o) =>
            (o.fit_score ?? 0) >= 70 &&
            open(o) &&
            o.score_detail?.band !== "disqualified",
        ).length,
        needsVerification: opps.filter(
          (o) => o.verification_status === "unverified" && open(o),
        ).length,
        highPriority: opps.filter(
          (o) => (o.priority === "high" || o.priority === "urgent") && open(o),
        ),
        deadlines: opps
          .filter(
            (o) =>
              o.deadline &&
              o.deadline.getTime() > now &&
              o.deadline.getTime() < now + 14 * day &&
              open(o),
          )
          .sort((a, b) => a.deadline!.getTime() - b.deadline!.getTime()),
        interviews: opps.filter((o) =>
          (STAGE_GROUPS.interview as readonly string[]).includes(o.status),
        ),
        submitted: opps.filter((o) => o.status === "application_submitted").length,
        awaiting: opps.filter((o) =>
          ["application_submitted", "awaiting_response"].includes(o.status),
        ).length,
        offers: opps.filter((o) => ["offer_received", "negotiating"].includes(o.status))
          .length,
        active: opps.filter((o) => o.status === "active").length,
      },
    };
  });
}
export async function listEngagements(v: Viewer) {
  return asUser(
    v.userId,
    async (c) =>
      (
        await c.query(
          "select * from prc.consulting_engagements order by updated_at desc",
        )
      ).rows,
  );
}
export async function getEngagement(v: Viewer, id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  return asUser(v.userId, async (c) => {
    const e = (
      await c.query("select * from prc.consulting_engagements where id=$1", [id])
    ).rows[0];
    if (!e) return null;
    const comms = (
      await c.query(
        "select id,direction,channel,contact,summary,occurred_at from prc.communications where engagement_id=$1 order by occurred_at desc",
        [id],
      )
    ).rows;
    const hist = (
      await c.query(
        "select from_stage,to_stage,created_at from prc.consulting_stage_history where engagement_id=$1 order by created_at desc",
        [id],
      )
    ).rows;
    return { e, comms, hist };
  });
}
export async function listPlatforms(v: Viewer) {
  return asUser(
    v.userId,
    async (c) =>
      (
        await c.query(
          "select p.*, (select count(*)::int from prc.opportunities o where o.workspace_id=p.workspace_id and lower(o.employer)=lower(p.name) and o.dismissed_at is null) as opp_count from prc.platforms p order by category, name",
        )
      ).rows,
  );
}
export async function getProfile(v: Viewer) {
  return asUser(
    v.userId,
    async (c) =>
      (
        await c.query("select * from prc.profiles where workspace_id=$1", [
          v.workspaceId,
        ])
      ).rows[0] ?? null,
  );
}
export async function listNotifications(v: Viewer) {
  return asUser(
    v.userId,
    async (c) =>
      (
        await c.query(
          "select id,category,title,link,read_at,created_at from prc.notifications order by created_at desc limit 100",
        )
      ).rows,
  );
}
export async function getPrefs(v: Viewer) {
  return asUser(
    v.userId,
    async (c) =>
      (
        await c.query(
          "select category,in_app,email from prc.notification_preferences where user_id=$1",
          [v.userId],
        )
      ).rows as { category: string; in_app: boolean; email: boolean }[],
  );
}
export async function listCredentials(v: Viewer) {
  return asService(
    async (c) =>
      (
        await c.query(
          "select id,label,scopes,expires_at,revoked_at,last_used_at,created_at from prc.discovery_credentials where workspace_id=$1 order by created_at desc",
          [v.workspaceId],
        )
      ).rows,
  );
}
export async function listBatches(v: Viewer) {
  return asUser(
    v.userId,
    async (c) =>
      (
        await c.query(
          "select id,source,label,accepted,duplicates,rejected,errors,created_at from prc.discovery_batches order by created_at desc limit 20",
        )
      ).rows,
  );
}
