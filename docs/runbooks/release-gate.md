# Database release gate

`scripts/check-release-gate.mjs` runs in the `apply` job of `db-migrate.yml`,
directly before `supabase db push`. It is separate from the drift check:
acknowledging drift in `.hlbos/canonical.json` does not open it.

It is closed today.

## The listing must be whole

Any line that is not the header, the separator or a well-formed row closes the
gate, as do a repeated version and a LOCAL column that differs from the files in
the repository. A CLI that changes its table layout closes it too.

## What opens it

1. **Live lineage.** Every applied version in production is the version of a file
   in `supabase/migrations`. A row that only matches by name does not count.
2. **SQL equivalence.** `sqlEquivalence.verified` in
   `.hlbos/release-clearance.json` has, for every applied version,
   `{ "version", "sha256", "evidence" }`: the file's current SHA-256, recorded
   after comparing it with what production ran.
3. **Schema rehearsal.** `rehearsal` has
   `{ "migrationSetSha256", "liveLedgerSha256", "liveLedgerRows", "evidence" }`
   from applying the pending files to a disposable copy of the production
   schema. The gate prints both hashes. `liveLedgerRows` is
   `select count(*) from supabase_migrations.schema_migrations`, taken in the
   database and not from the CLI listing. Changing any migration file, or the
   live ledger, voids the rehearsal.

`evidence` is a pointer such as an issue number. This repository is public: no
ledger rows, production SQL or data belong in it.

The gate cannot tell whether a recorded claim is true. That is what review of
the change to the clearance file is for.
