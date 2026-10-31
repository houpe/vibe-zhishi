# Review: score the film before the user does

When the user asked "你给这个片子打多少分", an honest 8 with a list of what kept it from 9 was more useful than praise, and it became the next round's work order. Do the same before every hand-off: score it, back each score with evidence, and say what cannot be judged from frames.

## 1. The rubric (10 points, by the skill's own three promises plus two)

| Dimension | 7 | 8 | 9 |
|---|---|---|---|
| 惊艳 (stunning) | The spine image is good; some scenes are diagrams on dark | Most scenes are places; one or two are still charts | Every world is a lit room or landscape with materials and depth (`look.md`); frame 1 alone is a cover |
| 直观 (intuitive) | Muted, most scenes can be named | Every scene can be named; mechanisms are shown as states | Every mechanism is seen changing (`motion.md` §1); pause anywhere and cause and effect are both in frame |
| 可信 (trustworthy) | Sources exist for the claims | Every claim, year and label is in RESEARCH.md | Plus the known objections are pre-empted on screen or in the copy, and illustrative constructs are footnoted |
| 节奏 (pacing and retention) | Beats follow the BGM map | The hook strip passes the four questions (`hook.md` §5); one beat sags; changes mostly on the grid | The hook's promise is paid in 3 s and the concept is named by 8.6 s; ≥ 25% of the biggest changes on a downbeat and ≥ 35% on the half-bar (`beat_grid.py video`); no frame is empty (`HOOK` and `EMPTY` both clear); every seam has a cause; nothing pops or stutters (the motion audit has no unexplained POP, HOLD or JOLT) |
| 声音 (sound) | BGM only | A stem with beds and hits, levels measured | The sound acts out the subject (the maths audible), hits measured on the picture, the user has listened |

Give the score per dimension and an overall number. Name the two or three things that would raise it, in order of cost, and say which ones you can do now.

## 2. Evidence to attach

- **Frame audit**: `uv run --with numpy python scripts/frame_audit.py renders/<film>.mp4 --out review/audit-<round>`. It samples 2 frames a second and measures `struct` (the share of 16×16 blocks with something in them) and `peak` (does anything stand out), and flags EMPTY (struct < 0.05 and peak < 30), THIN (struct < 0.10 for 2 s), DARK (luma under 9 outside the dip), HOOK (first 3 s weak), FROZEN (3 s barely moving) and FLOOD (accent over 6% of the frame). It writes a contact sheet of the flagged frames.
- Do not judge by edge density (`detail`): soft, bloomed, dark frames read low on it even when full. The first version of the audit used it and flagged 97 good frames as empty; `struct` was calibrated against frames judged by eye.
- **Targets** (the house look, calibrated on 傅里叶): median struct ≥ 0.18; no EMPTY frames; THIN runs only at seams or in the dip; no HOOK flags; no FROZEN runs; median bright 0.1–3%. FLOOD at the title bloom is intended. A dip in 76.6–93.6 s may be dark, but not empty.
- **傅里叶, before and after the look pass**: median struct 0.169 → 0.200; thin frames 52 → 13; empty frames 9 → 1 (the dip's opening seam); HOOK flags 2 → 0; THIN runs 5 → 1. A second round on the three sparsest stretches the per-second table showed (the dip's opening, Hanson's square, the ear): 0.200 → 0.208, thin 13 → 6, empty 1 → 0, THIN runs 1 → 0. A third, the ear cut open as a bone canal: 0.208 → 0.221. Motion audit over the same rounds: POP 7 → 1 (the one left is the tide sweeping over an obstacle, fast but continuous).
- **Read the per-second table, not only the flags.** A stretch can sit at struct 0.08–0.13 for several seconds without tripping a flag (THIN needs 2 s under 0.10 in a row). Sort the seconds by struct, skip the seams, and look at the lowest five by eye.
- **FLOOD on the payoff image is a judgement call.** 傅里叶's row of glowing strings at 149 s reads 6.0% accent; the strings are the subject there, so it stays. FLOOD on a background or a transition is not.
- **Motion audit**: `uv run --with numpy python scripts/motion_audit.py renders/<film>.mp4 --seams <t:d,…> --strip <a-b,…> --out review/motion-<round>`. It reads every frame (30 a second, block-averaged so the grain cancels) and flags what stills cannot show: CUT and POP (something changes in one frame with calm frames either side: a light or a label switched on or off without a fade), HOLD (a repeated frame inside motion), JOLT (the whole picture's speed jumps between two frames), FLASH (fast luma swings) and STILL (2 s with nothing moving). Pass every seam as `time:duration` so flags there are labelled; pass the windows you want to read as strips (ten frames a second, stamped).
- **Every POP is worth a look.** 傅里叶's first motion audit found 7, and 6 were real: the pen's glow and the white-hot stretch of its line switched off the frame the drawing closed (`if (p < 1.02)`, a heat formula that changed at `p >= 1`), and the pen's glow blinked off between two passes of Hanson's square and again at its end. None of them shows in a still. The seventh was the tide sweeping over an obstacle, fast but continuous. Crop the frames either side of each POP (`ffmpeg -ss <t−2/30> -frames:v 1 -vf "select='lt(n,4)',crop=…,tile=4x1"`) before deciding, then search the code for the same pattern: in 傅里叶 it found three more switches too small for the audit (a nib, a dimming step, a fading wisp).
- **Seams**: a strip across each transition (`--strip`), read in order; snapshots at −0.4 / 0 / +0.4 s for detail.
- **Hook**: `scripts/hook_strip.sh review/hook.jpg renders/<film>.mp4 "参考/<a hit>.mp4"`, read with the four questions in `hook.md` §5.
- **卡点**: `uv run --with numpy python scripts/beat_grid.py video renders/<film>.mp4` (share of the 40 biggest changes on the downbeat and the half-bar, and the biggest ones off the grid with the beat to move them to) and `beat_grid.py narration js/narration.js` (every group on the grid). References: 比特新语 17% on the downbeat; our first four 0–8%. On a song, score against its own beats with `--beatmap assets/beatmap.json` (`song.md` §7).
- **Sound**: `sound/REPORT.md`, the render's LUFS and true peak, and onsets landing on the picture (`sound.md` §5).
- **Check**: `hyperframes check` at 0 errors.

## 3. Say what you cannot judge

- The feel of continuous motion: whether a push is too slow, whether a decay feels heavy, whether a seam feels calm. The motion audit catches what is broken (pops, holds, jolts, flashes, stalls) and its curve shows where the film is busy and where it rests, but not whether the speed is right.
- Sound by ear: levels are set by numbers; ask the user to listen once with headphones and to name the cues by time.
- Phone viewing: read one frame at a third of its size to check text and the spine image.

## 4. Hand-off note

One short paragraph per round: the score and what moved it, the audit numbers before and after, the two or three remaining weak spots with times, and the one thing the user should check by eye or ear.
