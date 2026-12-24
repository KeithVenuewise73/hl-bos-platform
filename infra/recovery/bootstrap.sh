#!/usr/bin/env bash
# Installs Coolify on a FRESH Ubuntu server, using Coolify's official installer.
#
# Creating the server is a paid decision that only the CEO authorizes. The
# engineer runs this; nothing here creates infrastructure or changes DNS.
# Never run it on a restored original server.
#
#   bash bootstrap.sh            dry run (default): prints what would happen
#   bash bootstrap.sh --apply    installs, as root
#
# With --apply, set ROOT_USER_EMAIL and ROOT_USER_PASSWORD (ROOT_USERNAME is
# optional). Without them a new Coolify offers admin registration to whoever
# reaches it first. Safe to run again: an existing install is left alone.
set -euo pipefail

INSTALLER_URL="https://cdn.coollabs.io/coolify/install.sh"
SWAP_FILE="/swapfile-hlg"
APPLY=0

case "${1:---dry-run}" in
  --apply) APPLY=1 ;;
  --dry-run) ;;
  *) echo "usage: bootstrap.sh [--dry-run|--apply]" >&2; exit 2 ;;
esac

if [ "$APPLY" = 0 ]; then
  cat <<PLAN
DRY RUN - nothing is changed.
1. Require root, Ubuntu, and ROOT_USER_EMAIL + ROOT_USER_PASSWORD.
2. Stop if Coolify is already installed.
3. Add a 4 GB swap file if the server has less than 8 GB of memory.
4. Download ${INSTALLER_URL} and run it.
PLAN
  exit 0
fi

[ "$(id -u)" = 0 ] || { echo "Run as root." >&2; exit 1; }
grep -q '^ID=ubuntu' /etc/os-release || { echo "Ubuntu only." >&2; exit 1; }

if [ -f /data/coolify/source/.env ]; then
  echo "Coolify is already installed. Nothing changed."
  exit 0
fi

: "${ROOT_USER_EMAIL:?set ROOT_USER_EMAIL}"
: "${ROOT_USER_PASSWORD:?set ROOT_USER_PASSWORD}"

mem_kb=$(awk '/MemTotal/ {print $2}' /proc/meminfo)
if [ "$mem_kb" -lt 8000000 ] && [ "$(swapon --noheadings | wc -l)" = 0 ]; then
  [ -f "$SWAP_FILE" ] || fallocate -l 4G "$SWAP_FILE"
  chmod 600 "$SWAP_FILE"
  mkswap "$SWAP_FILE" >/dev/null
  swapon "$SWAP_FILE"
  grep -q "^$SWAP_FILE " /etc/fstab || echo "$SWAP_FILE none swap sw 0 0" >>/etc/fstab
fi

command -v curl >/dev/null || { apt-get update && apt-get install -y curl; }
installer=$(mktemp)
trap 'rm -f "$installer"' EXIT
curl -fsSL "$INSTALLER_URL" -o "$installer"
export ROOT_USERNAME="${ROOT_USERNAME:-}" ROOT_USER_EMAIL ROOT_USER_PASSWORD
bash "$installer"
