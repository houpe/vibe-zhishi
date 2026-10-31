#!/usr/bin/env python3
"""Lint a narration.js against the format's reading rules.

Usage: python3 check_narration.py path/to/js/narration.js [--max-line 16] [--hard-line 18]

Checks each narration group ({ t, out, lines: [{ text, at }] }):
  ERROR  a line longer than the hard cap, a group that starts before the previous one ends,
         a line that enters after its group's out, out <= t
  WARN   a line over the target length, a later line on screen < 1.4s,
         a group read faster than 5.5 字/秒, more than 3 破折号 in the film
Prints totals (groups, lines, characters, average 字/秒) and exits 1 if there are errors.
"""
import argparse
import re
import sys

GROUP = re.compile(r"\{\s*t:\s*([\d.]+)\s*,\s*out:\s*([\d.]+)(.*?)lines:\s*\[(.*?)\]\s*\}", re.S)
LINE = re.compile(r"\{\s*(?:at:\s*([\d.]+)\s*,\s*)?text:\s*\"((?:[^\"\\]|\\.)*)\"(\s*,\s*q:\s*true)?\s*\}")
PUNCT = set("，。、；：？！「」『』《》（）—…·,.;:?!\"' []")


def visible(text):
    return re.sub(r"[\[\]]", "", text)


def count_chars(text):
    return sum(1 for ch in visible(text) if ch not in PUNCT)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("path")
    ap.add_argument("--max-line", type=int, default=16)
    ap.add_argument("--hard-line", type=int, default=18)
    a = ap.parse_args()
    src = open(a.path, encoding="utf-8").read()
    src = re.sub(r"//[^\n]*", "", src)
    groups = []
    for m in GROUP.finditer(src):
        t, out = float(m.group(1)), float(m.group(2))
        lines = [(float(l.group(1)) if l.group(1) else t, l.group(2), bool(l.group(3))) for l in LINE.finditer(m.group(4))]
        groups.append((t, out, lines))
    if not groups:
        print("no narration groups found — is this a NARRATION file?")
        sys.exit(1)

    errors = warns = 0
    dashes = 0
    total_chars = total_time = 0.0
    prev_out = None

    def report(kind, where, msg):
        nonlocal errors, warns
        if kind == "ERROR":
            errors += 1
        else:
            warns += 1
        print(f"{kind:5} {where}: {msg}")

    for gi, (t, out, lines) in enumerate(groups):
        where = f"#{gi + 1:02d} {t:.1f}–{out:.1f}s"
        if out <= t:
            report("ERROR", where, "out is not after t")
        if prev_out is not None and t < prev_out + 0.2 - 1e-6:
            report("ERROR" if t < prev_out else "WARN", where, f"starts {t - prev_out:+.2f}s after the previous group ends (keep ≥0.2s)")
        chars = 0
        for at, text, q in lines:
            n = count_chars(text)
            chars += n
            dashes += visible(text).count("——")
            if n > a.hard_line:
                report("ERROR", where, f"{n} 字 > {a.hard_line}: {visible(text)}")
            elif n > a.max_line:
                report("WARN", where, f"{n} 字 > {a.max_line}: {visible(text)}")
            if at > out - 0.5:
                report("ERROR", where, f"line enters at {at:.1f}s, too close to out: {visible(text)}")
            elif at > t and out - at < 1.4:
                report("WARN", where, f"later line on screen {out - at:.1f}s < 1.4s: {visible(text)}")
        dur = out - t
        rate = chars / dur if dur > 0 else 99
        if rate > 5.5:
            report("WARN", where, f"{rate:.1f} 字/秒 (> 5.5): " + " / ".join(visible(x[1]) for x in lines))
        total_chars += chars
        total_time += dur
        prev_out = out

    n_lines = sum(len(g[2]) for g in groups)
    print(f"\n{len(groups)} groups, {n_lines} lines, {int(total_chars)} 字, avg {total_chars / total_time:.2f} 字/秒 on screen, 破折号 ×{dashes}")
    if dashes > 3:
        print(f"WARN  破折号 ×{dashes} (keep ≤3 per film)")
        warns += 1
    if not (38 <= len(groups) <= 46):
        print(f"note  {len(groups)} groups (the references run ~38–46 for 160s)")
    print(f"{errors} error(s), {warns} warning(s)")
    sys.exit(1 if errors else 0)


if __name__ == "__main__":
    main()
