#!/bin/sh
# tile.sh <frames dir> <id> <out.mp4>: the 8 angle sequences (<dir>/<id>-a000/f0000.png ...) into one
# 4 x 2 grid video, one rep long, that the viewer crops one tile of (FormCoachViewer.tsx TURNS).
set -eu
dir=$1 id=$2 out=$3
in=""; for a in 000 045 090 135 180 225 270 315; do in="$in -framerate 24 -i $dir/$id-a$a/f%04d.png"; done
# shellcheck disable=SC2086
ffmpeg -loglevel error -y $in -filter_complex \
  "xstack=inputs=8:layout=0_0|w0_0|w0+w1_0|w0+w1+w2_0|0_h0|w0_h0|w0+w1_h0|w0+w1+w2_h0" \
  -c:v libx264 -preset slow -crf 26 -pix_fmt yuv420p -movflags +faststart -an "$out"
