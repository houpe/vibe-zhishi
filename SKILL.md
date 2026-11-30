---
name: vibe-zhishi
description: >
  End-to-end production of "Vibe知识大赏"-style Douyin knowledge videos. The format has no
  voiceover: on-screen text is the narration, set to the shared campaign BGM, 16:9, about 161s,
  or to a song made for the episode (usually with Suno) with its lyrics as karaoke subtitles.
  Covers topic selection, fact-checking, script or lyrics, three visual directions, a 17-second
  hook pilot, the full HyperFrames build on the music's beat grid (卡点), QA, and a publish kit
  with covers and copy for every platform.
  Use this whenever the user wants a new episode or a 知识视频. Also use it when they bring a 选题
  (an infographic, a post caption, a single topic word), ask for topic ideas, want a song or rap
  about a topic (Suno, 说唱, 歌词, 先出歌再做视频), bring a song to build a film on, want to revise
  an episode under videos/, or ask why their videos get little traffic (流量不行), how to improve
  the opening hook (开头/钩子/前三秒), 卡点 or BGM rhythm, or the covers (封面).
  It applies whenever they mention Vibe知识大赏 or the genre's benchmark creators (叁号暗房, 比特新语),
  even if they don't name this skill.
---

# Vibe 知识视频

This skill turns a topic into a finished, previewable video that should feel **stunning, intuitive and trustworthy**, and that people do not swipe away:
- **Stunning**: the first frame is already beautiful.
- **Gripping**: one subject the eye lands on in frame 0, a change in the first 3 s, the topic named by 8.6 s, and every change of the picture on the music's beat.
- **Intuitive**: a viewer with the sound off can say what every scene shows.
- **Trustworthy**: every claim on screen has a source.

Two episodes were made before this skill existed: `videos/world-essence` 《世界的本质》 and `videos/dao-ten-layers` 《道·十层宇宙》. The second one is the quality bar. Its first cut used abstract rings, discs and particle bands, and the user rejected it as "不够惊艳…不够直观". The illustrated ten-world tower with a camera dive is what they accepted. Most of this skill exists so the next episode starts at that bar instead of rediscovering it.

The production stack is **HyperFrames** (HTML + GSAP, deterministic, rendered frame by frame). Load the `hyperframes` skill for framework rules; this skill covers what to make and how to make it good.

## The format (fixed unless the user says otherwise)

- 1920×1080, 30fps, about 161s. On-screen Chinese text is the narration; there is no voiceover.
- Sound: the campaign BGM plus a sound-effects stem (since 2026-10-22): ambience for each world and exact sounds on what the picture does, measured and placed under the music. Method in `references/sound.md`.
- Music: the campaign BGM, used from 0s: 《We Never (Remix)》（若如初见）by Hi Noise / 秋成, which viewers call 「开智小曲」. **The clean instrumental is bundled**: `assets/bgm-clean.wav` (160.05 s, 112.82 BPM) with its measured beats in `assets/beats-clean.json` (302 beats, 76 downbeats). Copy it to `videos/<slug>/assets/bgm.wav` (or `bgm.m4a`) and read the downbeat table before writing a single scene time. The grid below is derived from it. On 2026-10-25 the biggest low-follower hits were measured against this file in the browser: both 「抖腿」 films and 《话术博弈》 match it with no offset (envelope r 0.51–0.64; beat period 1.06 s). One 1.3万 relationship film used another song. It is rock steady — a beat every 1.0628 s, a bar (the 重拍 on its first beat) every 4.2514 s, from 0.092 s — and every section change is on a downbeat. That grid is the skeleton of every script:
  - 0.09–17.10 (bars 0–3): intro → the hook, one bar per hook line (`references/hook.md`)
  - 17.10 (bar 4): lift → the title
  - 17.10–76.62: main section
  - 76.62–93.62 (bars 18–21): dip → the darkest beat
  - 93.62 (bar 22): lift → the twist
  - 93.62–157.39: second main section
  - 157.39 (bar 37): the music stops → end card
  - `scripts/beat_grid.py grid` prints every bar; `references/beat.md` says what goes on which beat; the loudness map is in `references/format-dna.md`.
- Other music, and **song mode** (`references/song.md`). When 开智小曲 has worn thin, or the episode is a song (four of our first eleven are), the film times itself to beats measured in the track: `scripts/song_map.py` writes them to `js/beats.js`, the same `VZ.G` calls read them, and `beat_grid.py --beatmap` scores against them. 《平台期》 used 《虚无主义 荒诞主义》 (about 85 BPM, F# minor, not metronome-steady; its library name was still unknown). In song mode the sung lyrics are the narration, filling in as they are sung (karaoke), the length is the song's, and the full mix goes up everywhere. Never start on an intro: start one beat before the first sung word, or one or two bars before the first drop (《意义》 cut a 39 s intro by starting its song at 35.311 s), and tell the user the start offset if the platform's music picker needs it.
- Don't burn in an account name; Douyin shows it. When publishing on 抖音, 快手 and 视频号, the user uploads the SFX-only film with 原声 on and picks the same BGM in the platform's music library from 0 s (`references/sound.md` §6).
- The user reviews in HyperFrames Studio. Hand over a preview link; render when asked (with `scripts/render.sh`, FrameVelo; `references/build.md` §7), and deliver two films: the full mix and an SFX-only version for the platforms that add the BGM themselves (`references/sound.md` §6).

## Workflow and gates

Every gate is a short stop for the user's choice. They exist because rework is expensive: one look at three stills or a 17-second pilot catches what a 161-second build hides.

1. **Topic → Gate A.** Follow `references/topic-selection.md`. Start from what is proven hot: top #Vibe知识大赏 videos and viral 图文 diagrams. Then generate candidate cards, or run a topic the user brought through the same card. Topics are never tied to an account name. Present the top 3 and let the user pick. A user-brought topic still gets a card: its spine image, twist and the claims in its source material that can't be used.
2. **Research.** Follow `references/research.md`. Write `content/RESEARCH.md`. Check every quote word for word against a primary text, label every claim, and list what must not be said.
3. **Script.** Follow `references/script.md`, and `references/hook.md` for the first 17 s: write three hooks in three of its shapes and keep the fastest. Fit the narration to the BGM grid and choose the 锚词. Write `js/narration.js`, run `scripts/check_narration.py`, then `scripts/beat_grid.py narration … --write` to put every group on a beat.
4. **Three visual directions → Gate B.** Follow `references/visual.md`, section "Three directions". Make three stills of the opening shot, each with its own palette, rendering style and spine-image treatment. Show them together with the script, and let the user pick a direction or fix lines.
5. **Hook pilot → Gate C.** Build the first 17 s (hook and title) properly, on the beat, with the BGM. Render it (`scripts/render.sh videos/<slug> --frames 510`, under a minute), make the hook strip next to a reference hit (`scripts/hook_strip.sh`) and answer the four questions in `hook.md` §5 before showing it in Studio. The hook decides retention: our first four episodes were beautiful and still lost viewers in these seconds.
6. **Full build.** Follow `references/build.md`. Work scene by scene, with every scene change, entrance and mechanism event timed from `VZ.G` (`references/beat.md`). After each scene, snapshot and read the contact sheet. Finish with `hyperframes check` at 0 errors, then open the preview (Gate D).
7. **Revise** on the user's notes, then three passes before export:
   - **Look pass** (`references/look.md`): every world becomes a lit room — halation on every canvas scene (`VZ.L.post`), a painted backdrop with parallax, light shafts and motes, lens bokeh, real materials (brass, hot iron, paper, cloth, water at night, membranes with fibres, brass rules with true ticks, bone), a world inside something cut open lengthwise, people as lit silhouettes with period cues and gestures, a loupe for whatever is too small to see, the hook's promise paid in 3 s. 傅里叶's first cut had 52 thin and 9 empty frames out of 322; after this pass, 13 and 1; after a second round on the sparsest stretches of the per-second table (night water, a loupe, a membrane over a rule), 6 and 0.
   - **Motion pass** (`references/motion.md`): every mechanism shown changing live (the thread peels, the circle arrives and bends the trace, the square sharpens while drawn), newcomer flashes, cooling trails, ambient life per world, three to five transitions with a cause. The first cut of 傅里叶 told the story; the user called its maths "不够生动" until this pass.
   - **Sound pass** (`references/sound.md`): recordings from Openverse for the world's sounds, the foley library for what follows the picture, instrument notes in the BGM's key on the reveals (`beat.md` §6), a cue sheet computed from the scene code's own easings, one stem next to the BGM, levels set by numbers.
8. **Score it, then export.** Follow `references/review.md`: run `scripts/frame_audit.py` (what is in each frame), `scripts/motion_audit.py` (what happens between frames) and `scripts/beat_grid.py video` (how many of the biggest changes land on the beat) on the render, score the five dimensions with evidence, and tell the user what none of them can judge. Nothing in the film may switch on or off in one frame: 傅里叶's first motion audit found six lights that did, none visible in a still (`motion.md` §2).
9. **Export and publish kit.** Follow `references/publish.md`.
   - Verify the newest render in `renders/` with ffprobe; the user often exports from Studio.
   - Grab clean frames with `scripts/clean_frame.sh` and generate every platform's cover with `scripts/make_covers.py`. Design the 3:4 first (the profile grid): a heavy 2–4 字 title across ≥ 75% of the width, a hook line that is a question or a claim that sounds wrong with one word in orange, one bright subject. Read `covers/_grid.jpg` (`publish.md` §3).
   - Write `publish/发布文案.md`: title, body and tags for 抖音, 快手, 视频号, 小红书, B站 and YouTube, in the user's caption voice, with sources and credits.

**In song mode** (`references/song.md`), steps 2–3 become: research → lyrics and the Suno prompt (Gate S1: the user approves them before credits are spent) → generate two takes and let the user pick one (Gate S2) → map the song with `scripts/song_map.py` (beats, the cut, the length, the lyric timing), whose karaoke draft becomes `js/narration.js`. Steps 4–9 are the same, timed to the song's beats.

When the user delegates ("按你的想法来", "直接做"), you may skip Gate B. Still stop at Gate C unless they explicitly say to finish without stopping. Show the hook first, then build on.

## What makes it stunning (read `references/visual.md` before designing anything)

1. **Open on the money shot as one big subject, and pay the hook's promise in 3 s.** Frame 1 is the most spectacular, recognizable image of the topic, one thing in the middle that the eye lands on, with something already changing; the words say what the picture shows, readable by 0.5 s; the topic's word lands big on 8.59 s. Not a black screen, a title card, thin lines, a busy panorama or a mechanism part. `references/hook.md` has the measured comparison with the hits and the four-question test.
2. **One spine image that transforms.** Use a single world the film keeps returning to and changing: 37 windows → their lamps → stars; the tower → forming → ranked → falling water → its reflection. It makes 160 seconds feel like one place.
3. **Every named thing gets a concrete picture.** Gods, palaces, animals, a town, fire — not colored swatches, dots or labels alone. Run the muted-viewer test on every scene.
4. **Mechanisms become physical transformations.** Qi became clouds, mountains and a person, then pines, deer and a river. Layers condensed from the top down, the top ones floating and the bottom ones heavy and still.
5. **A continuous camera through one world, on the music**: dives, push-ins, pull-backs, starting on a beat and arriving on a downbeat. Scene changes are soft blur crossfades centred on downbeats, not slide cuts. Every change of the picture sits on the BGM's grid (卡点, `references/beat.md`).
6. **Designed light, in a room.** A dark ground; one accent color that belongs to the key concept; backlit silhouettes with small bright accents; halation on everything that glows; a dim room behind every mechanism (`references/look.md`). Give each episode its own palette.
7. **Ambient life.** Something is always moving: rays, birds, smoke, flames, water. Every motion is a pure function of time.

## Writing rules (details in `references/script.md`)

- Aim for ≤16 characters per line (18 at most), ≤2 lines on screen, about 2–3.5s per line and 4–5 字/秒. Mark one gold keyword per line with `[ ]`.
- 句号 is normal in this genre; the reference videos use it on 25–68% of lines. Keep 破折号 rare (≤3 per film). Use 分号 only inside a parallel pair.
- Hooks speak to "你": a life moment, or a question the viewer instantly answers in their head. The first line carries the film's contrarian point (「你以为……」 → 「但它从来不是」), not a mood or a hypothetical: DOU+ graded our first two episodes C 级 for exactly that (`hook.md` §6). Eight proven shapes are in `references/hook.md` §3; no date, name or term before the concept word.
- Put the twist on the 93.62 s downbeat (the lift), and source it.
- In song mode the lyrics are the narration: their rules (claim first, cold, homophones for 多音字, the section shape) are in `references/song.md` §3.
- End on a short parallel 金句. Optionally add a dedication "致每一个，……的人。", which is the series sign-off. Then a comment prompt on the end card that anyone can answer with a number or a word (「你在第几层？评论区，打一个数字。」), with the last frame left lit. No self-help "明天做一件小事" endings on philosophy topics.

## Non-negotiables

- **Facts.** Never put a fabricated or unverified claim on screen, and don't use superlatives ("人类史上最早") without a source. Footnote anything illustrative, e.g. "＊十层为示意". Source material the user brings often contains errors, so check it rather than trust it.
- **Reference images are inspiration only.** Never mention the image, "这张图" or "保存慢慢看" in the film.
- **No 提灯人 brand character** (dropped 2026-10-22). Don't reuse the previous episode's palette or spine image by default.
- **Deterministic code.** Use `VZ.rng`, never Math.random or Date. Ambient motion is a pure function of t. GSAP from-states must be explicit.

## Bundled resources

Paths are relative to this skill's directory, which is `.claude/skills/vibe-zhishi/` from the workspace root when the skill is installed in the workspace; commands in the references assume that layout, with episodes in `videos/<slug>/`. Paths to particular episodes (`videos/dao-ten-layers/`, `videos/fourier/`, …) and the folders `参考/`, `analysis/`, `教程拆解/` and `topics/` are the author's own material and are not shipped with the skill: read them as worked examples.

| Path | Use it for |
|---|---|
| `references/format-dna.md` | Measured numbers from 10 reference videos and the BGM beat map |
| `references/hook.md` | The first 17 s: what the hits do in their first seconds and ours did not (measured), six picture rules, eight word shapes, the DOU+ diagnosis, the hook on the grid, the hook strip and four questions for Gate C |
| `references/beat.md` | 卡点: the evidence, the BGM grid (beat, bar, sections), what goes on which beat, `VZ.G` in code, how a change lands, instrument notes in key, the checks |
| `references/topic-selection.md` | Topic sources, the four gates, the topic card, scoring, accounts are not lanes, worked examples |
| `references/research.md` | Claim labels, primary-source checking, the RESEARCH.md template, known traps |
| `references/script.md` | Beat sheet on the BGM, line rules, hook/twist/ending patterns, narration.js format |
| `references/publish.md` | After export: verify the render, cover sizes for every platform, cover design, the user's caption voice, per-platform copy, credits |
| `references/look.md` | The look pass: halation, rooms as painted plates with parallax, worlds inside something cut open, shafts/motes/bokeh/mist, materials (night water, membranes, rules, bone), people, documents, the hook's 3 s, per-world recipes |
| `references/motion.md` | The motion pass: mechanisms changing live, memory and cooling, ambient life per world, transitions with a cause, the canvas kit |
| `references/review.md` | Score the film before the user does: the 10-point rubric, the frame audit and its targets, what frames cannot show, the hand-off note |
| `references/sound.md` | The sound pass: rules, what gets a sound, sourcing (Openverse, the foley library), the cue sheet and stem, measured levels, the two delivered films |
| `references/visual.md` | The stunning-and-intuitive principles with examples, technique catalog, three-directions gate, palettes, typography, bans |
| `references/build.md` | Project scaffold, starter API, scene pattern, camera, determinism and SVG pitfalls, QA loop, preview |
| `references/song.md` | Song mode: what changes, topics that sing, lyrics and the Suno prompt, picking a take, mapping the song (cut, length, beats, lyric timing), karaoke subtitles, sound and score, publishing |
| `assets/starter/` | Starter files to copy into a new project: index.html, js/beats.js (empty: the campaign grid; a song's measured beats in song mode), js/lib.js (incl. `VZ.G`, the beat grid, and `VZ.narrate` with karaoke `sing` and word-by-word `parts`), js/silhouettes.js, js/kit.js (canvas scenes, camera, red-hot lines, strings), js/look.js (halation, plates, shafts, bokeh, figures, the manuscript page, moonlit water, the loupe, material bands, brass rules, cutaways, wipes), sample scenes, fonts |
| `scripts/bgm_map.py` | Measure any music file's energy map (`python3 scripts/bgm_map.py song.m4a`) |
| `scripts/check_narration.py` | Lint narration.js: line length, reading speed, overlaps, dash count; for sung lines, whether they fit and whether their karaoke times match and finish before they fade |
| `scripts/song_map.py` | Song mode: Suno's saved `audio-analysis` and `audio-lyrics-alignment` (or `--measure` on any song file) → `assets/beatmap.json`, `js/beats.js`, `content/lyric_timing.json`, a karaoke draft `js/narration.song.js`, the cut song `assets/bgm.wav`; checks the file against the beat map; `--clicks` writes a click track to check by ear |
| `scripts/beat_grid.py` | The BGM grid: `grid` (every bar), `snap 17,94.1`, `narration js/narration.js [--write]` (each group against the grid; writes a snapped copy), `video render.mp4` (the 卡点 score of a render, with the biggest changes off the grid; needs `uv run --with numpy`); `--beatmap assets/beatmap.json` puts grid, snap and video on a song's measured beats |
| `scripts/hook_strip.sh` | Six frames of the first 8.6 s in a row, stacked with a reference hit, for Gate C (`hook_strip.sh out.jpg film.mp4 参考/hit.mp4`) |
| `scripts/fetch_classic.py` | Fetch Chinese classics from Wikisource for word-for-word quote checks (ctext blocks bots) |
| `scripts/render.sh` | Render an episode with a local FrameVelo checkout, found through `FRAMEVELO_DIR` (GPU capture, hardware encoder; 1.6–4× faster than `hyperframes render`; without one, use `npx hyperframes render`): `render.sh videos/<slug>` → `renders/<slug>_<date>.mp4`; `--frames`, `--start`, `--duration`, `--quality draft` for slices (`_part`); every FrameVelo option passes through; the result JSON is kept next to the MP4 |
| `scripts/still.sh` | Screenshot an HTML still at 1920×1080 with headless Chrome (for keyframes and component tests) |
| `scripts/clean_frame.sh` | A clean 2× still of the built film at time t, with no narration, notes or HUD (`clean_frame.sh videos/<slug> 22.6 out.png`) |
| `scripts/make_covers.py` | All platform covers (16:9, 4:3, 3:4, 9:16, 1:1, YouTube) from one `cover.json`: one or two panels or a side layout, a heavy title (`font`: song/kai/wei/xing/hei; `fill`: cream/gold), `[ ]` for the orange keyword, `\n` breaks; prints sizes and warns on a weak 3:4; writes `covers/_grid.jpg` (the 3:4 in a profile grid at phone size, and squinted) |
| `scripts/frame_audit.py` | Frame-by-frame audit of a render: detail, luma, bright and accent coverage, motion; flags EMPTY, DARK, HOOK, FROZEN, FLOOD; writes a report and a contact sheet of flagged frames |
| `scripts/motion_audit.py` | Every-frame motion audit at 30 fps (grain cancelled): flags CUT, POP (a one-frame switch), HOLD (a repeated frame), JOLT, FLASH, STILL; writes a report with pace per segment, a motion curve and strips (ten frames a second) of the windows you name |
| `scripts/sfxlib.py` | Procedural foley (numpy + scipy via `uv run --with numpy --with scipy`): pen hiss, sparks, fire, sea, wind, brass ticks, plucked wires, a sine growing into a square, swells, rumbles; instrument notes by name in the BGM's key (`bell`, `pluck`, `soft_piano`, `note_hz`) |
| `scripts/sfx_mix.py` | Cue sheet (`sound/cues.json`) → one stereo stem (`assets/sfx-mix.wav`) plus a report of every placement's peak |
