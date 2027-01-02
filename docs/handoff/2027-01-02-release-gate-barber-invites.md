# Task Completion Report — database release gate and barbershop invitations — 2027-01-02

**Task:** bridge issue 45, follow-up 8300331211.

**Coded and tested, not deployed:**

- A release gate before `supabase db push`, separate from the drift check. It is
  closed today. See [the runbook](../runbooks/release-gate.md).
- A Team page where a barbershop owner or admin makes a one-time staff
  invitation link. Migration 0084, unapplied. Nothing is emailed or texted.

**Tested locally (synthetic data):** all migrations from empty with real pgTAP,
2562 assertions, 0 failed; salon and barber invitation browser run against a
stand-in for Supabase sign-in and API, with the app's security policy bypassed.

**Not done:** nothing applied, merged or deployed. Production SQL has not been
compared with the repository.

**Decisions for Keith:** none now.
