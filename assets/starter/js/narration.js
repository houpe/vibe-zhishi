/* On-screen narration. [..] marks the accent keyword; q: true dims a second voice; in: 0.35 makes a line hit its beat.
   Text that belongs to the picture (big quotes, the concept word, the title, the end card) lives in the scenes.
   Every t sits on the BGM grid (references/beat.md); check with:
     python3 .claude/skills/vibe-zhishi/scripts/check_narration.py js/narration.js
     python3 .claude/skills/vibe-zhishi/scripts/beat_grid.py narration js/narration.js */
window.NARRATION = [
  // 01 hook (references/hook.md) — replace with the episode's lines.
  // bar 0 (0.09): line 1 readable by 0.5 s; bar 1 (4.34): the turn; bar 2 (8.59): the concept word, big, in the scene;
  // bar 3 (12.85): the promise; bar 4 (17.10): the title blooms on the lift, in the scene.
  { t: 0.09, out: 4.14, in: 0.35, lines: [{ text: "凌晨一点，你还没睡。" }, { at: 2.22, text: "对面楼里，还亮着 [37] 扇窗。" }] },
  { t: 4.34, out: 8.39, lines: [{ text: "你忽然很想问：" }, { at: 6.47, text: "这一切，到底是[怎么回事]？" }] },
  // 8.59: the concept word in the scene (e.g. 「世界的本质」), with its own hit
  { t: 9.66, out: 12.65, lines: [{ text: "这个问题，人类问了[两千六百年]。" }] },
  { t: 12.85, out: 16.6, lines: [{ text: "今天，我们从一扇窗说起。" }] },
];
