# Professional Revenue Center (PRC) — Phase 0 audit, architecture and MVP status

Date: 2026-12-16. Status: **foundation built and tested locally; nothing deployed, no migration applied.**

## 1. Infrastructure audit (read-only)

| Item                     | Finding                                                                                                                                                                                                                                            |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GitHub                   | Session access is limited to `hl-bos-platform`. A separate `professional-revenue-center` repo could not be created or reached, so PRC lives in this monorepo (`apps/professional-revenue-center`, `packages/prc-core`). It can be split out later. |
| Supabase                 | Four projects in one org: HL-BOS Core, Venuewise Platform, Herman Legacy Business Platform, HSCS Driver Recruitment. **No dedicated PRC project exists.** Creating one may add cost → needs approval. Nothing was changed.                         |
| Coolify                  | `coolify.aipersonax.com` returned 502 "upstream request failed" during the audit. Server CPU/RAM/disk and existing app load are **unknown**. Not modified.                                                                                         |
| Reusable                 | Next.js 16 / React 19 / zod / Supabase catalog pins, the standalone Dockerfile pattern (`apps/ats-resume-optimizer`), the `prc`-style schema + RLS test approach.                                                                                  |
| ChatGPT task `6aaf4d07…` | Not reachable from here; not changed. It connects through the ingestion contract below once a credential is issued.                                                                                                                                |

## 2. Architecture

Next.js (server-side API + UI) in Docker on Coolify; Supabase Postgres + Auth; all rules that protect data live in Postgres RLS. Pure logic lives in `@hl-bos/prc-core` (no I/O, fully unit-tested): ingestion schema, legacy WNY adapter, duplicate fingerprint, transparent scoring, revenue accounting, scenario calculator, seed leads.

**Access model — recommendation:** one host (`careers.hermanlegacygroup.com`) with per-user sign-in, each user bound to their own workspace by RLS. Per-user subdomains add DNS/certificate work and no security: isolation comes from the database, not the URL. `keith.` / `michelle.` can be added later as redirects.

## 3. Repository structure

`packages/prc-core` (engine) · `apps/professional-revenue-center` (Next app, API routes) · `apps/professional-revenue-center/db/migrations` (PRC own lineage: `prc_0001`, `prc_0002`; deliberately NOT in `supabase/migrations`, whose numbering and drift check belong to HL-BOS Core) · `…/db/tests` (isolation tests).

## 4. Database (built: PRC migrations prc_0001/prc_0002; roles prc_app/prc_user)

`workspaces`, `workspace_members`, `discovery_batches`, `opportunities`, `opportunity_status_history`, `revenue_records`, `discovery_credentials`, `audit_logs`. Every workspace-owned row carries `workspace_id`; `workspace_members` links users to workspaces; history/revenue/opportunity rows reference their workspace and (where relevant) opportunity.
**Not yet built** (the rest of spec §21): profiles, applications + activities, consulting engagements, contracts, recruitment, time entries, invoices, calendar, notifications, preferences, platform directory.

## 5. Isolation strategy

Default deny; `prc.is_member()` policies; `workspace_id` immutable by trigger; column-level UPDATE grants so members cannot edit ownership fields; membership writable only by service role; credentials and audit logs have RLS and **no policies** (service role only); audit append-only.

## 6. Discovery API contract (v1)

`POST /api/v1/discovery/import` — `Authorization: Bearer <credential>`, optional `Idempotency-Key`, `X-Dry-Run: 1`. Body `{ "batch": {"source","label"}, "records": [ … ] }` (≤500). Rows are validated one by one; accepted / duplicate / rejected counts and a per-row report return. Legacy WNY scan rows (`title, employer, location, base, mode, relocation, source, low, high, comp, requirements, gaps, notes`) are accepted and mapped, always unverified. `GET /api/v1/discovery/instructions` (built) and `GET /api/v1/health` (built). `GET …/batches[/:id]` **not built**.
Example:

```
POST /api/v1/discovery/import   Idempotency-Key: 2026-12-17-keith
{"batch":{"source":"chatgpt-task"},"records":[{"external_source_id":"x1","employer":"Acme","title":"Logistics Expert","category":"ai_expert_contract","comp_min":60,"comp_max":90,"comp_unit":"hourly"}]}
→ 201 {"batch_id":"…","counts":{"accepted":1,"duplicate":0,"rejected":0},"report":[]}
```

**Current live behaviour:** the import route returns `503 persistence_not_configured`. The logic (auth, expiry/revocation, scope, workspace binding, idempotency, duplicates) is implemented and tested in `prc-core` against an in-memory store; the Supabase-backed store is not written.

## 7. Deployment (Coolify) — plan only

Dockerfile modelled on ats-resume-optimizer (not yet created for PRC), HTTPS via Coolify, `/api/v1/health` as health check, Supabase backups, rollback = redeploy previous image. No server, DNS or HLG app was touched.

## 8. Environment variables (proposed)

`PRC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `PRC_SUPABASE_SERVICE_ROLE_KEY` (server only, never in browser), `PRC_RATE_LIMIT_PER_MIN`.

## 9. Cost

$0 if PRC shares an existing Supabase project and the existing Coolify server. A dedicated Supabase project may cost extra — **decision needed**.

## 10. Proven so far (run locally)

- `prc-core`: 28 tests pass, typecheck clean (scoring, hard disqualifiers, dedupe, legacy mapping, idempotency, credential expiry/revocation/scope/cross-workspace, revenue separation, the $158,400 scenario, seed integrity).
- PRC migrations: 25+12 isolation assertions pass on local PostgreSQL 16 (Keith/Michelle isolation, anon denied, re-homing and ownership edits refused, credentials unreadable, audit append-only). Deliberately breaking `is_member` made 9 of them fail, so they do detect broken isolation.
- Next app builds.

## 11. Risks / blockers (need Keith)

1. Which Supabase project (or approve a new one) → needed before applying the PRC migrations.
2. Coolify was unreachable (502) → server capacity unverified.
3. Authentication deviation (flagged for owner): PRC uses its own accounts (scrypt-hashed passwords, hashed session/invitation tokens) rather than Supabase Auth, so it shares no auth pool with other HLG apps and needs no SMTP. Switching to Supabase Auth would be a rework; email confirmation by Michelle needs an email sender (not configured).
4. A discovery credential must be issued by Keith's approval before the ChatGPT task can post.

## 12. MVP plan, in order

Apply PRC migrations (after approval) → Supabase store + credential issuing → sign-in + workspace dashboards → seed loader → application/consulting pipelines UI → revenue UI + scenario page → Dockerfile/Coolify deploy → remaining tables. **Not built yet: all UI beyond the status page, auth, PWA, notifications, calendar, contracts, interview center.**
