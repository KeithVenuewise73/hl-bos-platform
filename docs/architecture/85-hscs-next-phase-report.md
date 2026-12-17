# 85 — HSCS Revenue Center, next development phase: report

Local development only. **No production change, no live message, no pricing activated, no new paid infrastructure (cost this phase: $0).**

## Built this phase

| Request                      | Result                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Scoring redesign (section 3) | Seven configurable weights: pain and needs 25, purchase intent and triggers 20, alignment 15, company and fleet profile 15, revenue potential 10, decision-maker access 10, geography 5. Basic eligibility is judged separately (passenger carriers are ineligible; an unknown type is "unknown", not a fail). A separate evidence-confidence figure and the existing completeness figure sit beside the score. Unknown inputs are never scored as zero; thin research cannot reach high priority. Every point lists its evidence. |
| Import contract (section 2)  | Added source type (FMCSA, website, job posting, directory, LinkedIn, safety, government contract, expansion, publication, ChatGPT export), source URL, verification date, business needs and suggested products. Check-only, duplicate prevention and suppression enforcement are tested. Documented in `docs/agency-os/discovery-import-schema.md`.                                                                                                                                                                               |
| Playbook (section 4)         | Eight answers per company, each labelled verified, inferred or unknown, plus a review of every service category ("no evidence" is not "not needed"), a first-conversation focus, discovery-call talking points and a meeting brief. Shown on the Prospects page.                                                                                                                                                                                                                                                                   |
| Dashboard (section 7)        | The Today page shows new, qualified, need-research, awaiting-approval, follow-ups due, responded, meetings, proposals outstanding, potential, weighted, contracted, earned, collected, monthly recurring, placement fees and commissions, filterable by division, product and stage.                                                                                                                                                                                                                                               |
| Legal review (section 5)     | `84-outreach-legal-regulatory-review.md`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Database (section 6)         | Addendum to doc 82, including a read-only check of the target.                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |

Already in place from the last phase: AI recommendations and message writer with a claims gate, approval, suppression, send limits, Gmail draft-only adapter, pipeline and revenue tracking.

## Test results (run locally)

- `packages/agency-os`: 62 passed. Control center: 213 passed. tsc and eslint clean on the changed code.

## Not done, plainly

- **AI-written call talking points and meeting briefs.** Built from the template only, no AI. The messages writer is unchanged.
- **The $495 assessment in test drafts.** Not implemented. Prices are rejected everywhere, which is the safe default.
- **Collectors** for job postings, directories, LinkedIn, safety data, government contracts and publications. The import contract accepts their output; no collector exists, and LinkedIn scraping is not built (see doc 84, item 5).
- **Database repository, parity tests, staging rehearsal, rollback rehearsal, backup/restore verification.** Not done. They need migration 0067 and a staging environment, which costs money.
- No browser click-through of the new pages. No live AI or Gmail call.

## Remaining risks

Stage probabilities and the 20–500 fleet band are my placeholders. Revenue potential is scored from the number of services recommended, which is a crude proxy until opportunity values are real. The local file is single-user and temporary.

## Production prerequisites

The checklist in doc 83, plus every item in doc 84.

## Decisions needed

The seven in doc 83, plus: approve a paid staging branch to start the P1 database work, and name a legal reviewer for doc 84.
