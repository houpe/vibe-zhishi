#!/usr/bin/env python3
"""Lint a narration.js against the format's reading rules.

Usage: python3 check_narration.py path/to/js/narration.js [--max-line 16] [--hard-line 18]

Checks each narration group ({ t, out, lines: [{ text, at }] }):
  ERROR  a line longer than the hard cap, a group that starts before the previous one ends,
         a line that enters after its group's out, out <= t
  WARN   a line over the target length, a later line on screen < 1.4s,
         a group read faster than 5.5 字/秒, more than 3 破折号 in the film
Sung lines (song mode, with sing: references/song.md) follow the singer, so they skip the reading-speed and length rules for
spoken narration. Instead: whether the line fits on screen, and whether its karaoke times match its sung characters and
finish before it fades.
Prints totals (groups, lines, characters, average 字/秒) and exits 1 if there are errors.
Reads the file with node when it can (with js/beats.js and js/lib.js loaded first), so narration built in code works too.
"""
import argparse
import json
import os
import re
import shutil
import subprocess
import sys

GROUP = re.compile(r"\{\s*t:\s*([\d.]+)\s*,\s*out:\s*([\d.]+)(.*?)lines:\s*\[(.*?)\]\s*\}", re.S)
LINE = re.compile(r"\{\s*(?:at:\s*([\d.]+)\s*,\s*)?text:\s*\"((?:[^\"\\]|\\.)*)\"(\s*,\s*q:\s*true)?\s*\}")
PUNCT = set("，。、；：？！「」『』《》（）—…·,.;:?!\"' []")
UNSUNG = set(" \t\n，。、；：？！“”‘’「」『』《》（）【】—…·,.;:?!\"'()-")   # VZ.UNSUNG in js/lib.js
# A sung line must fit on one line: about 32 characters at the normal 52px, 23 at the hook's 72px
SUNG_FIT = {"": (24, 30), "hook": (16, 22)}

LOADER = r"""
const fs = require("fs"), path = require("path"), vm = require("vm");
const file = path.resolve(process.argv[1]), ctx = vm.createContext({ console });
ctx.window = ctx;
for (const f of ["beats.js", "lib.js"]) {
  const p = path.join(path.dirname(file), f);
  if (fs.existsSync(p)) try { vm.runInContext(fs.readFileSync(p, "utf8"), ctx); } catch (e) {}
}
vm.runInContext(fs.readFileSync(file, "utf8"), ctx);
process.stdout.write(JSON.stringify(ctx.NARRATION || null));
"""


def visible(text):
    return re.sub(r"[\[\]]", "", text)


def count_chars(text):
    return sum(1 for ch in visible(text) if ch not in PUNCT)


def load(path):
    """[(t, out, size, [{at, text, q, sing}], fade)], from node if it is there, else from the file's text."""
    node = shutil.which("node")
    if node:
        r = subprocess.run([node, "-e", LOADER, path], capture_output=True, text=True)
        if r.returncode == 0 and r.stdout.strip() not in ("", "null"):
            groups = []
            for g in json.loads(r.stdout):
                lines = []
                for ln in g.get("lines", []):
                    text = ln.get("text") or "".join(p.get("text", "") for p in ln.get("parts", []))
                    lines.append({"at": ln.get("at", g["t"]), "text": text, "q": bool(ln.get("q")), "sing": ln.get("sing")})
                groups.append((float(g["t"]), float(g["out"]), g.get("size") or "", lines, float(g.get("fade") or 0.55)))
            return groups
        if r.returncode:
            print(f"node could not run {path}; reading its text instead:\n  {r.stderr.strip().splitlines()[-1] if r.stderr.strip() else ''}")
    src = re.sub(r"//[^\n]*", "", open(path, encoding="utf-8").read())
    groups = []
    for m in GROUP.finditer(src):
        t, out = float(m.group(1)), float(m.group(2))
        lines = [{"at": float(l.group(1)) if l.group(1) else t, "text": l.group(2), "q": bool(l.group(3)), "sing": None}
                 for l in LINE.finditer(m.group(4))]
        groups.append((t, out, "", lines, 0.55))
    return groups


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("path")
    ap.add_argument("--max-line", type=int, default=16)
    ap.add_argument("--hard-line", type=int, default=18)
    a = ap.parse_args()
    groups = load(a.path)
    if not groups:
        print("no narration groups found — is this a NARRATION file?")
        sys.exit(1)
    sung_groups = sum(1 for g in groups if any(ln["sing"] for ln in g[3]))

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

    prev_sung, prev_fade = False, 0.55
    for gi, (t, out, size, lines, fade) in enumerate(groups):
        where = f"#{gi + 1:02d} {t:.1f}–{out:.1f}s"
        sung = any(ln["sing"] for ln in lines)
        if out <= t:
            report("ERROR", where, "out is not after t")
        if prev_out is not None and sung and prev_sung:
            # sung lines follow the singing: the next may enter while the previous one dissolves
            if t < prev_out - prev_fade - 0.01:
                report("ERROR", where, f"enters at {t:.2f}s while the previous line is still whole (until {prev_out - prev_fade:.2f}s)")
        elif prev_out is not None and t < prev_out + 0.2 - 1e-6:
            report("ERROR" if t < prev_out else "WARN", where, f"starts {t - prev_out:+.2f}s after the previous group ends (keep ≥0.2s)")
        chars = 0
        for ln in lines:
            at, text = ln["at"], ln["text"]
            n = count_chars(text)
            dashes += visible(text).count("——")
            if ln["sing"]:
                width = len(visible(text))
                warn_at, err_at = SUNG_FIT.get(size, SUNG_FIT[""])
                if width > err_at:
                    report("ERROR", where, f"{width} characters wide, more than one line holds at this size ({err_at}): {visible(text)}")
                elif width > warn_at:
                    report("WARN", where, f"{width} characters wide (> {warn_at}), hard to read while it is sung: {visible(text)}")
                if isinstance(ln["sing"], list):
                    times, k = ln["sing"], sum(1 for ch in visible(text) if ch not in UNSUNG)
                    if len(times) != k:
                        report("WARN", where, f"karaoke: {len(times)} times for {k} sung characters, so the fill spreads evenly "
                                              f"(keep the character count when fixing a homophone): {visible(text)}")
                    if any(y < x for x, y in zip(times, times[1:])):
                        report("ERROR", where, f"karaoke times go backwards: {visible(text)}")
                    if times and times[-1] > out - fade - 0.05:
                        report("WARN", where, f"its last character fills at {times[-1]:.2f}s, after the line starts fading "
                                              f"({out - fade:.2f}–{out:.2f}s): {visible(text)}")
                continue
            chars += n
            if n > a.hard_line:
                report("ERROR", where, f"{n} 字 > {a.hard_line}: {visible(text)}")
            elif n > a.max_line:
                report("WARN", where, f"{n} 字 > {a.max_line}: {visible(text)}")
            if at > out - 0.5:
                report("ERROR", where, f"line enters at {at:.1f}s, too close to out: {visible(text)}")
            elif at > t and out - at < 1.4:
                report("WARN", where, f"later line on screen {out - at:.1f}s < 1.4s: {visible(text)}")
        dur = out - t
        if not sung:
            rate = chars / dur if dur > 0 else 99
            if rate > 5.5:
                report("WARN", where, f"{rate:.1f} 字/秒 (> 5.5): " + " / ".join(visible(x["text"]) for x in lines))
            total_chars += chars
            total_time += dur
        prev_out, prev_sung, prev_fade = out, sung, fade

    n_lines = sum(len(g[3]) for g in groups)
    rate = f"avg {total_chars / total_time:.2f} 字/秒 on screen" if total_time else "no spoken lines"
    kind = f" ({sung_groups} sung)" if sung_groups else ""
    print(f"\n{len(groups)} groups{kind}, {n_lines} lines, {int(total_chars)} {'spoken 字' if sung_groups else '字'}, {rate}, 破折号 ×{dashes}")
    if dashes > 3:
        print(f"WARN  破折号 ×{dashes} (keep ≤3 per film)")
        warns += 1
    if not sung_groups and not (38 <= len(groups) <= 46):
        print(f"note  {len(groups)} groups (the references run ~38–46 for 160s)")
    print(f"{errors} error(s), {warns} warning(s)")
    sys.exit(1 if errors else 0)


if __name__ == "__main__":
    main()
