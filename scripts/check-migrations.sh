#!/usr/bin/env bash
# Structural checks on Supabase migrations.
#
# Context (see docs/architecture/current-state-audit.md): the production
# database carries 52 migrations applied from OUTSIDE this repository, using
# four inconsistent naming schemes, with two independent counters that both
# use the 0009-0017 range. Ordinal prefixes there are decorative and
# actively misleading.
#
# HL-BOS migrations are prefixed hl bos and validated here so that problem is
# not reproduced.
set -euo pipefail

DIR="supabase/migrations"
FAILED=0

if [ ! -d "$DIR" ]; then
  echo "No $DIR yet -- nothing to check."
  exit 0
fi

shopt -s nullglob
FILES=("$DIR"/*.sql)

if [ ${#FILES[@]} -eq 0 ]; then
  echo "No migrations yet -- nothing to check."
  exit 0
fi

echo "Checking ${#FILES[@]} migration(s)..."

# <timestamp>_hlbos_<ordinal>_<description>.sql
NAME_RE='^[0-9]{14}_hlbos_[0-9]{4}(r[0-9]{2})?_[a-z0-9_]+\.sql$'

# Migrations production had already applied under numbers this lineage reused.
# They are exempt from the ordinal and rollback-block rules ONLY while their
# bytes match the SHA-256 pinned in .hlbos/canonical.json.
is_applied_side() {
  node -e '
    const fs = require("fs"), crypto = require("crypto"), path = require("path");
    let list = [];
    try { list = JSON.parse(fs.readFileSync(".hlbos/canonical.json")).productionSideLineage.entries; } catch {}
    const e = list.find((x) => x.filename === path.basename(process.argv[1]));
    const h = crypto.createHash("sha256").update(fs.readFileSync(process.argv[1])).digest("hex");
    process.exit(e && e.sha256 === h ? 0 : 1);
  ' "$1"
}

SEQUENCED=()
for f in "${FILES[@]}"; do
  base=$(basename "$f")
  if is_applied_side "$f"; then
    continue
  fi
  SEQUENCED+=("$f")

  if ! [[ "$base" =~ $NAME_RE ]]; then
    echo "FAIL [$base]: filename must match <timestamp>_hlbos_<NNNN>_<desc>.sql"
    FAILED=1
  fi

  # Every migration must document how to undo it. The brief requires
  # migrations be "reversible when practical"; requiring the block forces an
  # explicit decision rather than silent omission.
  if ! grep -qi -- '-- rollback:' "$f"; then
    echo "FAIL [$base]: missing '-- rollback:' block."
    FAILED=1
  fi

  # No secrets in migrations, ever.
  #
  # Secret PREFIXES (sb_secret_, sk_live_) are flagged bare -- they only ever
  # appear attached to a real value.
  #
  # Variable NAMES (service_role_key) are only flagged when they carry a value.
  # A migration comment may legitimately say "SUPABASE_SERVICE_ROLE_KEY" while
  # explaining why that role is revoked -- naming a credential is not leaking
  # it. Flagging the bare mention trained us to ignore the guard, which is worse
  # than not having it.
  if grep -qiE "(sb_secret_[A-Za-z0-9]{8,}|sk_live_[A-Za-z0-9]{8,})" "$f"; then
    echo "FAIL [$base]: contains what looks like a live secret value."
    FAILED=1
  fi
  if grep -qiE "(service_role_key|password|api_key|secret)[\"']?\s*(=|:=|:)\s*[\"']?[A-Za-z0-9._+/-]{8,}" "$f"; then
    echo "FAIL [$base]: looks like a credential is being assigned a value."
    FAILED=1
  fi
  # SQL's own PASSWORD syntax has no '=' -- e.g. ALTER ROLE x WITH PASSWORD 'v'.
  # Caught separately; an earlier refactor let this slip through and only a
  # negative test found it.
  if grep -qiE "password[[:space:]]+['\"][^'\"]{6,}['\"]" "$f"; then
    echo "FAIL [$base]: contains a literal PASSWORD value."
    FAILED=1
  fi

  # Destructive DDL requires an explicit, signed-off marker. Principle 9:
  # no destructive implementation without approval.
  if grep -qiE '^\s*(DROP\s+(TABLE|SCHEMA|COLUMN)|TRUNCATE)' "$f"; then
    if ! grep -qi -- '-- approved-destructive:' "$f"; then
      echo "FAIL [$base]: destructive DDL without an '-- approved-destructive:' marker."
      FAILED=1
    fi
  fi
done

# Duplicate ordinals are how the existing project ended up with two
# colliding 0009-0017 sequences.
DUPES=$(for f in "${SEQUENCED[@]}"; do basename "$f" | sed -E 's/^[0-9]{14}_hlbos_([0-9]{4}).*/\1/'; done | sort | uniq -d)
if [ -n "$DUPES" ]; then
  echo "FAIL: duplicate migration ordinal(s): $DUPES"
  FAILED=1
fi

if [ $FAILED -ne 0 ]; then
  echo ""
  echo "Migration checks failed. See docs/operations/migration-plan.md."
  exit 1
fi

echo "OK: all migration checks passed."
