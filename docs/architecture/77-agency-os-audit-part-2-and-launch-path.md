# 77 — Agency OS: Audit Part 2, Proposed Migrations and the Shortest Path to Paying Customers

**Owner:** Keith Herman, CEO · **Author:** Claude (engineering) · **Date:** 2026-12-16
**Status:** FOR APPROVAL. Everything below was read-only. **No production database was changed, no email was sent, no DNS or mailbox setting was touched.** Continues doc 76.

## 0. Headlines

1. **There is no FMCSA carrier data inside HLG yet.** The Driver Recruitment repository is a skeleton (README, 4 docs, an empty migrations folder). Its live database has 19 tables and **0 rows in all of them** (exact counts: carriers 0, carrier_contacts 0, suppressions 0, candidates 0, import_runs 0). The FMCSA importer was never built. Nothing exists to "synchronize" with.
2. **The FMCSA data itself is public and reachable right now.** FMCSA's Company Census File (data.transportation.gov, dataset `az4n-8mr2`) holds **4,544,922 carrier records**, refreshed 2026-12-16. Of the active carriers with 20 or more power units, **51,118 publish an email address**; **1,892 of those are in New York**. (Counts taken from the live API today. Some of my other count queries were rate-limited, so I am only quoting the two that returned.)
3. **Two rules collide, and it is your decision.** The Driver Recruitment product's own independence rules (docs/02-independence.md) forbid views, functions, jobs or webhooks that read its data from another product, and forbid a shared carrier prospect CRM. My doc 76 proposed a read-only view of its `carriers` table. **That proposal was wrong for this repo; I withdraw it.** See §2.
4. **Schema drift in Driver Recruitment:** its docs say the database is empty with no schema, but the live project has 19 tables with row-level security on. Someone applied a schema from outside the repository. I did not read any candidate rows. Needs reconciling before anything is built there.
5. **Email is not ready to send.** All four domains I checked have Google mail and a DKIM key, but **none has a DMARC record**, and two have **no SPF record**. Fixing this is a DNS change only you (or your DNS host) can approve; I did not touch it.
6. **The fastest first revenue is Herman Legacy Digital** (local businesses; the scanner and website-demo builder already exist), followed by an HSCS Operational Assessment campaign to New York carriers.

## 1. Repository inventory (read-only)

| Repository                                                                                                                                                                      | Visibility | Last push  | What it is                                                                                                                                          | Relevance                                                                                                   |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `hl-bos-platform`                                                                                                                                                               | public     | today      | HL-BOS Core monorepo: 14 apps, 15 packages, 62 migrations, 77+ DB tests                                                                             | The platform Agency OS lives in                                                                             |
| `hscs-driver-recruitment`                                                                                                                                                       | private    | 2026-12-02 | **Skeleton only**: docs + empty migrations folder                                                                                                   | No code, no data; independence rules                                                                        |
| `HSCS-GLP`                                                                                                                                                                      | private    | 2026-11-04 | Government logistics platform (React/Vite, 12 edge functions, 71 tables in `hscs_glp` schema). Has a carrier network and carrier verification views | Lives on the **legacy** Supabase project (out of scope); a possible source of carrier data I cannot inspect |
| `herman-supply-chain`                                                                                                                                                           | public     | 2026-08-09 | Static marketing site (www.hermansupplychainsolutions.com), assessment + KPI pages                                                                  | HSCS lead-capture asset                                                                                     |
| `hermanlegacygroup`                                                                                                                                                             | public     | 2026-06-26 | Static site (hermanlegacygroup.com), partner + portfolio pages                                                                                      | HLG front door                                                                                              |
| `5star-sports-media`                                                                                                                                                            | public     | 2026-12-03 | Static site + academy, galleries, admin pages (5starsportsmedia.com); uses Supabase and mail functions                                              | Sports media division                                                                                       |
| `homehuddle`                                                                                                                                                                    | public     | 2026-11-24 | HomeHuddle/FacilityHuddle/CoachesHuddle apps (venuewise.net)                                                                                        | Sports tech; Venuewise live data                                                                            |
| `hl-jobscout`                                                                                                                                                                   | public     | 2026-10-24 | JobScout: employer career-site scanner                                                                                                              | Hiring-signal source (82 companies, 412 jobs in Core)                                                       |
| `characterstudio`, `5starcommunityevents`, `5stargrowthsolutions`, `laurieandlewcommunitynetwork`, `hermanlegacyfoundation`, `ddhhomeservices.com`, `coaches-huddle-chrismazzu` | mixed      | various    | Not opened (outside the list you named, or small sites)                                                                                             | Not audited                                                                                                 |

**Not found as a repository:** HLG Revenue Center, SalonAI, a standalone Transportation software repo, a Hockey Intelligence repo. In Core: `apps/herman-legacy-digital`, `apps/hl-bti*` and `packages/bti-*` (Venuewise hockey intelligence), `services`/`fleet` schemas, and SalonAI-style `serviceos` tables. The **Professional Revenue Center** was not in any repo or database I could see, so it is untouched and unreviewed; it stays separate as you directed.

**Existing outreach/AI code found:** Core `comms.*` tables (consent, suppression, templates, sender identities; never used), Presence Scanner (scoring, qualification), site-builder (prospect demos). `5star-sports-media` and `homehuddle` contain email-sending code for their own forms; A pattern scan of the 7 cloned repositories found no real API keys (the only `sk-ant-` strings are a scanner pattern and placeholder examples in HSCS-GLP docs); values are not reproduced here.

## 2. FMCSA data location and what can be shared

| Question                                            | Answer                                                                                                                                                                                                                                                                                                                                                          |
| --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Where is carrier data today?                        | Nowhere inside HLG that I can reach. Driver Recruitment tables are empty. HSCS-GLP's carrier network is in the legacy project, which I did not open                                                                                                                                                                                                             |
| Table names                                         | Driver Recruitment: `carriers`, `carrier_contacts`, `carrier_prospect_state`, `carrier_verifications`, `suppressions`, `import_runs`, `job_openings`, `opening_requirements`, `candidates`, `applications`, `screenings`, `screening_checks`, `submissions`, `employer_orgs`, `employer_members`, `profiles`, `user_roles`, `audit_events`, `app_settings` (19) |
| Fields the public FMCSA file offers                 | USDOT number, MC/docket numbers, legal and DBA name, status, **power units, truck units, fleet size, total drivers, CDL drivers**, carrier operation, classification, physical and mailing address, state/city/zip, phone, **email**, officers, cargo types, MCS-150 date, safety rating, crash rate, hazmat flag, mileage                                      |
| Existing importer/sync                              | None                                                                                                                                                                                                                                                                                                                                                            |
| Can Agency OS "reference" the recruitment database? | **Not under its own rules** (no views/RPCs/jobs/webhooks across products, no shared carrier CRM)                                                                                                                                                                                                                                                                |

**Recommendation.** Do not link the two databases. Instead:

1. Agency OS imports the **public** FMCSA file straight into `agency.companies` (identifier: USDOT number), with source and import date on every record. This is not copying HLG's database; it is reading a government dataset.
2. Driver Recruitment keeps building its own carrier list from the same public file, independently, when its phase 2 starts. A **pure-code FMCSA parser package** (no data, no credentials) could be shared, which its rule 4 permits once listed in its independence doc.
3. Candidate (driver applicant) data **never** enters Agency OS. Agency OS records a placement only as: carrier, driver classification, dates, fee, status, and an opaque reference, never a name or document.

**Decision for you:** your direction ("one company record, no duplicate companies") and Driver Recruitment's rule 3 ("no shared carrier prospect CRM") point opposite ways. My recommendation: **Agency OS owns carrier prospects for all commercial outreach; Driver Recruitment remains the candidate and job-board system.** That means amending rule 3 in that repo, which only you can approve.

## 3. Database inventory (Supabase)

| Project                 | Tables                         | State                                                                 |
| ----------------------- | ------------------------------ | --------------------------------------------------------------------- |
| HL-BOS Core             | ~300 in 36 schemas, RLS on all | Live; now also a branch `agency-os-core` with the new `agency` schema |
| Venuewise Platform      | 112                            | Live, real family/player data; untouched                              |
| HSCS Driver Recruitment | 19                             | Empty; schema not in the repo (drift)                                 |
| Legacy (156 tables)     | n/a                            | Not touched                                                           |

## 4. Reusable HL-BOS Core capabilities

Unchanged from doc 76 §2.2, plus: the new `agency` schema (12 tables, 5 permission-checked write functions, 18 passing local tests). Reuse targets for the launch: Presence Scanner (website quality, scoring with evidence), site-builder (prospect demos), `comms` (consent/suppression/templates), `sales` (proposals/agreements), `billing`, `identity` roles, `audit`.

## 5. Google Workspace and email readiness

**What I could and could not see.** The connected Google tools expose one personal Gmail account and Drive; they do **not** expose Workspace administration (domains list, mailbox directory, aliases, service accounts, authorized third-party apps). I read no email content. I found no shared drives. So the mailbox, alias, service-account and integration inventory is **not available to me**; it needs either your Workspace admin export or an admin-level read-only authorization.

**Public DNS check (read-only) of the four domains tied to HLG repos:**

| Domain                         | Mail host | SPF              | DKIM (google selector) | DMARC       |
| ------------------------------ | --------- | ---------------- | ---------------------- | ----------- |
| hermanlegacygroup.com          | Google    | Present (`~all`) | Present                | **Missing** |
| hermansupplychainsolutions.com | Google    | Present (`~all`) | Present                | **Missing** |
| 5starsportsmedia.com           | Google    | **Missing**      | Present                | **Missing** |
| venuewise.net                  | Google    | **Missing**      | Present                | **Missing** |

Unknown: the domain for Herman Legacy Digital, and whether any other registered domain exists. Without DMARC, Gmail and Yahoo may junk bulk or cold mail. **Before any send:** add a DMARC record (start with monitoring only), add SPF to the two domains lacking it, use a dedicated sending mailbox per division, and warm up at 10–25 messages a day. These are DNS changes for you to approve.

## 6. Proposed schema additions (migrations 0063–0064, NOT applied anywhere)

Your pricing requirements (one-time, setup, monthly, annual, commission, deposit, custom quote; "starting at"; configurable; no code change for new offerings) mean pricing should be data. Proposed:

**0063 `agency_pricing_and_terms`**

- `agency.price_components` (offering_id, kind `one_time | setup | monthly | annual | commission | deposit | custom_quote`, `amount_cents`, `is_minimum` ("starting at"), `percent` for commissions/deposits, `active`, `effective_from`). Replaces the single `list_price_cents` column.
- `agency.payment_terms` (offering_id, deposit_percent, balance_due `on_completion | upfront | monthly`, `due_before_start`). Encodes 50/50 for websites, pay-before-start for the $495 assessment, deposit for projects.
- `agency.quotes` (company, opportunity, line items, status) for custom-priced work.
- Seed (only after you approve): the offerings in your list with the prices you stated, marked **provisional**.

**0064 `agency_placements_and_partners`** (Driver Recruitment commissions)

- `agency.placement_rules` (carrier company, driver classification, fee_cents, retention_days, commission_percent, agreement reference).
- `agency.placements` (carrier company, classification, opaque candidate reference, milestone dates, retention met on, commission eligible, paid on). **No personal data.**
- `agency.partners` and `agency.partner_agreements` for third-party recruiters and commission splits.

**Seed values from your instructions (all configurable, none hard-coded):** Standard website $995 + $49/month hosting, 50% deposit / 50% on completion; AI automation from $495 + from $149/month; HSCS Operational Assessment $495 paid before start; HSCS project consulting from $2,500 (deposit) and fractional operations from $2,000/month; driver placement from $1,500 per successful placement (provisional).

**Rollback for every migration:** each file ends with its own documented `DROP` block; the applied order is 0062 → 0063 → 0064, rolled back in reverse. Every migration is applied first to a branch, tested (pgTAP + local run), and presented to you before any production step. Production application remains a separate approval.

## 7. Integration architecture

```
 FMCSA public file ─┐
 Google Places/CSV ─┼─► agency.companies (one per business) ──► opportunities (one per offering)
 jobscout signals  ─┘        │                                       │
                       claim lock (one division at a time)     scored: readiness, speed to cash...
                                                                    │
 Driver Recruitment DB ✖ no link (independence rule)               ▼
 Candidate data        ✖ never enters                 outreach drafts ─► YOU approve ─► comms ─► Gmail
                                                                    │
 Professional Revenue Center ✖ separate           proposals/deposits ─► revenue_events (collected cash)
        └─(future) summaries only ──► HLG Executive Revenue Command Center
```

## 8. Security and rollback

- Every new table: forced RLS, no direct write grants, audited, tenant-isolated (verified on the branch and locally).
- No approval can send; delivery code does not exist yet and will ship disabled.
- Candidate, prospect and personal employment data stay in separate databases/schemas.
- No credentials were read, copied or printed in this audit.
- Legacy project and Venuewise production untouched; Driver Recruitment queried for counts only.

## 9. Cost estimates (estimates; confirm against your plans)

| Item                                                 | Monthly                                                                  |
| ---------------------------------------------------- | ------------------------------------------------------------------------ |
| Supabase branch for testing (hourly while it exists) | a few dollars; delete when done                                          |
| Supabase production (Core)                           | $0 extra if already on a paid plan; I cannot see your tier               |
| FMCSA data                                           | $0 (public; an optional free app token raises the rate limit)            |
| Google Places for local-business discovery           | ~$0–100, capped by budget alert                                          |
| AI drafting/scoring                                  | ~$20–100                                                                 |
| Email                                                | $0 on existing Workspace mailboxes; ~$0–50 optional address verification |
| Payments                                             | ~2.9% + 30¢ per card payment when revenue arrives                        |
| **Total to launch**                                  | **~$50–300/month, no new subscription required**                         |

## 10. Shortest path to paying customers

**Track A: Herman Legacy Digital (fastest, ~1–2 weeks to first outreach)**

1. You provide a Google Places key or a CSV of ~100 local businesses (WNY first).
2. I run the existing scanner, score website quality and online-booking gaps, and generate a private demo site for the top 10.
3. I produce personalized drafts; **you approve each one**; 10–25 a day.
4. Offer: $995 site, $49/month hosting, 50% deposit.

**Track B: HSCS Operational Assessment ($495, ~2–3 weeks)**

1. I import the 1,892 New York carriers (active, 20+ power units, email on file) into Agency OS.
2. Score by fleet size, driver count and safety indicators; shortlist ~100.
3. Drafts for approval; offer the $495 assessment, payment before start.

**Track C: Driver Recruitment ($1,500 per placement, after B starts)**
Same carrier pool. Because of the claim lock, a carrier targeted for the assessment is not also approached for recruitment until the first claim ends. Recruitment needs the carrier hiring-request flow and legal sign-off on the placement agreement, so it follows Tracks A and B.

**What blocks first send (in order):** DMARC/SPF fixed; sending mailbox chosen; physical business address and sender identity for the email footer; your approval of the first campaign's copy and recipients; a way to collect payment (invoice or Stripe link).

## 11. Decisions needed from you

1. **Carrier ownership:** amend Driver Recruitment's rule 3 so Agency OS owns carrier prospects (my recommendation), or keep carriers separate and accept duplicate effort.
2. **Approve migrations 0063/0064** (design above) for a branch, not production.
3. **DNS:** approve adding DMARC and SPF records (I can give your DNS host the exact values), or tell me who manages DNS.
4. **Sending mailbox** for Herman Legacy Digital and for HSCS, and a physical address for the email footer.
5. **Workspace admin read-only access**, or send me the user/alias list, so I can complete the mailbox inventory.
6. **Reconcile the Driver Recruitment schema drift:** tell me whether I may export its schema (structure only) into its repo.
7. Google Places key or a starting CSV for Track A.

## 12. Not verified

Professional Revenue Center; legacy project contents; 15 repos not opened; Workspace mailboxes/aliases/service accounts/integrations; Herman Legacy Digital's domain; FMCSA counts beyond the two quoted; Supabase plan tier and actual costs; whether branch replay of Core migrations (stopped at 0019) is a Supabase-side or history-drift problem.
