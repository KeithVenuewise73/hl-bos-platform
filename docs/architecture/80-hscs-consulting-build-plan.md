# 80 — HSCS consulting: build plan (revenue priority 1)

Date: 2026-12-17. Plan only. No code or production change is made by this document, and nothing is sent to anyone.

## 1. Goal

Win paid HSCS Operations Assessments ($495, paid before the assessment starts), then convert them to project consulting (from $2,500) and fractional operations (from $2,000 a month). Prices are Keith's provisional launch prices and stay inactive in the catalog until he approves them.

Success measure: collected revenue. Intermediate measures: approved messages sent, replies, assessment calls booked, assessments paid.

## 2. Who to target

From the approved HSCS Commercial Foundation (section 5.2):

- Transportation, logistics, distribution, warehousing, last-mile, heavy-operations manufacturing.
- About $10M to $500M revenue, with fleet, multi-node distribution, high-touch delivery or warehousing operations.
- Buyers: owner-CEO, COO, VP or director of operations, transportation or fleet director, warehouse or plant manager.
- Triggers: margin pressure, service failures, growth outrunning operations, new leader, failed software rollout.
- Disqualified: wants software with no operating change, wants a big-firm brand, unwilling to be measured honestly.

Start in New York State, where Keith's operating proof is strongest. Narrow the first campaign to one vertical and one buyer persona.

## 3. Where prospects come from

| Source                                                                   | Gives                                                      | Limits                                                                                                          |
| ------------------------------------------------------------------------ | ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| FMCSA public census, filtered by power units and state                   | Legal name, address, phone, public email, fleet size       | No revenue and no decision-maker name. Fleet size is a proxy. Public data, so facts have a source URL and date. |
| Existing ChatGPT discovery exports                                       | Up to 850 prospects reported in the Revenue Center handoff | Not seen by me. Unknown fields. Must be tagged "inferred" until verified. Keith decides which belong to HSCS.   |
| Presence scanner (local business lists, Google Places once a key exists) | Local operators, website evidence                          | Better for the website-sales track than HSCS.                                                                   |
| Keith's own network                                                      | Warm introductions                                         | Stay in the Professional Revenue Center, not in Agency OS, unless Keith moves a name across by hand.            |

Carrier rule: FMCSA data is imported straight into Agency OS from the public source. It is never read from the Driver Recruitment database, which its own independence rules forbid. Keith's decision on that repo's rule 3 is needed before carrier **recruiting** work; HSCS consulting does not depend on it.

## 4. Build slices

Each slice ends with something that works and was run. Order matters.

| #   | Slice                            | What it does                                                                                                                                                                                                                                     | Proof before moving on                                                                             | Needs from Keith                                         |
| --- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| H0  | Apply foundation to production   | 0062 to 0066 through the gated workflow. Seed the HSCS offering inactive.                                                                                                                                                                        | Post-apply checks and pgTAP re-run; rollback rehearsed                                             | **Explicit approval**; history-repair choice             |
| H1  | Prospect importer                | Pure TypeScript package that reads a CSV or JSON export, maps columns, marks every imported fact "inferred" with its source and date, and calls `agency.import_prospects` in batches of at most 1,000. Reuses the presence-scanner CSV splitter. | Unit tests on sample files; a dry run that reports created, matched, skipped and suppressed counts | Which export files, and which are HSCS                   |
| H2  | FMCSA census loader              | Pulls the public dataset by state and fleet size with rate-limit handling, maps to H1's format.                                                                                                                                                  | A 100-row NY sample loaded into a disposable tenant, duplicates collapse                           | Optional free app token to avoid throttling              |
| H3  | HSCS fit score                   | Rule based, not AI at first: vertical, size proxy, state, buyer role present, trigger evidence. Every point carries its evidence; unknown is not scored as zero. Writes `agency.opportunity_scores`.                                             | Tests that unknown data never lowers a score; score explained in plain English                     | Review the weights                                       |
| H4  | Review console pages             | In `apps/control-center`: prospect list, company page, draft approval queue, "mark as sent by hand", follow-up list (from `daily_actions`), revenue summary tile. Shows empty states that say why they are empty.                                | Run it, screenshot it, click through approve and reject against a disposable tenant                | Walkthrough                                              |
| H5  | Draft writer                     | Claude drafts a short message per company from verified facts only, with the required unsubscribe and postal address placeholders. Enters the queue as "draft". Cannot approve.                                                                  | Drafts with an unverified claim are blocked; 30-day repeat block holds                             | Approve template wording; **counsel review**             |
| H6  | Manual send and record           | Keith sends each approved message from his own mailbox. The console records the send, the time and the subject. Replies are logged by hand.                                                                                                      | Audit trail shows who approved and when                                                            | A postal address; DMARC fixed first                      |
| H7  | Assessment intake and prepayment | Connect `/request-an-assessment` to a real intake record and a payment link for $495. Assessment work cannot be marked started until payment is recorded as revenue.                                                                             | Test-mode payment recorded end to end                                                              | A payment account and the approval to switch the page on |
| H8  | Proposal for follow-on work      | Generate a proposal from the quote tables for project consulting and fractional operations.                                                                                                                                                      | A proposal produced from the assessment findings in test data                                      | Counsel-approved agreement template                      |
| H9  | Automated send (optional, last)  | Only after H6 has run for several weeks with clean results. Needs a provider choice, sending limits and reply detection. Not planned for the first campaign.                                                                                     | Separate approval                                                                                  | Separate decision                                        |

H1 to H5 can all be built and tested on a disposable branch, with no production change and no contact with any real person. Slices H0, H6 and H7 each need an approval from Keith.

## 5. The outreach workflow

```
import (inferred facts, source + date)  ->  suppression check  ->  fit score
   ->  claim by division HSCS (one division per company)
   ->  Claude drafts  ->  Keith approves or rejects each draft
   ->  Keith sends by hand  ->  console records the send  ->  follow-up date set
   ->  reply logged by hand  ->  assessment booked  ->  $495 paid  ->  work starts
```

Safeguards already built and verified (0066): no draft without an approved campaign; one open draft per contact; no repeat within 30 days; unsubscribe link and postal address required; suppressed contacts are skipped on import and blocked on draft; approvals need a named human; the event trail is append-only. Missing and required before H6: the public unsubscribe page that writes `record_unsubscribe`. Until it exists, an unsubscribe request arrives by reply and Keith records it by hand the same day.

## 6. Test plan

- Unit tests for importer mapping, FMCSA mapping and scoring (CI).
- pgTAP additions only if a migration is needed (for example a decision-maker flag on contacts, and covering indexes for the 54 foreign keys flagged by the performance advisor). Any new migration is 0067 or later and gets the same lineage and rollback header.
- A disposable test tenant for every demo. No real prospect is loaded until Keith approves H0 and the source.
- Honest empty states: with no data the dashboard says so.

## 7. Cost

No new subscription is needed for H1 to H6. Cost sits within the $50 to $300 a month range in doc 77: existing Supabase and Coolify, plus a disposable branch while testing (paused when idle). A payment processor charges per transaction only. An email provider and reply detection (H9) are the only new recurring items and are deferred.

## 8. Decisions needed from Keith

1. Approve H0 (production apply of 0062 to 0066), and how to treat the placeholder migration history.
2. Which discovery exports are HSCS prospects, and provide them. Is there a separate Business Discovery Playbook document?
3. Sender: which mailbox, which postal address, and approval to fix DMARC and SPF (I will not change DNS without it).
4. Wording approval and counsel review of the first template.
5. Payment account for the $495 assessment.
6. Confirmation that prices may be activated, once H7 is ready. Not before.
