#!/usr/bin/env bash
# Archive data/ to ~/opengym-backups, keep the newest 14. (coach-auth/ is deliberately not backed up.)
# data/ is root-owned (container user), so it is tarred from inside the api container.
# A failed run leaves no file behind and never touches existing archives.
set -euo pipefail
dest="$HOME/opengym-backups"
mkdir -p "$dest"
f="$dest/opengym-data-$(date +%Y%m%d).tgz"
trap 'rm -f "$f.tmp"' EXIT
cd "$(dirname "$0")/../.."
${OPENGYM_COMPOSE_EXEC:-docker compose exec -T api} tar czf - -C / data > "$f.tmp"
tar tzf "$f.tmp" >/dev/null
mv "$f.tmp" "$f"
ls -1t "$dest"/opengym-data-*.tgz | tail -n +15 | xargs -r rm --
