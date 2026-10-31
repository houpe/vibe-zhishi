#!/bin/bash
# Grab a clean still of a HyperFrames episode at time T: no narration, footnotes or HUD text.
# Used as cover backgrounds. Builds the real composition in headless Chrome and seeks the timeline.
# Usage: [SCALE=2] clean_frame.sh <project_dir> <seconds> <out.png> [hide_selectors]
#   SCALE is the device pixel ratio (2 gives 3840x2160, crisp enough to crop for covers).
#   hide_selectors defaults to "#narr-layer,.note,.hud,.cite,.caps"
set -euo pipefail
proj="$(cd "$1" && pwd)"; t="$2"; out="$3"; hide="${4:-#narr-layer,.note,.hud,.cite,.caps}"
chrome="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
[ -x "$chrome" ] || { echo "Google Chrome not found at $chrome (set CHROME)" >&2; exit 1; }
tmp="$proj/.cover-frame.html"
python3 - "$proj/index.html" "$tmp" "$t" "$hide" <<'EOF'
import sys
src, dst, t, hide = sys.argv[1:5]
s = open(src, encoding="utf-8").read()
if "tl.seek(0);" not in s: sys.exit("index.html has no 'tl.seek(0);' to replace")
s = s.replace("tl.seek(0);", f"tl.seek({float(t)}, false);")
s = s.replace("</head>", f"<style>{hide}{{display:none !important}} #grain{{display:none}}</style></head>", 1)
open(dst, "w", encoding="utf-8").write(s)
EOF
"$chrome" --headless=new --disable-gpu --hide-scrollbars --window-size=1920,1080 --force-device-scale-factor="${SCALE:-2}" --virtual-time-budget=8000 \
  --screenshot="$(cd "$(dirname "$out")" && pwd)/$(basename "$out")" "file://$tmp" 2>/dev/null
rm -f "$tmp"
echo "$out"
