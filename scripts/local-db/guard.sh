# Sourced by reset.sh and run-tests.sh. Refuses anything but a disposable local database, before psql runs.
refuse() { echo "REFUSED: $1" >&2; exit 2; }

guard_target() {
  local db="$1" v
  [ "${HLBOS_LOCAL_DB:-}" = "disposable" ] ||
    refuse "set HLBOS_LOCAL_DB=disposable to confirm this is a throwaway local server."
  # These can point libpq somewhere other than what PGHOST says.
  for v in PGSERVICE PGSERVICEFILE PGHOSTADDR; do
    [ -z "${!v:-}" ] || refuse "$v is set; unset it."
  done
  case "${PGHOST:-}" in
    *,*) refuse "PGHOST lists several hosts." ;;
    "" | localhost | 127.0.0.1 | ::1 | /*) ;;
    *) refuse "PGHOST is not local: ${PGHOST}" ;;
  esac
  # A plain hlbos_ name: never a URL, a connection string, SQL or a system database.
  local LC_ALL=C
  [[ "$db" =~ ^hlbos_[a-z0-9_]{1,50}$ ]] ||
    refuse "database name must be hlbos_ followed by lower-case letters, digits or _."
}
