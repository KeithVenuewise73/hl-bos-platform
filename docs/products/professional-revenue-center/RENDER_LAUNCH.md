# PRC on Render (free plan, no shell): launch steps

Status: **not deployed.** Every step that changes production needs Keith's approval.

## Before anything

1. A backup or recovery path for the target database is verified (`BACKUP_PLAN.md`).
2. Keith approves applying `prc_0001` and `prc_0002`. Re-run the isolation assertions afterwards
   (rolled back, synthetic data).
3. Keith sets the `prc_app` password himself, in Supabase: `alter role prc_app password '<40+ letters and digits>';`
   It goes nowhere else except the Render setting below: not chat, not an issue.
4. The database's CA certificate is downloaded (Supabase: Database settings, SSL configuration).

## Render environment settings

| Name                    | Value                                                                                                               |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `PRC_DATABASE_URL`      | Session pooler string (port 5432), user `prc_app.<project-ref>`; any `sslmode` is ignored when a certificate is set |
| `PRC_DATABASE_CA`       | The whole certificate file. Without it the connection to the database is **not encrypted**                          |
| `PRC_PUBLIC_URL`        | The service's real https address (`https://hlg-professional-revenue-center.onrender.com`)                           |
| `PORT`                  | `4700` (already present)                                                                                            |
| `PRC_BOOTSTRAP_TOKEN`   | 40+ random letters and digits, made in a password manager (not Render's generator: `/` breaks)                      |
| `PRC_BOOTSTRAP_EMAIL`   | The first account's email                                                                                           |
| `PRC_BOOTSTRAP_NAME`    | The first account's name                                                                                            |
| `PRC_BOOTSTRAP_PROFILE` | `keith` (later `michelle`)                                                                                          |

## Deploy and first sign-in

1. After the fix is merged into the service's branch, deploy by hand (auto-deploy is off).
2. `/api/v1/health` returns 200 with `database: ok`.
3. Open `<PRC_PUBLIC_URL>/invite/<PRC_BOOTSTRAP_TOKEN>`, choose a password, sign in.
4. Second person: change the four `PRC_BOOTSTRAP_*` values to theirs with a **new** token, redeploy,
   send them the link privately. They choose their own password.
5. Delete the four `PRC_BOOTSTRAP_*` settings.

A link is valid for one use and 72 hours from first opening. It cannot create a second account for
an email, or join a workspace that already has a member.

## Known limits

- No starting leads or platform directory: the `seed` command needs a shell.
- Password reset links also need the `admin` tool. There is no self-service reset.
- The free service sleeps when idle, so the first visit is slow and the in-memory throttle resets
  (the database-backed lock persists).
- Not tested: Docker build of this change, the real Supabase pooler and certificate, Render itself.
