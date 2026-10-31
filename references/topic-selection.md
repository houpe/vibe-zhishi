# Topic selection

A topic decides two things before any code exists: whether viewers stop scrolling, and whether the visuals can be stunning at all. A topic without a strong spine image always degrades into text on a dark background, however hard the build tries. This file is therefore strict about the spine image and the twist.

## Contents
1. Where topics come from (start with what is proven hot)
2. The four gates
3. Scoring
4. Topics are not tied to accounts
5. The topic card and how to present candidates
6. When the user brings a topic
7. Worked examples

## 1. Where topics come from

Start every batch by researching what is already proven hot.

**Douyin first, through the user's logged-in Chrome** (Claude in Chrome; Douyin's web search needs a login, and the built-in browser has none). This is how the 2026-10-25 batch was sourced:
- Open `https://www.douyin.com/search/vibe知识大赏?type=video&publish_time=1&sort_type=1`: `publish_time=1` is 一天内, `7` is 一周内; `sort_type=1` is 最多点赞.
- Scroll to load the result cards, then read each card's likes, title, author and age from its text.
- The cards carry no follower count. Open each video page and read 「粉丝 N 获赞 M」 next to the author. Under 3万 followers counts as 低粉.
- Search "vibe知识" too; the exact tag misses some.

Then the press and the platforms that are searchable from the web:
- **Coverage of the track:** 界面新闻, CITNews, Sohu and DoNews write-ups of #Vibe知识大赏. They name titles and creators with view and like counts.
- **The creators' public pages:** Bilibili lists view counts, e.g. 比特新语. Note which titles crossed 1M.
- **Viral 图文 / infographics:** the diagrams everyone has reposted (认知的四个阶段, 马斯洛金字塔, 能量层级图, 宇宙层级图), plus the user's saved images.

Record the evidence (title, creator, number, date) for each heat signal and cite it on the topic card. Heat proves demand. The angle must still be our own.

Known heat as of 2026-10-22 (re-check; it ages fast):
- 比特新语 (Bilibili):
  - 《银牌的眼泪》 361万 (Olympic counterfactual thinking)
  - 《光遗传学》 306万
  - 《剃刀》, 《冰立方中微子》, 《刷分的捷径》 >100万
  - 《37法则》 97万, 《看懂了熵增》 90万
- 电子智人 (Douyin): 《信息论》 137万赞
- Topic types that win:
  - counterintuitive psychology experiments
  - information theory, probability and math paradoxes
  - Nobel-season science
  - hard-science big ideas
  - AI frontier topics
- **News heat** (from the tutorial in `教程拆解/`): a topic that is in the news this week *and* hard to understand without pictures (its examples: 特斯拉飞车, the newly announced Nobel prizes) is the best fit for the genre; three covers on the tutorial's wall of hits carry Douyin's 热点 badge. Aim one episode in three at such a topic, made within days, and publish it with the matching 热点 (`publish.md` §4). Ask AI for a list of the week's candidates, then pick by the four gates.
- **Low-follower hits, week of 2026-10-19 → 25** (Douyin, measured on 2026-10-25):
  - A habit you were scolded for, overturned by a big study: 「抖腿，是坏习惯？」 hit on two different accounts — 52万 (8,093 followers) and 21万 (1.1万).
  - An everyday communication pain plus a psychology idea: 《话术博弈》 46万 (2.7万); 「对方只回一个"好"」 6.6万; an 异地恋 film from a 212-follower account at 1.3万 in 16 h.
  - "Where did the effort with no reward go?" through a maths idea: 渗流相变 40万 (2.1万); 《人生函数》 11万 (705 followers).
  - Series with a game: 七宗罪 / 七美德, "你被分配到「懒惰」" (7,334 and 6,721 followers).
  - Nearly all of them open on one concrete daily scene, not an abstract question. Most run 1:30–3:30.
- **Low-follower hits, week of 2026-10-20 → 27** (measured 2026-10-27):
  - "How did the ancients organise a crowd": 「古代几万人打仗，靠什么知道该进还是该退？」 71万 (1.7万 followers, 3 days); 唐朝烽火 76万 and 宫商角徵羽 38万 still charting.
  - Mothers: 「全世界的妈妈为什么念起来都一样」 45.6万 (7,954); fetal cells staying in the mother 34.4万 in under a day (5,808), with the caption ending 「发给妈妈看看吧」.
  - Fourier is proven: 「300 个圆写了一句我爱你」 13.9万 in a day from a 1,761-follower account.
  - The 一天内 URL filter can drop after the page loads; check that the cards' ages are under 24 h before trusting a "today" list.
- Overused (avoid unless the angle is new): 囚徒困境, 熵增, 墨菲定律, and Nobel 2026 topics, which 比特新语 already covered. Dark-background glowing-line visuals are also overused, which is one more reason for concrete illustrated worlds.

- **灵感池 (inspiration pool).** These are the images, screenshots and post captions the user saves under `选题/`.
  - Mine them for the question; don't adopt the picture or its claims.
  - Their captions are often wrong. The 道 post claimed "人类史上最早的宇宙生成论" and "道是纯能量".
- **对标拆解 (deconstructing benchmarks).** Use strong videos in the track: 叁号暗房, 比特新语, and top posts under #Vibe知识大赏.
  - Record each one's hook type, spine image, twist, 锚词 and pacing.
  - Look for adjacent topics the same structure would carry. Never clone a topic.
- **题材批量 (batch by winning category).** When the user asks for "选题" with no seed, generate across the categories that are proven to win (§1): psychology experiments, probability and math paradoxes, the cosmos, AI, famous viral diagrams. Then take a fresh angle on each.
- **系列 (series).** A successful episode can seed a series with a recognizable format. For example, the 每下愈况 beat suggests a 成语原意 series. Series build follower habits.

## 2. The four gates

A candidate must pass all four. If one fails and can't be fixed by changing the angle, drop it.

| Gate | Question | Passes | Fails |
|---|---|---|---|
| **生活瞬间** (life moment) | Is there a moment the viewer has lived, or a question they answer in their head instantly? | 「凌晨一点，你还没睡。对面楼里还亮着 37 扇窗。」 / 「如果世界是一座十层的塔，你觉得自己在第几层？」 | A definition: 「熵是热力学中……」 |
| **主意象** (spine image) | Is there one image that can carry the whole film and keep transforming? | windows → lamps → stars; the ten-world tower → forming → ranked → water → reflection | A list of tips; a comparison table. These have no single image and turn into 大字轮播. |
| **反转** (twist) | Is there a sourced "原来如此" that flips how the viewer sees it? | 每况愈下原本是「每下愈况」，意思正相反; Pascal: man is a reed, but a thinking one | It is only explained clearly; nothing turns over |
| **一手出处** (primary source) | Can the load-bearing claims be checked in a primary or authoritative source? | 《道德经》王弼本; Jaspers 1949; a paper with a DOI | "科学家发现……" with no paper; a quote only found on quote sites |

Why each gate matters:
- The hook decides the 3-second retention.
- The spine image is what makes the visuals stunning and coherent.
- The twist is what people remember and share.
- The source is what keeps the account trusted, and Douyin comment sections do fact-check.

## 3. Scoring

Score only candidates that pass all four gates. Use 1–5 per dimension.

| Dimension | Ask |
|---|---|
| 共鸣 | How many viewers have lived the hook moment? |
| 好奇缺口 | Does the first line open a question the viewer needs answered? |
| 画面奇观 | How spectacular can the spine image become in code: a world to dive through, a transformation, a reflection? |
| 反转强度 | Meaning reversal (5) > surprising fact (3–4) > nice detail (1–2) |
| 热度 | Is there evidence of demand: a Vibe hit in the same category, or a viral 图文 on this exact subject? |
| 系列性 | Could it seed a series? |

Rank by total. Break ties with 画面奇观, then 反转强度, because those two carried both finished episodes.

For a song (`song.md` §2), add a seventh score, rap 适配: a list that splits into verses, a word to chant, numbers that land on beats, a first-person voice.

## 4. Topics are not tied to accounts

When the user runs more than one account, the names are labels, not editorial lanes. Don't group, tag or score topics by account, and don't invent a lane for any of them. If the user later says which account a video is for, that is a publishing choice, not a topic constraint.

## 5. The topic card and how to present candidates

Before showing a candidate, check its core claim and twist with at least one quick source lookup, so the card can say what's verified. Full research comes after the user picks.

Use this card for every recommended candidate (output in Chinese):

```
### 〔锚词〕标题
- 灵感／热度：……（哪条爆款或哪张刷屏图，数据和日期）
- 一句话问题：……？
- 开头 3 秒：画面——……；字——「……」
- 主意象：……；怎么贯穿和变形：A → B → C → D
- 反转：原来……（出处：……）
- 知识主干：……（出处：……）
- 出处状态：已核实 N 条 / 待核实 N 条（逐条列出待核实的）
- 不能说的话：……
- 结尾：金句草稿「……」 或 提问「……」
- 评分：共鸣 4 · 好奇 5 · 奇观 5 · 反转 4 · 热度 5 · 系列 3 ＝ 26
```

Present in this order:
1. A compact table of all candidates: 锚词 | 灵感／热度 | 一句话问题 | 反转 | 总分.
2. Full cards for the top 3, each with one sentence on why it ranks there.
3. One question: which one to make, or what to change.

Default batch size is 10. If the user asks for a specific number, use it.

## 6. When the user brings a topic

They may bring an infographic, a post caption, or just a phrase like "做道的十层宇宙". Run it through the card anyway:
- **Find the spine image.** It is usually there; the 道 image was literally a tower.
- **Find the twist.** It may mean turning the source's framing around. The 道 post said "climb up the layers"; the episode answered with Laozi's 高以下为基 and Zhuangzi's 道在屎溺 / 每下愈况 — look down.
- **List what in the source is wrong or unverifiable.** Those claims go under 不能说的话.
- **Keep the user's title** when it works. They named it 「道的十层宇宙」, and the film kept 「道 · 十层宇宙」.

## 7. Worked examples (the standard to match)

**《世界的本质》**
- 锚词: 灯（思想）
- 问题: 这个世界，到底是怎么回事？
- 开头: 凌晨一点，对面楼亮着 37 扇窗，计数器跳到 37
- 主意象: 窗 → 窗里的灯 → 灯升上夜空成星
- 反转: 帕斯卡《思想录》第 347 段——人只是一根芦苇，但是会思想的芦苇
- 结尾: 「看清世界的本质，不是为了认命，是为了知道，灯该往哪里照。」

**《道·十层宇宙》**
- 锚词: 第几层
- 问题: 如果世界是一座十层的塔，你在第几层？
- 开头: 三清的光环 → 镜头俯冲穿过十层世界 → 落进地狱火海 → 拉远，"你"在第七层
- 主意象: 十层浮岛塔 → 从上到下凝成 → 排座次 → 一滴水落到塔底 → 倒影里金线贯通十层
- 反转: 老子「高以下为基」; 庄子「道在屎溺」「每下愈况」, which is 每况愈下 before its meaning flipped
- 不能说的话: 原帖的「人类史上最早的宇宙生成论」「道是纯能量／振动频率」; the ten-layer stack is illustrative (the bottom three come from Buddhism's 六道), so it gets a footnote on screen
- 结尾: 「往上爬的人，看见的是塔；往下看的人，看见的是道。」 + 「致每一个，爬累了的人。」
