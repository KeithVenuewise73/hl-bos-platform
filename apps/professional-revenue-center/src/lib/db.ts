import { Pool, type PoolClient } from "pg";
import { loadConfig } from "./config.ts";

let pool: Pool | null = null;
export function getPool(): Pool {
  const url = loadConfig().databaseUrl;
  if (!url) throw new Error("PRC_DATABASE_URL is not set");
  pool ??= new Pool({ connectionString: url, max: 8 });
  return pool;
}
export const dbConfigured = () => loadConfig().databaseUrl !== null;

/**
 * Run work AS a signed-in user: the transaction switches to the `authenticated` role and
 * sets the user id the row-level-security policies read. Every user-facing query goes
 * through here, so the database - not the page - decides what the user may see or change.
 */
export async function asUser<T>(
  userId: string,
  fn: (c: PoolClient) => Promise<T>,
): Promise<T> {
  const c = await getPool().connect();
  try {
    await c.query("begin");
    await c.query("set local role authenticated");
    await c.query("select set_config('request.jwt.claim.sub', $1, true)", [userId]);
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
