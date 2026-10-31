#!/bin/bash
# The hook strip: six frames of the first 8.6 s (0.3, 1, 2, 3, 5, 8.6 s) in one row, time-stamped,
# for Gate C and the review. Pass more films to stack their strips under it (a reference, the last cut).
#   scripts/hook_strip.sh out.jpg renders/<film>.mp4 [参考/<hit>.mp4 …]
# Read it with the four questions in references/hook.md §4.
set -e
out="$1"; shift
[ -n "$out" ] && [ $# -ge 1 ] || { echo "usage: hook_strip.sh out.jpg film.mp4 [more.mp4 …]"; exit 1; }
tmp=$(mktemp -d)
i=0
for f in "$@"; do
  i=$((i + 1))
  for t in 0.3 1 2 3 5 8.6; do
    ffmpeg -v error -y -ss "$t" -i "$f" -frames:v 1 \
      -vf "scale=480:270,drawtext=text='${t}s':x=8:y=8:fontsize=22:fontcolor=yellow:box=1:boxcolor=black@0.6" \
      "$tmp/r${i}_$(printf %05.1f "$t").png"
  done
  ffmpeg -v error -y -pattern_type glob -i "$tmp/r${i}_*.png" -vf "tile=6x1:padding=3:color=black" -frames:v 1 "$tmp/row$i.png"
done
if [ $i -eq 1 ]; then cp "$tmp/row1.png" "$tmp/all.png"
else ffmpeg -v error -y $(for k in $(seq 1 $i); do printf -- "-i %s " "$tmp/row$k.png"; done) -filter_complex "vstack=inputs=$i" "$tmp/all.png"; fi
ffmpeg -v error -y -i "$tmp/all.png" -q:v 3 "$out"
rm -rf "$tmp"
echo "$out"
