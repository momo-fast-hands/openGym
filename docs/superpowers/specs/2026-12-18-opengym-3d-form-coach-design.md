# openGym 3D Form Coach: design

Date: 2026-12-18 · Owner: Mohan · Status: draft for approval

## Intent

Mohan is a visual learner who has just started a 12-week, Israetel-inspired hypertrophy block (5 days a week,
starting Mon 2026-12-21; plan and calendar events already set up in Apple Calendar). He wants to see, for each
exercise in that plan, **good form from any angle (360°)**, **when to breathe**, **what to feel / which muscle
should be doing the work**, and **the common mistakes**, so that each set counts.

openGym (github.com/DuarteSantos8/openGym, AGPL-3.0, React 19 + Vite PWA, Node API, Docker self-host, iPhone +
Apple Watch apps) already logs workouts and shows a fixed-angle licensed clip per exercise. The clips show the
motion, but give no 360° view, no breathing, and no cues. Mohan chose to build this **inside a fork of openGym**,
self-hosted on his Raspberry Pi, with his iPhone app and Apple Watch syncing to that server over Tailscale.

## Goals

1. **Fork + self-host.** Fork openGym to Mohan's personal GitHub (`momo-fast-hands/openGym`) and run the fork on the
   Pi (`maya.local`) with Docker Compose, built from the fork's source.
2. **Private access from anywhere.** Use Tailscale for access (MagicDNS + HTTPS + `tailscale serve`), so the server
   gets an `https://<pi>.<tailnet>.ts.net` address reachable only from Mohan's own devices, at home and at the gym.
3. **Phone + watch on the Pi.** Pair the App Store openGym app (iPhone) with the self-hosted server via
   Settings → Account → "Connect to my server". The Watch comes along with the iPhone app. Workouts logged on the
   phone or watch sync to the Pi.
4. **The plan in openGym.** Enter the 5-day plan as openGym routines (Chest+Triceps, Back+Biceps,
   Quads+Hamstrings, Shoulders+Arms, Optional weak points) with the sets/reps from the plan. Then the iPhone app and
   Watch drive the actual sessions.
5. **3D form view.** On the exercise page of the fork's web app (used on the iPhone as a home-screen PWA), add a
   **"3D"** view for each of the plan's exercises:
   - a mannequin performing the rep on the relevant equipment, **orbitable 360°** (drag/pinch) with front / side /
     top presets;
   - **tempo playback**: play/pause, speed 0.25×–1×, scrub; the default tempo matches the plan (about 3 s lowering,
     brief pause, 1–2 s lifting);
   - the **working muscles highlighted** (primary strong, secondary faint), brightest during the effort phase;
   - a **breathing indicator** synced to the rep (inhale on the lowering phase, exhale through the hard part of the
     lift; brace cues for heavy compounds such as hack squat and RDL);
   - **phase-timed form cues** ("elbows ~45°, chest up", "feel the stretch in the pecs at the bottom");
   - the **top 3 common mistakes** as text, from the same per-exercise spec.

## The plan (source: thefitnessphantom.com/dr-mike-israetel-workout-plan-with-pdf)

Sets × reps @ RIR, rest. Order as listed. 24 slots, 23 unique exercises (Rear-Delt Fly appears on Tue and Fri).

- **Mon: Chest + Triceps.** Incline DB Press 3×6-10 @2-3, 2-3 min · Machine Chest Press 3×8-12 @2, 2-3 min ·
  Cable Fly 2×10-15 @1-2, 1-2 min · Cable Triceps Extension 3×10-15 @2, 1-2 min · Overhead Triceps Extension
  2×10-15 @1-2, 1-2 min
- **Tue: Back + Biceps.** Lat Pulldown 3×8-12 @2, 2-3 min · Chest-Supported Row 3×8-12 @2, 2-3 min · Seated Cable
  Row 2×10-15 @1-2, 1.5-2 min · Rear-Delt Fly 3×12-20 @1-2, 1-2 min · Incline DB Curl 3×8-12 @2, 1.5-2 min ·
  Hammer Curl 2×10-15 @1-2, 1-2 min
- **Wed: rest**
- **Thu: Quads + Hamstrings.** Hack Squat 3×6-10 @2-3, 2-4 min · Leg Press 3×10-15 @2, 2-3 min · Romanian
  Deadlift 3×6-10 @2-3, 2-4 min · Leg Extension 2×10-15 @1-2, 1-2 min · Leg Curl 3×10-15 @1-2, 1-2 min · Calf
  Raise 3×8-15 @1-2, 1-2 min
- **Fri: Shoulders + Arms.** Machine Shoulder Press 3×6-10 @2, 2-3 min · Cable Lateral Raise 3×10-20 @1-2,
  1-2 min · Rear-Delt Fly 2×12-20 @1-2, 1-2 min · EZ-Bar Curl 3×8-12 @2, 1.5-2 min · Cable Curl 2×10-15 @1-2,
  1-2 min · Triceps Pressdown 3×10-15 @1-2, 1-2 min · Overhead Cable Extension 2×10-15 @1-2, 1-2 min
- **Sat: optional weak points / core.** No fixed exercises, so no routine and no 3D.
- **Sun: rest**

Block: weeks 1–6 accumulate (RIR about 3 → about 1), week 7 deload (−30–50% sets), weeks 8–12 a second block.
Week 1 = 2026-12-21.

Each exercise maps to an existing openGym catalogue id. The builder finds the best match in
`catalogue/exercises/*.json`. If two plan names map to the same id (for example Cable Triceps Extension vs Triceps
Pressdown), keep them as one id and one 3D spec. The builder lists the mapping for Mohan to confirm.

**Progression in openGym (Claude's call):** one routine per training day, holding the base sets/reps above.
Use openGym's own progression/deload features if they fit (upstream advertises progression rules and deloads).
Otherwise keep the base template, and Mohan adds reps or load by RIR as the plan says. No per-week routines.

## Non-goals

- 3D for the other ~6,500 catalogue exercises (the architecture should make adding more a data-only change).
- The 3D view inside the App Store iPhone app. That app bundles upstream's UI. Showing it there would need our own
  signed iOS build and a paid Apple developer account. Left for later.
- Realistic human models, motion capture, or physics. A clean, stylized mannequin is the target.
- Upstreaming to openGym (upstream requires a CLA). Possible later, so keep the code tidy enough to offer.
- Public internet exposure (no Cloudflare Tunnel, no port forwarding).

## Anti-goals (failure even if it "works")

- **Demonstrating bad form.** A wrong cue or a dangerous range of motion is worse than no visual. Cues follow
  mainstream coaching guidance, and Mohan reviews each exercise's spec before it counts as done.
- **Using the licensed Gym visual media in any way** (no tracing, no extraction, no feeding to AI).
  `catalogue/media/NOTICE.md` forbids it.
- **Hurting Maya**, the live trading stack on the same Pi: no RAM starvation, no restarts of Maya containers, no
  deploys at 8:00–9:05 AM ET on weekdays.
- **Making the fork hard to update from upstream** (upstream pushes daily). Keep changes in new files plus a
  minimal hook into the exercise page.
- **Slowing the app for everything else.** three.js is loaded only when the 3D view is opened.

## Constraints

- Pi 5: 16 GB RAM (about 11 GB available today), arm64, 175 GB free. Port 443 is already in use and 8080 is free.
  Tailscale is not installed.
- **Mohan must create the Tailscale account himself** (sign-in with Google or Apple) and approve the Pi's login URL.
  He also installs the Tailscale and openGym apps on the iPhone. Claude cannot do these steps.
- `gh` on PATH is a Python tool. Use `/opt/homebrew/bin/gh` with the personal account `momo-fast-hands`.
- A fork of a public repo is public on GitHub. That is fine here: AGPL expects the source of a network service to
  be available.
- The fork's own `CLAUDE.md`, test suite (vitest), and checks (`frontend/scripts/check-app-media.mjs`, etc.) apply.
  New code needs tests.
- Pairing the iPhone needs `https://` and CORS allowed for the app's origin (see `docs/SELF_HOSTING.md#phone-app-and-cors`).

## Approaches considered

| | Approach | Trade-off |
|---|---|---|
| A | Standalone Three.js form-coach page, linked from the calendar events | Fastest, nothing to maintain, but a separate place from where workouts are logged |
| **B (chosen)** | **3D view inside a self-hosted openGym fork** | Everything in one app Mohan logs in. Costs: hosting the fork, keeping it in sync with upstream, and no 3D in the native iPhone app |
| C | Rigged model + off-the-shelf mocap (e.g. Mixamo) | Libraries lack most machine/cable gym moves, and licensing is murky. Dropped |

Mohan picked B.

## How (decided)

- **Rendering:** three.js (new frontend dependency), lazy-loaded (dynamic `import()`), with OrbitControls.
- **Mannequin:** built procedurally from primitives (capsules/spheres) on a simple joint hierarchy, so there is no
  external model asset and no licensing question. Equipment is also built from primitives (bench at an angle, cable
  stack + pulley, hack-squat sled, etc.).
- **Motion:** per-exercise keyframes of joint angles for the rep's key poses (start → bottom/stretch →
  top/contraction), interpolated at the exercise's tempo. Hands and feet stay locked to the equipment where
  needed (simple 2-bone IK).
- **Content as data:** one spec per exercise (catalogue id → equipment, keyframes, tempo, breathing per phase, cues
  per phase, primary/secondary muscle regions, top-3 mistakes). Muscle names reuse the catalogue's
  `target`/`secondaryMuscles` vocabulary so highlights line up with openGym's body map.
- **Entry point:** a "3D" option on the exercise detail view, shown only when a spec exists for that id.
- **Offline:** the 3D chunk and specs are cached by the PWA like the rest of the app.

## Calls made by Claude (Mohan to check)

- **Keeping up with upstream:** a manual runbook plus a script that merges upstream, runs the tests and redeploys
  on the Pi. Claude runs it weekly when asked, and before any App Store app update. Never 8:00–9:05 AM ET on
  weekdays. It is not automated for now, and if a merge breaks, the Pi stays on the last good build. Because of
  this, the 3D code lives in new files with a one-line hook into upstream code.
- **Calendar:** once the server is up, each Apple Calendar workout event gets a link to that day's routine on the
  Pi's `ts.net` address. The 3D view is reached from each exercise in the routine. No extra deep links needed.
- **Progression:** as above, one base routine per day, no per-week copies.
- **Order of work:** infra + routines first (target: before Mon 2026-12-21), then 3D exercises day by day in plan
  order (Mon's exercises first).

## Left to the builder

File layout inside `frontend/src`; the exact joint hierarchy and IK; the camera presets; the UI styling (follow
openGym's existing look); where the fork lives on the Pi and its compose project name; data-volume backup
alongside the existing Pi backups; ordering of the work (infra first is suggested, so Mohan can start logging on
Monday while the 3D work continues).
