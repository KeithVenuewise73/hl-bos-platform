# 78 — Agency OS: verification and readiness

Status: verification only. Nothing in this document was applied to production.
Date: 2026-12-17. Branch: `claude/clever-lamport-g4ujsm` (draft PR #190, do not merge).

## 1. Scope and ground rules

- Migrations 0062–0066 create the `agency` schema. They were applied only to the disposable Supabase branch `agency-os-core` and to a local Postgres 16 scratch cluster.
- Production (HL-BOS Core) was checked after the work: `agency` schema count 0, new migrations 0.
- Launch pricing is **not** activated. `seed_launch_catalog` loads provisional, inactive offerings and was only run against disposable test tenants.
- No email is sent. There is no send path in the schema; the outreach tables hold drafts, approvals and an audit trail only.

## 2. Why branch replay stopped at 0019

Production's `supabase_migrations.schema_migrations` records migrations 0009–0017 with a placeholder statement of about 57 characters (for example `-- applied from git 625c0f3 via controlled MCP deployment`) instead of the real SQL.

A branch built from that history therefore never creates the `events`, `entitlements`, `integrations`, `ai`, `workflows`, `visibility` or `billing` schemas. Migration 0019 (comms) then fails because `workflows.instances` does not exist.

This is a production-metadata defect, not a defect in the repository. CI is unaffected because it runs `supabase db reset` from the files in git.

**Not fixed.** Repairing the history is a production change and needs approval. Options: (a) rewrite the history rows with the real SQL through the gated workflow, or (b) accept that branches cannot be built from production history and always build them from git.

**How the branch was healed for verification.** The branch's `pg_net` fetched each committed file from the public repository, its md5 was compared with the local file, and files were run in order. All 52 files (0009–0017 and 0019–0061) matched and applied. Then 0062–0066 were applied. A helper schema `zz_replay` holds the scaffolding and must be dropped before the branch is archived.

## 3. Test results

| Environment                                  | Result                                                                   |
| -------------------------------------------- | ------------------------------------------------------------------------ |
| Local PG16, full chain 0001–0066, stub pgTAP | 62=17, 63=10, 64=10, 65=9, 66=24 all pass (stub; see caveat)             |
| Branch, PG17, **real pgTAP**, full chain     | 70/70 passed, planned = run, 0 failed (62:17, 63:10, 64:10, 65:9, 66:24) |
| CI on PR #190                                | See section 8                                                            |

Caveat: the local stub does not enforce plan counts and once hid a wrong plan. Only the branch and CI runs count as verification. The branch run used a rollback subtransaction, so no test data persists.

What the tests cover: tenant isolation (another tenant sees nothing and cannot write), permission gating (read vs manage, revenue read, catalog manage, placement manage), catalog management and price shape constraints, quotes and payment terms, placement lifecycle (forward only, terminal states), retention guard, partner commission calculation, revenue read restriction, append-only events, one active claim per company, approval before any draft is approved, suppression and unsubscribe, one open draft per contact, 30-day repeat block, required unsubscribe link and postal address placeholders, import caps and inferred-only facts.

## 4. Structural checks on the branch

- 24 `agency` tables, all with FORCE row level security; no direct write grants and no `anon` grants.
- 23 SECURITY DEFINER functions, all with a fixed empty `search_path`.
- Security advisor: no findings in `agency`. Remaining items are the existing HL-BOS ones plus `pgtap` in `public` and the `zz_replay` helper (branch only).
- Performance advisor: 54 informational "foreign key without covering index" notes in `agency` and 4 "unused index" notes (no traffic yet). Add covering indexes for the hot paths (company, contact, opportunity, tenant lookups) in a follow-up migration before real data volume. Not a correctness issue.

## 5. Migration numbering against other branches

151 remote branches were scanned; 26 touch `supabase/migrations`.

- No other branch claims an ordinal 0062 or higher, or a colliding timestamp. The transportation spike uses 0100/0101/0110/0111.
- The Revenue Center branch `claude/hlg-revenue-center-supabase-jeq433` keeps its own track under `revenue-center/supabase/migrations/` with a separate `revenue` schema and organisation model. It is built so the gated db-migrate workflow cannot pick it up. No collision.
- Existing governance problem that predates this work: stale branches reuse ordinals main has already used (career platform 0053, sitegen 0060, commercial modules 0055–0059, review folder 0058). Whoever merges those must renumber.
- The career-platform branch (PR #108) adds an ATS migration at 0053.

Open question for Keith: which asset is the "Professional Revenue Center". The `revenue-center/` branch is the likely match. It overlaps Agency OS conceptually (prospects, offers, proposals, follow-ups). Both remain independent; no shared tables or keys.

## 6. Candidate privacy

Driver candidates stay out of the commercial schema. Placements reference a candidate only by an opaque token (`cand_` plus 6–64 hex characters); classification and agreement labels are limited to a safe character set.

Verified by test 65:

- A name, an email, a space-free name, and a classification containing an email are all rejected.
- The rejection message does not repeat the submitted value.
- `audit.events` contains no rejected value and holds only the opaque token for accepted placements.

Why validation happens before insert: Postgres writes "Failing row contains (...)" into the server log when a CHECK constraint fails, so a constraint alone would still leak the value to logs. The functions validate first.

Residual risks:

1. Company, contact and partner names and notes are business data, stored in full and copied by the audit trigger. Do not put candidate details in notes.
2. A direct write by a service-role or owner session bypasses the function validation, and a CHECK failure would then log the row. That path is trusted-only and has no application caller.
3. Unique-violation errors echo only the token.

## 7. Rollback

Every migration carries a `-- rollback:` block. Reverse order, no data in production to preserve:

1. **0066** — drop the outreach/import/reporting functions, `import_batches`, `follow_ups`, `outreach_events`, `campaigns`, the `campaign_id` column and the one-open-draft index; restore `decide_draft` and the drafts constraint from 0062.
2. **0065** — drop the added CHECK constraints; re-create `create_placement`, `save_placement_rule`, `save_partner` from 0064.
3. **0064** — drop placements, partner agreements, partners, placement rules, their functions and enum; remove `agency.placement.manage`.
4. **0063** — drop price/quote tables and functions and the `price_kind` enum; restore `offerings.list_price_cents`; remove `agency.catalog.manage`.
5. **0062** — `DROP SCHEMA agency CASCADE`, then delete `agency.%` permissions and role grants.

If a migration is applied to production and fails midway, each file runs in one transaction, so nothing partial remains. Because production holds no agency data before launch, the rollback is a clean drop. After real data exists, take a dump of `agency` first.

The `audit.events` rows written by agency triggers are append-only and are not removed by the rollback; that is intended.

## 8. CI

Workflow `.github/workflows/ci.yml` runs on pull requests to `main`: `supabase db reset`, `supabase test db`, `supabase db lint --level error`, the lineage checksum check, and the migration header check. Result on commit 9bfe367 (run 50006075722): Validate, Database tests (pgTAP), Migration checks, Edge function tests and Secret scan all passed. Two earlier failures were mine and are fixed: the lineage manifest lacked 0062–0066 (commit 8b8c256), and a catalog test hard-coded 61 migrations (commit 9bfe367). The pgTAP job runs the real pgTAP suite from a fresh `supabase db reset`, which is the check that does not depend on the production history defect.

## 9. Outstanding risks

- Production migration history is placeholder text for 0009–0017 (section 2).
- Branch cost: the `agency-os-core` branch was paused on 2026-12-17 after the `zz_replay` scaffold was dropped. It is kept, not deleted. It cannot be rebuilt from production history (section 2); rebuild from git if needed.
- No sending channel, reply detection, public unsubscribe endpoint or screens yet. The database rules exist; the surrounding product does not.
- Domains lack DMARC; two lack SPF. Outreach must not start until fixed.
- Driver Recruitment independence rule 3 forbids a shared carrier prospect CRM. Carrier prospecting from FMCSA public data must live in Agency OS, which needs Keith's decision.
- Other stale branches reuse ordinals already used on main (section 5). That is unrelated to Agency OS but will cause collisions when they are merged.
