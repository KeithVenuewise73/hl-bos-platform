# 83 — HSCS Revenue Center, H6–H15 build report

All work is local code. **No production migration, no live message, no pricing activated, no new paid infrastructure.**

## What now works (proved by tests, not by a live run)

| Item               | Capability                                                                                                                                                                | Evidence                      |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| Architecture       | Opportunities per company and pipeline; Professional Revenue Center pipelines refused; one revenue reference counts once across platforms                                 | engine tests                  |
| Discovery          | `hlg-discovery-v1` CSV, JSON and authenticated API; provenance kept; everything imported as inferred                                                                      | engine and console tests      |
| Scoring            | 30/25/15/15/10/5 weights, configurable in Settings; fit, intent and evidence completeness separate; thin research cannot be high priority; manual override needs a reason | engine tests                  |
| H6 research        | Checklist, evidence recording, website collection (inferred only)                                                                                                         | engine tests                  |
| H7 recommendations | Rules, or AI checked against recorded facts; provisional services are never advertisable                                                                                  | engine and console tests      |
| H8 decision-makers | Role classification, ranking, role confirmation by a person                                                                                                               | engine tests                  |
| H9 outreach        | Seven message kinds; AI or template; gate rejects prices, unverified claims, uncleared services                                                                           | engine and console tests      |
| H10 Gmail          | Draft-creation adapter (no send method exists in it)                                                                                                                      | **not run against a mailbox** |
| H11 follow-ups     | Cadence 3/7/14 days, max 3, cancelled by reply or unsubscribe, daily send limit                                                                                           | engine tests                  |
| H12 proposals      | Built from lines; approval refused while any line is provisional                                                                                                          | engine tests                  |
| H13 forecasting    | Potential, weighted, contracted, earned, received, monthly recurring                                                                                                      | engine tests                  |
| H14 ingestion      | Console import and bearer-token API (503 unset, 401 wrong token)                                                                                                          | console tests                 |
| AI layer           | Off by default, daily call and cost caps, usage ledger, fallback with a recorded reason                                                                                   | tests with a fake provider    |

Latest local results: `packages/agency-os` 52 passed; control-center 213 passed (17 files); tsc and eslint clean.

## Not done — said plainly

- **Database-backed implementation and parity tests.** Not built. See doc 82.
- **H15 deployment.** Preparation only: a checklist below. Nothing deployed.
- **AI never called live.** No key was tested; token prices are left at 0, so AI stays off until you set them.
- **Gmail adapter never run.** No OAuth grant exists. Reply detection is not wired.
- **Research collectors** beyond FMCSA and website text are not built.
- **Stage probabilities** are placeholder guesses, not measured. Forecasts built on them are illustrative until you set real ones.
- **Browser click-through** of the new console pages was not done.
- Compliance review before launch has not happened.

## Deployment readiness checklist

- [ ] Owner confirms target project (doc 82)
- [ ] Backup and restore verified on that project
- [ ] Migration 0067 written, reviewed
- [ ] Staging rehearsal 0001–0067 plus rollback
- [ ] Database repository plus parity tests
- [ ] Advisor review clean
- [ ] Production history placeholders (0009–0017) fixed under approval
- [ ] Gmail OAuth grant, scopes compose and readonly, draft-only first
- [ ] SPF and DMARC fixed on the sending domains (DMARC missing on all four)
- [ ] Postal address, unsubscribe page and suppression list in place
- [ ] Compliance review of templates
- [ ] AI key and token prices set; limits chosen
- [ ] Prices and services cleared individually

## Decisions needed from Keith

1. Approve target project `mvvtngiopdrgiedjmhfb` for the agency schema?
2. Where does the separate Revenue Center `revenue` schema end up?
3. Approve restoring a staging branch (hourly cost) for the rehearsal?
4. Approve writing migration 0067?
5. Real stage-close probabilities.
6. Which services and prices to clear for outreach (none are cleared now).
7. Whether to grant Gmail draft access, and which mailbox.
