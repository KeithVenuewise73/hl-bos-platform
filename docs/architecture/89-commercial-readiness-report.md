# 89 — Agency Revenue Center: commercial readiness report

Nothing in this phase touched production. No pricing is active, no real prospect was contacted, no live communication was enabled, and no migration was applied to any Supabase project.

## 1. Completed functionality (all in the local console, fictional data only)

- **Structured opportunity values.** Per product: quantity, one-time, monthly recurring (×12 months by default), placement fee or commission (never both), assumptions required. Each component is counted once. Unknown stays unknown. Estimate, quoted, contracted, earned and collected are separate, so nothing is counted twice.
- **Revenue potential in scoring** now comes from the best open opportunity's estimated value against a configurable target (placeholder $10,000), not from the number of recommended services.
- **Discovery import.** CSV or JSON by upload or paste, structured manual entry, downloadable templates with fictional examples (`SAMPLE_not_real`), a check-only mode that saves nothing, and de-duplication. Source type, URL, verification date and business needs are kept; needs are stored as _inferred_.
- **Launch catalog review.** Six provisional offers; edit and approve in the non-production console. Approval needs every price and payment term. Any edit withdraws approval. Approval never makes a service advertisable and never puts a price in a message.
- **AI research notes** (summaries, qualification, talking points, meeting briefs, outreach drafts, follow-ups, cross-service ideas) with the template fallback.
- **Compliance readiness matrix** (12 items) in Settings and in doc 86.
- **Dashboard filters** by division, product and stage.
- **Migration 0067** (local only, additive, rollback documented in its header).

## 2. Browser verification

Real Chromium against the running console, fictional data: **19 of 19 steps passed, 0 console errors**, desktop and a 390 px phone. It covered the empty state, template downloads, check-only import, file upload, re-import with no duplicates, manual entry, dashboard filters, scoring reasons, AI fallback, estimate lines (a $4,400 example computed correctly), stage gates, catalog approval and withdrawal, settings validation and draft approval.

Defects found and fixed: the pipeline page overflowed on a phone (524 px on a 390 px screen); "1 new companies" grammar.

**Unresolved:** a React hydration warning appeared on `/agency/pipeline` in 2 of 4 early desktop runs (development mode). It did not reproduce in the final run or on direct reload. I have not found its cause.

## 3. Database verification

See doc 88. Summary: all 67 migrations applied cleanly on local PostgreSQL 16; real pgTAP, 1,825 assertions passed before file 67, agency files 62–67 (102 assertions) all passed; engine and database agree on 19 of 19 estimate scenarios (one documented divergence). Two old test files could not run locally (harness limit; they pass in CI). **CI has not yet run on these commits.**

## 4. AI implementation status

Built: provider interface, fixed instructions, untrusted-content fence, output validation (drops prices, guarantees, links, injection phrases, invented citations; downgrades unverifiable "verified" claims), usage ledger, daily call and cost caps.
**Never called a live AI service.** It is off by default, needs token prices set, and falls back to the template. Spend so far: $0. Turning on paid AI needs your approval.

## 5. Outstanding legal requirements

No attorney is designated. The 12-item matrix (doc 86) shows which activities need counsel, which need engineering and which you can decide alone. This is a readiness matrix, not legal approval. Counsel's questions are consolidated in docs 84 and 86. No outreach until a reviewer is named and the blocking items are cleared.

## 6. Costs

- Infrastructure this phase: **$0** (local database; no staging provisioned; the paused branch stays paused, not deleted).
- AI: **$0** (never called).
- Running costs if everything were enabled are not yet known: they depend on the AI provider and prices you choose.

## 7. Existing discovery import instructions

Open **Agency → Today → Import discoveries**. Download the CSV or JSON template, fill it in (every record needs a source and a verification date), then upload or paste it. Use **Check only** first. Details: `docs/agency-os/discovery-import-schema.md`.

**ChatGPT transfer, and its limits.** I do not have access to ChatGPT scheduled-task results. The transfer is manual: export or copy the results into the template format and upload. A future authenticated route, `POST /api/agency/ingest` with a bearer token (`AGENCY_INGEST_TOKEN`), exists for automation; it has not been exercised with ChatGPT and no token has been created. Imported research is treated as untrusted and as inferred until verified.

## 8. Remaining commercial launch blockers

1. No legal reviewer, and legal matrix items unresolved.
2. Prices and terms not approved; all six offers provisional.
3. **Database storage is built but not switched on** (migration 0068, doc 90). The console still saves to a local file because it has no sign-in for the database's access rules. Needs a decision and approval before it is shared, backed up or multi-user.
4. Gmail drafting never run against a mailbox.
5. Stage probabilities and the target value are placeholders.
6. Engine and database service keys differ; a mapping is needed.
7. Collectors for job postings, directories, LinkedIn, safety data, government contracts and publications are not built; competitive intelligence does not exist.
8. HL-BTI parts (doc 87) are audited but not wired in.
9. The $495 assessment's isolated test drafts are not built.
10. Email authentication gaps (DMARC/SPF) on four domains are unfixed; they need your approval.
11. Hydration warning (above).

## 9. Production deployment prerequisites

Approved target project; CI green; the database-backed repository (built and tested locally, doc 90) wired into a signed-in app; a hosted rehearsal (or accepted equivalent) with backup and restore verified; the production migration-history placeholders (migrations 0009–0017) decided; rollback reviewed; your explicit approval of the migration list, including 0067.

## 10. Decisions needed from you (doc 83's seven, plus three)

1. Approve the target project `mvvtngiopdrgiedjmhfb`.
2. Where the separate Revenue Center `revenue` schema goes.
3. Whether to restore a hosted staging branch (less pressing; local testing covered this phase).
4. Approve migration 0067 for a rehearsal (written, not applied anywhere).
5. Real stage-close probabilities.
6. Which services and prices may be cleared for outreach.
7. Gmail draft access and which mailbox.
8. Name a legal reviewer.
9. Approve catalog prices and terms.
10. Decide on the production history placeholders.
