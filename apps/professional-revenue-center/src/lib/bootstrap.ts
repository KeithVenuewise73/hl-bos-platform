/**
 * First-account setup for hosts with no shell. The owner sets PRC_BOOTSTRAP_* in the host's
 * secret settings and opens /invite/<that token>. It creates an ordinary invitation (one use,
 * 72 hours, only the hash stored); nothing happens without the exact token, once the account
 * exists, or for a workspace that already has a member.
 */
import { timingSafeEqual } from "node:crypto";
import { audit, sha256 } from "./auth.ts";
import { loadConfig } from "./config.ts";
import { asService } from "./db.ts";

const same = (a: string, b: string) =>
  timingSafeEqual(Buffer.from(sha256(a)), Buffer.from(sha256(b)));

export async function ensureBootstrapInvitation(token: string): Promise<void> {
  const b = loadConfig().bootstrap;
  if (!b || !same(token, b.token)) return;
  await asService(async (c) => {
    const user = await c.query("select 1 from prc.app_users where lower(email)=$1", [
      b.email,
    ]);
    if (user.rows[0]) return;
    await c.query(
      "insert into prc.workspaces (slug,profile_kind,name) values ($1,$1,$2) on conflict (slug) do nothing",
      [b.profile, b.name],
    );
    const ws = await c.query<{ id: string; members: number }>(
      "select w.id, (select count(*)::int from prc.workspace_members m where m.workspace_id=w.id) members from prc.workspaces w where w.slug=$1",
      [b.profile],
    );
    const w = ws.rows[0];
    if (!w || w.members > 0) return;
    const made = await c.query(
      "insert into prc.invitations (kind,email,display_name,workspace_id,role,token_hash,expires_at) values ('invite',$1,$2,$3,'owner',$4, now() + interval '72 hours') on conflict (token_hash) do nothing returning id",
      [b.email, b.name, w.id, sha256(token)],
    );
    if (made.rows[0])
      await audit(c, w.id, "invite.created", {
        email_hash: sha256(b.email).slice(0, 12),
        via: "bootstrap",
      });
  });
}
