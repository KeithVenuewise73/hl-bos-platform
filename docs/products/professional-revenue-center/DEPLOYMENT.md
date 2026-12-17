# PRC deployment package (Coolify) — status: prepared, NOT deployed

## What has been verified (and what has not)

| Item                                                                                                                                                                                                                                                                                                         | Status                                                                                                          |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| Production build (`next build`, standalone output)                                                                                                                                                                                                                                                           | **Verified** locally                                                                                            |
| Runner-stage layout of the Dockerfile reproduced by hand (standalone + static + public, empty environment): server starts, `/api/v1/health` answers (503 `database: not_configured` without a DB, as designed), `/login` 200, `/dashboard` unauthenticated → 307 `/login`, import without credential refused | **Verified** (not inside Docker)                                                                                |
| `docker build`                                                                                                                                                                                                                                                                                               | **NOT run** — no Docker daemon in the engineering environment. First real build happens on the Coolify server   |
| Deployed on Coolify / HTTPS / DNS                                                                                                                                                                                                                                                                            | **Not done** (Coolify unreachable from the engineering environment through its proxy; you verify the dashboard) |

## Dockerfile review (`apps/professional-revenue-center/Dockerfile`)

Two-stage, Node 22 slim; build context = repository root; runs as non-root `app`; no secrets baked in; port 4700;
`HEALTHCHECK` calls `/api/v1/health`. `.dockerignore` excludes `.git`, `node_modules`, `.env*`. No changes needed after review.
Residual risks: base image not pinned by digest; `pnpm install` needs registry access during build (normal for Coolify).

## Coolify application settings

- Source: this GitHub repository, branch to be chosen at release (never `main` directly unless the merge was approved).
- Build pack: **Dockerfile**; Dockerfile location `apps/professional-revenue-center/Dockerfile`; base directory `/` (repo root).
- Port: `4700`. Health check path: `/api/v1/health` (expects 200; 503 means "app up, database not reachable").
- Domain: `https://careers.hermanlegacygroup.com` (Coolify issues the Let's Encrypt certificate once DNS points at the server).
- Resources: modest (≈256–512 MB RAM). Confirm the server has headroom in Coolify → Server → Resources **before** deploying.
- Do not touch existing applications, proxy or server settings.

## Environment variables (set in Coolify's secret store — never in the repo, chat or docs)

| Name               | Value                                                                                                                                                                                                                                |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `PRC_DATABASE_URL` | Connection string for role `prc_app` on the **session-mode** pooler (IPv4, port 5432), user `prc_app.<project-ref>`. The `prc_app` password is chosen by the owner when the migrations are applied and entered directly into Coolify |
| `PRC_PUBLIC_URL`   | `https://careers.hermanlegacygroup.com`                                                                                                                                                                                              |

## Secure account and credential delivery (no secrets in repo/chat/reports)

- Invitations are created with the `admin` script by the operator; the one-time link is given to its owner directly (in person / direct secure message from the owner's own session), never committed or pasted into reports.
- Discovery credentials are created by the signed-in owner in **Settings → Discovery credentials**; the token is shown once on screen to that person, who enters it into the ChatGPT automation's secret field. Revoke/rotate from the same page.

## Backups (open requirement — not resolved)

The engineering tools cannot see backup status or plan for the target project. Before the permanent migration, the owner confirms
in the Supabase dashboard (project → Database → Backups) that a backup or point-in-time recovery exists, or authorises an
alternative (a logical dump of the existing schemas taken by the owner/CTO). The PRC change itself is additive and reversible (rollback below), but it is not treated as backup-free.

## Rollback

- **Application:** in Coolify redeploy the previous successful deployment, or stop the PRC application. No other application is affected.
- **Database:** `drop schema prc cascade; drop role prc_app; drop role prc_user;` (reviewed in `MIGRATION_REHEARSAL.md`; nothing else references PRC).
- **DNS:** remove the single `careers` record. Nothing else changes.

## Order of operations once approved

1. Owner confirms backup + approves permanent apply → apply `prc_0001`, `prc_0002` only → re-run isolation assertions on the project (rolled-back, synthetic data).
2. Set `prc_app` password; add env vars in Coolify; deploy; check health.
3. Owner verifies DNS destination → record created → HTTPS verified.
4. Create invitations for Keith and Michelle; each signs in.
5. Run the 8 integration tests (`DISCOVERY_API.md`); integration is "operational" only after an authorised worker completes one end-to-end.
