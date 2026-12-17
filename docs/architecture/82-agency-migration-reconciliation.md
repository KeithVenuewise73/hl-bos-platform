# 82 — Agency migration lineage reconciliation

Status: **report only. Nothing was applied to production.** Migrations 0062–0066 are not applied anywhere that matters.

## Authoritative branch and sequence

- **Authoritative:** `claude/clever-lamport-g4ujsm`. Sequence **0062 → 0066**, agency schema.
- `main` holds 0001–0061. This branch is current with `main` (0 commits behind at the last scan).
- CI replays all 66 from git (`supabase db reset`) and runs the pgTAP suite. Last green run on this chain: commit 3a6a03c.

| Migration | Content                                                                 |
| --------- | ----------------------------------------------------------------------- |
| 0062      | agency core: companies, contacts, opportunities, drafts, revenue events |
| 0063      | launch catalog (seeded **inactive, provisional**), terms, quotes        |
| 0064      | placements and partners                                                 |
| 0065      | privacy hardening (opaque `cand_` references, safe-label validation)    |
| 0066      | campaigns, events, follow-ups, import, revenue summary, daily actions   |

## Other branches that touch migrations

| Branch                                      | Number used                            | Problem                               | Action needed                       |
| ------------------------------------------- | -------------------------------------- | ------------------------------------- | ----------------------------------- |
| `folder-photo-cleanup`, `social-posting`    | 0058                                   | ordinal already taken on `main`       | renumber when each is merged        |
| `sitegen`, `videos`                         | 0060                                   | ordinal already taken on `main`       | renumber when each is merged        |
| `photo-shop-database`                       | 0061                                   | ordinal already taken on `main`       | renumber when each is merged        |
| `claude/hlg-revenue-center-supabase-jeq433` | own `revenue` schema, timestamped file | separate track, destination undecided | keep separate; see decision 2 below |

None of these collide with 0062–0066. They collide with `main`, and are other teams' work; I did not touch them.

## Target project (to be confirmed by Keith)

- Proposed: **HL-BOS Core `mvvtngiopdrgiedjmhfb`**. Its `agency` schema has 0 objects and no agency migrations (checked earlier in this work).
- Not targets, not touched: Venuewise `urwnbskrtoplgnkkxuvl`, HSCS Driver Recruitment `mgtvqsxxgqkdppfymznw`, legacy `bkfsjhhclbqrhaolvhmz`.
- The disposable rehearsal branch `agency-os-core` (`wzbezoqugpdlenbradsu`) is **paused**. Restoring costs money and needs approval.

## Defect found: production migration history is not replayable

Migrations 0009–0017 are recorded in production as ~57-character placeholder SQL. A branch created from production history fails at 0019. On the rehearsal branch I healed it by loading the real files and checking their md5. **Production was not changed.** Fixing the recorded history is its own approved change.

## Dependencies, permissions, RLS

- 0062–0066 depend on 0001–0061 only (CI proves this from a clean reset).
- pgTAP tests 62–66 cover the RLS and privacy rules. They pass in CI.
- Not yet done: Supabase advisor review on the staging copy after 0066 (54 foreign keys were flagged earlier as lacking indexes; the fix belongs in 0067).

## Backup and restore (not yet verified)

I have **not** verified a production backup or a restore. Before any production step: confirm the plan's point-in-time recovery or take a dump, restore it into a scratch project, and compare row counts. This is a checklist item, not a result.

## Rollback

Each of 0066 → 0062 carries a `-- rollback:` block. Because the `agency` schema is empty in production, rollback is: run the blocks in reverse order (0066 first), then confirm the `agency` schema has 0 objects. A rehearsal of that on a fresh copy has **not** been run in this session.

## The gap that blocks "the database is authoritative"

The engine (`packages/agency-os`) and the console still run on a local file store. **There is no database-backed repository and no parity test between the two.** Also, the database enums (`opp_stage`, `division`, `billing_type`) do not yet match the 12-stage model, and scoring settings, AI usage ledger and provenance have no tables. A migration **0067** is needed first. It has not been written or applied.

Order of work once approved:

1. Write 0067 (stages, scoring config, AI usage, provenance, FK indexes).
2. Restore or create a staging branch (cost approval).
3. Replay 0001–0067, run pgTAP, rehearse rollback.
4. Build the database repository and run the same scenarios against both implementations.
5. Only then ask for production approval.

## Addendum: read-only checks against HL-BOS Core (this phase)

One read-only query, no writes:

- Schemas present: `audit`, `comms`, `identity`, `platform`. `agency` is absent, as intended.
- `comms.suppression` **exists**. Migrations 0062 and 0066 call it, so the communications dependency is met in the proposed target.
- 126 migrations are recorded; the latest is `20261203092251`.

Still open from your checklist, and not done:

| Item                                           | State                                                                                                                                                                 |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tenant isolation and permissions               | Every agency table carries `tenant_id` referencing `platform.tenants`; pgTAP files 62–66 test RLS and passed in CI. No cross-tenant test was run against a live copy. |
| Replay failure at 0019                         | Cause is the placeholder SQL recorded for 0009–0017 in production history. Worked around on a branch only. Not fixed in production.                                   |
| Compatibility with Professional Revenue Center | Separate `revenue` schema on its own branch; no shared tables with `agency`. No cross-schema test exists.                                                             |
| Local engine and database behaving the same    | **Not achieved.** No database repository. See "The gap" above.                                                                                                        |
| Data migration                                 | Nothing to migrate: the local file holds no real prospects. When the database repository exists, import is by the same `hlg-discovery-v1` files.                      |
