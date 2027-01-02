# BarberOS and SalonOS on one branch (2027-01-01)

```
WHAT: BarberOS (PR 220) and SalonOS now sit on one branch with one migration sequence.
ORDER: 0071-0073 BarberOS; 0074 commercial modules, 0075 message queue, 0076-0078 SalonOS.
BASE: main d20872d. Includes PR 220 head 17a90d9. SalonOS from feat/salonos-v1 plus PR 116.
RUN HERE: lineage, migration and secret checks; format, lint, typecheck, build; unit 3473 passed, 26 skipped;
  92 migrations from empty on PostgreSQL 16; real pgTAP 81 files, 2425 assertions, all pass.
NOT RUN: Deno tests and Supabase CLI (CI covers Deno), end-to-end scripts, browser runs.
LOCAL STAND-INS: Supabase auth and storage tables were substitutes, not a Supabase project.
UNVERIFIED: production's current migration ledger was not read. Check it before applying anything.
REVIEW FIXES: local-db scripts now refuse non-local or unconfirmed targets and empty test runs;
  26 stub-psql tests added; unit 3499 passed, 26 skipped. Commands: docs/operations/local-db.md.
NOT DONE: nothing merged, deployed or applied.
```
