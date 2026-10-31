#!/usr/bin/env python3
"""Measure a music track's energy map so the script can sit on its structure.

Usage: python3 bgm_map.py <audio file> [--win 2]

Prints the RMS level (dB) of each window with a bar, then the sections it finds:
the first big lift, the quiet dip in the middle, and where the music ends.
Needs ffmpeg on PATH. Uses only the Python standard library.
"""
import argparse
import array
import math
import subprocess
import sys

RATE = 8000


def decode(path):
    cmd = ["ffmpeg", "-nostdin", "-v", "error", "-i", path, "-ac", "1", "-ar", str(RATE), "-f", "s16le", "-"]
    raw = subprocess.run(cmd, check=True, capture_output=True).stdout
    pcm = array.array("h")
    pcm.frombytes(raw[: len(raw) // 2 * 2])
    if sys.byteorder == "big":
        pcm.byteswap()
    return pcm


def levels(pcm, win_s):
    n = int(RATE * win_s)
    out = []
    for i in range(0, len(pcm) - n + 1, n):
        chunk = pcm[i : i + n]
        rms = math.sqrt(sum(v * v for v in chunk) / n) / 32768.0
        out.append(20 * math.log10(rms) if rms > 0 else -90.0)
    return out


def sections(db, win_s):
    """Rough structure: lift = biggest rise in the first 40s; dip = quietest 12–20s stretch
    in the middle half; end = last window within 12 dB of the loudest."""
    found = {}
    first = int(40 / win_s)
    rises = [(db[i + 1] - db[i], i + 1) for i in range(min(first, len(db) - 1))]
    if rises:
        jump, i = max(rises)
        found["lift"] = (i * win_s, jump)
    span = max(1, int(14 / win_s))
    lo, hi = len(db) // 4, len(db) * 3 // 4
    best = None
    for i in range(lo, max(lo + 1, hi - span)):
        avg = sum(db[i : i + span]) / span
        if best is None or avg < best[0]:
            best = (avg, i)
    if best:
        found["dip"] = (best[1] * win_s, (best[1] + span) * win_s, best[0])
    peak = max(db)
    last = max(i for i, v in enumerate(db) if v > peak - 12)
    found["end"] = ((last + 1) * win_s, peak)
    return found


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("audio")
    ap.add_argument("--win", type=float, default=2.0, help="window length in seconds")
    a = ap.parse_args()
    pcm = decode(a.audio)
    db = levels(pcm, a.win)
    dur = len(pcm) / RATE
    print(f"{a.audio}: {dur:.1f}s, {a.win:g}s windows")
    top = max(db)
    for i, v in enumerate(db):
        bar = "█" * max(0, int((v - (top - 30)) ))
        print(f"{i * a.win:6.0f}s {v:7.1f} dB  {bar}")
    s = sections(db, a.win)
    print("\nsections (check against the bars before trusting):")
    if "lift" in s:
        print(f"  lift  ≈ {s['lift'][0]:.0f}s  (+{s['lift'][1]:.1f} dB)  → title / first big change")
    if "dip" in s:
        print(f"  dip   ≈ {s['dip'][0]:.0f}–{s['dip'][1]:.0f}s  (avg {s['dip'][2]:.1f} dB)  → darkest beat; twist on the rise after it")
    print(f"  end   ≈ {s['end'][0]:.0f}s  → end card; fade to black by the file's end")


if __name__ == "__main__":
    main()
