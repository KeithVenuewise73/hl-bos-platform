# PRC migration rehearsal — HSCS Driver Recruitment project (2026-12-17)

**Nothing was applied.** The two PRC migrations (`prc_0001`, `prc_0002`) were run inside one
transaction on the target project and then rolled back. This is a rehearsal result, not a deployment.

Target: Supabase project "HSCS Driver Recruitment" (ref begins `mgtv…`), PostgreSQL 17.12.
Tool: Supabase MCP `execute_sql`, run as the project's `postgres` role (not a superuser; has CREATEROLE).

## Method

1. **Canary:** created a role and schema in a transaction and rolled back; confirmed zero leftovers. (First attempt failed
   with "must be able to SET ROLE" — also rolled back cleanly. This is why `prc_0001` grants `prc_app` to the migrating role.)
2. **Catalog fingerprint** (hash of every non-`prc` class + ACL + owner + RLS flag, function + ACL + source hash, schema + ACL,
   policy, user trigger, role + attributes + settings, role membership, default ACL, extension) taken **before** and **after** the
   migrations in the same transaction.
3. Privilege probes for every platform role. 4. `ROLLBACK`; re-checked that nothing persisted.

## Results (all observed)

| Check                                                                                                                                         | Result                                                                                                                                           |
| --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Both migrations apply cleanly on the real project                                                                                             | **Yes** (no errors)                                                                                                                              |
| Fingerprint of non-PRC catalog, before vs after                                                                                               | **Identical** — `6ac7fd01…/4233` entries both times. No existing table, policy, function, trigger, role, grant, default ACL or extension changed |
| PRC objects created                                                                                                                           | 18 tables, 26 policies, 8 functions (4 SECURITY DEFINER, all `search_path=''`), 12 triggers, 0 views                                             |
| Tables without RLS in `prc`                                                                                                                   | 0                                                                                                                                                |
| `anon`, `authenticated`, `service_role`, `authenticator`, `supabase_auth_admin`, `supabase_storage_admin`, `pgbouncer`: schema USAGE on `prc` | **None**                                                                                                                                         |
| Tables in `prc` reachable by those roles                                                                                                      | **0** each (`prc_user`: 13 via RLS+column grants; `prc_app`: 18 as owner)                                                                        |
| New roles                                                                                                                                     | `prc_app` (LOGIN, no superuser/createrole/createdb/bypassrls, NOINHERIT), `prc_user` (NOLOGIN, no bypassrls)                                     |
| After ROLLBACK                                                                                                                                | 0 `prc` schemas, 0 `prc_*` roles, 0 memberships — nothing persisted                                                                              |

## Known facts the owner should be aware of

- `supabase_read_only_user` (Supabase-managed, member of `pg_read_all_data`, bypasses RLS) can read every schema in the project,
  `prc` included. That is how the platform's own read-only role already works for all existing tables; PRC does not change or widen it.
- Creating a schema fires Supabase's DDL event trigger, which makes the REST API (PostgREST) reload its schema cache — a brief, harmless reload.
  `prc` is never added to the exposed-schemas list, and the Supabase API roles have no privilege on it, so it is unreachable through the Supabase API.
- `postgres` (the migrating role) becomes a member of `prc_app` so it can create objects as that owner; `postgres` already has full control of the project.

## Not yet done (so not claimed)

- The 37 isolation assertions were **not** re-run on the real project (too large to push through the SQL tool by hand). They pass on local PostgreSQL 16 (25 + 12). They will be run on the project, inside a rolled-back transaction with synthetic data, immediately after the permanent apply.
- Backups / recovery: **no available tool can read backup status or plan for this project.** See `DEPLOYMENT.md` "Backups".

## Rollback of a permanent apply

`drop schema prc cascade; drop role prc_app; drop role prc_user;` — touches nothing else (verified by the fingerprint: no non-PRC object references PRC objects or roles).

## Owner decision recorded (2026-12-17)

HSCS Driver Recruitment approved as the production database; permanent apply stays conditional on a verified backup/recovery procedure (`BACKUP_PLAN.md`).
The `supabase_read_only_user` limitation above is a Supabase-managed role; it is documented, not changed.
