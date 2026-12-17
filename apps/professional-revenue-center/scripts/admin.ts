/**
 * PRC operator tool (the engineer's, not the CEO's). Needs PRC_DATABASE_URL.
 *   tsx scripts/admin.ts create-workspace <slug> <keith|michelle|generic> "<Name>"
 *   tsx scripts/admin.ts invite <slug> <email> "<Display Name>"   -> prints a one-time link
 *   tsx scripts/admin.ts reset <email>                             -> prints a one-time reset link
 *   tsx scripts/admin.ts credential <slug> <label> <days> [read]  -> prints a credential ONCE (dev/test; negative days = already expired)
 *   tsx scripts/admin.ts audit-count <slug> <action>              -> count audit events
 *   tsx scripts/admin.ts audit-count-global <action>              -> count events with no workspace (e.g. login.locked)
 *   tsx scripts/admin.ts seed <slug>                               -> labelled starting leads + platform directory
 */
import {
  SEED_LEADS,
  PLATFORM_DIRECTORY,
  fingerprint,
  hashToken,
} from "@hl-bos/prc-core";
import { asService, getPool } from "../src/lib/db.ts";
import { createInvitation, newToken } from "../src/lib/auth.ts";

const [cmd, ...a] = process.argv.slice(2);
const base = process.env["PRC_PUBLIC_URL"] ?? "http://127.0.0.1:4700";

async function seed(slug: string) {
  await asService(async (c) => {
    const w = (
      await c.query("select id,profile_kind from prc.workspaces where slug=$1", [slug])
    ).rows[0];
    if (!w) throw new Error("no such workspace");
    if (w.profile_kind === "generic")
      throw new Error("seed is only for keith or michelle workspaces");
    const leads = SEED_LEADS.filter((x) => x.user === w.profile_kind);
    for (const [i, l] of leads.entries()) {
      const fp = fingerprint({
        employer: l.platform,
        title: l.title,
        work_mode: "unknown",
      });
      const consulting = l.pipeline === "consulting";
      const status = consulting ? "under_review" : (l.stage as string);
      const closed = l.doNotRecommendAgain === true;
      const prefix = closed
        ? "HISTORICAL — closed; do not recommend again. "
        : "HISTORICAL / USER-REPORTED LEAD — requires current verification before it is treated as available. ";
      const o = await c.query(
        `insert into prc.opportunities (workspace_id,external_source_id,fingerprint,employer,title,category,status,verification_status,comp_min,comp_max,comp_unit,notes,next_action,dismissed_at,record,priority)
         values ($1,$2,$3,$4,$5,$6,$7,'unverified',$8,$8,$9,$10,$11,$12,$13,$14) on conflict do nothing returning id`,
        [
          w.id,
          `seed:${w.profile_kind}:${i}`,
          fp,
          l.platform,
          l.title,
          l.category,
          status,
          l.compAmount ?? null,
          l.compUnit ?? "unknown",
          prefix + l.notes,
          closed
            ? null
            : l.consulting
              ? "Complete the screening questionnaire (see compliance notes first)"
              : "Verify this is still open before acting",
          closed ? new Date() : null,
          JSON.stringify({ seed: true }),
          l.consulting ? "high" : null,
        ],
      );
      const oid = o.rows[0]?.id as string | undefined;
      if (!oid) continue;
      for (const t of l.timeline ?? [])
        await c.query(
          "insert into prc.communications (workspace_id,opportunity_id,direction,channel,summary) values ($1,$2,'note','other',$3)",
          [w.id, oid, `Timeline (user-reported): ${t}`],
        );
      if (l.consulting) {
        const k = l.consulting;
        await c.query(
          "insert into prc.consulting_engagements (workspace_id,opportunity_id,network,recruiter,topic,client_description,stage,accepted_rate_cents,proposed_rate_cents,est_minutes_min,est_minutes_max,compliance_notes,notes,user_reported_on) values ($1,$2,$3,$4,$5,$6,$7,$8,$8,$9,$10,$11,$12,$13)",
          [
            w.id,
            oid,
            k.network,
            k.recruiter,
            l.title,
            k.clientDescription,
            l.stage,
            k.acceptedRateCents,
            k.estMinutesMin,
            k.estMinutesMax,
            k.complianceNotes,
            `Confirmed discussion topics:\n- ${k.topics.join("\n- ")}\n\nNot booked. No revenue earned.`,
            k.reportedOn,
          ],
        );
      }
      if (l.potentialRevenueCents)
        await c.query(
          "insert into prc.revenue_records (workspace_id,opportunity_id,stream,platform,status,amount_cents,occurred_on,note) values ($1,$2,'Expert consultation',$3,'projected',$4,'2026-12-16',$5)",
          [
            w.id,
            oid,
            l.platform,
            l.potentialRevenueCents.min,
            `POTENTIAL ONLY: range $${l.potentialRevenueCents.min / 100}-$${l.potentialRevenueCents.max / 100}; not booked, not earned. Lower bound recorded.`,
          ],
        );
    }
    for (const p of PLATFORM_DIRECTORY.filter((x) => x.users.includes(w.profile_kind)))
      await c.query(
        "insert into prc.platforms (workspace_id,name,category) values ($1,$2,$3) on conflict do nothing",
        [w.id, p.name, p.category],
      );
    await c.query(
      "insert into prc.profiles (workspace_id) values ($1) on conflict do nothing",
      [w.id],
    );
  });
}

async function main() {
  if (cmd === "create-workspace") {
    const [slug, kind, name] = a;
    await asService(async (c) => {
      await c.query(
        "insert into prc.workspaces (slug,profile_kind,name) values ($1,$2,$3)",
        [slug, kind, name],
      );
    });
    console.log(`workspace ${slug} created`);
  } else if (cmd === "invite") {
    const [slug, email, name] = a;
    const ws = (
      await getPool().query("select id from prc.workspaces where slug=$1", [slug])
    ).rows[0]?.id as string | undefined;
    if (!ws) throw new Error("no such workspace");
    console.log(
      `${base}/invite/${await createInvitation({ kind: "invite", email: email!, displayName: name!, workspaceId: ws })}`,
    );
  } else if (cmd === "reset") {
    console.log(
      `${base}/reset/${await createInvitation({ kind: "reset", email: a[0]!, hours: 2 })}`,
    );
  } else if (cmd === "credential") {
    const [slug, label, days, read] = a;
    const ws = (
      await getPool().query("select id from prc.workspaces where slug=$1", [slug])
    ).rows[0]?.id as string | undefined;
    if (!ws) throw new Error("no such workspace");
    const token = `prc_live_${newToken()}`;
    await asService(async (c) => {
      await c.query(
        "insert into prc.discovery_credentials (workspace_id,label,token_hash,scopes,expires_at) values ($1,$2,$3,$4, now() + make_interval(days => $5))",
        [
          ws,
          label,
          hashToken(token),
          read ? ["discovery:import", "discovery:read_batches"] : ["discovery:import"],
          Number(days),
        ],
      );
    });
    console.log(token);
  } else if (cmd === "audit-count") {
    const [slug, action] = a;
    const r = await getPool().query(
      "select count(*)::int n from prc.audit_logs l join prc.workspaces w on w.id = l.workspace_id where w.slug=$1 and l.action=$2",
      [slug, action],
    );
    console.log(r.rows[0].n);
  } else if (cmd === "audit-count-global") {
    const r = await getPool().query(
      "select count(*)::int n from prc.audit_logs where action=$1",
      [a[0]],
    );
    console.log(r.rows[0].n);
  } else if (cmd === "seed") {
    await seed(a[0]!);
    console.log(`seeded ${a[0]}`);
  } else
    console.log("usage: create-workspace | invite | reset | seed (see file header)");
  await getPool().end();
}
main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
