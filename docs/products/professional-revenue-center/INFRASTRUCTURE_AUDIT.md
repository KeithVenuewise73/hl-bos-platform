# Infrastructure Audit (read-only) - Professional Revenue Center

> Sanitized for commit: project references are shortened, and no keys, passwords, tokens, connection strings, personal emails or private communications are included. Figures are as observed on 2026-12-17; costs and backup status could not be verified with the available tools.

Audit date: 2026-12-16. Method: Supabase MCP read tools, read-only SELECTs (counts and sizes only, no row contents), repo grep, GET-only curl. Nothing was created, paused, migrated or modified. Figures marked UNKNOWN could not be obtained from the available tools.

## Part A - Supabase

Organization `ihts…(redacted)` (": Herman Legacy Software Ventures"): plan = **pro** (tier_pro). 4 projects, all ACTIVE_HEALTHY, all Postgres 17, GA release channel.

### HL-BOS Core - `mvvt…(redacted)`

| Item                               | Value                                                                                                                                                                                      |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Region / PG                        | us-west-2 / 17.6.1.141                                                                                                                                                                     |
| Created                            | 2026-07-16                                                                                                                                                                                 |
| DB size                            | 763,268,243 bytes (~728 MiB)                                                                                                                                                               |
| Tables                             | 355 user tables across ~43 schemas (largest: vstudio 22, auth 27, review 14, ats 17, discovery 19, hlvs 19, fleet 15, barberos 14, dma 28)                                                 |
| Row indicators (pg_stat estimates) | vstudio ~224k, review ~24.7k, jobscout ~1.5k, identity ~570, audit ~486, events ~270; storage metadata ~123k rows                                                                          |
| auth users                         | 3                                                                                                                                                                                          |
| Storage objects                    | ~123,000                                                                                                                                                                                   |
| Migrations                         | 126 (last version 20261203092251, hlbos_0061_review_shop)                                                                                                                                  |
| Edge functions                     | 16 ACTIVE (media-review, voice-inbound, voice-status, sms-inbound, hlvs, hlvs-probe, site, team-gallery, discovery-run, jobscout-* x6)                                                     |
| Branches                           | 3 listed: main; hlbos-m1-portfolio (created 2026-07-19); agency-os-core (created 2026-12-16, status MIGRATIONS_FAILED)                                                                     |
| Repo users                         | Many: apps/control-center, apps/hl-bti, apps/jersey-sort, apps/ats-resume-optimizer, packages/date-sort, packages/catalog, supabase/migrations; 71 docs mention it. Canonical per ADR 0001 |
| Production data?                   | Yes, strong indicator (large storage/object counts, review/vstudio rows, live edge functions)                                                                                              |
| Actively required                  | Yes - canonical platform database                                                                                                                                                          |
| Spare capacity vs Pro limits       | 8 GB DB included on Pro: ~0.7 GB used (~9%). Storage/egress/compute size UNKNOWN from tools                                                                                                |

### Venuewise Platform - `urwn…(redacted)`

| Item              | Value                                                                                                 |
| ----------------- | ----------------------------------------------------------------------------------------------------- |
| Region / PG       | us-east-1 / 17.6.1.121                                                                                |
| Created           | 2026-05-17                                                                                            |
| DB size           | 72,920,211 bytes (~70 MiB)                                                                            |
| Tables            | 158: public 104, auth 27, gametracker 8, storage 10, realtime 3, cron 2, net 2, vault 1, migrations 1 |
| Rows (estimates)  | public ~9,045; gametracker ~626; cron ~1,887                                                          |
| auth users        | 7; storage objects 2                                                                                  |
| Migrations        | 121 (20260618063825 to 20261201053246)                                                                |
| Edge functions    | 22 ACTIVE (Stripe checkout/webhook/portal, SMS, workflow-_, form-_, document-*, etc.)                 |
| Repo users        | packages/catalog/src/factory-registry.ts only (registry reference); 13 docs. No app code uses the ref |
| Production data?  | Likely yes (Stripe functions, 9k rows, 7 users, recent migrations to 2026-12-01)                      |
| Actively required | Likely - separate Venuewise product; do not touch                                                     |
| Capacity          | ~1% of 8 GB DB                                                                                        |

### Herman Legacy Business Platform - `bkfs…(redacted)`

| Item              | Value                                                                                       |
| ----------------- | ------------------------------------------------------------------------------------------- |
| Region / PG       | us-east-1 / 17.6.1.127                                                                      |
| Created           | 2026-05-30                                                                                  |
| DB size           | 30,280,851 bytes (~29 MiB)                                                                  |
| Tables            | 216: hscs_glp 85, hlvs 59, public 19, auth 27, jobscout 5, dpi 4, storage 10                |
| Rows (estimates)  | hscs_glp ~2,005; hlvs ~865; public ~2,482                                                   |
| auth users        | 2; storage objects 0                                                                        |
| Migrations        | 79 (20260617023619 to 20261118233923)                                                       |
| Edge functions    | 11 ACTIVE (brand-scan, sam-sync, daily-brief, score-opportunity, etc.)                      |
| Repo users        | packages/catalog/src/app-registry.ts only; 18 docs. Referenced elsewhere as legacy          |
| Production data?  | Modest data (~5k rows, 2 users); production status UNKNOWN                                  |
| Actively required | UNKNOWN. Repo docs describe the legacy project as out of scope; CLAUDE.md says do not touch |
| Capacity          | under 1% of 8 GB                                                                            |

### HSCS Driver Recruitment - `mgtv…(redacted)`

| Item              | Value                                                                  |
| ----------------- | ---------------------------------------------------------------------- |
| Region / PG       | us-east-1 / 17.12.0.000                                                |
| Created           | 2026-11-19                                                             |
| DB size           | 12,334,771 bytes (~12 MiB) (baseline Supabase size; essentially empty) |
| Tables            | 61 (public 19 + Supabase system schemas)                               |
| Rows              | public total ~1; 0 auth users; 0 storage objects                       |
| Migrations        | 4 (20261119020140 to 20261202234937)                                   |
| Edge functions    | 0                                                                      |
| Repo users        | None (0 mentions of the ref anywhere in repo or docs)                  |
| Production data?  | No evidence of any                                                     |
| Actively required | UNKNOWN; no repo consumer; appears a newly-created, near-empty project |
| Capacity          | negligible usage                                                       |

## PRC cost conclusion

- Plan: Pro. No Supabase MCP tool exposes organization billing, compute size per project, or a project-creation price quote without creating the project (`create_project` is the quoting path and was deliberately not called because it creates a resource). **Exact incremental cost: not determinable from tools.**
- Evidence on spend: the org already has 4 active projects. Pro includes a monthly compute credit that covers roughly one small-compute project; every additional active project is billed for its compute. Therefore a new dedicated PRC project **cannot be shown to be free**, and on the standard Pro model it would add recurring cost.
- Publicly documented pricing (UNVERIFIED, from memory, may have changed): Pro base $25/month per organization; a Micro-compute project about $10/month each; larger computes cost more; preview branches are billed hourly (about $0.01344/hr, ~$10/month if left running). Under these figures, one more Micro project adds about **$10/month** (unverified). Compute sizes of the existing projects are UNKNOWN, so the current bill cannot be computed.
- Alternatives that avoid new spend: (a) use a PRC schema inside HL-BOS Core (the established pattern; 43 schemas already, 0.7 GB of 8 GB); (b) reuse HSCS Driver Recruitment, but only if its owner confirms it is unneeded (it was created 2026-11-19 and may be in use for an unrecorded purpose, so this is not recommended without confirmation).
- Related cost note: a preview branch `agency-os-core` (project ref wzbe…(redacted)) was created today with status MIGRATIONS_FAILED; branches accrue hourly charges. Worth confirming it is intended.

## Part B - Coolify (coolify.aipersonax.com)

Tests run 3 times (18:13:33, 18:13:47, 18:14:00 UTC), 6 GET paths each: `/`, `/api/v1/version`, `/api/v1/healthcheck`, `/api/health`, `/api/v1/servers`, `/api/v1/applications`.

Result: 18 of 18 requests returned the identical response (not intermittent):

```
HTTP/1.1 200 Connection Established        <- proxy CONNECT tunnel accepted
HTTP/1.1 502 Bad Gateway
Content-Type: text/plain; charset=utf-8
X-Content-Type-Options: nosniff
Content-Length: 23
Connection: close

upstream request failed
```

Other evidence:

- The response headers carry no `Server`, `Via`, Traefik, Caddy or Coolify markers, and the body is a 23-byte plain-text string, not a Coolify/Traefik error page. The TLS certificate seen by curl was issued by `CN=CCR agent-proxy interception CA (production) 2026-08; O=Anthropic`, i.e. the session proxy terminates TLS and issues the 502 itself. The origin's real certificate was therefore never seen.
- `getent hosts coolify.aipersonax.com` returned nothing, and a direct `openssl s_client -connect` failed with `Name or service not known` (the sandbox has no direct DNS or egress; only the proxy is reachable). `dig` is not installed.
- Control: GET `https://mvvt…(redacted).supabase.co/` through the same proxy returned 404 from Supabase, so the proxy works for other hosts.
- No `[agent-proxy]` lines appeared in output (the commands did not fail at the curl level, so none was emitted).
- No API data was obtained, so no servers, applications or resource info could be listed.

Classification (by evidence):

| Candidate                           | Assessment                                                                                                                                      |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Coolify service availability        | Possible (origin down/unreachable) - cannot distinguish                                                                                         |
| Reverse proxy config (Traefik)      | Unlikely as the source: the 502 body is not Traefik's ("Bad Gateway" text) and comes from the agent-proxy                                       |
| Server resource utilisation         | Cannot be determined                                                                                                                            |
| DNS                                 | Possible - the proxy may fail to resolve or connect to the origin; sandbox cannot resolve independently                                         |
| HTTPS certificate                   | Cannot be determined (origin cert not observable through TLS interception)                                                                      |
| Network connectivity                | Most consistent: the proxy's upstream leg to the origin fails ("upstream request failed"), whether from origin down, firewall, or egress policy |
| Authentication / access restriction | Not indicated: a 401/403 would be expected from Coolify itself; the credential injection could not be verified                                  |

Most defensible statement: the failure is between the session proxy and the Coolify origin, consistent across all paths and all three runs; it is not an application-level error from Coolify. The origin cause (down host, DNS, firewall, cert) is not distinguishable from here.

## What I could not determine

- Actual Supabase invoice, per-project compute size, add-on charges, and the exact price of one more project (no billing/cost tool; `create_project` quote not requested because it creates a resource).
- Whether the legacy projects (Herman Legacy Business Platform, HSCS Driver Recruitment, Venuewise) are in real production use beyond row counts and repo references; storage size in bytes, egress, auth MAUs.
- Row counts are planner estimates (`pg_stat_user_tables.n_live_tup`), not exact `count(*)`.
- Security/performance advisors were not run (out of scope of the questions asked).
- Coolify: origin DNS record, the origin's TLS certificate, server CPU/RAM/disk, Traefik config, whether Coolify itself is running, whether the failure is intermittent over a longer window, and the list of servers/applications.
