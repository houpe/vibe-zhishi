#!/bin/sh
# Render an episode with the local FrameVelo build: frames stay on the GPU and go to
# the hardware encoder, so a 161 s film takes a fraction of `hyperframes render`.
#
#   render.sh videos/<slug>                        full film → renders/<slug>_<date>.mp4
#   render.sh videos/<slug> --frames 510           first 17 s (the hook pilot) → renders/<slug>_<date>_part.mp4
#   render.sh videos/<slug> --start 93.62 --duration 8 --quality draft
#   render.sh videos/<slug> -o /abs/out.mp4        any other FrameVelo option passes through
#
# FRAMEVELO_DIR points at a FrameVelo checkout (https://github.com/gnipbao/framevelo); without one,
# render with `npx hyperframes render`.
# The result JSON (stage times, warnings, screenshot fallbacks) is kept next to the MP4.
set -e
FV=${FRAMEVELO_DIR:?set FRAMEVELO_DIR to a FrameVelo checkout, or render with npx hyperframes render}
[ -d "$FV/src" ] || { echo "framevelo: no checkout at $FV" >&2; exit 2; }
DIR=$(cd "${1:?usage: render.sh videos/<slug> [framevelo options]}" && pwd)
shift
SLUG=$(basename "$DIR")

# Run the built CLI unless the sources are newer than the build.
CLI="$FV/dist/cli.js"
if [ ! -f "$CLI" ] || [ -n "$(find "$FV/src" -name '*.ts' -newer "$CLI" | head -1)" ]; then
  CLI="$FV/src/cli.ts"
  echo "framevelo: dist/ is older than src/, running the sources" >&2
fi
# FrameVelo before 2026-10-23 left stale callback state in the first frames after verification and
# skipped the −1 dBTP true-peak step; both fixes came in together.
if ! grep -q chunksCarryAudio "$FV/src/hyperframes.ts"; then
  echo "framevelo: this checkout predates the verification and true-peak fixes; check the opening frames and the true peak, or render with --capture screenshot" >&2
fi

OUT=""
PART=""
for a in "$@"; do
  case "$a" in
    -o|--output) OUT=pending ;;
    --start|--frames|--duration) PART=_part ;;
    *) [ "$OUT" = pending ] && OUT=$a ;;
  esac
done
if [ -z "$OUT" ]; then
  mkdir -p "$DIR/renders"
  OUT="$DIR/renders/${SLUG}_$(date +%Y-%m-%d_%H-%M-%S)$PART.mp4"
  set -- "$@" -o "$OUT"
fi

node --disable-warning=ExperimentalWarning "$CLI" render "$DIR" "$@" --json > "$OUT.framevelo.json"

node -e '
const r = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"));
if (r.error) { console.error("framevelo: " + r.error); process.exit(1); }
const s = (r.wallMs / 1000).toFixed(1);
console.log(`${r.output}\n${r.frames} frames · ${r.width}×${r.height} @ ${r.fps} fps · audio ${r.audio ? "yes" : "no"} · ${(r.bytes / 1e6).toFixed(1)} MB · ${s} s`);
for (const w of r.warnings || []) console.log("warning: " + w);
' "$OUT.framevelo.json"
