# 76 — HLG Agency OS: Infrastructure Audit and Proposed Architecture

**Owner:** Keith Herman, CEO · **Author:** Claude (engineering) · **Date:** 2026-12-16
**Status:** FOR APPROVAL. Read-only audit. **Nothing was changed, migrated, deployed or sent.**

## 0. The headline (read this if nothing else)

1. **Most of the plumbing already exists in HL-BOS Core, but none of it is switched on.** Core has the schemas for outreach consent, suppression, templates, proposals, agreements, billing, discovery and prospects — and **those tables hold 0 rows.** The `comms` and `sales` schemas exist in the live database but have never been used.
2. **The FMCSA carrier prospect database is empty.** In the HSCS Driver Recruitment project, `carriers`, `carrier_contacts`, `carrier_prospect_state`, `suppressions` and `candidates` all hold exactly **0 rows** (exact counts, not estimates). The tables are designed; the data is not there. I could not find where the FMCSA data lives. It may be in the legacy project (out of scope) or on a computer/file. **This is the first thing I need from you.**
3. **Two assets with real data:** `vstudio` (about 222,000 rows of market and pain research) and `review` (about 24,600 rows — the media review library). Neither is a prospect list. Also `jobscout` (82 companies, 412 job postings) is a genuine hiring-signal source.
4. **Revenue today: none is recorded anywhere.** No payments, invoices, subscriptions or pipeline records exist (billing, sales, dma.leads all 0). The success metric starts from zero, and the system must record it honestly as it grows.
5. **The fastest route to collected revenue is not new software.** It is: load real prospects → score them → you approve each message → send a small number from an authorized mailbox → book a call. The design below puts those steps first.

## 1. What I audited, and what I could and could not see

| Source                                                                                                                                                                   | Access                                                                                       | Result                                                                                |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| This repo (`hl-bos-platform`)                                                                                                                                            | Full                                                                                         | Audited                                                                               |
| Supabase: HL-BOS Core                                                                                                                                                    | Read-only SQL (catalog + counts only)                                                        | Audited                                                                               |
| Supabase: Venuewise Platform                                                                                                                                             | Read-only (table names + counts only)                                                        | Audited                                                                               |
| Supabase: HSCS Driver Recruitment                                                                                                                                        | Read-only (table names + **counts only; no candidate rows read**)                            | Audited                                                                               |
| Supabase: Herman Legacy Business Platform (legacy, 156 tables)                                                                                                           | **Deliberately not touched** — `CLAUDE.md` marks it out of scope with open security findings | Not audited                                                                           |
| Other GitHub repos (`hscs-driver-recruitment`, `5star-sports-media`, `hl-jobscout`, `herman-supply-chain`, `hermanlegacygroup`, `homehuddle`, `characterstudio`, 8 more) | Listed, but **not attached to this session**                                                 | Names/dates only — code not read                                                      |
| Coolify (`coolify.aipersonax.com`)                                                                                                                                       | Connected, but the API returned HTTP 502                                                     | Not audited; the repo's own docs describe the intended config                         |
| Google Workspace (Drive/Gmail), HubSpot, Twilio, DigitalOcean                                                                                                            | Connected                                                                                    | **Not audited yet** — I did not read any mail or files. Needs your go-ahead (see §10) |

## 2. Current repositories and databases

### 2.1 Supabase projects

| Project                                            | Region    | Purpose                             | Contents found                                                                                                                                                                                   |
| -------------------------------------------------- | --------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **HL-BOS Core** `mvvtngiopdrgiedjmhfb`             | us-west-2 | Canonical platform (ADR-0001)       | 36 schemas, ~300 tables, **RLS on every table**, 61 migrations in repo                                                                                                                           |
| **Venuewise Platform** `urwnbskrtoplgnkkxuvl`      | us-east-1 | Hockey/youth-sports app             | 112 tables, **RLS on all**. Live activity: calendar_events 349, events 328, page_views ~2,100, sms_outbox ~1,300, schedule_change_queue 134. Real customers: 1 family, 3 players, 1 subscription |
| **HSCS Driver Recruitment** `mgtvqsxxgqkdppfymznw` | us-east-1 | Carrier + driver candidate pipeline | 19 tables, RLS on all, **all empty**. Created 2026-11-19                                                                                                                                         |
| Herman Legacy Business Platform (legacy)           | us-east-1 | Old estate                          | Out of scope; not read                                                                                                                                                                           |

### 2.2 Reusable components already in HL-BOS Core

| Need (your module)                                 | What already exists                                                                                                                                                       | State                                                      |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Company / prospect record                          | `visibility.prospects`, `visibility.assessments`; `packages/presence-scanner` (import, dedupe, Google Places, scoring with evidence, chain exclusion, qualification)      | Code built and tested; DB schema in migrations; **0 rows** |
| Business discovery                                 | `presence-scanner` (pasted list / CSV / Google Places), `discovery.*` (19 tables: collectors, evidence, profiles, recommendations), `jobscout.companies/jobs` (real data) | Code built; Places needs an API key                        |
| Verified-vs-inferred evidence                      | Presence Scanner rule: every point carries source, date, confidence; "not checked" never scored                                                                           | **Built — a strong reusable principle**                    |
| Service catalog                                    | `discovery.service_catalog`, `discovery.module_catalog`, `billing.products/plans/plan_prices`, `sales.prices`, `packages/catalog`                                         | Schema exists; empty                                       |
| Opportunity scoring                                | `dma.opportunity_scores`, `dma.opportunity_factors`, `disco.assessments` (36), presence-opportunity score                                                                 | Partial; none cover your 7 revenue factors                 |
| Outreach, templates, consent, suppression, senders | `comms.templates`, `template_versions`, `consent`, `suppression`, `sender_identities`, `providers`, `messages`, `inbound_numbers`, `call_events`                          | **Live schema, empty, never wired**                        |
| Approval gates                                     | `workflows` gate (0013), Control Center approval queue                                                                                                                    | Built                                                      |
| Proposals / agreements                             | `sales.proposals`, `proposal_line_items`, `agreements`, `agreement_acceptances`, `billing_setup_requests`                                                                 | Live schema, empty                                         |
| Website demos for prospects                        | `packages/site-builder`, console batch builder                                                                                                                            | Built, local-only                                          |
| Billing / recurring revenue                        | `billing.*` (8 tables), `billing-webhook` edge function (planned)                                                                                                         | Schema; no provider connected; empty                       |
| Identity, tenancy, roles, audit, events            | `identity.*` (permissions 109, role_permissions 361), `audit.*` (474 rows), `events.*` (258 rows)                                                                         | **Live and working**                                       |
| CEO dashboard                                      | `apps/executive-portal` (read-only, Coolify-ready, not deployed), `apps/control-center` (local)                                                                           | Built                                                      |
| Hosting                                            | Coolify config documented (port 4300, health check `/api/health`, Dockerfile)                                                                                             | Documented; not deployed                                   |

### 2.3 Division-by-division coverage

| Division                             | What exists                                                                              | Gap                                        |
| ------------------------------------ | ---------------------------------------------------------------------------------------- | ------------------------------------------ |
| Website development & hosting        | `site-builder`, `herman-legacy-digital`, `hscs-website` apps                             | Hosting host not chosen; no client billing |
| Digital marketing                    | `dma.*` (28 tables, nearly empty), `social.*`                                            | Not wired to opportunities                 |
| AI automation / transformation       | `bti.*`, `transform_audit.*` (40 rows), `discovery.*`                                    | No priced offers                           |
| Transportation consulting / software | `fleet.*` (15 tables, empty), `serviceos.*`, HSCS                                        | No carrier data                            |
| Driver recruitment                   | HSCS project (carriers, openings, candidates)                                            | Empty; must stay isolated (§6)             |
| Sports tech / media                  | Venuewise (live), 5-Star repo, `gallery`, `review` (24.6k rows), JerseySort, HighlightAI | Sponsors table exists (0 rows)             |
| Affiliate / passive income           | Nothing                                                                                  | Needs a small new table set                |

## 3. Problems the audit found (honest list)

1. **No prospects anywhere** (see headline #2). Without them, nothing downstream can produce revenue.
2. **Company identity is fragmented.** At least six places model "a business": `visibility.prospects`, `dma.clients/leads`, `jobscout.companies`, `hscs carriers`, `vstudio`, `discovery.profiles`. This is the exact duplication you asked me to prevent.
3. **No cross-division contact lock exists.** Nothing stops HSCS recruiting and Digital sales contacting the same business.
4. **Schemas applied but unused** (`comms`, `sales`, `billing`) — and `comms.messages` has never carried a real send, so deliverability, bounce handling and reply detection are untested.
5. **Pending approvals are accumulating.** Migration 0052 (JerseySort) is written but not applied; the executive portal is built but not deployed. These are decisions waiting on you, not new work.
6. **Coolify API returned 502** during the audit; its current deployments are unverified.
7. **Legacy project has open security findings** (per `CLAUDE.md`). It remains untouched.

## 4. Recommended architecture

**Decision: build Agency OS inside HL-BOS Core as one new schema family (`agency`), not as a new application or new project.** Reasons: it already has identity, tenancy, audit, comms and sales; one database is the only way to guarantee "one company record"; and it costs nothing extra.

```
  SOURCES (read-only imports, never copies of live data)
   FMCSA file · Google Places · CSV · jobscout · presence-scanner · Venuewise sponsors
                      │
                      ▼
   ┌──────────────── agency.companies  (ONE row per business) ────────────────┐
   │  identifiers (DOT#, domain, phone, place_id) → dedupe/merge              │
   │  facts (verified | inferred, source_url, verified_at, evidence)          │
   │  contacts (decision makers)                                              │
   └───────────────┬──────────────────────────────────────────────────────────┘
                   │ 1 company : many
                   ▼
   agency.opportunities  (company × offering)  ── scored on 7 revenue factors
        │                                            │
        │                                            ▼
        │                               agency.contact_claims  (ONE division owns
        │                                  outreach to a company at a time)
        ▼
   outreach approval queue ──(CEO approves)──► comms.messages ──► reply/unsub/suppress
        │
        ▼
   pipeline stages → appointments → proposals (sales.*) → agreements → onboarding
        │
        ▼
   agency.revenue_events (collected cash) → MRR roll-up · commissions · passive income
        │
        ▼
   Daily Executive Action Center  +  Executive Revenue Dashboard (executive-portal)
```

### 4.1 Core database design (new `agency` schema; nothing existing is altered)

| Table                            | Purpose                                                 | Key rules                                                                                                                                              |
| -------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `companies`                      | One row per real business                               | Unique on normalized DOT#/domain/phone; `merged_into` for dedupe, never delete                                                                         |
| `company_identifiers`            | DOT#, MC#, domain, place_id, phone                      | Unique across table = duplicate guard                                                                                                                  |
| `company_facts`                  | Every assessed fact                                     | `kind` = `verified` / `inferred`; `source_url`, `verified_at`, `evidence`, `confidence`; unverified is never scored as zero                            |
| `contacts`                       | Decision makers (business contacts only)                | Role, source, consent status                                                                                                                           |
| `offerings`                      | Product & service catalog                               | Division, price, billing type (one-time/recurring/commission), delivery readiness                                                                      |
| `opportunities`                  | company × offering                                      | Stage, owner division, status; unique (company, offering)                                                                                              |
| `opportunity_scores`             | Versioned score rows                                    | Fit, readiness, est. revenue, recurring potential, days-to-first-payment, delivery readiness, win probability → `priority` (weights stored, versioned) |
| `contact_claims`                 | Cross-division coordination                             | One active claim per company; others see "claimed by X until date"                                                                                     |
| `campaigns`, `campaign_steps`    | Sequences + follow-up rules                             | Sending limits per mailbox/day; **inert until approved**                                                                                               |
| `outreach_drafts`                | Approval queue                                          | `draft → approved → sent`; every approval recorded with approver                                                                                       |
| `pipeline_events`                | Stage history                                           | Append-only                                                                                                                                            |
| `revenue_events`                 | **Collected** cash only (invoiced is a separate status) | Immutable; reversals are new rows                                                                                                                      |
| `recurring_revenue`              | MRR contracts                                           | Start/end, amount; MRR = sum of active                                                                                                                 |
| `commissions`, `passive_streams` | Affiliate / commission income                           | Source, rate, payout status                                                                                                                            |
| `action_items`                   | Daily Executive Action Center                           | Generated from replies, due follow-ups, stalled deals                                                                                                  |

Reuse, not rebuild: messages, consent, suppression and templates stay in `comms`; proposals/agreements stay in `sales`; roles, audit and events stay in `identity`/`audit`/`events`.

## 5. Integration strategy

| System                          | Approach                                                                                                                                                         |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| HSCS Driver Recruitment         | **Carrier companies only** flow into `agency.companies` via a one-way, read-only view of `carriers` (+ business contacts). Candidate tables are never referenced |
| Venuewise                       | Sponsors / local businesses imported as companies; no touching live family or player data                                                                        |
| Presence Scanner / site-builder | Becomes the "website quality" assessor and demo generator                                                                                                        |
| jobscout                        | Hiring signals become `company_facts` (employment vacancies)                                                                                                     |
| vstudio                         | Used as market research for offering selection, not as a prospect source                                                                                         |
| Google Workspace                | Authorized mailboxes via OAuth for sending/reply detection — each mailbox registered in `comms.sender_identities`                                                |
| HubSpot (connected)             | Optional later; **avoid for now** to prevent a second company database and a subscription                                                                        |
| Twilio                          | Existing `comms.inbound_numbers`; SMS requires separate consent rules, deferred                                                                                  |
| Coolify / GitHub                | Host the portal and workers; deploy only through the existing protected workflow                                                                                 |

## 6. Security and compliance

- **Driver candidate isolation:** candidate data stays in the HSCS project with its own RLS. Agency OS gets no credentials to it and no foreign table access.
- **Tenant isolation / RLS on every new table**, policies tested with pgTAP like the existing 77 tests; audit logging through `audit.*`.
- **Outreach safeguards, all enforced in the database, not the UI:** global suppression check before every send; unsubscribe link and physical address on every email (CAN-SPAM); per-mailbox daily limits; the claim lock; **sending is off by default and needs your explicit approval per campaign.**
- **B2B contact data:** only business contacts; record source and date; honor opt-outs; **no SMS or cold calling without separate consent review** (TCPA).
- **Sensitive data:** no secrets in the repo; provider keys go through the credential flow. Service-role keys never reach the browser.
- **Legal review needed** before the first send: the email footer, the proposal and agreement templates (existing doc 75 already requires counsel-approved templates).
- **Production:** no migration is applied without your approval (standing constraint).

## 7. Phased plan (revenue first)

| Phase                                | Weeks | Outcome                                                                                         | Proves it by                          |
| ------------------------------------ | ----- | ----------------------------------------------------------------------------------------------- | ------------------------------------- |
| **0 — Data**                         | 1     | Real prospect list loaded: FMCSA carriers (once located) + a Places/CSV run of local businesses | Row counts + dedupe report            |
| **1 — Company core + catalog**       | 1–2   | `agency` schema (staging first), offerings seeded with real prices **you set**, importers       | pgTAP tests, duplicate-rejection test |
| **2 — Matching + scoring**           | 2–3   | Each company gets ranked opportunities with evidence                                            | Top-50 list you can sanity-check      |
| **3 — Approval queue + first sends** | 3–4   | Drafts for you to approve; 10–25 sends/day from one mailbox; reply and unsubscribe handling     | Real sent/replied counts              |
| **4 — Follow-ups + pipeline**        | 4–5   | Scheduled follow-ups, stages, appointments                                                      | Pipeline view with real deals         |
| **5 — Revenue**                      | 5–6   | Proposal → agreement → payment link; collected + MRR reporting                                  | First collected dollar recorded       |
| **6 — Remaining modules**            | later | Commissions, passive income, onboarding, advanced AI matching                                   | —                                     |

## 8. Minimum viable agency launch (the shortest path to cash)

Needed to launch: (1) 200–500 real prospects; (2) 3–5 priced offerings; (3) one authorized mailbox with SPF/DKIM/DMARC set; (4) the approval queue; (5) suppression + unsubscribe; (6) a way to take payment (Stripe or invoicing — a decision for you); (7) a manual-friendly pipeline; (8) counsel-approved proposal template. Everything else waits.

## 9. Cost estimate (estimates; confirm against your actual plans)

| Item                               | Monthly                 | Note                                                                                                                                                       |
| ---------------------------------- | ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Supabase                           | **$0 extra**            | Use existing HL-BOS Core. Your current plan tier is not visible to me — if Core is on the free tier, production use will likely need Pro ($25/mo)          |
| Coolify / server                   | **$0 extra**            | Already paid; the portal and worker are small                                                                                                              |
| Email sending                      | **$0**                  | Google Workspace mailboxes you already have; Workspace limits are roughly 500–2,000 recipients/day per account, and a new domain should start at 10–25/day |
| Google Places                      | ~$0–$100                | Pay-per-use; capped by a budget alert                                                                                                                      |
| AI (Claude) for scoring + drafting | ~$20–$100               | Depends on volume; drafting 500 emails costs a few dollars                                                                                                 |
| Email verification (optional)      | ~$0–$50                 | Reduces bounces                                                                                                                                            |
| Payment processing                 | ~2.9% + 30¢ per payment | Only when revenue arrives                                                                                                                                  |
| **Likely total to launch**         | **~$50–$300 / month**   | No new subscriptions required                                                                                                                              |

I recommend **not** adding HubSpot or any other CRM now.

## 10. What I need from you (business decisions only)

1. **Where is the FMCSA carrier data?** (A file, the legacy project, a spreadsheet?) If it is in the legacy project, approve a **read-only export plan** — I won't touch it otherwise.
2. **Approve this architecture** (company-centric `agency` schema inside HL-BOS Core).
3. **Prices for 3–5 launch offerings**, or ask me to propose them for you to edit.
4. **Permission to audit Google Workspace and the other repos** (read-only): attach the other repositories, and allow me to check which mailboxes and domains exist.
5. **First approval to apply the schema to a Supabase branch** (a disposable copy), not production.

## 11. What was not verified

Coolify's live state; contents of 15 other repositories; Google Workspace, HubSpot and Twilio accounts; the legacy Supabase project; Supabase plan tier and actual costs; row counts are exact for the HSCS tables and planner estimates (may be stale) for the others.
