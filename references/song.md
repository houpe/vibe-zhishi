# Song mode: a film on a song made for it

When the episode is a song, the lyrics are the narration and the song's own beats are the grid. Four of our first eleven films work this way: 《意义》 (a rap of our own, 《意义未定义》), and 《五音》, 《冬冬鼓》 and 《你是哪一型》 (Suno songs written for the topic). This file is what they taught.

## Contents
1. When, and what changes
2. Topics that sing
3. Lyrics and the Suno prompt (Gate S1)
4. Generate, pick a take (Gate S2), get the file
5. Map the song: beats, cut, length, lyric timing
6. Subtitles: karaoke
7. Build, sound, score
8. Publish

## 1. When, and what changes

Use it when the user brings a song (their own, or one from Suno), asks for the song first ("先出 Suno 歌曲再做视频"), or picks a topic that wants to be sung (§2).

| | Campaign BGM | Song mode |
|---|---|---|
| Narration | on-screen lines written to the grid | the sung lyrics, each line filling in as it is sung (karaoke) |
| Grid | the fixed campaign grid in `VZ.G` | the song's measured beats in `js/beats.js`, read by the same `VZ.G` calls |
| Length | about 161 s | the song's, from the cut: 100–130 s so far |
| Facts | in the narration | in the lyrics, so research comes before writing them |
| Upload | SFX-only film plus the library BGM on 抖音, 快手, 视频号 | the full mix everywhere, 原声 on |

Everything else holds: Gates B, C and D, the look, motion and sound passes, the audits and the publish kit.

## 2. Topics that sing

A rap wants four things (topic batch 7, 2026-10-31). Score each candidate 1–5 for "rap 适配" on them and add it to the topic score (`topic-selection.md` §3):
- **A list that splits into verses**, one item or one persona per verse: 安全 / 焦虑 / 回避 / 混乱; 宫商角徵羽.
- **One word or line the crowd can chant:** 「你是哪一型？」, 「冬冬鼓」.
- **Numbers that land on beats:** 三分钟, 一九八七, 六百二十, 暮鼓八百声.
- **A first-person voice:** 「焦虑型：已读不回三小时，我写好了一百种结局」.

A topic about a rhythm itself is ideal (街鼓; the parade's 128 steps, a beat per step). A tender topic suits a ballad, not a rap.

## 3. Lyrics and the Suno prompt → Gate S1

Research first (`research.md`): every sung claim is a claim on screen. Then write the prompt file (title, style, lyrics, sources, what to listen for) and show it to the user before generating, because generating spends credits.

- **Claim first.** The first sung line is the film's contrarian claim (`hook.md` §6): 「你怎么爱一个人，从一岁就开始学了」. Not a question and not a mood.
- **Cold.** Vibe知识 sounds cold and tense: dark trap, cinematic, psychological thriller. Warmth comes only as the turn near the end (a lone piano bridge). 你是哪一型's first version, warm R&B opening on a question, was "太温馨…和 vibe 知识不太和谐" and was remade.
- **Shape for 100–120 s:** [Hook] 4–5 short lines → [Verse 1] → [Pre-Chorus] → [Chorus] (the chant) → [Verse 2] → [Final Chorus] → [Bridge] (the twist) → [Outro] one line and a hard stop. Don't write repeats: Suno repeats the last chorus anyway.
- **Lines:** 8–16 字, one idea each. Numbers are written as they are sung (一九八七, 六百二十). Hedges stay in the words (「可能是一岁的旧习惯」).
- **Readings.** Where Suno would misread a 多音字, spell a homophone so it sings the right sound, and show the right characters on screen: 长安 → 常安 (cháng), 五更 / 三更 → 五庚 / 三庚 (gēng), 角 / 徵 → 绝 / 止 (jué / zhǐ). Keep the character count the same, so the karaoke times still fit (§6).
- **Tags carry direction:** `[Hook: vocals start on beat 1, no instrumental intro, cold detached female vocal, half-spoken, ticking clock]`. Suno follows them loosely. They also come back in the lyric alignment and give the film its section names (`VZ.G.S.chorus`).
- **Style**, one line in English: genre and mood, a steady BPM between 85 and 130 in 4/4, `NO intro, vocals start on the first beat`, the voices, three to five instruments. 你是哪一型 v2: `dark Chinese trap, psychological thriller, cinematic tension, 100 BPM steady 4/4, NO intro, vocals start on the first beat, cold detached half-spoken female vocal hook, aggressive male rap verses, distorted 808 bass, heartbeat kick drum, ticking clock …`.

## 4. Generate, pick a take → Gate S2, get the file

With the Suno MCP (`claude mcp add --transport http -s user suno https://api.suno.com/mcp`, then authorize it in the browser):
- `audio-create` in custom mode, with `title`, `style`, `lyrics` and a soft `duration` target (`duration_strict: false`, so the ending isn't cut off). One call makes two takes and spends credits (10 for the pair on the Free plan in 2026-10; `account-usage` shows the balance). The sliders and `negative_style` need a paid plan. Then call `audio-wait` with the ids until both are complete.
- Listen to both and give the user each link with one line on it. Judge by these: the first line sung within the first second and clear; the chant words easy to catch; the mood cold; no claim garbled. The user picks.
- Getting the file costs a download credit. Call `audio-download` without confirming first, tell the user what it costs, and ask. With no credits left, the user downloads it from suno.com. The file's comment tag carries the clip id (`id=…`), which is all §5 needs. Never work around the limit.
- **Rights.** On Suno's Free plan the user doesn't own the song, so it can't be used commercially (paid promotion, brand deals, shop links). Say so at hand-off.

## 5. Map the song: beats, cut, length, lyric timing

Both of these are free with the clip id. Save each result as returned:
1. `audio-analysis` (about a minute): bpm, key, sections and every beat with its place in the bar → `assets/song/analysis.json`.
2. `audio-lyrics-alignment`: every sung word with its time → `assets/song/alignment.json`. Whisper is useless on sung vocals: it loops and mishears.

Put the song in `assets/song/`, then:

```bash
uv run --with numpy python .claude/skills/vibe-zhishi/scripts/song_map.py videos/<slug> --audio "assets/song/<file>" --clicks
```

It writes `assets/beatmap.json`, `js/beats.js`, `content/lyric_timing.json`, the narration draft `js/narration.song.js`, `assets/bgm.wav`, and `review/beat_clicks.wav`. It also checks the file's onsets against the beat map: Suno's maps have sat within 6 ms. If it prints CHECK, rerun with the `--lag` it gives.

- **The cut.** By default the film starts one beat before the beat on which the first word is sung. The first line is then on screen from frame 0 and sung within the first second. This also skips a long intro: 冬冬鼓 had 16.7 s of it despite "NO intro", and the film cuts in at 16.194 s. When the song's best opening is a drop, use `--cut` one or two bars before it. 意义 starts at 35.311 s, so frame 0 is an 808 hit and the rap drops on bar 2.
- **The length.** Suno runs past the lyrics. End where the story ends: the end card on the first downbeat after the last line you keep, held about two bars, with the tail fading over the last 2.2 s. The script prints a suggested `--len`; rerun with it.
- **By ear.** Play `review/beat_clicks.wav`: a click on every beat, higher on each downbeat. If the high clicks fall on beat 2, pass `--downbeat` with the film beat that is bar 0.
- **A song not from Suno** (the user's own file, a library track): add `--measure`, and the beats are measured in the file. On 五音 (a steady 120 BPM) every measured beat sat within 60 ms of the grid fitted for that film, nine in ten within 26 ms. On 意义, whose tempo drifts from 130 to 127.5 BPM, 93% did. Always listen to the clicks. Some Suno downloads carry a timed lyric stream, which the script reads when there is no alignment; otherwise time the lines by ear.
- **index.html:** set `data-duration` to the film length on `#root` and on the audio tags. Point `<audio id="bgm">` at `assets/bgm.wav`, without the volume automation: the fade is in the file.

## 6. Subtitles: karaoke

`js/narration.song.js` has one group per sung line. Each line comes on as its first word is sung and fills in character by character at the sung times (`sing`). A line followed closely by the next one dissolves into it once its last character has filled. Edit it into `js/narration.js`:
- Mark one keyword per line with `[ ]`: the word the picture shows.
- Restore the right characters where the lyrics spelled a homophone, keeping the count.
- Keep `size: "hook"` on the hook lines (72 px). The first line is up from frame 0.
- Keep 破折号 to three per film. Drawn-out notes (宫——商——) read better as spaces.
- A line the picture already says (the title, a chant stamped into the scene) can go, or stay as a quiet echo.

Then run `python3 .claude/skills/vibe-zhishi/scripts/check_narration.py js/narration.js`. Sung lines must fit on one line (30 characters at the normal size, 22 at the hook's), their karaoke times must match their sung characters, and each line's last character should fill before the line fades.

The fill goes from `VZ.C.fg` (which must match `.narr .ln` in `index.html`) to `VZ.C.sung`; a keyword turns `VZ.C.accent` and glows. Set both per episode with the palette.

## 7. Build, sound, score

- **Timing:** scene times come from `VZ.G` exactly as with the campaign BGM: `bar(n)`, `beat(n)`, `beats(n)`, `snap(t)`, and the sections named after the lyric tags, `VZ.G.S.verse1`, `S.chorus`, `S.chorus2` and so on. Bar 0 is the first downbeat; a pickup before it is `beat(-1)`. `python3 scripts/beat_grid.py grid --beatmap assets/beatmap.json` prints the bar table.
- **Lyric lock:** the picture shows what is sung, as it is sung. The chant's four words slam into the grid on their own beats (你是哪一型); every sung 冬 strikes the drum (冬冬鼓). `content/lyric_timing.json` has each character's time.
- **Sound:** the song carries the beat and the voice, so the SFX stem stays light. Give sounds only to what the picture does (a ping, a slam, a door), with no ambience beds, and leave the song's quiet moments, such as a piano bridge, alone. Tuned notes go in the song's key, from the analysis.
- **Score** the render against its own beats: `uv run --with numpy python scripts/beat_grid.py video renders/<film>.mp4 --beatmap assets/beatmap.json`. Our four song films put 68–82% of their biggest changes on the beat and 30–35% on the bar. The target is ≥ 60% and ≥ 30%.

## 8. Publish

- Upload the full mix everywhere, 抖音, 快手 and 视频号 included, with 原声 on: the song isn't in any platform's music library. Keep the SFX-only render as a spare.
- Credit the song in the copy (「歌：Suno 生成」 and the lyricist), and put the Free-plan note (no commercial use) in the hand-off.
- B站: 分区 知识, or 音乐 → 原创音乐; add 原创说唱 to the tags.
- Covers and copy as usual (`publish.md`). The cover's hook is usually the first sung line.
