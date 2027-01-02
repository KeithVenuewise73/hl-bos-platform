// Two database sessions submit the identical salon booking at the same instant.
// Synthetic data in a throwaway hlbos_* database with every migration applied
// (docs/operations/local-db.md). Needs `pg` on NODE_PATH.
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const pg = require("pg");

const DB = process.env.PGDATABASE ?? "hlbos_local";
if (!/^hlbos_[a-z0-9_]+$/.test(DB)) throw new Error("use a throwaway hlbos_* database");
const connect = async () => {
  const c = new pg.Client({
    host: process.env.PGHOST ?? "/tmp",
    port: Number(process.env.PGPORT ?? 5433),
    user: "postgres",
    database: DB,
  });
  await c.connect();
  return c;
};
const a = await connect();
const b = await connect();
const one = async (sql, p) => Object.values((await a.query(sql, p)).rows[0])[0];

const run = Date.now().toString(36);
const user = await one(
  "insert into auth.users (email, email_confirmed_at) values ($1, now()) returning id",
  [`salon-${run}@example.test`],
);
const tenant = await one(
  "insert into platform.tenants (slug, name, status) values ($1, 'Synthetic', 'active') returning id",
  [`salon-${run}`],
);
const membership = await one(
  "insert into identity.memberships (tenant_id, user_id, status) values ($1, $2, 'active') returning id",
  [tenant, user],
);
await a.query(
  "insert into identity.membership_roles (membership_id, role_key) values ($1, 'tenant_owner')",
  [membership],
);
await a.query(
  `insert into entitlements.module_activations (tenant_id, module, active)
     select $1, unnest(modules), true from entitlements.packages where package_key = 'salon_complete'`,
  [tenant],
);
const claims = JSON.stringify({ sub: user, role: "authenticated" });
for (const c of [a, b]) {
  await c.query("select set_config('request.jwt.claims', $1, false)", [claims]);
}
await a.query("select salon.configure_salon($1, 'Synthetic', 'employee')", [tenant]);
const service = await one("select salon.add_service($1, 'Cut', 30, 4000)", [tenant]);
const stylist = await one(
  "select salon.add_stylist($1, 'Kim', p_service_ids => array[$2::uuid])",
  [tenant, service],
);
await a.query(
  `select salon.set_availability($1, $2,
     (select jsonb_agg(jsonb_build_object('weekday', d, 'start', '00:00', 'end', '23:45')) from generate_series(0, 6) d))`,
  [tenant, stylist],
);

let failures = 0;
for (const [label, key, day] of [
  ["with a request key", `k-${run}`, 7],
  ["without a key", null, 8],
]) {
  const args = [tenant, service, stylist, day, key];
  const sql = `select salon.book_appointment($1, $2, $3, date_trunc('day', now()) + make_interval(days => $4, hours => 15),
                 'Ana Test', null, '716-555-0100', $5) as id`;
  await a.query("begin");
  const first = (await a.query(sql, args)).rows[0].id;
  // The second request arrives while the first is still uncommitted.
  const second = b.query(sql, args).then(
    (r) => r.rows[0].id,
    (e) => `error ${e.code}: ${e.message}`,
  );
  await new Promise((r) => setTimeout(r, 400));
  await a.query("commit");
  const got = await second;
  if (got !== first) failures++;
  console.log(
    `  ${got === first ? "ok  " : "FAIL"} ${label}: ${got === first ? "one appointment" : got}`,
  );
}
await a.end();
await b.end();
process.exit(failures === 0 ? 0 : 1);
