# openGym on the Pi (Tailscale HTTPS)

Runs at https://maya.tail0831bd.ts.net:10000 on the tailnet, next to the Maya and Twenty stacks (see
"Tailscale HTTPS" below). http://maya.local:8080 is a LAN fallback for the web UI only: passkeys don't
work there, since they are tied to the tailnet host name. Only touch `~/opengym`; never `docker system prune`.

- Deploy: `cd ~/opengym && deploy/pi/deploy.sh [branch]` (default `main`). Refuses Mon-Fri 08:00-09:05 ET.
  Preview with `--dry-run`. The first build takes 10-20 minutes. It runs `backup.sh` first and stops if the backup fails
  (skipped only when the api container isn't running, i.e. the first deploy).
- Containers are capped at api 512m, web 256m (`docker-compose.override.yml`), but the Pi kernel has no memory cgroup yet (`docker inspect` shows Memory 0), so the caps are inert until `cgroup_enable=memory cgroup_memory=1` is added to `/boot/firmware/cmdline.txt` and the Pi reboots (not done: it would restart Maya).
- Backup: `deploy/pi/backup.sh` writes `~/opengym-backups/opengym-data-YYYYMMDD.tgz` (only on success), keeps 14.
  Cron, so failures are logged: `15 3 * * * $HOME/opengym/deploy/pi/backup.sh >> $HOME/opengym-backups/backup.log 2>&1`
- Restore (tar adds files, it does not replace them, and data/ is root-owned):
  `cd ~/opengym && docker compose stop api web && sudo mv data data.old && sudo tar xzf ~/opengym-backups/<file>.tgz && docker compose start api web`
- Logs: `docker compose logs -f --tail=100 api web` (from `~/opengym`).
- `.env` is not in git: `ORIGIN=https://maya.tail0831bd.ts.net:10000`, `RP_ID=maya.tail0831bd.ts.net`, `WEB_PORT=8080`.
- Upstream sync: `deploy/pi/sync-upstream.sh [--no-push]` (run on the Mac, in the repo). Run it weekly and before updating the App Store app,
  never Mon-Fri 08:00-09:05 ET. It cuts `sync/upstream-<date>` from `origin/main`, merges `upstream/main`, runs `npm ci && npm test` in `frontend/` and `api/`,
  then pushes and opens a PR "Sync upstream <date>" on the fork (`--no-push` stops before that and prints the commands). It prints
  "already up to date" if there is nothing to merge, lists conflicted files on conflict, and never deploys: Mohan merges the PR, then runs `deploy.sh`.
  It refuses a dirty tree and returns you to your starting branch even on failure. It exits non-zero on any test failure, so use Node 22
  (per CLAUDE.md) as the reference. Known baseline failures on the Mac under Node 26: `app-icons.test.mjs`, `StreakCalendar.test.jsx`, `watch-sync.sim.test.js`.

## Tailscale HTTPS

openGym is served on the tailnet at `https://maya.tail0831bd.ts.net:10000`
(`sudo tailscale serve --bg --https=10000 8080`). Ports 443 and 8443 on the Pi belong to
other stacks' Docker proxies, whose iptables rules win over `tailscale serve`, so don't move it
there. `.env` has `ORIGIN=https://maya.tail0831bd.ts.net:10000` and
`RP_ID=maya.tail0831bd.ts.net`; passkeys are tied to that host name.
