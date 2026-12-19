# Milestone 2 report — AI budget correction, offers, legal hold, rehearsal attempt

## 1. Project and date

HL-BOS / HLG Agency OS. 2026-12-18. Branch `claude/amazing-gates-y1ceqb`, PR #191.

## 2. Original task and objectives

ChatGPT Independent Review, Milestone 2: hosted rehearsal; AI budget reservation fix; pipeline mappings; offer scopes; legal matrix items 13–22; agent runtime foundation; research architecture; end-to-end demo; email and AI credential verification; hydration warning and browser testing.

## 3. Executive summary

Done and tested locally: AI budget correction, stage mappings, offer configuration, driver-recruitment legal hold, 22-item matrix, three new division pipeline types, Venuewise custom-quote offers, NY licensing research note, browser test of six agency pages. Attempted and blocked: hosted rehearsal (Core's recorded history has placeholder SQL for migrations 0009–0017). Not started: agent runtime, research expansion, 1,011-record import, end-to-end demo, assessment delivery path. Nothing is live. No AI call has ever been made.

## 4. Work completed

- AI budget: worst-case reservation before every provider call, settlement against actual usage, rejected-but-billed answers counted, failed calls handled by billing state, persist-before-call, $50/month ceiling that a setting cannot raise, per-agent attribution, oversized-prompt refusal.
- Stage probabilities and mappings (Engaged = Responded; Discovery meeting = Meeting scheduled; new Verbal agreement stage). Three inherited values documented.
- Offers per decisions, all provisional; driver recruitment on legal hold.
- Matrix items 13–22 (13 flagged priority).
- NY employment-agency research note (unverified, not legal advice).
- Verified Anthropic pricing recorded (documentation constant only).
- Browser test of /agency, /pipeline, /prospects, /drafts, /catalog, /settings.

## 5. Features implemented

Coded and unit-tested (not deployed): reservation-based AI budget; budget status levels; per-agent spend view in Settings; custom-quote and legal-hold offers; stage probability overrides; six pipelines.
Not implemented: DB-side reservations, agent runtime, research connectors, per-division catalogs/revenue reports.

## 6. Repo, branch and commit references

Branch `claude/amazing-gates-y1ceqb`; commits a34d159 (decisions), 2b1b20b (directive audit), 0d6b590 (this milestone). PR #191.

## 7. Files created or modified

Modified: packages/agency-os/src/{ai,types,pipeline,catalog,services,compliance}.ts; related tests; control-center settings and catalog pages; offer-scopes-draft, legal-review-checklist, email-authentication-plan; CLAUDE.md.
Created: ai-budget.test.ts; docs/agency-os/{ny-employment-agency-research,stage-probabilities}.md; docs/architecture/{91,92}; this report.

## 8. Database and infrastructure changes

None applied. One temporary Supabase branch (`agency-rehearsal-0062-0068`) was created for the rehearsal, reached MIGRATIONS_FAILED, and was deleted (confirmed by list_branches). Cost about 30 minutes of micro compute, a few cents at $0.01344/hr. `hlbos-m1-portfolio` retained untouched. Failed `agency-os-core` branch listed read-only, not modified or deleted. No DNS change.

## 9. AI agents created, modified or activated

None activated. Design only (docs/architecture/91). Live AI is disabled.

## 10. Testing and actual results

- agency-os tsc: clean. vitest: 103 passed, 21 skipped (need a database), 0 failed.
- control-center tsc clean; vitest 217 passed.
- eslint and prettier clean on changed areas.
- Mutation check: weakening the reservation check made 2 budget tests fail; restored.
- Concurrency test: 30 simultaneous requests permitted only 5 provider calls.
- Browser (Playwright, Chromium, desktop and 390px): 6 pages x 2 widths, all HTTP 200, no console errors or warnings, no horizontal overflow. 12 extra cold loads of /agency/pipeline: 0 errors.
- Hydration warning: NOT reproduced and NOT root-caused. It appeared in 2 of 4 earlier dev runs. I am not calling it fixed.
- NOT run: database-backed tests (21 skipped), any live AI call, hosted rehearsal beyond the failed replay, rollback/restore rehearsal, permission verification on a hosted branch.
- CI for 0d6b590 at last check: pgTAP, Migration checks, Deno, Secret scan passed; Validate and two Windows jobs still running.

## 11. Security and compliance

No secrets in repo. Driver recruitment cannot be approved in code while the legal hold stands. Unverified assumption: provider 4xx errors are treated as not billed; Anthropic's pages do not state this. Unreleased spend stays at worst case when billing is unknown. Gateway DB budget still has no reservations, so any path that bypasses the engine is not protected by this fix.

## 12. Deployment status

Nothing deployed. Console runs locally only.

## 13. Outstanding issues and blockers

1. Hosted rehearsal blocked by placeholder history 0009–0017 in Core.
2. Hydration warning unexplained.
3. DB-side reservations (proposed migration 0069) not written.
4. No Anthropic credential; live AI off.
5. 1,011-record export not supplied.
6. No legal reviewer; NY licensing question open.
7. DMARC mailbox not provided; no DNS records applied.
8. `hlbos-m1-portfolio` cost and dependents unconfirmed (8 auth users, ~665 rows).

## 14. Decisions needing Keith's approval

1. Rehearsal path: A (repair Core's recorded history bookkeeping; production change; recommended), B (heal on branch; impractical), C (skip hosted, rely on local PG16 replay).
2. Confirm stage mapping and the three inherited probabilities (researching 5%, outreach approved 15%, nurture 5%).
3. Approve offer scopes and terms in offer-scopes-draft.md.
4. Name a legal reviewer.
5. Provide the DMARC report mailbox.
6. Provide the 1,011-record export.
7. Whether HSCS-GLP uses `hlbos-m1-portfolio`.

## 15. Questions for ChatGPT

1. Does it agree to option A versus C given a production change is needed?
2. Does it accept the unverified 4xx-not-billed assumption, or prefer treating all failures as unsettled?
3. Can it find primary NY sources on whether Class B covers truck drivers?
4. Review the researching/outreach_approved/nurture probabilities.

## 16. Recommended next tasks

1. Decide rehearsal option.
2. Write migration 0069 (reservations) with pgTAP; do not apply.
3. Agent runtime foundation: R&D first, QA/Compliance gates early.
4. Research source adapters with provenance; import rehearsal once the export arrives.
5. Reproduce the hydration warning with the earlier conditions (fresh data dir).

## 17. Completion status

Partially Complete. Coded and locally tested: items 2, 3, 4, 5 and part of 10. Blocked: item 1. Not started: 6, 7, 8, parts of 9. Realistic launch: first paid assessment is roughly 8–10 weeks after the open decisions are answered; this is an estimate, not a commitment. Nothing in this report is operational in production.

## Update 2026-12-19

- Option A applied to Core with Keith's approval: nine placeholder history rows (0009–0017) now hold the repository SQL, each verified by checksum. No schema, policy or data change. Details: `2026-12-19-option-a-comparison.md`.
- Hosted rehearsal retried on one temporary branch (about two cents, deleted). The replay now passes the old 0019 blocker and stops at `dma_0002_seed`, a data seed that needs production rows. Keith chose option C.
- Option C evidence (local PostgreSQL 16 with real pgTAP): all 68 migrations replay with 0 errors; 64 test files give 1,592 assertions ok, 0 not ok; rollback of 0068 and re-apply verified. Limits are listed in the comparison note. Restore-from-backup remains not rehearsed.
- Status of section 13 item 1 (hosted rehearsal): closed as option C. Remaining blockers unchanged otherwise.
