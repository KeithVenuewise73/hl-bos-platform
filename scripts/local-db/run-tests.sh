#!/usr/bin/env bash
# Run pgTAP-style test files against the local throwaway DB using the shim.
# Usage: HLBOS_LOCAL_DB=disposable PGHOST=/tmp PGPORT=54329 PGUSER=postgres scripts/local-db/run-tests.sh [dbname] [test-glob]
set -uo pipefail
DB="${1:-hlbos_local}"; GLOB="${2:-*.sql}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
. "$ROOT/scripts/local-db/guard.sh"
guard_target "$DB"
cd "$ROOT/supabase/tests" || exit 1
# Every pattern must match a file: a run with no tests is not a pass.
shopt -s nullglob
read -ra patterns <<<"$GLOB"
[ ${#patterns[@]} -gt 0 ] || { echo "No tests selected." >&2; exit 1; }
files=()
for p in "${patterns[@]}"; do
  found=()
  for f in $p; do [ -f "$f" ] && found+=("$f"); done
  [ ${#found[@]} -gt 0 ] || { echo "No test file matches: $p" >&2; exit 1; }
  files+=("${found[@]}")
done
psql -qX -v ON_ERROR_STOP=1 -d "$DB" -f "$ROOT/scripts/local-db/pgtap_shim.sql" >/dev/null ||
  { echo "Could not load the test shim into $DB." >&2; exit 1; }
rc=0
for t in "${files[@]}"; do
  out=$(psql -qtAX -v ON_ERROR_STOP=0 -d "$DB" -f "$t" 2>&1)
  if grep -qE "^not ok|^# Looks like|ERROR:" <<<"$out" || ! grep -q "^# all " <<<"$out"; then
    echo "FAIL $t"; grep -E "^not ok|^#|ERROR|^psql" <<<"$out" | head -12; rc=1
  else echo "PASS $t  $(grep '^# all' <<<"$out")"; fi
done
exit $rc
