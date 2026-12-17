# Authentication: custom accounts vs Supabase Auth (for owner decision)

Current state (kept on the branch, tested, 67/67 browser+API checks): PRC's own accounts — scrypt password hashes, hashed
session/invitation tokens, invitation-only (no public registration), workspace membership enforced by Postgres RLS.

Facts from the target project (read-only): the HSCS Driver Recruitment project has **0 Supabase Auth users**, 0 edge functions,
and the REST roles are untouched by PRC. I **cannot** read its Auth settings (sign-ups, SMTP, MFA, templates) with the tools available.

| Topic                           | Custom (today)                                                                                                              | Supabase Auth                                                                                                                                                                                                                   |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Implementation complexity       | Done                                                                                                                        | Moderate: replace login/invite/reset/session code (~1–2 days), keep RLS layer; app maps verified JWT `sub` → `prc.user_id`                                                                                                      |
| Migration                       | none                                                                                                                        | Create 2 auth users by admin invite; map to `prc.workspace_members` (no foreign key into `auth` — no change to the auth schema)                                                                                                 |
| Isolation                       | Fully separate from HSCS/HLG                                                                                                | **Shared user pool and shared project settings** with HSCS. Authentication would never be authorization: PRC would still require a `workspace_members` row (already how RLS works)                                              |
| Sessions                        | DB-backed, revocable, 14 days                                                                                               | JWT + refresh tokens, managed by Supabase                                                                                                                                                                                       |
| Password recovery               | Single-use hashed link, time-limited (invitations default 72 h, resets 2 h); delivered by the owner today (no email sender) | Built in, but **needs working outbound email**                                                                                                                                                                                  |
| Email verification              | Not available (no sender); invitation link proves control of the invited address                                            | Built in, needs SMTP                                                                                                                                                                                                            |
| MFA                             | Not built                                                                                                                   | TOTP included in Supabase Auth                                                                                                                                                                                                  |
| Existing users / impact on HSCS | none                                                                                                                        | none today (0 users). But **disabling public sign-up and changing SMTP/templates are project-wide** settings that would also change HSCS behaviour if it ever uses them                                                         |
| Added operating cost            | none                                                                                                                        | None for the feature on this plan, but Supabase's default mailer is heavily rate-limited and only for team addresses → need **custom SMTP** (Google Workspace, if already paid, adds no new subscription — needs your approval) |
| Security                        | Smaller attack surface shared with nobody; we own the crypto/session code (reviewed, tested, not externally audited)        | Maintained by Supabase; shared pool means a signup-setting mistake elsewhere could create PRC-adjacent accounts (still no PRC access without membership)                                                                        |

## Decision (2026-12-17)

Owner approved keeping the custom authentication for the initial MVP, subject to the production security review (`SECURITY_REVIEW.md`, which also lists the migration path to Supabase Auth). Supabase Auth is to be re-evaluated with the email work.

## Original recommendation

Supabase Auth **can** be done securely here, and is the right long-term choice (MFA, recovery, verification). It is gated on
two things I cannot do alone: (1) you approve a project-wide setting change (invite-only / sign-ups off) after checking HSCS does not rely on sign-up,
and (2) outbound email (the "email notifications" priority already planned). Therefore:
**deploy the MVP with the existing custom auth (invitation links handed over by you/me directly, never stored in the repo), then migrate to
Supabase Auth together with the email work.** The auth code sits behind `src/lib/auth.ts` / `session.ts`, so the swap does not touch RLS or the pages.
If you prefer Supabase Auth before launch, the cost is the email-sender approval and ~1–2 days — say so and I will start.
