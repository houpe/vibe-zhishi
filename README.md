# Vibe 知识视频 Skill（vibe-zhishi）

把一个选题做成一条能直接发抖音的「Vibe知识大赏」风格知识短片：没有旁白，屏幕上的字就是解说；画面全部用代码绘制，每一次画面变化都卡在 BGM 的拍子上。

An agent skill for Claude Code that turns a topic into a finished, code-drawn Douyin knowledge film in the "Vibe知识大赏" format: topic research, fact-checking, a beat-synced script (or a Suno song written for the topic, with karaoke subtitles), a HyperFrames build, a sound-effects stem, frame and motion audits, and covers plus copy for every platform.

从选题、查证、文案、三套视觉方向、17 秒开头试片，到 HyperFrames 全片、音效层、逐帧审片，再到六个平台的封面和文案，每一步都有可执行的规则、脚本和验收标准。作者用它做过《道·十层宇宙》《傅里叶变换》《落款》等多期成片。

## 成片

![九期成片的封面：道·十层宇宙、落款、傅里叶变换、联想、叹气、意义、五音、冬冬鼓、你是哪一型](docs/showcase.jpg)

按时间顺序：《道·十层宇宙》《落款》《傅里叶变换》《联想》《叹气》《意义》《五音》《冬冬鼓》《你是哪一型》。封面是从成片里取干净帧，再加上标题和钩子句排出来的（`references/publish.md`）。前五期配活动 BGM；后四期是歌曲模式：《意义》用作者自己的歌，另外三首用 Suno 为选题现写，歌词就是字幕。

## 先试一句

装好后，在 Claude Code 里说：

```text
用 vibe-zhishi 做一期 Vibe知识大赏：为什么"每况愈下"原本的意思正好相反。先给我选题卡。
```

它会先给出选题卡：开头三秒的画面和字、贯穿全片的主意象、反转、出处核实情况和评分。你选定之后，它再查证、写文案，并出三张不同视觉方向的开场静帧。

## 流程和关口

| 阶段 | 产出 | 等你做的决定 |
| --- | --- | --- |
| A 选题 | 候选表，前三名的选题卡（热度证据、反转、出处） | 选一个 |
| 查证、文案 | `content/RESEARCH.md`（每条说法标「已核实 / 流行说法 / AI 推测 / 待核实」），落在拍点上的 `js/narration.js` | — |
| B 视觉方向 | 三张开场静帧：三种配色、三种画法 | 选方向，或改文案 |
| C 开头试片 | 前 17 秒成片；和参考爆款并排的开头条带；四个问题的自查 | 通过或返工 |
| D 全片 | HyperFrames 工程，`check` 零错误，Studio 预览链接 | 提修改意见 |
| 三道打磨 | 光感、动态、音效层 | 戴耳机听一遍 |
| 审片、导出 | 逐帧审计、运动审计、卡点得分、10 分制自评；完整混音版和只有音效的版本各一个 MP4 | — |
| 发布包 | 16:9、4:3、3:4、9:16、1:1、YouTube 六种封面；抖音、快手、视频号、小红书、B站、YouTube 的标题和文案 | 上传 |

说"按你的想法来"可以跳过 B，但仍会停在 C，先给你看开头。

**歌曲模式**（`references/song.md`）：查证之后先写歌词和 Suno 提示词，你确认后才花额度生成；两版里你挑一版。`scripts/song_map.py` 再从 Suno 免费的节拍分析和歌词对齐里算出节拍表、切入点和每个字被唱到的时间，字幕随唱随亮。后面的关口不变。

## 规则从哪来

规则都来自实测和返工，不是凭感觉写的：

- **开头**：DOU+ 给作者早期两期打了 C 级，大多数观众在前 2–5 秒就划走了。所以现在第一句就抛出反常识的观点，0.5 秒内能读完，8.6 秒内点题（`references/hook.md`）。
- **卡点**：实测 6 条对标爆款，40 个最大的画面变化里平均 17% 落在重拍上（随机是 7%），作者最初四期只有 0–8%。现在所有时间都从 BGM 网格里取，成片后由脚本打分（`references/beat.md`）。
- **审片**：逐帧审计把一期片的空帧从 9 降到 0、内容稀薄的帧从 52 降到 6；运动审计找出了静帧里看不出的"一帧跳变"（`references/review.md`）。

## 常见用法

| 目标 | 怎么说 |
| --- | --- |
| 找选题 | `给我 10 个 Vibe知识大赏 选题，先查这一周的高赞视频` |
| 带着素材来 | `这张图能做一期吗？`（附上图片或帖子文案） |
| 救开头 | `这期流量不行，前三秒怎么改？` |
| 查卡点 | `给这条成片的卡点打个分` |
| 先出歌再做视频 | `给"八百里加急"写一首 Suno 说唱，再做成视频` |
| 只做发布包 | `片子导出了，做封面和各平台文案` |

## 安装

### Claude Code

推荐装在工作区里：references 里的命令都按这个目录结构写，每一期放在 `videos/<slug>/`。

```bash
git clone https://github.com/gnipbao/vibe-zhishi.git .claude/skills/vibe-zhishi
```

在工作区根目录运行。也可以装到 `~/.claude/skills/vibe-zhishi`，给所有项目用，这时把命令里的 `.claude/skills/vibe-zhishi/` 换成 `~/.claude/skills/vibe-zhishi/`。新开一个会话后生效。

建议同时装上 HyperFrames 官方 skills（`npx hyperframes skills update`），本 Skill 的框架规则交给它们。

### Codex

```bash
python3 "${CODEX_HOME:-$HOME/.codex}/skills/.system/skill-installer/scripts/install-skill-from-github.py" \
  --repo gnipbao/vibe-zhishi \
  --ref main \
  --path . \
  --name vibe-zhishi
```

这个 Skill 是在 Claude Code 里打磨出来的。Codex 能安装和读取它，但还没有在 Codex 里完整做过一期。

## 依赖

| 需要 | 用途 |
| --- | --- |
| Node.js（作者用 22） | HyperFrames CLI（`npx hyperframes@0.8.x`）、FrameVelo |
| Python 3.10+，[uv](https://docs.astral.sh/uv/) | 各个脚本；用到 numpy、scipy 的脚本通过 `uv run --with numpy …` 运行 |
| ffmpeg / ffprobe | 音频分析、开头条带、混音、验片 |
| Google Chrome | 静帧、干净帧、封面；不在 macOS 默认路径时用 `CHROME=/path/to/chrome` 指定 |
| macOS 自带中文字体 | 宋体、楷体、魏碑、行楷、兰亭黑；其他系统要换成本机已有的字体 |
| 可选：[FrameVelo](https://github.com/gnipbao/framevelo) | 设置 `FRAMEVELO_DIR` 后，`scripts/render.sh` 比 `hyperframes render` 快 1.6–4 倍；不装就用 `npx hyperframes render` |
| 可选：已登录抖音的 Chrome（Claude in Chrome） | 选题时查一周内的高赞视频；只读页面，不点赞、不评论 |
| 可选：Suno MCP（`claude mcp add --transport http -s user suno https://api.suno.com/mcp`） | 歌曲模式：生成歌，取节拍分析和歌词对齐（这两项不花额度）。不是 Suno 的歌用 `song_map.py --measure` 从音频里测节拍 |

## 关于 BGM

仓库里带 Vibe知识大赏 活动通用 BGM《We Never (Remix)》（若如初见，Hi Noise / 秋成，观众叫它「开智小曲」）的**纯净版**：`assets/bgm-clean.wav`（160.05 s，112.82 BPM，无人声），实测拍点在 `assets/beats-clean.json`（302 拍 / 76 个重拍）。它的网格是一拍 1.0628 秒、从 0.092 秒起，写在 `assets/starter/js/lib.js` 的 `VZ.G` 和 `scripts/beat_grid.py` 里。

- 预览和导出时：`cp .claude/skills/vibe-zhishi/assets/bgm-clean.wav videos/<slug>/assets/bgm.wav`，再 `python3 -c "import json;d=json.load(open('.claude/skills/vibe-zhishi/assets/beats-clean.json'));print(d['bpm'],d['downbeats'][:20])"` 把重拍表打出来，所有切换时间从表里取。片长超过 160 s 时把音轨循环，第二遍的重拍 = 第一遍 + 160.052 s。
- 在抖音、快手、视频号发布时，上传只带音效的版本，打开原声，再从平台音乐库选这首歌，从 0 秒开始（`references/sound.md` §6）。
- 换别的歌：用 `scripts/song_map.py` 测出这首歌的节拍，写进 `js/beats.js`，起步工程的 `VZ.G` 就改按它计时，代码里的 `bar(n)`、`beat(n)` 不用动。拍子不稳的歌也能测。
- 歌曲模式不用活动 BGM：歌是为这一期写的，所有平台都上传完整版，不用去音乐库挑歌。Suno 免费版生成的歌不归你所有，不能商用。

## 文件结构

```text
vibe-zhishi/
├── SKILL.md                  # 流程、关口和硬规则，Agent 先读这个
├── agents/openai.yaml        # Codex 的显示名称和默认提示
├── references/
│   ├── topic-selection.md    # 选题来源、四道关、选题卡、评分
│   ├── research.md           # 说法分级、一手出处核对、RESEARCH.md 模板
│   ├── script.md             # 文案节拍表、行长与语速、金句和评论引导
│   ├── hook.md               # 前 17 秒：实测对比、画面六规则、八种钩子句式
│   ├── beat.md               # 卡点：BGM 网格，什么落在哪一拍
│   ├── format-dna.md         # 10 条参考爆款的实测数据和 BGM 能量图
│   ├── visual.md             # 惊艳又直观的七条原则、三个视觉方向
│   ├── look.md               # 光感：光晕、房间、材质、人物
│   ├── motion.md             # 动态：机制要当场变化，转场要有原因
│   ├── sound.md              # 音效层：取材、提示表、电平、两版交付
│   ├── build.md              # HyperFrames 工程结构、起步 API、QA 循环
│   ├── review.md             # 10 分制自评，审计的目标值
│   ├── publish.md            # 封面尺寸与设计、各平台标题和文案
│   └── song.md               # 歌曲模式：歌词和 Suno 提示词、选版本、节拍和切入点、卡拉 OK 字幕、发布
├── scripts/
│   ├── beat_grid.py          # BGM 网格；把文案吸到拍点上；给成片的卡点打分（--beatmap 按歌的实测节拍）
│   ├── song_map.py           # 歌曲模式：节拍表、切入点、每个字的时间、字幕草稿、切好的歌
│   ├── check_narration.py    # 每行字数、阅读速度、重叠、破折号数量；唱的字幕查能否放下、卡拉 OK 时间
│   ├── bgm_map.py, bgm_key.py  # 任意音乐的能量段落、调性和拍速
│   ├── fetch_classic.py      # 从维基文库取古籍原文，逐字核对引文
│   ├── hook_strip.sh         # 开头 8.6 秒的六帧条带，可以和参考爆款并排
│   ├── frame_audit.py        # 逐帧审计：空帧、暗帧、开头弱、画面冻结、强调色过量
│   ├── motion_audit.py       # 逐帧运动审计：一帧跳变、重复帧、速度突变、闪烁
│   ├── clean_frame.sh        # 去掉字幕和标注的 2 倍干净帧，用来做封面
│   ├── make_covers.py        # 一份 cover.json 出六种比例的封面和主页网格预览
│   ├── sfxlib.py, sfx_mix.py # 程序化拟音和 BGM 调内的乐器音；按提示表混成一条音效轨
│   ├── render.sh, still.sh   # 用 FrameVelo 渲染；用无头 Chrome 截静帧
│   └── validate.py           # 本仓库的静态检查
├── assets/starter/           # 新一期的起步工程：index.html、js/（beats.js 空着就用活动 BGM 的网格）、字体
└── docs/showcase.jpg         # README 里的九期封面
```

## 数据和证据范围

- 规则里的数字（开头时长、卡点比例、封面占比、响度）来自作者 2026 年 10 月对 10 条参考爆款和自己各期成片的测量。样本小，当方向用，不当定律。
- 参考视频、OCR 数据、教程截图和作者的工程文件都不在仓库里。文中出现的 `videos/…`、`参考/`、`analysis/`、`教程拆解/`、`topics/` 是作者自己的素材，当作案例读。
- 抖音热度数据和活动规则会过期（#vibe知识大赏 投稿截止到 2026-11-30），用之前重新查。
- 完整流程只在 macOS（M3 Pro）上跑过，其他系统没测过。

## 校验

在仓库根目录运行（Python 3.10+；装了 Node 会顺带检查 JS 语法）：

```bash
python3 scripts/validate.py
```

它检查 Skill 元数据、SKILL.md 里引用的文件是否存在、Python 和 Shell 脚本的语法、起步工程的 JS 语法，以及仓库里有没有写死的个人路径。GitHub Actions 每次推送都跑同一条命令。它不渲染视频，也不联网。

## 许可证

- 本仓库原创的指令、脚本和起步工程按 [MIT License](LICENSE) 开源。
- `assets/starter/assets/fonts/` 里的 IBM Plex Mono 按 SIL Open Font License 1.1 授权，见同目录的 `OFL.txt`。
- `docs/showcase.jpg` 是作者九期视频的封面，只用来展示，不在 MIT 授权范围内。
- BGM 和文中提到的视频归各自的权利人所有，仓库里都没有。references 里引用的别人的钩子句只是为了拆解结构；Skill 自己的规则就是"不要照搬原句"。
