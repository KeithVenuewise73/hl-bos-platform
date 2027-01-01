# Application hosting

Updated 2027-01-01.

Keith reported, through the private mailbox, that the DigitalOcean server running Coolify was deleted on purpose and
that Render replaces it. Nothing in the repository creates, changes or deploys a hosting service.

## What was verified on 2027-01-01

Read from the Render account (read only):

| Service                                                              | Branch deployed             | Last deploy     |
| -------------------------------------------------------------------- | --------------------------- | --------------- |
| `hlg-professional-revenue-center` (web, Docker, free plan, Virginia) | `claude/jolly-knuth-0s3z5k` | `bd1d404`, live |

That is the only service. The account has no Render Postgres database. The public health address was **not** checked:
the engineering session's network settings do not allow that host.

## Not hosted anywhere we could verify

| App                     | Dockerfile | Note                                                     |
| ----------------------- | ---------- | -------------------------------------------------------- |
| `ace-hub`               | yes        | Needs a persistent disk at `/data`                       |
| `ats-resume-optimizer`  | yes        | Needs a persistent disk at `/data`                       |
| `executive-portal`      | yes        |                                                          |
| `herman-legacy-digital` | yes        | Intended domain `hermanlegacydigital.com`                |
| `hl-bti`                | yes        | Static site; intended domain `bti.hermanlegacygroup.com` |
| `hscs-website`          | yes        |                                                          |
| `venture-studio`        | yes        |                                                          |

The other apps in `apps/` are local tools (`control-center`, `date-sort`, `jersey-sort`, `game-cut`) or have no host
configuration here. Vercel and Supabase were not checked. DNS was not checked; any record still pointing at the
retired server is stale.

Render's free web services sleep when idle and have no persistent disk, so the two apps that need `/data` would need
a paid plan. That is a spending decision for Keith.

## Removed

`infra/recovery/` (the Coolify rebuild kit) and the ACE hub's Coolify staging tools. Both are in git history.
Older documents under `docs/` still mention Coolify as a record of what was true then.
