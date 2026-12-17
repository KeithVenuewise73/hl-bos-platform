# 79 — Agency OS: Phase 2 capability audit

Date: 2026-12-17. Read-only audit of this repository, the Driver Recruitment repo, the HSCS-GLP repo and the unmerged Revenue Center branch. Nothing was changed outside the repository docs.

Legend: **Built** = code exists and has tests. **Schema only** = tables or rules exist, nothing calls them. **Plan** = documented, no code. **Missing** = nothing found.

## 1. Capability matrix

| Required capability                                      | Status                                         | Where it lives / what is missing                                                                                                                                                                                                                                                     |
| -------------------------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| One company record, many opportunities, no duplicates    | **Schema only** (verified on branch, CI green) | `agency.companies`, `company_identifiers`, `opportunities` (0062). Duplicate prevention by identifier. Not applied to production.                                                                                                                                                    |
| Shared prospect database with division pipelines         | **Schema only**                                | 11 divisions, stages, one active claim per company (0062). No screen.                                                                                                                                                                                                                |
| Executive dashboard                                      | **Missing**                                    | `agency.revenue_summary` returns the numbers (0066). `apps/executive-portal` and `apps/control-center` exist but show nothing from Agency OS.                                                                                                                                        |
| Daily action center                                      | **Schema only**                                | `agency.daily_actions` (0066). No screen.                                                                                                                                                                                                                                            |
| Discovery of prospects                                   | **Built, different shape**                     | `packages/presence-scanner` (CSV or pasted list import, optional Google Places, dedupe, qualification, scoring) works for local businesses. It writes its own prospect records, not `agency.*`. Needs an adapter.                                                                    |
| AI qualification                                         | **Partly built**                               | Presence scoring and qualification are rule based with evidence. `ai-gateway` edge function and `ai.*` schema exist. No Agency OS qualification prompt, and none is needed before the first outreach.                                                                                |
| Business Discovery Playbook integration                  | **Not found**                                  | No document or code with that name exists in any of the three repos. What does exist is the Business Discovery Engine (`discovery.*`, migrations 0020 and 0022: profiles, evidence, maturity scoring, website scans). Keith: is the Playbook a separate document? If so, provide it. |
| Configurable catalogs, pricing components, payment terms | **Schema only** (verified)                     | 0063. Launch prices are seeded inactive and provisional. Nothing is activated.                                                                                                                                                                                                       |
| Prospect-specific recommendations                        | **Plan**                                       | BTI growth map and `discovery.recommendations` exist for the business-maturity case. No mapping from an Agency OS company to a recommended offering.                                                                                                                                 |
| Contact and decision-maker management                    | **Schema only**                                | `agency.contacts` with role title, source, suppression check on import. No decision-maker flag yet.                                                                                                                                                                                  |
| Outreach campaigns, human approval, suppression, audit   | **Schema only** (verified)                     | 0066: campaigns, drafts, approval, unsubscribe, 30-day repeat block, append-only `outreach_events`. **No send path by design.**                                                                                                                                                      |
| Email sending                                            | **Missing**                                    | `supabase/functions/_shared/comms/email.ts` is an inert stub that throws `email_provider_not_configured`. No provider chosen.                                                                                                                                                        |
| Email history, reply detection                           | **Missing**                                    | `comms.messages` exists in schema (0019, never applied to a live project). Nothing reads a mailbox. Reading Gmail needs Keith's grant.                                                                                                                                               |
| Follow-up scheduling                                     | **Schema only**                                | `agency.follow_ups` and `daily_actions` (0066). No reminders delivered.                                                                                                                                                                                                              |
| Proposals and contracts                                  | **Partly**                                     | `agency.quotes` (0063). `sales.proposals` and `sales.agreements` exist in schema (never applied). No document generation, no signature flow, no counsel-approved templates.                                                                                                          |
| Placement and retention tracking, partner commissions    | **Schema only** (verified)                     | 0064 and 0065. Candidate data excluded by design.                                                                                                                                                                                                                                    |
| Potential, contracted, earned, collected revenue and MRR | **Schema only** (verified)                     | `agency.revenue_summary` (0066); `recurring_revenue` table. Collected revenue has no feed: nothing records a payment yet.                                                                                                                                                            |
| Payment collection                                       | **Missing**                                    | `billing-webhook` function and `billing.*` schema exist (0015, 0016); I did not verify they are wired to a live payment account.                                                                                                                                                     |
| Import from existing ChatGPT discovery automations       | **Plan**                                       | `agency.import_prospects` (0066) accepts up to 1,000 rows and stores facts as "inferred". The Revenue Center handoff reports 850 prospects in `service-pool.json`, 4 CRM files and 5 reviews. **That export is not in any repo I can read, so I have not seen the data.**            |
| Professional Revenue Center kept independent             | **Honoured**                                   | No shared tables or keys with `revenue-center/` (section 3).                                                                                                                                                                                                                         |

## 2. Assets that can be reused

- `packages/presence-scanner`: import parsing (`import.ts`, 200-row limit), dedupe, qualification with reviewer override, evidence on every score.
- `packages/site-builder` and the console demo pages: generate a private demo site for a prospect. Useful for the website-sales track.
- `comms.*` (consent, suppression, templates, sender identities) and `identity`, `audit`, `events`, `ai`, `workflows`: the shared spine Agency OS already builds on.
- `apps/hscs-website`: public HSCS site, homepage only plus `/request-an-assessment`. No intake backend, no payment. Its page promises an assessment; nothing behind it takes a request yet.
- `docs/products/hscs-commercial-foundation`: the ideal customer profile, buyer personas and service ladder used in doc 80.
- FMCSA public census access (verified earlier): 51,118 active carriers with at least 20 power units and a public email; 1,892 in NY.

## 3. Professional Revenue Center

The `revenue-center/` branch has its own `revenue` schema (organisations, prospects, CRM businesses, catalog items, offers, proposals, follow-ups). It overlaps Agency OS in concept. Its destination (new project or schema in Core) is undecided and its migration is built so the gated workflow cannot apply it.

Recommendation: keep it separate as instructed. Do not merge tables. The one-way, manual bridge is a file export from that system into `agency.import_prospects` for commercial prospects only. Its own handoff lists the 850-prospect pool as ChatGPT/BTI output; whether those are HSCS prospects or professional-network contacts must be decided by Keith before import, so that professional contacts are not loaded into the commercial pipeline.

## 4. Gaps in order of revenue impact

1. A way to get real HSCS prospects into the pipeline (importer plus source).
2. A review screen to approve drafts one by one.
3. A way to send an approved message and keep a record. Lowest-risk first step: Keith sends from his own mailbox using the approved text, and the console records "sent" by hand. That needs no new subscription and no automation.
4. An assessment intake and prepayment path ($495 before work starts).
5. A proposal template for follow-on consulting.
6. Dashboard.

Detail and sequence are in doc 80.

## 5. Risks found in this audit

- The HSCS website advertises a request-an-assessment page with no backend. Any visitor who submits has nowhere to go. Confirm what the page does today before driving traffic to it.
- Email authentication: none of the four domains has DMARC. Two lack SPF. Sending cold email from them risks the domains' reputation.
- Every existing sending component is inert, which is correct. Nothing in this audit found anything able to send external mail today.
- `comms` and `sales` schemas have never been applied to a live project, so Agency OS's suppression check against `comms.suppression` has nothing to read in production until they are.
