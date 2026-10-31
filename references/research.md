# Research and fact-checking

Knowledge videos rarely fail because the picture is ugly. They fail because a vague saying was dressed up as a fact. The genre's credibility, and the comment sections, punish that. Research happens before the script is final, and every on-screen claim traces back to `content/RESEARCH.md`.

## Label every claim

| Label | Meaning | On screen? |
|---|---|---|
| **已核实** (verified) | Seen word for word in a primary or authoritative source: the classic text itself, the paper, an official dataset or dictionary | Yes, with a cite line when it's a quote |
| **流行说法** (popular claim) | Widely repeated, not supported by a primary source | Only framed as what people say, never as fact |
| **AI 推测** (inference) | Your own interpretation or synthesis | Only as clearly framed interpretation, or not at all |
| **待核实** (unverified) | Not yet checked or couldn't be opened | No. Verify it or cut it |

Also keep a **不能说的话** list: claims from the source material or common lore that are false or unsupported. Write down why each one is out.

## How to verify

- **Quotes must match word for word.** Fetch the primary text and compare.
- **Chinese classics.** ctext.org blocks automated access, so use Wikisource raw text. `scripts/fetch_classic.py` wraps the API:
  - `python3 scripts/fetch_classic.py "莊子/知北遊" --find "每下愈況"` prints the passage around the match.
  - `python3 scripts/fetch_classic.py --search "清輕者上為天 列子"` finds which page contains a line (add the book name to the query). 列子's chapter is at "列子/天瑞篇".
  - For 道德经, the 王弼本 page is "道德經 (王弼本)". Wang Bi's notes come inline as `{{*|...}}` and are useful for glosses; for example, 「人惡卑也」 confirms that 处众人之所恶 means low places.
- **Western texts.** Use the original-language edition plus a standard translation, and note the fragment or section numbering (Pascal *Pensées* fr. 347 Brunschvicg; Heraclitus DK B123).
- **Science.** Use the paper itself (DOI, journal, year) or an official body's page. Use popular articles only to find the paper.
- **Idiom meanings.** Use 汉典 (zdic.net) or 国语辞典 for the original and current meanings, plus the classical source passage.
- **Dates that conflict.** Soften the wording instead of picking one: 「三百多年前」 rather than a contested year, 「两千多年前」, 「约前 427—前 347」, 「传为前 6 世纪」.
- If a source can't be opened, say so. Never cite a link you haven't read.

## Honesty devices on screen

- **Cite lines** under classical quotes, in the 楷体 cite style: 「——《道德经》第三十九章」.
- **Footnotes** for illustrative constructs, in the note style with ＊: 「＊十层为示意：上六层取自道教神谱，下三层借自佛教『六道』」.
- **Softened framing** for syntheses: 「后来，人们给天上地下，排了座次」 rather than 「道家规定宇宙有十层」.
- **Translations and paraphrases** of dialogue are allowed when the original is on screen or in the cite. Record the mapping in RESEARCH.md, e.g. 「期而後可」 → 「说个具体的」.

## RESEARCH.md template

```markdown
# 《片名》出处

（日期）从原始文本逐字核对。

## 〈话题块〉
- 原文："……"（出处：书名·篇名，版本；URL）
- 片中用法：第 NN 幕「……」
- 标注：已核实
- 备注：……

## 十层座次（示意）／〈任何拼合、示意的结构〉
- 说明哪些部分有出处、哪些是拼合；片中怎么注明

## 不能说的话
- 「……」——为什么不对（反例或出处）
```

## Known traps from past episodes

- 「人类史上最早的宇宙生成论」 (said of 道德经) is false. The Enuma Elish and Hesiod's *Theogony* are older. Avoid superlatives like 最早, 第一, 唯一 unless sourced.
- 「道是纯能量 / 振动频率 / 每层频率降低」 is a modern New-Age reading. Use the ancients' own terms instead, such as 列子's 清轻者上为天，浊重者下为地.
- 「十层宇宙」 is not a canonical structure. It blends a Daoist pantheon with Buddhism's 六道, so say so on screen.
- 「几于道」 means "close to the Dao". Wang Bi's note 「道無水有，故曰幾也」 supports 「它几乎就是道」, not 「水就是道」.
- Pascal's *Pensées* first edition is dated 1669 or 1670 depending on source. Write 「三百多年前」.
