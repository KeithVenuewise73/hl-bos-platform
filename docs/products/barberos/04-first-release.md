# BarberOS first commercial release: scope and gates (2027-01-01)

**Status: release candidate for review. Not ready to sell as a live service.** Nothing here is merged, deployed or
applied, and the blockers below are open.

## What a shop may be promised

A staff-operated appointment book, used by people signed in to their own shop.

| Promise                                                                 | Evidence                                    |
| ----------------------------------------------------------------------- | ------------------------------------------- |
| Staff pick client, barber, service and a free time, and book it         | pgTAP 59; browser run                       |
| One barber cannot be double booked, including from a stale screen       | database constraint; browser run            |
| Submitting the same booking twice gives one appointment                 | pgTAP 79                                    |
| Move a booking to another time, day or barber; id and quoted price kept | pgTAP 79; browser run                       |
| A refused move leaves the original time held                            | pgTAP 79; browser run                       |
| Cancel keeps the record and the reason; client records are not removed  | pgTAP 59 and 79; browser run                |
| Times are the shop's local time, across clock changes                   | pgTAP 79 (spring forward, America/New_York) |
| Another shop cannot see or change the book                              | pgTAP 59 and 79; browser run                |
| Viewers cannot move bookings; staff can                                 | pgTAP 79                                    |

## What is excluded, and must not be promised

- **No customer self-service booking.** There is no public booking page. Customers book with the shop.
- **No email or text messages.** Booking, moving and cancelling send and queue nothing, and the screen says so.
- No online payments, deposits or card storage.
- No staff invitation or password reset screen in the shop app.
- The other unbuilt capabilities listed in [03-consolidation.md](./03-consolidation.md).
- **SalonOS is not part of this release.** It has its own staff screens (below), which are not yet a release.

## Release blockers

1. **Production migration ledger unverified.** Read-only check attempted 2027-01-01: the Supabase access token
   available to the engineering session was rejected (HTTP 401). Do not apply anything until it has been read.
2. **Migrations unapplied:** 0071-0073 and 0079 are needed by this release and are not applied by this repository.
   0074-0078 sit between them in the sequence and need their own apply decision.
3. **Hosting unconfirmed.** The shop app's README records a 2026-09-13 deployment on a host since retired. No current
   target was checked, and no image of this code has been built.
4. **Never run against a real Supabase project.** Sign-in and API were a local stand-in.
5. **Independent review** of PR 222 and of this change is open.
6. **Notifications** need a provider and credentials before any message can be promised. None is configured.

## Onboarding and recovery, as they exist

- An operator (not the shop) creates the shop and switches on capabilities, from the operator console
  (`apps/barberos-cockpit`, `barberos_provision_client`, `barberos_apply_bundle`). `booking` needs `client_crm` first.
- The owner enters services with durations, barbers and weekly hours on the shop and rota screens.
- Wrong time: **Move**. Wrong booking: **Cancel** (kept on record), then book again.
- A move's previous time is recorded as a `barberos.appointment.rescheduled` event. No screen shows it; an operator
  with event access has to read it.
- Not checked in this pass: operator console onboarding end to end, and how a shop's staff accounts are created.

## SalonOS: state on 2027-01-02

The three defects listed here before (simultaneous identical booking, a lost "rescheduled" notice after moving back
and forth, shared contact renaming a customer) were reproduced and fixed in migration 0080. Migration 0081 adds the
`public.salon_*` API, and the shop app now has staff screens at `/salon`: setup, day book, book, move, cancel, done.
Both migrations are **unapplied**. The blockers above apply to SalonOS too.

Evidence: pgTAP 76 and 80; `scripts/local-test/salon-concurrency.mjs` (two database sessions);
`scripts/local-test/salon-browser-e2e.mjs` (stand-in sign-in and API, synthetic data).

Not built or not verified for SalonOS:

- No customer self-booking, payments or message sending. With the notifications module, notices are recorded and stay
  queued; no provider is connected.
- A new stylist is not linked to a staff login, so staff without manager rights see no appointments.
- No customer list, history or edit screen. A differently spelled name with the same phone makes a second record, and
  there is no merge.
- No staff invitation or password reset.
- The screens live inside the BarberOS app, and the sign-in page still says BarberOS.

## Release order, for review

1. Review and merge PR 222, then this change.
2. Read the production ledger; reconcile; get approval for the exact migration list.
3. Apply to a disposable Supabase branch or project first and repeat the browser run there (needs no customer data).
4. Confirm the hosting target, build, deploy, and check sign-in and one synthetic booking.
5. Only then onboard a real shop.
