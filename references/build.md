# Build: HyperFrames project recipe

How to go from an approved script and visual direction to a checked, previewable film. Load the `hyperframes` skill for framework rules. This file covers the house pattern that both episodes use.

## Contents
1. Scaffold
2. Architecture
3. Starter API
4. Scenes, camera and ambient motion
5. Determinism and SVG pitfalls
6. QA loop
7. Preview and hand-off

## 1. Scaffold

```bash
cd <workspace>   # the folder that holds .claude/skills/vibe-zhishi and videos/
npx --yes hyperframes@0.8.183 init "videos/<slug>" --non-interactive --example=blank --skill=general-video
S=.claude/skills/vibe-zhishi/assets/starter
command cp -Rf $S/js $S/assets "videos/<slug>/" && command cp -f $S/index.html "videos/<slug>/index.html"
command cp -f .claude/skills/vibe-zhishi/assets/bgm-clean.wav "videos/<slug>/assets/bgm.wav"   # the bundled clean BGM; its downbeats: assets/beats-clean.json
(cd "videos/<slug>" && npm pkg set 'scripts.render:fast=sh ../../.claude/skills/vibe-zhishi/scripts/render.sh .')
```

- `init` can take a few minutes; run it in the background if needed.
- **Before writing any scene time**: open `assets/beats-clean.json`, list the downbeats (76 of them, 112.82 BPM), and take every scene cut, title ink and key action from that table. Never write a cut time by hand. For a film longer than 160 s, loop the track: pass 2's downbeats are pass 1 + 160.052 s.
- **Every key action gets a synthesised sound** whose timbre suits the picture (`sound.md`, `scripts/sfxlib.py` → `sound/cues.json` → `assets/sfx-mix.wav`), not the BGM alone.

- Before the first render-affecting command, run `npx hyperframes@latest upgrade --project . --check` to see whether the pinned version is behind.
- Write these into the project as you go:
  - `BRIEF.md` (workflow general-video, flow companion, destination douyin, 1920x1080, zh, ~160s, narration no)
  - `content/RESEARCH.md`
  - `frame.md` (palette, typography and the spine-image component)
  - `STORYBOARD.md`, one frame per scene with verbatim on-screen text and timings, statuses set to `animated` once built

## 2. Architecture

- `index.html` is the single root composition: `data-composition-id="main"`, `data-duration="161"`, 1920×1080. `main.js` reads the length from `#root`, so on a song (`song.md` §5) only the `data-duration` values change, and `<audio id="bgm">` points at `assets/bgm.wav` without the automation.
  - Layers in order: `#bg` (sky canvas), `#scenes`, `#bloom`, `#narr-layer`, `#vignette`, `#grain`, `#fade`.
  - An `<audio>` holds the BGM (`data-volume="0.62"`; the track is a brickwalled master, see `sound.md` §5) with a volume automation that fades from 158.2s to 161s, and a second `<audio id="sfx">` holds the effects stem. The root carries a `truepeak` master ceiling at −1.5 dBTP.
  - An inline script builds the timeline and registers it: `window.__timelines["main"] = tl`. The registration must be inline, or lint fails.
- Each scene is `{ id, t0, t1, build(tl, root) }`, pushed onto `window.SCENES`.
  - `build` creates its DOM with `VZ.scene(root, id)`, which returns `{el, world}`, adds its own tweens to the shared timeline, and returns `{ el }`.
  - Split scenes across several `js/scenes-*.js` files of about 500 lines each.
- `js/main.js` (`window.VZ_BUILD`):
  - paints the sky and builds every scene
  - handles every handoff: the open from black, a bloom into the title, `VZ.xfade` between scenes, the fade to black
  - runs `VZ.narrate` and the grain jitter
- Component files (e.g. `cosmos.js`, `globe-dots.js`) load before the scenes. Data files sit next to them. Load order: `lib.js`, `silhouettes.js`, `kit.js`, `look.js`, `narration.js`, components, scenes, `main.js`.
- Every canvas scene ends its `draw` with `VZ.L.post(g, cv, …)` (halation). Plates and paper textures are painted once at build time and cached; per frame, only `drawImage`.

## 3. Starter API (`assets/starter/js/lib.js`, `silhouettes.js`)

| Call | Does |
|---|---|
| `VZ.C` | Palette tokens (bg, raise, fg, dim, note, accent, accentHot, cool, warm, seal). Edit them per episode. |
| `VZ.rng(seed)` | Seeded PRNG (mulberry32). The only randomness allowed. |
| `VZ.shade(hex,k)`, `VZ.smooth(a,b,t)`, `VZ.mix(a,b,k)`, `VZ.clamp01` | Color and easing math. |
| `VZ.s(tag, attrs, parent)` / `VZ.h(...)` / `VZ.txt(parent, cls, x, y, html, style)` / `VZ.svgText(...)` | Build SVG and HTML. |
| `VZ.stage(parent, prefix, {w,h}?)` | A full-frame SVG with prefixed gradients (accent, accentSoft, cool, warm, dark, sheen, axis), blur filters (2/4/8/16) and a `glowT` text glow. Returns `{svg, defs, u, p, grad}`; `u("accent")` gives `url(#prefix-accent)`. |
| `VZ.scene(root, id)` | Makes `.scene` > `.world`. The world div is what the camera moves. |
| `VZ.camera(tl, world, keys)` | Smooth camera moves (see §4). |
| `VZ.draw(tl, path, t, d, ease)` | Stroke draw-on. |
| `VZ.ink(tl, el, t, {blur, scale, d})` | Ink-bloom entrance for HTML text. |
| `VZ.fadeIn(tl, el, t, d, to)` / `VZ.fadeTo(tl, el, from, to, t, d)` | Opacity tweens. Use the first for an element's first tween, the second for later ones. |
| `VZ.pulse(tl, ring, t, n, r0, r1, period, peak)` | A ring that swells n times, driven by a proxy. |
| `VZ.seal(parent, x, y, size, ch)` | Cinnabar seal stamp. |
| `VZ.paintSky(canvas, seed, opt)` | Static night sky. |
| `VZ.narrate(tl, layer, NARRATION)` | Narration with keyword glow and group exits. A group's `in: 0.35` makes it hit its beat (`expo.out`); the default is a 0.9 s blur-in; `fade` sets the exit. `size: "hook"` is 72 px. A line with `parts: [{text, at}]` stamps in word by word; a line with `sing` fills in as it is sung (karaoke, `song.md` §6). |
| `VZ.xfade(tl, a, b, T, {d, blur})` | Blur crossfade between scene elements, centred on T. Put T on a downbeat: `VZ.G.bar(n)`. |
| `VZ.G` | The beat grid (`beat.md`): `bar(n)` downbeats every 4.251 s, `beat(n)` every 1.063 s, `half(n)`, `e8(n)` every 0.531 s, all from 0.092 s; `beats(n)` a duration; `snap(t, "bar" \| "half" \| "beat" \| "e8")`; `S` the sections. With a song's beats in `js/beats.js`, the same calls read those. Write scene times with these, not decimals. |
| `VZ.P.*` (silhouettes.js) | Silhouette primitives. Signatures are mostly `(g, x, base, size, …)` in scenery units. Animals are `(g, x, base, length)`; flying birds and cranes return groups to move. `VZ.P.tint(g, color)` recolors a whole primitive for light-drawn scenes. |
| `VZ.K.*` (kit.js) | Canvas scenes: `K.scene`, `K.drive`, `K.cam`, easings `K.io/out/lin/win`, `K.hash`, `K.glow`, `K.hot`, `K.brass`, `K.text`, `K.stars`, `K.strings`. See `motion.md` §6. |

## 4. Scenes, camera and ambient motion

- **Camera.** `VZ.camera(tl, world, [ {px, py, s, sx?, sy?}, {t, d, px, py, s, sy, ease}, … ])`.
  - Key 0 is the opening framing. Each later key moves world point (px,py) to screen (sx,sy) at scale s; sx defaults to 960 and sy to 540.
  - For worlds taller than 1080, set `world.style.height = "1300px"` and pass `{w:1920, h:1300}` to `VZ.stage`.
  - Plan keys so the narration band (y ≈ 822–980) never holds world-space text.
- **Ambient motion.** Use one proxy per component: `tl.fromTo(p, {t: t0}, {t: t1, duration: t1 - t0, ease: "none", onUpdate: () => draw(p.t)}, t0)`, where `draw(t)` sets attributes from `t` alone. Canvases work the same way: clear, then redraw from `t`.
- **Separate GSAP targets from per-frame transforms.** If GSAP fades or drops a group (`tier.g`), put the per-frame bob on a child group (`tier.bob`). Otherwise the two fight over `transform`.
- **Text that belongs to the picture** (quotes, glyph columns, end card) is HTML in the scene, entered with `VZ.ink`. Narration text never goes in scenes.
- **Scene length.** A scene layer's lifetime is set by its xfades in main.js. Keep `t0`/`t1` in the SCENES entry as documentation, and keep ambient proxies inside that window.
- **On the beat.** Scene changes, entrances and mechanism events take their times from `VZ.G` (`beat.md` §3–5): scene changes on downbeats, events on beats or eighths, camera moves from a beat to a downbeat. After a render, `scripts/beat_grid.py video` lists the biggest changes still off the grid.

## 5. Determinism and SVG pitfalls

- **No randomness or clocks:** no `Math.random`, no `Date`, no network calls. Use only `VZ.rng(seed)`.
- **Tween order on one property:**
  - Every `fromTo` states its from-values explicitly.
  - The first tween on a property can render immediately (the fromTo default).
  - Every later tween on the same property needs `immediateRender: false`, and its from-values must equal the previous tween's end state.
- **No infinite loops.** No `repeat: -1`. Write repeats as `v % 1` inside a finite proxy, as `VZ.pulse` does.
- **SVG transforms:**
  - GSAP `x/y/scale` on an SVG element that already has a `transform` attribute overwrites that translate. Wrap the element in a `<g>` and tween the wrapper, or set `transform` yourself from a proxy.
  - GSAP tweens `opacity` as CSS, while `setAttribute("opacity", …)` sets the attribute. The CSS value wins once GSAP has touched the element. Start such elements at attribute 0 and fade them with GSAP from 0.
- **SVG mirrors.** A mirrored `<g transform="translate(0 2W) scale(1 -1)">` flips text too. Keep labels out of mirrored copies.
- **Gradients.** IDs must be unique within each stage, so pass a `gid` when one stage holds two instances of a component.
- **Performance.** Prefer radial gradients to blur filters. Large blurred groups slow rendering a lot.

## 6. QA loop

Run after every meaningful change:

```bash
cd videos/<slug>
npx --yes hyperframes@0.8.183 lint
npx --yes hyperframes@0.8.183 check     # lint + runtime + layout + motion + contrast; must reach 0 errors
npx --yes hyperframes@0.8.183 snapshot --at 1.2,4.6,9.8,… --no-end -o review/rN --timeout 30000 --describe false
```

- Read every `review/rN/contact-sheet-*.jpg`. Judge each frame with the muted-viewer test (visual.md §2) and look for clipped labels, text on bright areas and empty frames.
- Snapshot the transitions too: each xfade time ±0.4s.
- Snapshot in batches of at most 8 frames. A larger batch times out and comes back all black, which looks exactly like a broken film and cost an hour of debugging on 傅里叶.
- `check` reports overlapping text and contrast below 3:1 as errors. Fix them by reframing the camera, moving labels, fading labels before a zoom, or adding a scrim.
- Text hidden under `#vignette` shows up as info only; that layer is marked `data-layout-allow-occlusion`.
- For new illustrated components, iterate in an isolated test page first. Render each part zoomed with `scripts/still.sh` until the art reads, then wire it into scenes.

## 7. Preview and hand-off

```bash
npx --yes hyperframes@0.8.183 preview --background   # prints the port
npx --yes hyperframes@0.8.183 preview --status
open "http://localhost:<port>/#project/<slug>"
```

- Stop the previous project's preview first: `preview --stop` run in that project's directory.
- The Studio reloads on file changes. Keep the preview running while the user reviews.
- The user usually exports from Studio into `renders/`. When a render is asked for, or you need one for the audits, use FrameVelo (a local checkout of https://github.com/gnipbao/framevelo, found through `FRAMEVELO_DIR`; the script fetches nothing): `.claude/skills/vibe-zhishi/scripts/render.sh videos/<slug>` or `npm run render:fast` in the project. Then verify with `ffprobe`: 1920×1080, 30fps, AAC audio, duration 161.0s.
  - Measured against `npx hyperframes render` on the same M3 Pro (2026-10-23): 落款 124 s against 194 s (half its intervals fail drawElementImage verification and go by screenshot), 傅里叶 46 s against 193 s. PSNR averages 45–46 dB, lowest frame 38.8 dB; the true peak is held to −1 dBTP like the official render, the integrated loudness 1–1.5 dB above it.
  - This needs the FrameVelo fixes of 2026-10-23 (verification left stale onUpdate state in 落款's first 11 frames; the mix skipped the true-peak step). The script warns when the checkout predates them; then pass `--capture screenshot` and measure the true peak yourself.
  - If FrameVelo fails or a frame looks wrong, fall back to `npx hyperframes render` and tell the user.
- Don't run `npx hyperframes render --help`. It can start a real render that runs for minutes; use `npx hyperframes docs rendering` instead.
- After export, run the publish kit in `references/publish.md`.
- **Determinism traps:**
  - GSAP `tl.seek(t)` suppresses callbacks by default. A page that seeks to a frame for a still must call `tl.seek(t, false)`, or every onUpdate proxy stays at its first state (`clean_frame.sh` does this).
  - Two impacts on the same target must not overlap: `VZ.punch` takes a shorter settle for rapid hits.
- **Version pin:** a new project starts on the pinned version. Run `npx hyperframes@latest upgrade --project . --check` once, upgrade if it is behind, and re-run `check`. Newer versions add craft rules: mark texture text with `data-layout-ignore` and layered titles with `data-layout-allow-occlusion`, and keep `#narr-layer` above `#vignette`.
