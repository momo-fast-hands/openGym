#!/bin/sh
# render-all.sh [id ...]: Blender renders of the form coach, into public/form-coach/<id>.mp4. README.md says what it needs.
# With no ids, every spec in src/lib/form-coach/specs. The dev server must be up on port 5199.
set -eu
here=$(cd "$(dirname "$0")" && pwd); fe=$here/../..; work=${WORK:-$(mktemp -d)}
blender=${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}
ids=${*:-$(ls "$fe/src/lib/form-coach/specs" | sed -n 's/^\([0-9]*\)\.ts$/\1/p')}
mkdir -p "$fe/public/form-coach"
for id in $ids; do
  [ -n "${FORCE:-}" ] || [ ! -f "$fe/public/form-coach/$id.mp4" ] || continue # FORCE=1 renders again
  name=$(node -e "console.log(require('$fe/../catalogue/exercises/$id.json').name)")
  node "$here/record.cjs" "$work/rec" "$name"
  "$blender" -b --factory-startup -P "$here/scene.py" -- "$work/rec" "$id" "$work/frames" video >/dev/null
  "$here/tile.sh" "$work/frames" "$id" "$fe/public/form-coach/$id.mp4"
  echo "$id $(du -k "$fe/public/form-coach/$id.mp4" | cut -f1) KiB"
done
# renders.ts lists what is in public/form-coach, so the viewer offers exactly the renders that exist.
list=$(ls "$fe/public/form-coach" | sed -n "s/^\([0-9]*\)\.mp4$/'\1'/p" | paste -sd, - | sed 's/,/, /g')
sed -i.bak "s/^const RENDERED = new Set<string>(\[.*\])$/const RENDERED = new Set<string>([$list])/" "$fe/src/components/form-coach/renders.ts" && rm "$fe/src/components/form-coach/renders.ts.bak"
