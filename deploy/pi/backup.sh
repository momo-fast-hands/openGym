#!/usr/bin/env bash
# Archive data/ to ~/opengym-backups, keep the newest 14. (coach-auth/ is deliberately not backed up.)
set -euo pipefail
dest="$HOME/opengym-backups"
mkdir -p "$dest"
# data/ is root-owned (container user), so tar it from inside the api container.
docker exec opengym-api-1 tar czf - -C / data > "$dest/opengym-data-$(date +%Y%m%d).tgz"
ls -1t "$dest"/opengym-data-*.tgz | tail -n +15 | xargs -r rm --
