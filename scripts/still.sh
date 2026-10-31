#!/bin/bash
# Screenshot an HTML page with headless Chrome — for visual-direction stills and component tests.
# Usage: still.sh page.html out.png [width] [height]     (default 1920 1080)
# The page can be any static HTML; for stills built on the starter, include ../js/lib.js and silhouettes.js.
set -euo pipefail
page="$1"; out="$2"; w="${3:-1920}"; h="${4:-1080}"
chrome="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
[ -x "$chrome" ] || { echo "Google Chrome not found at $chrome (set CHROME)" >&2; exit 1; }
abs="$(cd "$(dirname "$page")" && pwd)/$(basename "$page")"
"$chrome" --headless=new --disable-gpu --hide-scrollbars --window-size="$w,$h" \
  --virtual-time-budget=3000 --screenshot="$out" "file://$abs" 2>/dev/null
echo "$out"
