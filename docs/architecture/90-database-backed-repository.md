# 90 — Database-backed repository for the Agency engine

## What was built

- **Migration 0068** (local only; applied to no Supabase project): `agency.engine_state` (one saved document per tenant, versioned) and `agency.engine_state_history` (last 10 versions), with three functions: `load_state`, `save_state`, `restore_state`.
  - **Tenant isolation:** forced row-level security. Reading needs `agency.company.read`, saving and restoring need `agency.company.manage`. Tables are read-only to clients; all writes go through the functions.
  - **No silent overwrites:** a save names the version it loaded. If someone saved in between, the database refuses it (SQLSTATE 40001) and changes nothing.
  - **Rollback of a bad save:** `restore_state` puts an earlier version back as a new version; history is never rewritten.
  - **Audit without leaking data:** each save writes a security-audit record with byte size and counts only. I deliberately did not use the row-audit trigger, because it would copy prospect contact details into the audit log on every save.
  - **Size cap:** 25 MB per document.
- **`DatabaseAgencyRepository`** (`packages/agency-os/src/db-repository.ts`): implements the same `load` / `save` interface the file store uses, so the engine is unchanged. It takes an injected `rpc` function (shaped like supabase-js `schema("agency").rpc`), so it needs no database driver of its own. Conflicts and permission errors become plain-language errors; other database detail is not shown.

## Proof (real output)

- **Real pgTAP, new file 68:** 16 assertions passed. Agency files 62–68 together: 120 assertions, 0 problems. Covers first save, stale save refused, bad input refused, restore, unknown version, audit counts and no data in the audit, viewer cannot save, another tenant cannot load or see rows, forced RLS.
- **Engine through the real database** (`db-repository.test.ts` with `STATE_PSQL` set, local PostgreSQL 16, rolled back afterwards): saves a state built by the engine, reloads it **equal**, and `scoreAll` on the reloaded state gives identical scores. A stale save is refused by the database; a viewer can read but not save; another tenant cannot read. All 6 tests passed (4 more run without a database, against a fake). Together with the parity tests: 103 passed.
- **Rollback rehearsed locally:** the rollback block in 0068 dropped everything cleanly and the migration re-applied cleanly.
- Migration checks and lineage (68 migrations) pass; the catalog count test was updated to 68.

## What this does not do — read this

1. **The console is NOT switched over.** It still saves to the local file. Switching it on would be a control that does not control anything, because the database functions decide access from a **signed-in user**, and the console has no sign-in. Options: add a sign-in to the console, or run the database-backed mode only inside the deployed platform app. That is a design decision for you; I recommend the second, so the local console stays a no-credentials tool.
2. **The data is stored as one document per tenant, not spread across the relational agency tables** from 0062–0067. That gives sharing, backups, isolation and concurrency control now, but not row-level reporting or database-enforced rules (suppression, approvals) on every record. Those rules are enforced by the engine. Projecting the document into the relational tables is a later step.
3. **One document means one writer wins at a time.** Two people editing at once get a clear "reload and try again", not a merge.
4. Not applied to any Supabase project. Applying 0068, like 0067, needs your approval and a hosted rehearsal with backup and restore.
5. Importing the existing local file into the database is not built; the console data so far is fictional test data.
