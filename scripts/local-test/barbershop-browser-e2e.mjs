// The shop app's booking screens in a real browser, against a local PostgreSQL
// carrying every migration. Synthetic data only.
//
// This file stands in for Supabase's sign-in and RPC endpoints. Every RPC runs
// as the `authenticated` role with the signed-in user's claims, so the
// database's own checks decide. It is NOT a Supabase project, and the browser
// ignores the app's content security policy because the stand-in is not on
// *.supabase.co.
//
//   1. build the database (see docs/operations/local-db.md), named hlbos_*
//   2. NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54555 \
//      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=local pnpm --filter @hl-bos/barbershop build && ... start
//   3. NODE_PATH=<where pg is installed> node scripts/local-test/barbershop-browser-e2e.mjs
import http from "node:http";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const pg = require("pg");
const { chromium } = require("playwright");

const APP = process.env.APP_URL ?? "http://127.0.0.1:4400";
const DB = process.env.PGDATABASE ?? "hlbos_local";
const SHOTS = process.env.SHOTS_DIR;
const db = new pg.Client({
  host: process.env.PGHOST ?? "/tmp",
  port: Number(process.env.PGPORT ?? 5433),
  user: "postgres",
  database: DB,
});
if (!/^hlbos_[a-z0-9_]+$/.test(DB)) throw new Error("use a throwaway hlbos_* database");
await db.connect();

const q = async (sql, p) => (await db.query(sql, p)).rows;
const one = async (sql, p) => Object.values((await q(sql, p))[0])[0];

const run = Date.now().toString(36);
async function makeUser(label) {
  const email = `${label}-${run}@example.test`;
  const id = await one(
    "insert into auth.users (email, email_confirmed_at) values ($1, now()) returning id",
    [email],
  );
  return { id, email };
}

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const users = new Map();
const userFrom = (req) => {
  const t = (req.headers.authorization ?? "").split(" ")[1] ?? "";
  try {
    const { sub } = JSON.parse(Buffer.from(t.split(".")[1], "base64url"));
    return users.get(sub);
  } catch {
    return undefined;
  }
};
const publicUser = (u) => ({
  id: u.id,
  email: u.email,
  aud: "authenticated",
  role: "authenticated",
  app_metadata: {},
  user_metadata: {},
  created_at: new Date().toISOString(),
});

// One database session, so RPCs take turns.
let queue = Promise.resolve();
const serial = (work) => (queue = queue.then(work, work));

async function rpc(user, fn, args) {
  if (!/^barberos_[a-z_]+$/.test(fn)) throw new Error("not an allowed function");
  const names = Object.keys(args).filter((n) => /^p_[a-z_]+$/.test(n));
  const call = `public.${fn}(${names.map((n, i) => `${n} => $${i + 1}`).join(", ")})`;
  const values = names.map((n) =>
    args[n] !== null && typeof args[n] === "object" ? JSON.stringify(args[n]) : args[n],
  );
  await db.query("begin");
  try {
    await db.query("select set_config('request.jwt.claims', $1, true)", [
      JSON.stringify({ sub: user.id, role: "authenticated" }),
    ]);
    await db.query("set local role authenticated");
    const r = await db.query(`select to_jsonb(${call}) as out`, values);
    await db.query("commit");
    return r.rows[0]?.out ?? null;
  } catch (e) {
    await db.query("rollback");
    throw e;
  }
}

const server = http.createServer((req, res) => {
  res.setHeader("access-control-allow-origin", APP);
  res.setHeader("access-control-allow-headers", "*");
  res.setHeader("access-control-allow-methods", "GET,POST,OPTIONS");
  const send = (code, body) => {
    res.writeHead(code, { "content-type": "application/json" });
    res.end(JSON.stringify(body));
  };
  if (req.method === "OPTIONS") return send(200, {});
  let raw = "";
  req.on("data", (d) => (raw += d));
  req.on("end", async () => {
    const path = new URL(req.url, "http://x").pathname;
    const body = raw ? JSON.parse(raw) : {};
    if (path === "/auth/v1/token") {
      const u = [...users.values()].find((x) => x.email === body.email);
      if (!u || body.password !== "synthetic") return send(400, { msg: "bad login" });
      const exp = Math.floor(Date.now() / 1000) + 3600;
      return send(200, {
        access_token: `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: u.id, exp, role: "authenticated" })}.local`,
        token_type: "bearer",
        expires_in: 3600,
        expires_at: exp,
        refresh_token: "local",
        user: publicUser(u),
      });
    }
    const user = userFrom(req);
    if (!user) return send(401, { message: "not signed in" });
    if (path === "/auth/v1/user") return send(200, publicUser(user));
    const m = /^\/rest\/v1\/rpc\/([a-z_]+)$/.exec(path);
    if (!m) return send(404, { message: "not found" });
    try {
      send(200, await serial(() => rpc(user, m[1], body)));
    } catch (e) {
      send(400, { message: e.message, code: e.code });
    }
  });
});
await new Promise((r) => server.listen(54555, "127.0.0.1", r));

// --- synthetic shops ---------------------------------------------------------
async function makeShop(label) {
  const owner = await makeUser(label);
  users.set(owner.id, owner);
  // Seeded as the database owner, the way the SQL test fixtures do it.
  const tenant = await one(
    "insert into platform.tenants (slug, name, status) values ($1, $2, 'active') returning id",
    [`${label}-${run}`, `Synthetic ${label}`],
  );
  const membership = await one(
    "insert into identity.memberships (tenant_id, user_id, status) values ($1, $2, 'active') returning id",
    [tenant, owner.id],
  );
  await q(
    "insert into identity.membership_roles (membership_id, role_key) values ($1, 'tenant_owner')",
    [membership],
  );
  const as = (sql, p) =>
    serial(async () => {
      await db.query("begin");
      await db.query("select set_config('request.jwt.claims', $1, true)", [
        JSON.stringify({ sub: owner.id, role: "authenticated" }),
      ]);
      const r = await db.query(sql, p);
      await db.query("commit");
      return r.rows[0] && Object.values(r.rows[0])[0];
    });
  await as("select barberos.upsert_shop($1, $2, 2)", [tenant, `Synthetic ${label}`]);
  await as("select barberos.enable_capability($1, 'client_crm')", [tenant]);
  await as("select barberos.enable_capability($1, 'booking')", [tenant]);
  return { owner, tenant, as };
}

const a = await makeShop("alpha");
const other = await makeShop("bravo");
const service = await a.as(
  "select barberos.upsert_site_service($1, 'Fade', 4000, 30, 1)",
  [a.tenant],
);
const marcus = await a.as("select barberos.upsert_barber($1, 'Marcus')", [a.tenant]);
for (let d = 0; d < 7; d++) {
  await a.as("select barberos.set_barber_hours($1, $2::smallint, '09:00', '17:00')", [
    marcus,
    d,
  ]);
}
const first = await a.as(
  "select barberos.upsert_client($1, 'First Client', '716-555-0100')",
  [a.tenant],
);
const second = await a.as(
  "select barberos.upsert_client($1, 'Second Client', '716-555-0101')",
  [a.tenant],
);
const day = (n) =>
  one("select (((now() at time zone 'America/New_York')::date + $1::int))::text", [n]);
const d1 = await day(7);
const d2 = await day(8);

let failures = 0;
const check = (name, ok, detail = "") => {
  if (!ok) failures++;
  console.log(`  ${ok ? "ok  " : "FAIL"} ${name}${ok ? "" : ` -- ${detail}`}`);
};
const appt = async (client) =>
  await q(
    `select status::text, to_char(starts_at at time zone 'America/New_York', 'YYYY-MM-DD HH24:MI') as at
         from barberos.appointments where client_id = $1 order by created_at`,
    [client],
  );

const browser = await chromium.launch();
const errors = [];
async function signIn(user) {
  const ctx = await browser.newContext({
    bypassCSP: true,
    viewport: { width: 390, height: 844 },
  });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`${APP}/login`, { waitUntil: "networkidle" });
  await page.fill('input[type="email"]', user.email);
  await page.fill('input[type="password"]', "synthetic");
  await Promise.all([
    page.waitForURL((u) => !u.pathname.startsWith("/login")),
    page.click('button[type="submit"]'),
  ]);
  return page;
}
const bookUrl = (client) =>
  `${APP}/shop/${a.tenant}/book?date=${d1}&client=${client}&barber=${marcus}&service=${service}`;
const slot = (page, t) => page.getByRole("button", { name: t, exact: true });
const seen = (page, text) =>
  page
    .getByText(text)
    .first()
    .waitFor({ timeout: 10000 })
    .then(
      () => true,
      () => false,
    );

try {
  const page = await signIn(a.owner);
  await page.goto(bookUrl(first), { waitUntil: "networkidle" });
  const stale = await page.context().newPage();
  await stale.goto(bookUrl(second), { waitUntil: "networkidle" });

  await slot(page, "10:00").click();
  await seen(page, "1 in the book");
  check("a booking is taken", (await appt(first))[0]?.at === `${d1} 10:00`);

  await slot(stale, "10:00").click();
  check(
    "a stale screen cannot double book",
    await seen(stale, "is already booked at that time"),
  );
  check(
    "and nothing was written for the second client",
    (await appt(second)).length === 0,
  );

  await page.goto(bookUrl(second), { waitUntil: "networkidle" });
  check(
    "the taken time is no longer offered",
    (await slot(page, "10:00").count()) === 0,
  );
  await slot(page, "11:00").click();
  await seen(page, "2 in the book");

  const row = () =>
    page
      .locator("div", { has: page.getByText("First Client", { exact: true }) })
      .last();
  const move = async (date, time) => {
    await row().getByRole("button", { name: "Move" }).click();
    await page.getByLabel("New day").fill(date);
    await page.getByLabel("New time").fill(time);
    await page.getByRole("button", { name: "Confirm new time" }).click();
  };
  await page.goto(`${APP}/shop/${a.tenant}/book?date=${d1}`, {
    waitUntil: "networkidle",
  });
  await move(d1, "11:15");
  check(
    "moving onto a taken time is refused",
    await seen(page, "is already booked at that time"),
  );
  check("and the old time is still held", (await appt(first))[0].at === `${d1} 10:00`);

  await page.goto(`${APP}/shop/${a.tenant}/book?date=${d1}`, {
    waitUntil: "networkidle",
  });
  await move(d1, "14:00");
  check(
    "a move says no message was sent",
    await seen(page, "No message was sent to the customer"),
  );
  check("and the appointment moved", (await appt(first))[0].at === `${d1} 14:00`);
  if (SHOTS)
    await page.screenshot({ path: `${SHOTS}/barbershop-moved.png`, fullPage: true });

  await page.goto(`${APP}/shop/${a.tenant}/book?date=${d1}`, {
    waitUntil: "networkidle",
  });
  await move(d2, "09:30");
  await page.waitForURL((u) => u.searchParams.get("date") === d2);
  check(
    "a move to another day follows it there",
    await seen(page, "Moved to this day"),
  );
  check("keeping one appointment, not two", (await appt(first)).length === 1);

  await row().getByRole("button", { name: "Cancel" }).click();
  await page.getByPlaceholder("Why? (kept on the record)").fill("synthetic test");
  await page.getByRole("button", { name: "Confirm cancellation" }).click();
  await seen(page, "1 cancelled");
  check("cancelling keeps the row", (await appt(first))[0].status === "cancelled");
  check("and the screen shows why", await seen(page, "synthetic test"));

  await page.goto(`${APP}/shop/${a.tenant}/clients`, { waitUntil: "networkidle" });
  check(
    "both client records survive",
    (await seen(page, "First Client")) && (await seen(page, "Second Client")),
  );

  const intruder = await signIn(other.owner);
  await intruder.goto(bookUrl(first), { waitUntil: "networkidle" });
  check("another shop's owner is refused", await seen(intruder, "Not your shop"));
  check(
    "and sees no client of this shop",
    !(await intruder.content()).includes("First Client"),
  );

  const anon = await (await browser.newContext()).newPage();
  await anon.goto(`${APP}/shop/${a.tenant}/book`);
  check(
    "a visitor who is not signed in is sent to sign in",
    new URL(anon.url()).pathname === "/login",
  );

  check(
    "no message was queued or sent to anyone",
    (await one("select count(*)::int from comms.messages where tenant_id = $1", [
      a.tenant,
    ])) === 0,
  );
  check("no page errors", errors.length === 0, errors.join("; "));
} finally {
  await browser.close();
  server.close();
  await db.end();
}
console.log(failures === 0 ? "ALL CHECKS PASSED" : `${failures} CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
