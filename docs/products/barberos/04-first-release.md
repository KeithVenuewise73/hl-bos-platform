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
- No staff invitation screen for barbershops (salons have one, below). Password reset is untested on a real project.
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
Migration 0082 lets an owner or admin link a stylist to an existing staff login, and unlink it. A linked stylist sees
and changes only their own appointments. All three migrations are **unapplied**. The blockers above apply to SalonOS too.

Evidence: pgTAP 76, 80 and 82; `scripts/local-test/salon-concurrency.mjs` (two database sessions);
`scripts/local-test/salon-browser-e2e.mjs` (stand-in sign-in and API, synthetic data).

Not built or not verified for SalonOS:

- No customer self-booking, payments or message sending. With the notifications module, notices are recorded and stay
  queued; no provider is connected.
- An owner or admin can invite staff with a one-time link they hand over themselves (migration 0083). Until the login
  is then linked to a stylist, that person sees no appointments and no customer history. A linked stylist sees a
  customer's history only for customers they have served, and only their own visits.
- No customer list, history or edit screen. A differently spelled name with the same phone makes a second record, and
  there is no merge.
- The screens live inside the BarberOS app, and the sign-in page still says BarberOS.

## Staff onboarding and password recovery

Built and exercised only against the local stand-in. Nothing has sent an invitation or a message.

- **Invite:** salon setup makes a link for a `staff` role, valid 7 days, used once. It is shown once; only a hash is
  stored. Making another for the same address replaces it, and it can be withdrawn. Suspending or removing a member
  revokes their pending links.
- **Join (`/join`):** the person signs in or creates an account with the invited address, then accepts. The address must
  be confirmed. Whether the hosted project allows sign-up and what confirmation email it sends is **unverified**; that
  email would be the first real message this flow causes.
- **Password recovery (`/forgot`, `/reset`):** Supabase's built-in reset. On a hosted project it sends a real email, so
  it needs a confirmed redirect address, a sender decision and an approved live test. The link works in the browser that
  asked for it.
- Both are on the salon screens; barbershop owners have no invite screen.
- **Offboarding:** suspending the membership ends access at once (pgTAP 82 and 83).

## Production ledger: what has been seen

Reported by the supervisor from a read-only connector query on 2027-01-02. The engineering session did not see the
ledger itself.

| Reported                                                    | Against this repository                                              |
| ----------------------------------------------------------- | -------------------------------------------------------------------- |
| BarberOS 0048-0058 and audit 0055, r01, r02 are present     | Matches `productionSideLineage` in `.hlbos/canonical.json` by intent |
| Newest entry named: `20261203092251 hlbos_0061_review_shop` | The repository file is `20261201120000`: a version mismatch          |
| No `20261230`/`20261231` entries                            | Matches: 0071 onwards are listed as unapplied                        |

Open: repository 0062-0070 are dated 2026-12-16 to 2026-12-23, and are not listed as unapplied. If `20261203092251`
is the newest ledger entry, they are not in production. Needed before any apply: the full ledger as version and name.

## Release order, for review

1. Review and merge PR 222, then this change.
2. Read the production ledger; reconcile; get approval for the exact migration list.
3. Apply to a disposable Supabase branch or project first and repeat the browser run there (needs no customer data).
4. Confirm the hosting target, build, deploy, and check sign-in and one synthetic booking.
5. Only then onboard a real shop.
