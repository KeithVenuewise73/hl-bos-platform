# Option A — comparison of repository migrations 0009–0017 with Core (read-only)

Date: 2026-12-19. Nothing was applied to any hosted database. Core was only read.

## Method

1. Took 166 objects (tables, functions, types, triggers, policies, indexes) named in the repository SQL for migrations 0009–0017.
2. Replayed migrations 0001–0017 on a scratch local PostgreSQL 16 database (pgTAP line skipped; the Supabase shim from `scripts/local-test` applied; `extensions` on the search path, as in Supabase).
3. Fingerprinted each object (columns, types, defaults, constraints, RLS flag, policy expressions, function definitions, trigger definitions, enum labels, index definitions) on both sides and compared.

## Result

- Replay of 0001–0017 completed with no errors.
- 158 of 166 fingerprints identical.
- The other 8 are explained:
  - 6 functions (`ai.finish_run`, `ai.within_budget`, `visibility.ingest_review`, `billing.cancel_subscription`, `billing.reconcile_entitlements`, `visibility.complete_assessment`) differ only by SQL comments. With comments and whitespace removed, all six fingerprints are identical.
  - `events.deliveries` has four extra columns in Core that migration 0021 adds (`claimed_at`, `claim_token`, `next_attempt_at`, `correlation_id`).
  - `recommendations_assessment_idx` exists in two schemas in Core (`discovery` and `visibility`); the check matched by name only.
- No object was missing from Core. No definition differed in logic.

## Limits

- The original applied commits (`625c0f3`, `45c3418`) are not in this shallow clone, so the repo text is verified against Core's live definitions, not against what was applied.
- Not compared: grants, owners, column order, comments, data.
- A first replay without `extensions` on the search path produced different constraint operators (text instead of citext). So the existing local test harness, which does not set that path, evaluates citext regex checks case-sensitively where Core is case-insensitive. This is a test-fidelity issue to review separately.

## Not done

The history repair (nine UPDATE statements on `supabase_migrations.schema_migrations`) is prepared but NOT applied. It needs Keith's explicit approval.

## Applied (2026-12-19, with Keith's explicit approval)

The history repair was applied to Core, one migration at a time, as nine guarded UPDATE statements on `supabase_migrations.schema_migrations`. Each statement only changed a row whose recorded text was still the 57-character placeholder. No schema object, policy, function or data row was created or changed.

After each statement the stored text was checksummed in Core and compared with the repository file. All nine matched exactly:

| Migration | md5 (Core = repo file)           |
| --------- | -------------------------------- |
| 0009      | a979f84157291809ae324dd003af2254 |
| 0010      | 5ac137db588e3b974869dd9a4309b10a |
| 0011      | 492ff8d610389e56bbbb2d5a958f8f09 |
| 0012      | 5588dadc4e38bead3ff2f9e6009c93c9 |
| 0013      | efc95e0547cc744d2d944e4996ef9e03 |
| 0014      | 7a07b70b0bccbfaa197d1f6863385713 |
| 0015      | 4919742e53b553807eea080a090a1f8a |
| 0016      | b93052fa562af8162349c2f7c49bed28 |
| 0017      | 4b5604c0320c8b6643a1163453aef3ef |

Final state: 126 history rows in total, none left holding placeholder-sized text.

Rollback, if ever needed: set `statements` of each row back to `ARRAY['-- applied from git 625c0f3 via controlled MCP deployment']` (0009–0014) or `ARRAY['-- applied from git 45c3418 via controlled MCP deployment']` (0015–0017).

## Hosted rehearsal retry (2026-12-19)

One temporary branch, `agency-rehearsal-2`, created from Core after the repair and deleted the same day (confirmed by listing branches; only `agency-os-core`, `hlbos-m1-portfolio` and `main` remain). It ran roughly 1.3 hours on micro compute, about two cents at $0.01344/hr. The earlier first branch cost about the same.

Result: the branch still ended in `MIGRATIONS_FAILED`, but it got much further.

- Before the repair: stopped at 0019, with the events, entitlements, integrations, ai, workflows, billing and visibility schemas missing.
- After the repair: all those schemas were created, 30 history entries were recorded (through `dma_0001_foundation`), and the replay stopped at the next one, `dma_0002_seed`.
- Cause of the new stop: `dma_0002_seed` is a data seed, not a schema change. It inserts rows that belong to the real owner account and the real `hscs-government` tenant, which do not exist on a branch created without data. It fails there.

What this tells us:

1. The history repair worked: the 0019 blocker is gone.
2. A branch replays Core's recorded history (126 entries), not the repository's 68 migration files. Many entries (the `dma_*`, `disco_*`, `jobscout_*` and other series) are not in the repository at all, so a branch cannot test the repository lineage.
3. Any later seed migration that depends on production rows would stop the replay the same way.

Not done on the hosted branch: database tests, permission checks, rollback and restore rehearsal. The local PostgreSQL replay of 0001–0017 (clean) and the local pgTAP suite remain the only executed rehearsal evidence.

Options for Keith: (C) rely on the local replay plus CI's Supabase stack for the repository lineage; or (D) separately approve making the data-dependent seed entries in Core's history safe to replay, which is another history edit and needs its own comparison first.

## Option C — rehearsal evidence (local, 2026-12-19; Keith chose option C)

Environment: PostgreSQL 16.15 on this machine, the Supabase shim from `scripts/local-test`, real pgTAP (installed from the OS package), `extensions` on the database search path as in Supabase. Not a hosted Supabase project; see limits below.

| Check                                                                                               | Result                                                                                              |
| --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Replay of all 68 repository migrations (0001–0068), in order, unmodified                            | 0 errors                                                                                            |
| pgTAP suite: 64 test files in `supabase/tests`                                                      | 1,592 assertions ok, 0 not ok, 0 errors                                                             |
| Rollback rehearsal of migration 0068 (drop its 3 functions and 2 tables, per its own rollback note) | objects removed (0 functions, 0 tables), re-applied cleanly (3 and 2), its 16 tests then pass again |

Permission verification is covered by the suite's own tests (tenant isolation, privilege escalation, audit and access, per-module permission tests); it was not repeated separately.

Limits, stated plainly:

- This is a local PostgreSQL, not a hosted Supabase project. Supabase-specific behaviour (managed roles, extensions, PostgREST, real auth) is emulated by the shim. CI's `Database tests (pgTAP)` job runs the same suite on the real local Supabase stack and has passed on this branch.
- Only the latest migration's rollback was rehearsed, not every migration's.
- Restore from backup was not rehearsed; that needs a hosted project.
- Core's own history (126 entries, many not in this repository) was not replayed end to end; the hosted branch stops at the `dma_0002_seed` data seed.
