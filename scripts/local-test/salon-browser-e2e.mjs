// The salon screens in a real browser, against a local PostgreSQL carrying every
// migration. Synthetic data only.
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
//   3. NODE_PATH=<where pg is installed> node scripts/local-test/salon-browser-e2e.mjs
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

// One database session, so RPCs and the script's own reads take turns: a read
// must never land inside an RPC's restricted-role transaction.
let queue = Promise.resolve();
const serial = (work) => (queue = queue.then(work, work));
const q = (sql, p) => serial(async () => (await db.query(sql, p)).rows);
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
// passwords changed or chosen during the run; everyone else's is "synthetic"
const passwords = new Map();
const resetRequests = [];
const session = (u) => {
  const exp = Math.floor(Date.now() / 1000) + 3600;
  return {
    access_token: `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: u.id, exp, role: "authenticated" })}.local`,
    token_type: "bearer",
    expires_in: 3600,
    expires_at: exp,
    refresh_token: "local",
    user: publicUser(u),
  };
};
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

async function rpc(user, fn, args) {
  if (!/^(salon|barberos)_[a-z_]+$/.test(fn))
    throw new Error("not an allowed function");
  const names = Object.keys(args).filter((n) => /^p_[a-z_]+$/.test(n));
  const call = `public.${fn}(${names.map((n, i) => `${n} => $${i + 1}`).join(", ")})`;
  const values = names.map((n) =>
    // a list of ids is a Postgres array; anything else structured is jsonb
    Array.isArray(args[n]) && args[n].every((v) => typeof v === "string")
      ? args[n]
      : args[n] !== null && typeof args[n] === "object"
        ? JSON.stringify(args[n])
        : args[n],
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
  res.setHeader("access-control-allow-methods", "GET,POST,PUT,OPTIONS");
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
    const query = new URL(req.url, "http://x").searchParams;
    if (path === "/auth/v1/token" && query.get("grant_type") === "pkce") {
      // the code stands for the newest reset request; no email is ever sent
      const asked = resetRequests.at(-1);
      const u = [...users.values()].find((x) => x.email === asked?.email);
      if (!u || body.auth_code !== "synthetic-code" || !body.code_verifier)
        return send(400, { msg: "bad code" });
      return send(200, session(u));
    }
    if (path === "/auth/v1/token") {
      const u = [...users.values()].find((x) => x.email === body.email);
      if (!u || body.password !== (passwords.get(u.id) ?? "synthetic"))
        return send(400, { msg: "bad login" });
      return send(200, session(u));
    }
    if (path === "/auth/v1/signup") {
      // a project that does not ask for email confirmation
      const id = await one(
        "insert into auth.users (email, email_confirmed_at) values ($1, now()) returning id",
        [body.email],
      );
      const u = { id, email: body.email };
      users.set(id, u);
      passwords.set(id, body.password);
      return send(200, session(u));
    }
    if (path === "/auth/v1/recover") {
      resetRequests.push({ email: body.email, redirect: query.get("redirect_to") });
      return send(200, {});
    }
    const user = userFrom(req);
    if (!user) return send(401, { message: "not signed in" });
    if (path === "/auth/v1/logout") return send(204);
    if (path === "/auth/v1/user") {
      if (req.method === "PUT" && body.password) passwords.set(user.id, body.password);
      return send(200, publicUser(user));
    }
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

// --- synthetic salons --------------------------------------------------------
async function makeSalon(label) {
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
  await q(
    `insert into entitlements.module_activations (tenant_id, module, active)
       select $1, unnest(modules), true from entitlements.packages where package_key = 'salon_complete'`,
    [tenant],
  );
  return { owner, tenant };
}

/** An active staff member of a salon, the way an accepted invitation leaves one. */
async function makeStaff(label, tenant) {
  const u = await makeUser(label);
  users.set(u.id, u);
  const membership = await one(
    "insert into identity.memberships (tenant_id, user_id, status) values ($1, $2, 'active') returning id",
    [tenant, u.id],
  );
  await q(
    "insert into identity.membership_roles (membership_id, role_key) values ($1, 'staff')",
    [membership],
  );
  return u;
}

const a = await makeSalon("alpha");
const other = await makeSalon("bravo");
const staff = await makeStaff("kim-login", a.tenant);
const otherStaff = await makeStaff("bravo-staff", other.tenant);
const d1 = await one(
  "select (((now() at time zone 'America/New_York')::date + 7))::text",
);

let failures = 0;
const check = (name, ok, detail = "") => {
  if (!ok) failures++;
  console.log(`  ${ok ? "ok  " : "FAIL"} ${name}${ok ? "" : ` -- ${detail}`}`);
};
const appts = () =>
  q(
    `select c.full_name, a.status::text, to_char(a.starts_at at time zone 'America/New_York', 'HH24:MI') as at
       from salon.appointments a join salon.customers c on c.id = a.customer_id
      where a.tenant_id = $1 order by a.created_at`,
    [a.tenant],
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
const seen = (page, text) =>
  page
    .getByText(text)
    .first()
    .waitFor({ timeout: 10000 })
    .then(
      () => true,
      () => false,
    );
const button = (scope, name) => scope.getByRole("button", { name, exact: true });

try {
  const page = await signIn(a.owner);
  const setup = `${APP}/salon/${a.tenant}/setup`;
  const load = (url) => page.goto(url, { waitUntil: "networkidle" });

  // an owner sets the salon up from nothing, on the screen
  await load(setup);
  await page.getByLabel("Salon name").fill("Synthetic Salon");
  await button(page, "Save salon").click();
  check("the salon is configured", await seen(page, "Saved."));
  await load(setup);
  await page.getByLabel("Service name").fill("Cut");
  await page.getByLabel("Minutes").fill("30");
  await page.getByLabel("Price").fill("40");
  await button(page, "Add service").click();
  check("a service is added", await seen(page, "Service added."));
  await load(setup);
  await page.getByLabel("Stylist name").fill("Kim");
  await page.getByRole("checkbox", { name: "Cut" }).check();
  await button(page, "Add stylist").click();
  check("a stylist is added", await seen(page, "Stylist added."));
  await load(setup);
  for (const d of ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"])
    await page.getByRole("checkbox", { name: d }).check();
  await button(page, "Save hours").click();
  check("hours are saved", await seen(page, "Hours saved."));

  const service = await one("select id from salon.services where tenant_id = $1", [
    a.tenant,
  ]);
  const stylist = await one("select id from salon.stylists where tenant_id = $1", [
    a.tenant,
  ]);
  const slotsUrl = `${APP}/salon/${a.tenant}?date=${d1}&service=${service}&stylist=${stylist}`;
  const who = async (p, name) => {
    await p.getByLabel("Customer name").fill(name);
    await p.getByLabel("Phone").fill("716-555-0100");
  };

  await load(slotsUrl);
  const stale = await page.context().newPage();
  await stale.goto(slotsUrl, { waitUntil: "networkidle" });
  await who(page, "First Client");
  await button(page, "10:00").click();
  check("a booking is taken", await seen(page, "Booked. No message was sent"));
  await who(stale, "Second Client");
  await button(stale, "10:00").click();
  check(
    "a stale screen cannot double book",
    await seen(stale, "that stylist is already booked at that time"),
  );
  check("and nothing was written for the second client", (await appts()).length === 1);

  await load(slotsUrl);
  check(
    "the taken time is no longer offered",
    (await button(page, "10:00").count()) === 0,
  );
  await who(page, "Second Client");
  await button(page, "11:00").click();
  await seen(page, "Booked.");
  check(
    "a shared phone leaves both names as typed",
    (await appts()).map((r) => r.full_name).join() === "First Client,Second Client",
  );

  const book = `${APP}/salon/${a.tenant}?date=${d1}`;
  await load(book);
  const row = () => page.locator('[data-appointment="First Client"]');
  const move = async (time) => {
    await button(row(), "Move").click();
    await row().getByLabel("New time").fill(time);
    await button(row(), "Confirm new time").click();
  };
  await move("14:00");
  check(
    "a move says no message was sent",
    await seen(page, "No message was sent to the customer"),
  );
  check("and the appointment moved", (await appts())[0].at === "14:00");
  if (SHOTS)
    await page.screenshot({ path: `${SHOTS}/salon-moved.png`, fullPage: true });

  await load(book);
  await button(row(), "Cancel").click();
  await row().getByPlaceholder("Why? (kept on the record)").fill("synthetic test");
  await button(row(), "Confirm cancellation").click();
  check("cancelling is confirmed", await seen(page, "Cancelled."));
  check("and keeps the row", (await appts())[0].status === "cancelled");

  // a second stylist with a client of their own
  await load(setup);
  await page.getByLabel("Stylist name").fill("Lee");
  await page.getByRole("checkbox", { name: "Cut" }).check();
  await button(page, "Add stylist").click();
  await seen(page, "Stylist added.");
  await load(setup);
  const lee = page.locator("form", {
    has: page.locator(
      `input[name="stylist"][value="${await one("select id from salon.stylists where tenant_id = $1 and display_name = 'Lee'", [a.tenant])}"]`,
    ),
  });
  for (const d of ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"])
    await lee.first().getByRole("checkbox", { name: d }).check();
  await lee.first().getByRole("button", { name: "Save hours" }).click();
  await seen(page, "Hours saved.");
  const leeId = await one(
    "select id from salon.stylists where tenant_id = $1 and display_name = 'Lee'",
    [a.tenant],
  );
  await load(`${APP}/salon/${a.tenant}?date=${d1}&service=${service}&stylist=${leeId}`);
  await who(page, "Lee Client");
  await button(page, "15:00").click();
  await seen(page, "Booked.");
  await load(
    `${APP}/salon/${a.tenant}?date=${d1}&service=${service}&stylist=${stylist}`,
  );
  await who(page, "Kim Client");
  await button(page, "16:00").click();
  await seen(page, "Booked.");

  const staffPage = await signIn(staff);
  const visit = () => staffPage.goto(book, { waitUntil: "networkidle" });
  const shows = async (name) =>
    (await staffPage.locator(`[data-appointment="${name}"]`).count()) > 0;
  await visit();
  check(
    "staff see no appointments before their login is linked",
    !(await shows("Kim Client")) && !(await shows("Lee Client")),
  );
  await staffPage.goto(setup, { waitUntil: "networkidle" });
  check(
    "staff cannot open the setup",
    await seen(staffPage, "Only an owner or admin can change the setup."),
  );

  await load(setup);
  const kimLogin = page.locator('[data-login="Kim"]');
  const options = await kimLogin.locator("option").allTextContents();
  check(
    "only this salon's staff are offered",
    options.includes(staff.email) && !options.includes(otherStaff.email),
    options.join(),
  );
  await kimLogin.getByLabel("Staff login for Kim").selectOption({ label: staff.email });
  await button(kimLogin, "Link login").click();
  check("the owner links the login", await seen(page, "Login linked."));
  if (SHOTS)
    await page.screenshot({ path: `${SHOTS}/salon-login.png`, fullPage: true });
  await visit();
  check("the linked stylist sees their own appointment", await shows("Kim Client"));
  check("and not a colleague's", !(await staffPage.content()).includes("Lee Client"));

  await load(setup);
  await button(page.locator('[data-login="Kim"]'), "Unlink login").click();
  check("the owner unlinks it", await seen(page, "Login unlinked."));
  await visit();
  check("and the staff member no longer sees it", !(await shows("Kim Client")));
  check(
    "no appointment was lost by linking or unlinking",
    (await appts()).length === 4,
  );

  const intruder = await signIn(other.owner);
  await intruder.goto(book, { waitUntil: "networkidle" });
  check(
    "another salon's owner is refused",
    await seen(intruder, "not a member of that salon"),
  );
  check(
    "and sees no client of this salon",
    !(await intruder.content()).includes("First Client"),
  );
  await intruder.goto(setup, { waitUntil: "networkidle" });
  check("including its setup", !(await intruder.content()).includes("Kim"));

  const anon = await (await browser.newContext()).newPage();
  await anon.goto(book);
  check(
    "a visitor who is not signed in is sent to sign in",
    new URL(anon.url()).pathname === "/login",
  );
  // invitations: the link is handed over by the owner, nothing is sent
  const invitee = `newstylist-${run}@example.test`;
  const invite = async (email) => {
    await load(setup);
    await page.getByLabel("Staff email").fill(email);
    await button(page, "Make invitation link").click();
    await seen(page, "Nothing was sent");
    return page.getByLabel("Invitation link").inputValue();
  };
  const link = await invite(invitee);
  check("the owner gets a link to hand over", link.startsWith(`${APP}/join#`), link);
  if (SHOTS)
    await page.screenshot({ path: `${SHOTS}/salon-invite.png`, fullPage: true });
  const fresh = async () => {
    const p = await (
      await browser.newContext({ bypassCSP: true, viewport: page.viewportSize() })
    ).newPage();
    p.on("pageerror", (e) => errors.push(e.message));
    return p;
  };
  const joiner = await fresh();
  await joiner.goto(link, { waitUntil: "networkidle" });
  check(
    "the token leaves the address bar",
    new URL(joiner.url()).hash === "",
    joiner.url(),
  );
  await joiner.getByLabel("Email").fill(invitee);
  await joiner.getByLabel("Password").fill("synthetic-new-1");
  await button(joiner, "Create an account").click();
  await button(joiner, "Accept invitation").click();
  check("the invited person joins", await seen(joiner, "You have joined"));
  if (SHOTS)
    await joiner.screenshot({ path: `${SHOTS}/salon-joined.png`, fullPage: true });

  await load(setup);
  const kim = page.locator('[data-login="Kim"]');
  await kim.getByLabel("Staff login for Kim").selectOption({ label: invitee });
  await button(kim, "Link login").click();
  await seen(page, "Login linked.");
  await joiner.goto(book, { waitUntil: "networkidle" });
  check(
    "once linked they see their own appointment and no other",
    (await joiner.locator('[data-appointment="Kim Client"]').count()) === 1 &&
      !(await joiner.content()).includes("Lee Client"),
  );

  const reuser = await signIn(staff);
  await reuser.goto(link, { waitUntil: "networkidle" });
  await button(reuser, "Accept invitation").click();
  check("a used link is refused", await seen(reuser, "This link could not be used"));

  const second = `later-${run}@example.test`;
  const withdrawn = await invite(second);
  await load(setup);
  await button(page.locator(`[data-invitation="${second}"]`), "Withdraw").click();
  check("the owner withdraws a link", await seen(page, "Withdrawn."));
  const late = await fresh();
  await late.goto(withdrawn, { waitUntil: "networkidle" });
  await late.getByLabel("Email").fill(second);
  await late.getByLabel("Password").fill("synthetic-new-2");
  await button(late, "Create an account").click();
  await button(late, "Accept invitation").click();
  check("and it no longer works", await seen(late, "This link could not be used"));

  // a barbershop owner invites a barber from the Team page
  const shopOwner = await makeSalon("cuts");
  await q(
    "insert into barberos.shops (tenant_id, shop_name) values ($1, 'Synthetic Cuts')",
    [shopOwner.tenant],
  );
  const boss = await signIn(shopOwner.owner);
  const team = `${APP}/shop/${shopOwner.tenant}/team`;
  await boss.goto(team, { waitUntil: "networkidle" });
  const barber = `barber-${run}@example.test`;
  await boss.getByLabel("Staff email").fill(barber);
  await button(boss, "Make invitation link").click();
  await seen(boss, "Nothing was sent");
  const barberLink = await boss.getByLabel("Invitation link").inputValue();
  if (SHOTS)
    await boss.screenshot({ path: `${SHOTS}/barber-team.png`, fullPage: true });
  const hire = await fresh();
  await hire.goto(barberLink, { waitUntil: "networkidle" });
  await hire.getByLabel("Email").fill(barber);
  await hire.getByLabel("Password").fill("synthetic-new-3");
  await button(hire, "Create an account").click();
  await button(hire, "Accept invitation").click();
  check("the invited barber joins", await seen(hire, "You have joined"));
  check(
    "and is a member of that shop only",
    (await one(
      `select string_agg(m.tenant_id::text, ',') from identity.memberships m
         join auth.users u on u.id = m.user_id where u.email = $1`,
      [barber],
    )) === shopOwner.tenant,
  );
  await hire.goto(team, { waitUntil: "networkidle" });
  check(
    "a barber cannot invite others",
    (await seen(hire, "insufficient privilege to invite staff")) &&
      (await hire.getByLabel("Staff email").count()) === 0,
  );

  // password recovery
  const lost = await fresh();
  await lost.goto(`${APP}/reset`, { waitUntil: "networkidle" });
  check(
    "the new-password page needs a valid link",
    await seen(lost, "This link is not valid here"),
  );
  await lost.goto(`${APP}/forgot`, { waitUntil: "networkidle" });
  await lost.getByLabel("Email").fill(invitee);
  await button(lost, "Request reset").click();
  check(
    "asking for a reset claims no delivery",
    await seen(lost, "cannot confirm that one was delivered"),
  );
  check(
    "the reset is asked to return to the new-password page",
    resetRequests.at(-1)?.redirect === `${APP}/reset`,
    resetRequests.at(-1)?.redirect,
  );
  await lost.goto(`${APP}/reset?code=synthetic-code`, { waitUntil: "networkidle" });
  await lost.getByLabel("New password").fill("synthetic-changed");
  await button(lost, "Save password").click();
  check("the password is changed", await seen(lost, "Password changed."));
  const back = await fresh();
  await back.goto(`${APP}/login?next=https://example.test/`, {
    waitUntil: "networkidle",
  });
  await back.fill('input[type="email"]', invitee);
  await back.fill('input[type="password"]', "synthetic-changed");
  await Promise.all([
    back.waitForURL((u) => !u.pathname.startsWith("/login")),
    back.click('button[type="submit"]'),
  ]);
  check(
    "the new password signs in, and sign-in will not leave the app",
    new URL(back.url()).origin === new URL(APP).origin,
    back.url(),
  );

  check(
    "no message was queued or sent (no email was given)",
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
