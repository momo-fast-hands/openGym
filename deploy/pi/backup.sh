#!/usr/bin/env bash
# Archive data/ to ~/opengym-backups, keep the newest 14. (coach-auth/ is deliberately not backed up.)
set -euo pipefail
dest="$HOME/opengym-backups"
mkdir -p "$dest"
tar czf "$dest/opengym-data-$(date +%Y%m%d).tgz" -C "$(dirname "$0")/../.." data
ls -1t "$dest"/opengym-data-*.tgz | tail -n +15 | xargs -r rm --
