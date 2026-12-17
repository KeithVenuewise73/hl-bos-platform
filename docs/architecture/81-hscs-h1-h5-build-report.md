# 81 — HSCS consulting, slices H1 to H5: build report

Date: 2026-12-17. Built on the draft branch `claude/clever-lamport-g4ujsm` (PR #190, do not merge). Nothing here touches production, and nothing contacted any real person. Plan: doc 80.

## What was built

| Slice                  | Status                                                                   | Where                                                              |
| ---------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| H1 Prospect importer   | Built, tested                                                            | `packages/agency-os/src/import.ts`, `csv.ts`                       |
| H2 FMCSA census loader | Built, tested, run once against the live public dataset                  | `packages/agency-os/src/fmcsa.ts`                                  |
| H3 HSCS fit score      | Built, tested (first-draft weights, needs Keith's review)                | `packages/agency-os/src/score.ts`                                  |
| H4 Review pages        | Built, clicked through in a real browser on made-up data                 | `apps/control-center/src/app/agency/` (Today, Prospects, Messages) |
| H5 Draft writer        | Built as a deterministic template plus a gate. No AI writer is connected | `packages/agency-os/src/draft.ts`                                  |

The H6 hand-send step is also in place (approve, prepare text, "I sent it", reply log, unsubscribe), because the review pages need it to be useful. It is still manual: nothing is sent by the software.

## How it stores data

A local file in `apps/control-center/.data/agency-os/state.json` (gitignored). It is not the Agency OS database. The same engine is written against a repository interface so it can run over the database after Keith approves H0. The rules in `agency-os` mirror migrations 0062 to 0066 (one company per business, one division claim, suppression, one open message per contact, 30-day repeat block, opt-out and postal address required, named human approver, append-only event log). They are two implementations of the same rules; when the database is connected, a test should run the same scenarios against both.

## What was run, and the real result

- `packages/agency-os`: 19 unit tests pass. Typecheck, lint and Prettier clean.
- `apps/control-center` wrapper tests: 3 pass. Full-repo `pnpm typecheck`: 33 of 33 tasks successful. `eslint .` and `prettier --check .`: clean.
- Catalog tests: 138 pass after registering the new package (they failed until I did, because they require every package on disk to be registered).
- **Live FMCSA run (H2):** 100 real active New York carriers with 20 to 500 power units and a public email were read into memory. 100 companies and 99 contacts were created. Importing the same 100 again created 0 and matched 100. All 200 facts were marked inferred. Scores ranged from 69 to 100. Nothing was saved or contacted.
- **Browser click-through (H4):** on made-up `.example` data, in this order: an empty screen said so; "Check only" saved nothing; "Add" saved; prospects showed a score with reasons; a message was drafted for approval; approving it worked; preparing it for sending was refused until a postal address was saved; the prepared text had the address and no placeholders; "I sent it" recorded the send and set a follow-up; adding the person to do-not-contact marked them "do not contact". The test data was deleted afterwards.

## Findings that need a decision or care

1. **The score does not separate FMCSA prospects much.** Every FMCSA row already passes the location, freight and size rules and has a company officer, so scores bunch between 69 and 100. To rank them, the next useful evidence is a trigger event (for example a new operations leader) or website evidence, which public census data does not hold. Expect to rank by hand at first.
2. **The census lists passenger carriers** (buses, school buses). The loader excludes them with `crgo_passengers IS NULL`. Other non-buyers (private fleets of unrelated businesses) still appear and need a "Not a fit".
3. **Names from the census are public filings of company officers.** The contact role is recorded as "Company officer (FMCSA filing)", not as a verified decision-maker.
4. **The first message is general by design.** It names the company and offers the $495 assessment, and it cannot mention fleet size or any other claim until a fact is verified with a source link. The wording is `hscs-assessment-intro-0.1-UNREVIEWED` and must have legal review before anything is sent. The "$495, paid before it starts" line uses the provisional launch price; the catalog price stays inactive.
5. **No AI writer is connected.** Doc 80 mentioned Claude drafting messages. The gate (`checkDraft`) is built so an AI writer can be plugged in later and still cannot state an unverified claim, but today the text comes from a template.
6. **Unsubscribe is by reply.** There is no public unsubscribe page. The prepared message tells the reader to reply with the word UNSUBSCRIBE, and Keith records it the same day on the Messages page.
7. **Postal address is required and not set.** The sender details form on the Today page must be filled in before any message can be prepared.
8. **The local store and the database are separate.** Prospects added here do not appear in Supabase, and nothing is synchronised.

## Not built in this pass

H0 (applying the foundation to production), H7 (assessment sign-up and payment), H8 (proposals), H9 (automated sending), reply detection, a revenue figure (the Today page says there is none to show), and a Postgres-backed repository.
