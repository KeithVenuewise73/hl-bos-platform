# Database release gate

`scripts/check-release-gate.mjs` runs in the `apply` job of `db-migrate.yml`,
directly before `supabase db push`. It is separate from the drift check:
acknowledging drift in `.hlbos/canonical.json` does not open it.

It is closed today.

## What opens it

1. **Live lineage.** Every applied version in production is the version of a file
   in `supabase/migrations`. A row that only matches by name does not count.
2. **SQL equivalence.** `sqlEquivalence.verified` in
   `.hlbos/release-clearance.json` has, for every applied version,
   `{ "version", "sha256", "evidence" }`: the file's current SHA-256, recorded
   after comparing it with what production ran.
3. **Schema rehearsal.** `rehearsal` has
   `{ "migrationSetSha256", "liveLedgerSha256", "evidence" }` from applying the
   pending files to a disposable copy of the production schema. The gate prints
   both hashes. Changing any migration file, or the live ledger, voids it.

`evidence` is a pointer such as an issue number. This repository is public: no
ledger rows, production SQL or data belong in it.

The gate cannot tell whether a recorded claim is true. That is what review of
the change to the clearance file is for.
