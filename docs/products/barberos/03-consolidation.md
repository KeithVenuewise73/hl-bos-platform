# BarberOS: one branch (2027-01-01)

Follows the consolidation plan of 2026-11-04 (`docs/operations/barberos-consolidation-plan.md` on
`recovery/hlbos-production-2026-11`, PR 113). The shop line is authoritative.

Sources: `claude/shop-transformation-barber-os-ntwb2n` (f85577d) and
`claude/barberos-current-state-audit-xz3psp`, both merged with their history.

## What is here

| From         | Kept                                                                                                              |
| ------------ | ----------------------------------------------------------------------------------------------------------------- |
| Shop line    | Shop app (barbers, rota, booking, clients), public shop pages and `site` function, capability catalog, shop audit |
|              | Shop Analysis, discovery call and proposal pages in the Control Center; prospect import and audit scripts         |
| Cockpit line | Operator console (`apps/barberos-cockpit`), audit API, cockpit API, current-state audit and drift map             |
| Not carried  | The cockpit line's reconstructions of migrations 0049-0055; the recovered production ledger replaces them         |

## Migrations

- 14 files production had already applied are copied byte for byte from the recovered ledger, under production's
  versions and names. Their numbers (0048-0058) were later reused on main, so `.hlbos/canonical.json`
  (`productionSideLineage`) exempts exactly these from the ordinal rule, pinned by SHA-256.
- `0071` enables `btree_gist`, `0072` is booking, `0073` is the cockpit API. **None is applied anywhere.**

## Changed on the way

- Booking exists, so tests that used it as the example of an unbuilt module now use `review_engine`.
- The console did not re-read a proposal it had just drafted, so it stayed on "draft" after "Mark as sent".
- HighlightAI Football's security policy blocked its own scripts; it now uses a per-request nonce.

## Not done

- Nothing is hosted, deployed or applied. Production's ledger was last read on 2026-11-04; read it again before
  applying anything.
- 13 of the 16 capabilities are unbuilt. `/book` reschedules since 0079 (see [04-first-release.md](./04-first-release.md)). Nothing sends SMS or email.
- The Control Center and the console both offer the audit, discovery call and proposal. Retiring one is a
  product decision still to be made.
- SalonOS and its shared services follow as `0074`-`0078`, with later timestamps. None is applied by this repository change.
- Browser checks ran against a local stand-in for Supabase sign-in and API over PostgreSQL 16, not a Supabase
  project. The console's and shop app's Docker images were not built.
