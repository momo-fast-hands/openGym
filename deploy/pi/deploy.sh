#!/usr/bin/env bash
# Deploy openGym on the Pi. Usage: deploy/pi/deploy.sh [branch] [--dry-run]   (branch defaults to main)
# Refuses Mon-Fri 08:00-09:05 America/New_York (Maya's trading window). FAKE_NOW="YYYY-MM-DD HH:MM" is a test hook.
set -euo pipefail

branch=main; dry=0
for a in "$@"; do
  case "$a" in
    --dry-run) dry=1 ;;
    -*) echo "unknown option: $a" >&2; exit 2 ;;
    *) branch=$a ;;
  esac
done

if [ -n "${FAKE_NOW:-}" ]; then
  dow=$(TZ=America/New_York date -d "$FAKE_NOW" +%u 2>/dev/null || date -j -f "%Y-%m-%d %H:%M" "$FAKE_NOW" +%u)
  hm=$(TZ=America/New_York date -d "$FAKE_NOW" +%H%M 2>/dev/null || date -j -f "%Y-%m-%d %H:%M" "$FAKE_NOW" +%H%M)
else
  dow=$(TZ=America/New_York date +%u); hm=$(TZ=America/New_York date +%H%M)
fi
if [ "$dow" -le 5 ] && [ $((10#$hm)) -ge 800 ] && [ $((10#$hm)) -le 905 ]; then
  echo "inside Maya window (Mon-Fri 08:00-09:05 ET), refusing to deploy" >&2
  exit 1
fi

cd "$(dirname "$0")/../.."
cmd=(docker compose -f docker-compose.yml -f deploy/pi/docker-compose.override.yml up -d --build)
# Back up data/ first, the same way backup.sh reaches it (the api container); a first deploy has none to back up.
if [ -n "$(docker compose ps -q --status running api 2>/dev/null)" ]; then backup=deploy/pi/backup.sh; else backup=; fi
if [ "$dry" = 1 ]; then echo "dry run: branch=$branch: backup: ${backup:-skipped, api not running}: ${cmd[*]}"; exit 0; fi

if [ -n "$backup" ]; then "$backup" || { echo "backup failed, not deploying" >&2; exit 1; }; else echo "api not running, skipping the backup"; fi
git fetch origin
git checkout "$branch"
git pull --ff-only origin "$branch"
"${cmd[@]}"

port=$(sed -n 's/^WEB_PORT=//p' .env 2>/dev/null | tail -1); port=${port:-8080}
for _ in $(seq 24); do
  if curl -fsS --max-time 5 "http://localhost:$port/" >/dev/null && curl -fsS --max-time 5 "http://localhost:$port/api/health" >/dev/null; then echo "openGym is up"; exit 0; fi
  sleep 5
done
echo "health check failed after 120s" >&2
exit 1
