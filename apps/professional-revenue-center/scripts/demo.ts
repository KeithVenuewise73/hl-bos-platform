/* eslint-disable no-restricted-properties -- operator script: passes the environment to child processes. */
/**
 * A local demo with invented people only (an engineer's tool). Needs an EMPTY PostgreSQL
 * on this machine and a finished `pnpm build`:
 *   PRC_DATABASE_URL=postgres://postgres@127.0.0.1:5432/prc_demo tsx scripts/demo.ts
 * Serves on 127.0.0.1 only and prints the two demo sign-ins once. Refuses any other host.
 */
import { execFileSync, spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { acceptInvitation } from "../src/lib/auth.ts";
import { getPool } from "../src/lib/db.ts";

const app = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const url = process.env["PRC_DATABASE_URL"] ?? "";
const host = URL.canParse(url) ? new URL(url).hostname : "";
if (!["127.0.0.1", "localhost"].includes(host) || /[?&]host=/.test(url))
  throw new Error("The demo only runs against a database on this machine.");

const PORT = process.env["PORT"] ?? "4700";
const env = {
  ...process.env,
  PRC_PUBLIC_URL: `http://127.0.0.1:${PORT}`,
  PRC_AI_DRAFTING: "test",
};
const admin = (...a: string[]) =>
  execFileSync("pnpm", ["-s", "admin", ...a], {
    cwd: app,
    env,
    encoding: "utf8",
  }).trim();

const pool = getPool();
if ((await pool.query("select to_regnamespace('prc') s")).rows[0].s)
  throw new Error("That database already holds PRC data. Use an empty one.");
const sql = (dir: string, file: string) =>
  pool.query(readFileSync(path.join(app, "db", dir, file), "utf8"));
// The harness is psql-free SQL creating the role names the isolation rules expect.
await sql("tests", "prc_harness_local.sql");
for (const f of readdirSync(path.join(app, "db/migrations")).sort())
  await sql("migrations", f);

for (const [slug, kind, name] of [
  ["demo-keith", "keith", "Demo Keith"],
  ["demo-michelle", "michelle", "Demo Michelle"],
] as const) {
  admin("create-workspace", slug, kind, name);
  admin("seed", slug);
  const email = `${slug}@example.test`;
  const link = admin("invite", slug, email, name);
  const password = randomBytes(12).toString("base64url");
  const token = link.split("/").pop()!.trim();
  const done = await acceptInvitation(token, password);
  if (!done.ok) throw new Error(done.error);
  console.log(`${name}: ${email}  password: ${password}`);
}
await pool.end();

console.log(`\nDemo on http://127.0.0.1:${PORT} (Ctrl+C stops it)`);
spawn(
  path.join(app, "node_modules/.bin/next"),
  ["start", "--port", PORT, "--hostname", "127.0.0.1"],
  { cwd: app, env, stdio: "inherit" },
);
