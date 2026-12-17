import {
  randomBytes,
  scrypt as scryptCb,
  timingSafeEqual,
  createHash,
} from "node:crypto";
import { promisify } from "node:util";
import type { PoolClient } from "pg";
import { asService } from "./db.ts";

const scrypt = promisify(scryptCb) as (
  p: string,
  s: Buffer,
  n: number,
) => Promise<Buffer>;
export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
export const newToken = () => randomBytes(32).toString("base64url");

export const MIN_PASSWORD = 12;
export async function hashPassword(pw: string): Promise<string> {
  const salt = randomBytes(16);
  return `scrypt$${salt.toString("base64")}$${(await scrypt(pw, salt, 64)).toString("base64")}`;
}
export async function verifyPassword(
  pw: string,
  stored: string | null,
): Promise<boolean> {
  const [alg, s, h] = (stored ?? "").split("$");
  if (alg !== "scrypt" || !s || !h) {
    await scrypt(pw, randomBytes(16), 64);
    return false;
  } // constant-ish work for unknown users
  const want = Buffer.from(h, "base64"),
    got = await scrypt(pw, Buffer.from(s, "base64"), 64);
  return want.length === got.length && timingSafeEqual(want, got);
}
export const passwordProblem = (pw: string): string | null =>
  pw.length < MIN_PASSWORD ? `Use at least ${MIN_PASSWORD} characters.` : null;

// Login throttle: 5 failures per email+ip per 15 minutes. In-memory (single instance); documented limit.
const fails = new Map<string, { n: number; first: number }>();
export function throttled(key: string, now = Date.now()): boolean {
  const f = fails.get(key);
  if (!f || now - f.first > 15 * 60_000) return false;
  return f.n >= 5;
}
export function noteFailure(key: string, now = Date.now()): void {
  const f = fails.get(key);
  if (!f || now - f.first > 15 * 60_000) fails.set(key, { n: 1, first: now });
  else f.n++;
}
export const clearFailures = (key: string) => void fails.delete(key);

import type { Viewer } from "./auth-types.ts";
export type { Viewer };
export const SESSION_DAYS = 14;
export const LOGIN_LOCK_FAILURES = 10;

export async function login(
  email: string,
  password: string,
): Promise<{ token: string } | { locked: true } | null> {
  return asService(async (c) => {
    // Persistent, IP-independent brute-force guard: counts recorded failures for this email
    // (known or unknown address alike, so it reveals nothing). X-Forwarded-For is client-supplied
    // and cannot be trusted as the only key.
    const eh = sha256(email.toLowerCase()).slice(0, 12);
    const recent = await c.query<{ n: string }>(
      "select count(*) n from prc.audit_logs where action = 'login.failed' and detail->>'email_hash' = $1 and created_at > now() - interval '15 minutes'",
      [eh],
    );
    if (Number(recent.rows[0]?.n ?? 0) >= LOGIN_LOCK_FAILURES) {
      await verifyPassword(password, null); // same work as a normal attempt
      await audit(c, null, "login.locked", { email_hash: eh });
      return { locked: true as const };
    }
    await c.query("delete from prc.sessions where expires_at < now()"); // housekeeping
    const r = await c.query<{
      id: string;
      password_hash: string | null;
      disabled_at: Date | null;
    }>(
      "select id, password_hash, disabled_at from prc.app_users where lower(email) = lower($1)",
      [email],
    );
    const u = r.rows[0];
    const ok = await verifyPassword(password, u?.password_hash ?? null);
    if (!u || !ok || u.disabled_at) {
      await audit(c, null, "login.failed", { email_hash: eh });
      return null;
    }
    const token = newToken();
    await c.query(
      "insert into prc.sessions (token_hash, user_id, expires_at) values ($1,$2, now() + make_interval(days => $3))",
      [sha256(token), u.id, SESSION_DAYS],
    );
    await audit(c, null, "login.ok", { user: u.id });
    return { token };
  });
}
export async function viewerForToken(token: string): Promise<Viewer | null> {
  return asService(async (c) => {
    const r = await c.query(
      `select u.id, u.email, u.display_name, u.email_confirmed_at, m.workspace_id, m.role, w.name, w.profile_kind
         from prc.sessions s join prc.app_users u on u.id = s.user_id and u.disabled_at is null
         join prc.workspace_members m on m.user_id = u.id join prc.workspaces w on w.id = m.workspace_id
        where s.token_hash = $1 and s.expires_at > now() order by m.created_at limit 1`,
      [sha256(token)],
    );
    const x = r.rows[0];
    return x
      ? {
          userId: x.id,
          email: x.email,
          name: x.display_name,
          workspaceId: x.workspace_id,
          workspaceName: x.name,
          role: x.role,
          kind: x.profile_kind,
          emailConfirmed: x.email_confirmed_at !== null,
        }
      : null;
  });
}
export const logout = (token: string) =>
  asService(async (c) => {
    await c.query("delete from prc.sessions where token_hash = $1", [sha256(token)]);
  });

export async function audit(
  c: PoolClient,
  workspaceId: string | null,
  action: string,
  detail: Record<string, unknown>,
) {
  await c.query(
    "insert into prc.audit_logs (workspace_id, actor, action, detail) values ($1,'app',$2,$3)",
    [workspaceId, action, detail],
  );
}

/** Create a one-time invitation or reset token. Returns the raw token ONCE; only its hash is stored. */
export async function createInvitation(a: {
  kind: "invite" | "reset";
  email: string;
  displayName?: string;
  workspaceId?: string;
  role?: "owner" | "admin" | "member";
  hours?: number;
}): Promise<string> {
  const token = newToken();
  await asService(async (c) => {
    await c.query(
      "insert into prc.invitations (kind,email,display_name,workspace_id,role,token_hash,expires_at) values ($1,lower($2),$3,$4,$5,$6, now() + make_interval(hours => $7))",
      [
        a.kind,
        a.email,
        a.displayName ?? null,
        a.workspaceId ?? null,
        a.role ?? "owner",
        sha256(token),
        a.hours ?? 72,
      ],
    );
    await audit(c, a.workspaceId ?? null, `${a.kind}.created`, {
      email_hash: sha256(a.email.toLowerCase()).slice(0, 12),
    });
  });
  return token;
}
export async function inspectInvitation(token: string) {
  return asService(async (c) => {
    const r = await c.query<{
      kind: string;
      email: string;
      display_name: string | null;
    }>(
      "select kind,email,display_name from prc.invitations where token_hash=$1 and used_at is null and expires_at > now()",
      [sha256(token)],
    );
    return r.rows[0] ?? null;
  });
}
/** Consume an invitation/reset: sets the password, confirms the email (they received the link), joins the workspace. One use only. */
export async function acceptInvitation(
  token: string,
  password: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const bad = passwordProblem(password);
  if (bad) return { ok: false, error: bad };
  const hash = await hashPassword(password);
  return asService(async (c) => {
    const r = await c.query(
      "update prc.invitations set used_at = now() where token_hash=$1 and used_at is null and expires_at > now() returning kind,email,display_name,workspace_id,role",
      [sha256(token)],
    );
    const inv = r.rows[0];
    if (!inv)
      return {
        ok: false as const,
        error: "This link is invalid, expired or already used.",
      };
    if (inv.kind === "invite") {
      const u = await c.query(
        "insert into prc.app_users (email,display_name,password_hash,email_confirmed_at) values ($1,$2,$3,now()) on conflict (lower(email)) do nothing returning id",
        [inv.email, inv.display_name ?? inv.email, hash],
      );
      if (!u.rows[0]) throw new Error("An account for this email already exists");
      await c.query(
        "insert into prc.workspace_members (workspace_id,user_id,role) values ($1,$2,$3)",
        [inv.workspace_id, u.rows[0].id, inv.role],
      );
      await audit(c, inv.workspace_id, "invite.accepted", { user: u.rows[0].id });
    } else {
      const u = await c.query(
        "update prc.app_users set password_hash=$2 where lower(email)=lower($1) returning id",
        [inv.email, hash],
      );
      if (!u.rows[0]) throw new Error("No such account");
      await c.query("delete from prc.sessions where user_id=$1", [u.rows[0].id]); // a reset signs every device out
      await audit(c, null, "reset.completed", { user: u.rows[0].id });
    }
    return { ok: true as const };
  });
}
