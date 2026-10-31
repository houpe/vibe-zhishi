# Publish kit: covers, titles and captions for every platform

Run this once the film is exported (the user exports from Studio into `renders/`, or asks you to render). The user posts the same film to 抖音, 快手, 视频号, 小红书, B站 and sometimes YouTube. Each platform crops covers differently and reads titles differently, so deliver one folder that covers all of them: `videos/<slug>/publish/`.

## Contents
1. Steps
2. Cover sizes by platform
3. Cover design
4. Copy: voice and per-platform blocks
5. Credits and sources
6. Checklist

## 1. Steps

1. **Find and verify the render, and make the SFX-only film.** Take the newest full `renders/*.mp4` (not a `_part` slice or an `_sfx-only` remux) and check that it is newer than the last source edit (`ls -lT js/*.js index.html`). Then remux the picture with the effects stem alone for the platforms that add the BGM themselves (`sound.md` §6): `ffmpeg -i <full>.mp4 -i assets/sfx-mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest <full>_sfx-only.mp4`. Measure both: `ffmpeg -i <file> -af ebur128=peak=true -f null -` (integrated LUFS and true peak).
   - Run `ffprobe` and confirm 1920×1080, 30fps, H.264 plus AAC, and 161.0s.
   - Don't start a duplicate render when a current one exists.
   - Don't run `npx hyperframes render --help`. It can start a real render. Use `npx hyperframes docs rendering` instead.
2. **Clean frames for the cover.** Run `scripts/clean_frame.sh videos/<slug> <t> videos/<slug>/publish/frames/<name>.png`.
   - It builds the real composition and seeks with callbacks on, so proxy-driven motion is correct.
   - It hides narration, footnotes, HUD text, cite lines and caps lines.
   - Frames come out at 2× (3840×2160) so they can be cropped hard.
   - Pick moments with no picture text, or extend the hide list (4th argument).
3. **Covers.** Write `publish/cover.json` and run `python3 scripts/make_covers.py videos/<slug>/publish/cover.json`.
   - It writes `publish/covers/cover_{16x9,4x3,3x4,9x16,1x1,yt}.jpg`.
   - It also keeps the HTML it rendered, so a cover can be tweaked by hand.
   - Look at all six. When narrow panels cut the subject, give the panel a tighter `core` box.
4. **Copy.** Write `publish/发布文案.md` using §4. Then report the file paths and the cover-to-platform table.

## 2. Cover sizes by platform

Platform rules change, and the upload pages crop with their own tools. So deliver ratios, not one exact size, and keep the subject and title in the centre.

| Ratio | Pixels | Used for |
|---|---|---|
| 16:9 | 1920×1080 | 抖音 horizontal cover, B站 16:9, 视频号 horizontal, 西瓜视频 |
| 4:3 | 1440×1080 | B站 4:3 (required on the upload page since late 2023, per creators), 小红书 horizontal, 抖音 when it asks for a 4:3 horizontal cover |
| 3:4 | 1080×1440 | 抖音 profile grid (vertical cover), 小红书 vertical (best for the feed), 视频号 profile, 快手 |
| 9:16 | 1080×1920 | Full-screen vertical covers on 抖音, 快手 and 视频号 |
| 1:1 | 1080×1080 | 小红书 square, WeChat Moments and 公众号 shares |
| 16:9 small | 1280×720 | YouTube thumbnail (under 2MB) |

Title lengths as commonly seen. Always trust the upload page over this list:
- 小红书 title: 20 字 or fewer
- 抖音 title field: about 30 字
- B站 title: 80 字 or fewer

## 3. Cover design

On 抖音 the feed plays the film itself; the cover is what people see on the profile grid, in search and in 合集, three across at about a third of the phone's width. That grid decides whether a visitor taps a second film and whether the profile reads as an account worth following. So **design the 3:4 first**, judge it at grid size, and derive the other sizes from it.

**What the hot covers do.** The tutorial in `教程拆解/` opens on a wall of #Vibe知识大赏 covers with 44.9万–138.3万 likes each. Read side by side with our first three covers:

| | The hot covers | Ours (落款, 十层宇宙, 傅里叶) |
|---|---|---|
| Title | 2–4 字 in a heavy face (粗宋, 黑体, 书法), spanning 75–95% of the width; often a metal gold gradient (诺贝尔奖, 丝) | 楷体 in cream, 60–75% of the width |
| Hook line | a question or a claim that sounds wrong, ≈ 8% of the width per 字, one word in a second colour: 「楼越高越安全？」「运气，能被计算吗？」「你看到的闪电，其实是从地面往上打的」「为什么三观越正的人，反而越难谈恋爱？」 | a statement in small 宋体: 「1455年的AI焦虑」「300个圆，画出一张脸」 |
| Subject | one bright object in the middle with a halo: an eye, a die, a bust, a bolt of lightning, two coins | silhouettes in the dark (落款), a ring and an arm (傅里叶) |
| Contrast | dark grounds, with a few light ones (道 on paper, 坚强还是麻木 on cream and red) that break the grid | all dark |

**The rules.**
- **Title:** the concept word, 2–4 字, heavy (`"font": "song"`, the default; `wei` 魏碑 or `xing` 行楷 for classical topics; `hei` 兰亭特黑 for science), spanning ≥ 75% of the 3:4 width. `"fill": "gold"` for the metal look. Or make the title the question itself, on two lines with one word marked: `"为什么三观越正的人，\n反而[越难谈恋爱]？"`.
- **Hook line:** the reason to tap, ≤ 12 字 a line: a question the viewer answers in their head (「你在[第几层]？」), or a claim that sounds wrong (「一张脸，能被[圆]画出来吗？」). Mark one word with `[ ]`; it takes the highlight colour (warm orange by default). It is usually the film's hook (`hook.md` §3), so the cover and the first frame promise the same thing.
- **Subject:** one thing, the brightest on the cover, with its own light: the money shot (`hook.md` §2.5). If the clean frame is dim, take a later frame of the same subject or a 2× crop of its brightest part.
- **Safe zones:** keep the title and the subject off the bottom ~10% (the like count sits there, bottom left) and out of the top-left corner (置顶 and 热点 badges). The script warns about both.
- **Grid test:** `make_covers.py` writes `covers/_grid.jpg`: the new 3:4 framed in orange among the other episodes' covers at phone size, then the same grid squinted. At grid size the title must read and the subject must be recognisable; in the squint, the cover should be the one your eye goes to.
- **Image:** use the film's own picture, never a new style. Three layouts:
  - **Then and now (two panels).** For an episode built on a comparison, show the two states of the spine image: the 1455 scribe and the 2026 person at the same desk.
    - Wide sizes put the panels side by side. Mirror the second panel so the two subjects face each other.
    - Tall sizes stack them, with the title band in the middle.
  - **Money shot (one panel).** For everything else, use the hook's most spectacular frame or the spine image's final state, with the title over a dark radial scrim. `"title_y"` moves the title block (default 0.40 of the height).
  - **Tall subject (one panel, `"layout": "side"`).** For a tower, a ladder or a figure that the title must not cover.
    - Wide sizes put the subject on the right and the title block on the left.
    - Tall sizes put the title on top and the subject below.
    - Set `"bg"` to the film's ground colour.
    - 《道·十层宇宙》 uses this with the ten-world tower at 11.5s.
- **Labels:** small mono labels on the panels (years, places) when they carry meaning.
- **Series look:** keep the font, the fill and the seal the same from one episode to the next, so the profile grid reads as one series; vary the subject and its colour.
- **Never:** no account name burned in (the platform shows it), no reference image, no 「保存慢慢看」, no claim on the cover that RESEARCH.md does not support.

`cover.json` example (《落款》):

```json
{
  "out": "covers", "title": "落款", "subtitle": "1455年的[AI焦虑]", "seal": "款", "accent": "#D9472F",
  "font": "song", "fill": "gold", "caps": "Colophon · Mainz · 1456", "src_size": [3840, 2160],
  "panels": [
    { "img": "frames/1455.png", "box": [460, 660, 2200, 2000], "core": [440, 780, 1560, 2000], "label": "1455" },
    { "img": "frames/2026.png", "box": [460, 620, 2200, 2000], "core": [440, 760, 1560, 2000], "label": "2026", "mirror": true }
  ]
}
```

- `box` is the area that must stay visible, in the frame's pixels (2× frames are 3840×2160).
- `core` is a tighter box used when a panel is narrower than 4:5.
- The script prints, per size, the title's size per 字 and the share of the width it spans, the hook line's size and where the title block sits, and warns on the 3:4 when the title spans under 62%, the hook is under 6.5% of the width per 字, or the block enters a badge zone. All the keys are in the script's header.

## 4. Copy: voice and per-platform blocks

**The house caption voice.** The user supplied this caption for 《道·十层宇宙》 as the model. Match it:

```
「Vibe知识大赏」道的十层宇宙，也是一场向内走的旅程。
欲望没有尽头，心就难有归处；
放下一个执念，眼前便多一重天地；
在纷乱中守住清明，在平凡里找回安宁。
"归根曰静，是谓复命。"
所谓修行，是身在人间烟火，心中仍有一片宁静。
```

The shape of that caption:
1. 「Vibe知识大赏」 plus a one-line definition of the title.
2. Three or four parallel lines that retell the film's turn, with a 分号 between pairs.
3. One quoted primary-source line.
4. The 金句.
5. Optionally a question to invite comments.

Use calm, adult and poetic wording, with no hype and no emoji. Facts in the caption follow RESEARCH.md just like the film: same dates, no new claims.

**Per platform:**

| Platform | Title | Body | Tags |
|---|---|---|---|
| 抖音 | 「Vibe知识大赏｜片名：钩子」: the title must **start with the bare words Vibe知识大赏** (no 「」 before them), then the hook's claim or question, as the hot ones do (「我爱你」说到第1000遍，信息量几乎为零) | The house caption plus a question | #vibe知识大赏 @抖音科技, then #vibe热点新知计划 when the film explains the knowledge behind a current 热点 (AI, a Nobel prize, a news event), then 3–4 topical; pick a matching 热点 if the upload page offers 关联热点 |
| 快手 | Same as 抖音, without the Vibe知识大赏 prefix | Same as 抖音, without @抖音科技 and #vibe热点新知计划 (抖音-only campaign) | #Vibe知识大赏 #知识科普 plus 2 |
| 视频号 | First line of the description is the title | 4–5 short lines | 3–4 #话题 |
| 小红书 | Under 20 字, curiosity-led (「…，结局没想到」) | Longer: walk the story beat by beat, end with a question | 5–6 #话题 |
| B站 | 「片名｜钩子：问题？【Vibe知识大赏】」 | Two-line summary, a sources list, a 注 line for known objections, and the credits | 6–8 tags; 分区 知识 → 人文历史 / 科学科普 |
| YouTube | English title ｜ Chinese title | Two English lines, one Chinese line, sources | 5–7 tags |

**The 抖音 campaign rules** (from the #vibe知识大赏 活动 page, 2026-10; submissions until 2026-11-30; check the page again after that): title starts with 「Vibe知识大赏」, the post carries #vibe知识大赏 and @抖音科技, and 热点科普 films add #vibe热点新知计划 for extra traffic support. Tell the user to pick @抖音科技 and both topics from the upload page's pickers; pasted text does not become a link.

**After the post:** answer the film's comment prompt yourself in the first comment (「我先来：7」), so the thread is not empty.

**Re-posting a reworked episode.** 抖音 cannot swap the file of a published post. Set the old post to private before posting the new cut, so two near-identical films do not split the same audience. The new cut counts as a new campaign entry before the deadline.

**Reminder for 抖音, 快手 and 视频号:** upload the `_sfx-only` film, keep 原声 **on** (it carries only the effects), and add the campaign BGM from the platform's music library from 0s. B站, 小红书 and YouTube get the full mix. **A song made for the episode** (`song.md` §8) isn't in any library: every platform gets the full mix, 原声 on, and a Suno Free-plan song is not for commercial use. Credit the CC BY sounds from `assets/sfx/CREDITS.md` in the B站 and 小红书 copy.

## 5. Credits and sources

- **Borrowed topics.** When the topic came from someone else's post or article, credit it in the B站 and 小红书 copy: 「选题灵感：〈作者〉《标题》；片中史料另行查证，是独立创作」. Never reuse their wording or fiction.
- **Sources.** Put the sources list in the B站 description and a pinned comment. B站 and 知乎-style audiences check sources.
- **Known objections.** Pre-empt the comments everyone will write in a short 注 line, e.g. 「活字印刷，毕昇约早四百年；本片讲的是欧洲」.

## 6. Checklist

- [ ] The newest render, verified with ffprobe
- [ ] Six covers looked at, with the subject and title uncut in each; no WARN left on the 3:4
- [ ] `covers/_grid.jpg` read: at grid size the title reads and the subject is recognisable; in the squint the new cover pulls the eye
- [ ] `发布文案.md` with title, body and tags for every platform, plus the cover-to-platform table
- [ ] Both films (full mix, SFX-only) measured; the BGM reminder for 抖音, 快手 and 视频号 names the SFX-only file (on a song: the full mix everywhere)
- [ ] Credits for a borrowed topic, sources list and pinned comment
