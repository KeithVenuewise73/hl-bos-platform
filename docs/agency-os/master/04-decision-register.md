# Decision register

Three parts: what has been decided, what has been approved (and exactly how far), and what is waiting on Keith. "Approved" never carries beyond the words below.

## A. Decisions made (in force)

| ID   | Date       | Decision                                                                                                                                                                                                                                                                                                                      | By        |
| ---- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| D-01 | 2026-12-18 | Planning prices: HSCS Operations Assessment $495; Website $995; managed hosting $49/mo; managed digital presence $199/mo; driver recruitment $2,000 ($500/$1,000/$500, employer-paid); consulting, custom AI and Venuewise commercial products by custom quote. **Provisional until approvals and delivery capability exist** | Keith     |
| D-02 | 2026-12-18 | Stage probabilities: Discovered 5, Qualified 15, Contacted 25, Engaged 40, Discovery meeting 50, Proposal 65, Negotiation 80, Verbal agreement 90, Closed won 100, Closed lost 0                                                                                                                                              | Keith     |
| D-03 | 2026-12-18 | First offer is the $495 HSCS Operations Assessment                                                                                                                                                                                                                                                                            | Keith     |
| D-04 | 2026-12-18 | Seven AI employee roles, human-supervised first; AI budget $50/month maximum; live AI stays disabled until budget corrections and credentials are verified                                                                                                                                                                    | Keith     |
| D-05 | 2026-12-18 | Email-authentication audit for four domains; preserve Google Workspace mail                                                                                                                                                                                                                                                   | Keith     |
| D-06 | 2026-12-19 | **Rehearsal option C** (local replay plus CI's real Supabase stack); hosted rehearsal closed                                                                                                                                                                                                                                  | Keith     |
| D-07 | 2026-12-19 | This session is the master Claude Code session. Priority: R&D runtime, prospect intelligence, 1,011 import, then Sales & Marketing with approval gates. PRC separate. No second parallel Agency build                                                                                                                         | Keith     |
| D-08 | standing   | `main` protected; TypeScript pinned at 6.0.3; legacy Supabase project out of scope; Agency independent of customer-facing products, recruitment records and PRC                                                                                                                                                               | CLAUDE.md |

## B. Approvals actually given, and their limits

| Approval                                               | Date       | Scope — and what it did NOT cover                                                                                                                                                            |
| ------------------------------------------------------ | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Core history repair (nine placeholder rows → repo SQL) | 2026-12-19 | Done and verified. Bookkeeping only. Does **not** approve applying any migration                                                                                                             |
| One temporary hosted branch, $25 cap, to be deleted    | 2026-12-19 | Two temporary branches were created across the programme (an earlier one that failed at migration 0019, and a retry that stopped at a data seed); both deleted; about two cents each. Closed |
| Write migration 0069, do not apply                     | 2026-12-19 | Written and tested. **Applying it is not approved**                                                                                                                                          |

**No approval exists** for: applying 0062–0069 anywhere, deploying anything, enabling live AI or storing credentials, any DNS change, any outreach, any new recurring cost, merging PR #191.

### D-23 (2026-12-24): continuous autonomous execution

Keith's directive "HLG Executive Authorization - Continuous Autonomous Execution". It supersedes earlier blanket
rules, including the "No approval exists" note above where they conflict.

| Decision                                                              | State on 2026-12-24                                                           |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Contain and fix the HomeHuddle security issues                        | Done and verified in production (`homehuddle` PR 6)                           |
| Merge PR 193 after checks and independent review                      | Done                                                                          |
| Finish HomeHuddle admin sign-in; merge and deploy (`homehuddle` PR 5) | Done; live page check outstanding                                             |
| Deploy the ACE hub on Coolify with existing capacity                  | Blocked: Coolify answers 502                                                  |
| Further paid API spend                                                | **Deferred** until the hub runs and costs are known                           |
| Repository visibility; HomeHuddle pricing and trial terms             | **Reserved** to Keith                                                         |
| Standing authority for routine technical operations, with safeguards  | In force; encoded in ACE (`docs/ai-collaboration/DELEGATION_OF_AUTHORITY.md`) |

Not granted: expanding system privileges, exposing private repositories, new expenses, destructive production
actions. Revenue order: HSCS Consulting, HSCS Driver Recruitment, HLG Digital website and automation, Digital
Product Factory (weigh print, download and app formats), HomeHuddle, Venuewise Hockey Intelligence, Amazon KDP,
personal apps. The Business Development Manager is activated first.

## C. Waiting on Keith

| ID   | Decision or information needed                                                                                            | Why it matters / unblocks                                                                     | Default if no answer                    |
| ---- | ------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | --------------------------------------- |
| D-09 | **The 1,011-record export** (and where it came from, so scheduled workflows that produce them are preserved)              | B-05. Priority 3                                                                              | Nothing imported                        |
| D-10 | Does HSCS-GLP depend on `hlbos-m1-portfolio`? Are its 8 accounts test accounts?                                           | Retire a branch that is accruing cost                                                         | Branch retained                         |
| D-11 | **Name a legal reviewer** (or ask me for a counsel brief)                                                                 | Gates Track 0 and all outreach. Single biggest schedule risk                                  | No customer-facing action               |
| D-12 | May any of the Revenue Center's 850 prospects ever be considered for the Agency? (They are PRC-lineage.)                  | Prevents mixing PRC and Agency data                                                           | Not used. PRC stays separate            |
| D-13 | Payment collection method for the first $495 (what Keith already uses; no new paid service)                               | Track 0 step 4                                                                                | No sale can close                       |
| D-14 | Approve merging PR #191                                                                                                   | Puts 0069, tracker and master folder on `main`                                                | PR stays open                           |
| D-15 | Approve applying 0069 to Core (after reading the report)                                                                  | Database-level budget enforcement. Touches `ai` schema only                                   | Not applied; engine path still enforces |
| D-16 | DMARC report mailbox; list of services that send mail as the four domains                                                 | B-16                                                                                          | DNS untouched                           |
| D-17 | Stage mapping and the three inherited probabilities (researching 5%, outreach_approved 15%, nurture 5%)                   | Pipeline reporting accuracy                                                                   | Current values stay                     |
| D-18 | Approve offer scopes and terms (drafts in `offer-scopes-draft.md`)                                                        | Offers stay provisional until approved                                                        | Offers stay provisional                 |
| D-19 | Anthropic credential via approved server-side secret management — **when** B-02/B-04 are proven without AI                | Live AI. Cap $50/month                                                                        | Live AI disabled                        |
| D-20 | Whether to spend on a hosted restore rehearsal (B-13) and when to apply 0062–0068 (B-17)                                  | Production readiness                                                                          | Not done                                |
| D-21 | **Where is the independent driver-recruitment application?** (repo name or Supabase project)                              | Real audit and integration (`08-driver-recruitment-audit.md`). Not found in this repo or Core | Boundary design only                    |
| D-22 | Approve the $495 delivery template and payment workflow (`09-assessment-offer-package.md`) and confirm the Stripe account | Track 0                                                                                       | Manual invoicing path only              |

## D. Disagreements with ChatGPT's recommendations

Recorded here so they are not lost. None recorded yet. Keith reports that ChatGPT reviewed PR #191 at `5c0d115`, the Milestone 2 report and the directive, but **the review text was not provided to this session**, so I have not checked it against the code. Paste it and each disagreement will be added here with evidence.
