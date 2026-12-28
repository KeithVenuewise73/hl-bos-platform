import { Pool, type PoolClient } from "pg";
import { loadConfig } from "./config.ts";

/** Deploy platforms give a health check about five seconds, so answer before that. */
const HEALTH_TIMEOUT_MS = 3_000;

let pool: Pool | null = null;
export function getPool(): Pool {
  const { databaseUrl: url, databaseCa: ca } = loadConfig();
  if (!url) throw new Error("PRC_DATABASE_URL is not set");
  if (!pool) {
    pool = new Pool({
      connectionString: url,
      max: 8,
      // Without a limit, a database that never answers leaves callers waiting forever.
      connectionTimeoutMillis: 10_000,
      // An sslmode in the URL overrides this, so leave it out when giving a certificate.
      ...(ca ? { ssl: { ca } } : {}),
    });
    // A pooler closing an idle connection must not take the whole server down.
    pool.on("error", (e) => console.error("idle database connection lost:", e.message));
  }
  return pool;
}
export const dbConfigured = () => loadConfig().databaseUrl !== null;

/** `select 1` with a deadline that covers both connecting and answering. */
export async function pingDb(timeoutMs = HEALTH_TIMEOUT_MS): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      getPool().query("select 1"),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("database timeout")), timeoutMs);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Run work AS a signed-in user: the transaction switches to the `prc_user` role and
 * sets the user id (`prc.user_id`) the row-level-security policies read. Every user-facing query goes
 * through here, so the database - not the page - decides what the user may see or change.
 */
export async function asUser<T>(
  userId: string,
  fn: (c: PoolClient) => Promise<T>,
): Promise<T> {
  const c = await getPool().connect();
  try {
    await c.query("begin");
    await c.query("set local role prc_user");
    await c.query("select set_config('prc.user_id', $1, true)", [userId]);
    const out = await fn(c);
    await c.query("commit");
    return out;
  } catch (e) {
    await c.query("rollback").catch(() => undefined);
    throw e;
  } finally {
    c.release();
  }
}

/** Service-level work (accounts, sessions, ingestion). Never reachable with a user-supplied workspace id. */
export async function asService<T>(fn: (c: PoolClient) => Promise<T>): Promise<T> {
  const c = await getPool().connect();
  try {
    await c.query("begin");
    const out = await fn(c);
    await c.query("commit");
    return out;
  } catch (e) {
    await c.query("rollback").catch(() => undefined);
    throw e;
  } finally {
    c.release();
  }
}
