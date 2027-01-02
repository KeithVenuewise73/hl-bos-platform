# Task Completion Report — BarberOS first release — 2027-01-01

**Task:** bridge issue 45, follow-up 8295415716: get BarberOS and SalonOS to commercial readiness.

**Summary:** Partially complete. BarberOS can now move a booking and safely retry one, with a written scope for a
staff-operated first release. Neither product is ready to sell; SalonOS is excluded (no app).

**Coded and tested, not deployed:** migration 0079 (`reschedule_appointment`, idempotent `book_appointment`), the Move
control and a "Show day" button in the shop app, pgTAP file 79, a browser script, and
[the release scope](../products/barberos/04-first-release.md). Built on PR 222.

**Tested locally (synthetic data):** 93 migrations from empty on PostgreSQL 16; 80 of 82 pgTAP files pass with real
pgTAP; 05 and 52 fail on the local stand-in for Supabase auth and storage, and fail the same way without this change.
File 79: 28 assertions. Browser script: 18 checks. Booking and client-record end-to-end scripts pass. A two-session
race gave one appointment for an identical retry and refused a different client.

**Database and infrastructure:** nothing applied or deployed. The production ledger read was refused (HTTP 401).

**Blockers:** see the release scope document.

**Decisions for Keith:** none now. A working Supabase access token is needed before production can be checked.

**Next:** review; SalonOS application or a public booking page as separate lanes.
