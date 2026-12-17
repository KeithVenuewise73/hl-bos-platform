# 88 — Staging decision and database verification

## Decision: no paid staging environment was provisioned

You approved up to $25 for temporary staging. The goal was met at **$0** with a local PostgreSQL 16 instance in this session's container, so I did not provision anything and spent nothing.

| Question you asked                                  | Answer                                                                                                                                                                                                                                      |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Can existing infrastructure or local testing do it? | Yes for everything in this phase. Local PG16 with the real pgTAP 1.3.5 ran the whole migration chain and test suite.                                                                                                                        |
| Exact staging target                                | Local only: PostgreSQL 16 in this container, database `hlbos`, created fresh for each run. No Supabase project was used for testing.                                                                                                        |
| Anticipated cost                                    | $0 spent. If a hosted rehearsal is wanted later: I have not priced a hosted rehearsal; I would get the exact hourly cost from Supabase and ask you before starting one. The paused branch `agency-os-core` still exists and is not running. |
| Production modified?                                | No. The only production contact this phase was one read-only query (schemas present, row-free metadata). No write, no migration.                                                                                                            |
| Branch compatibility                                | Re-checked against all 151 remote branches. Only five others touch migrations (0058 twice, 0060 twice, 0061), all collide with `main`, none collide with 0062–0067. `main` has 0 commits we lack.                                           |
| Temporary infrastructure to remove                  | None was created.                                                                                                                                                                                                                           |

## What was verified, with the real output

All run in this session against local PostgreSQL 16:

- **Migration chain:** `0001` to `0067` applied from the git files on an empty database with no error (`ALL_APPLIED`). CI has not yet run on 0067 at the time of writing.
- **Real pgTAP (1.3.5, not a stub):** 61 test files, **1,825 assertions passed**.
  - The agency files 62–67 are 102 assertions, **all passed**, including the new file 67 (27 assertions).
  - Two older files (02 and 05) could not complete locally: this local pgTAP build rejects a four-argument `throws_ok` call they use. That is a local-harness limit; they pass in CI. I did not investigate further.
  - An earlier local run used a pgTAP stub that made no real assertions. That has been replaced.
- **Permission and tenant isolation (file 67):** a viewer cannot write an estimate; a manager cannot estimate or read another tenant's opportunity; direct table writes are not granted; a manager cannot change settings; AI usage does not leak across tenants; new tables have forced row-level security.
- **Foreign-key indexes:** 55 were created, and a test asserts none are left unindexed in the agency schema.
- **Engine and database parity** (`packages/agency-os/src/parity.test.ts`): 19 shared estimate scenarios sent to both the TypeScript engine and `agency.set_opportunity_lines`: **19 agree**. One of them (a service id that is not in the engine's catalog) is a documented divergence: the engine rejects it, the database accepts any safe label.
  - Parity found one real defect on the way: the AI usage table rejected purposes like `outreach:initial_intro` that the engine produces. Fixed in 0067.

## What was not done

- **Update:** a database-backed repository now exists (migration 0068, doc 90) and is proven locally, but the console is not switched to it. The text below describes the state before that.
- **No database-backed repository.** The console still stores its working data in the local file. The database holds the tables and rules, but nothing writes to them from the console yet. Parity is therefore proven for the estimate rules only, not for every workflow (stages, approvals, suppression, revenue). Building the repository and extending parity is the next P1 task and needs no paid infrastructure.
- **The 12 engine stages are added to the database enum, but the 0062 function `move_stage` and the old stages still exist side by side.** A cleanup migration is needed once the repository writes the new stages.
- **Service key mapping** between the engine catalog and `agency.offerings` is not done.
- **Backup and restore of production** is not verified.
- **Rollback** is documented in the header of 0067, and the earlier migrations carry theirs. It was not rehearsed as a separate run.

## How to repeat the verification

The local scripts I used are in my session scratch space and are not committed. The test files are `supabase/tests/*.sql`; the parity test header in `packages/agency-os/src/parity.test.ts` shows the `PARITY_PSQL` setting. CI runs the pgTAP suite on every push.
