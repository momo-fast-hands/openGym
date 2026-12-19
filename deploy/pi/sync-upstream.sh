#!/usr/bin/env bash
# Merge upstream/main into a sync/upstream-<date> branch cut from origin/main, run the frontend and api tests,
# then push it and open a PR on the fork. Never deploys, never touches the branch you started on
# (it is restored on exit, including on failure). Refuses a dirty tree.
# Usage: deploy/pi/sync-upstream.sh [--no-push]   (--no-push: stop before pushing, print the commands)
set -euo pipefail
push=1
case "${1:-}" in
  "") ;;
  --no-push) push=0 ;;
  *) echo "usage: $0 [--no-push]" >&2; exit 2 ;;
esac
cd "$(dirname "$0")/../.."
[ -z "$(git status --porcelain --untracked-files=no)" ] || { echo "working tree is dirty; commit or stash first" >&2; exit 1; }
start=$(git symbolic-ref --short -q HEAD || git rev-parse HEAD)
trap 'git merge --abort 2>/dev/null || true; git checkout -q "$start"' EXIT

date=$(date +%F)
branch="sync/upstream-$date"
git fetch -q origin main
git fetch -q upstream main
if git merge-base --is-ancestor upstream/main origin/main; then
  echo "already up to date with upstream/main"; exit 0
fi
git checkout -q -B "$branch" origin/main
if ! git merge --no-edit upstream/main; then
  echo "MERGE CONFLICT in:" >&2; git diff --name-only --diff-filter=U >&2
  exit 1
fi

# Node 26+ needs this or jsdom suites crash on the experimental webstorage.
[ "$(node -p 'process.versions.node.split(".")[0]')" -ge 26 ] && export NODE_OPTIONS=--no-experimental-webstorage
log=$(mktemp); cd frontend
npm ci
if ! npm test 2>&1 | tee "$log"; then
  echo "TESTS FAILED; failing files:" >&2; grep -E '^ *(FAIL|❯) ' "$log" | sort -u >&2 || true
  exit 1
fi
cd ../api
npm ci
npm test || { echo "API TESTS FAILED" >&2; exit 1; }
cd ..

cmds="git push -u origin $branch
GH_TOKEN= /opt/homebrew/bin/gh pr create --repo momo-fast-hands/openGym --base main --head $branch --title \"Sync upstream $date\" --body \"Merge of upstream/main (DuarteSantos8/openGym). Tests pass.\""
if [ "$push" = 0 ]; then
  printf 'would run:\n%s\n' "$cmds"; exit 0
fi
git push -u origin "$branch"
env -u GH_TOKEN /opt/homebrew/bin/gh pr create --repo momo-fast-hands/openGym --base main --head "$branch" \
  --title "Sync upstream $date" --body "Merge of upstream/main (DuarteSantos8/openGym). Tests pass."
