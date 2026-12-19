# Form coach renders (Blender)

The form coach's 360° figure is a video rendered in Blender: one rep seen from 8 angles, 45 degrees
apart, tiled 4 across and 2 down in `public/form-coach/<id>.mp4`. The viewer shows one tile and
turns the lifter by switching tiles (`FormCoachViewer.tsx`, `TURNS`). An exercise listed in
`src/components/form-coach/renders.ts` opens on its render; any other exercise shows the live
three.js figure.

The motion, the kit and the muscles all come from the app itself, so a render can never disagree
with the live figure: the specs (`src/lib/form-coach/specs/`), the body (`body.bin`) and the muscle
heads (`mannequin.ts`).

## What it needs

- Blender 4.2 or later (`BLENDER`, default the macOS app path). No add-ons.
- ffmpeg with libx264.
- Playwright (`PLAYWRIGHT` = path to the package if it isn't resolvable from here).
- The dev server: `cd frontend && npx vite --port 5199`.

## Run

```sh
./render-all.sh            # every spec
./render-all.sh 0150 0861  # some of them
```

About 8 minutes an exercise on an M-series Mac. Then list the new ids in `renders.ts`.

## The steps

1. `record.cjs` opens each exercise's form coach in the dev server and runs `record-page.ts` in
   the page. That steps the viewer's own scene through one rep at 24 fps and exports the lifter
   and kit as glTF, with the rep as animation, plus a JSON of what changes per frame (effort,
   breath, cable ends, hand positions).
2. `scene.py` (Blender, headless) imports that, gives the skin, muscles and kit their materials,
   lights a studio, draws the hands' working path as a green arrow, keys each muscle's glow to the
   effort of each moment, and renders the rep from 8 angles.
3. `tile.sh` tiles the 8 sequences into one H.264 video.
