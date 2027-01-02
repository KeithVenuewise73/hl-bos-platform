# Handoff: salon staff invitations, password recovery, customer history scope (2027-01-02)

Nothing merged, deployed or applied. Synthetic data only.

## Done

- Owner or admin makes a one-time invitation link and hands it over; join, forgot-password and new-password screens.
- A staff member sees a customer's history only for customers they have served, and only their own visits.
- Ending a membership revokes that person's pending invitations, so an old link cannot undo a suspension.
- Sign-in no longer follows a `next` address off this app.
- Drift check now expects the pinned side-lineage migrations instead of reporting them unknown.
- Migration `0083` is new and **unapplied**.

## Checks run locally

- Format, lint, typecheck (38/38), lineage, migration and secret checks: pass.
- Unit: 3522 passed, 26 skipped.
- 97 migrations from empty on PostgreSQL 16 with the Supabase stand-in; real pgTAP: 85 files, 2546 assertions pass.
- Salon browser run against a stand-in for Supabase sign-in and API, security policy bypassed: 40/40.

## Open

- No real Supabase project: sign-up, confirmation and reset email behaviour are unverified.
- Barbershops have no invite screen.
- Do not apply migrations to production until the migration ledger is reconciled.
- Independent review of this change and of the ones it is stacked on.
