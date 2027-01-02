# Local isolated database (development only)

`scripts/local-db/` lets you build the HL-BOS schema on a bare PostgreSQL 16 with synthetic data and run
the pgTAP-style tests in `supabase/tests/` without touching any hosted project.

- `bootstrap.sql` — stand-ins for Supabase roles, `auth.users` and `auth.uid()`. Never applied to a hosted project.
- `reset.sh [db]` — drops/creates a database and applies the platform migrations (0001–0019) and every commercial and SalonOS migration (0074-0078, 0080-0083) in order.
- `pgtap_shim.sql` + `run-tests.sh [db] [glob]` — a small subset of pgTAP so the same test files run where the extension is not installed. CI uses real pgTAP.

`reset.sh` **deletes** the named database first. Both scripts refuse to run without the confirmation below, with a
non-local `PGHOST`, with `PGSERVICE`, `PGSERVICEFILE` or `PGHOSTADDR` set, or with a database name that does not start
`hlbos_`. They cannot detect a tunnel: do not use them while a local port forwards to a real server.

```
export HLBOS_LOCAL_DB=disposable                  # confirms the server is throwaway
export PGHOST=/tmp PGPORT=54329 PGUSER=postgres   # a local server you started
scripts/local-db/reset.sh
scripts/local-db/run-tests.sh hlbos_local 74_commercial_modules.sql
```

Migration numbering: the repository's lineage gate (`scripts/check-lineage.mjs`) requires contiguous ordinals, so the
order is BarberOS 0071-0073, shared services 0074-0075, SalonOS 0076-0078. The BarberOS migrations production had
already applied share ordinals with `main`. They keep their applied names and bytes, are not renamed, and are pinned by
SHA-256 under `productionSideLineage` in `.hlbos/canonical.json`.
