#!/usr/bin/env python3
"""卡点: the campaign BGM's beat grid, and checks that the picture lands on it.

The campaign BGM is steady at 112.9 events a minute: an eighth every 0.53142 s from 0.092 s.
Felt as a slow ballad: a beat (拍) every 1.063 s, a bar every 4.251 s whose first beat carries
the kick (the 重拍), a phrase every 2 bars. Every section change of the music sits on a downbeat.
Measured with librosa (a grid fitted to the onset envelope of the whole track); see references/beat.md.

Usage:
  python3 beat_grid.py grid [--from 0 --to 161]          the bar table: downbeats, sections, loudness
  python3 beat_grid.py snap 3.2,17,94.1                  nearest grid points for any times (scene code, cues)
  python3 beat_grid.py narration js/narration.js [--write]
        each group's t and each line's at against the grid; --write saves js/narration.snapped.js
  uv run --with numpy python beat_grid.py video renders/<film>.mp4 [--lag 0] [--top 40]
        the 卡点 score of a render: how many of its biggest picture changes land on the grid

A song or any other track (references/song.md): add --beatmap assets/beatmap.json to grid, snap and video, and they use the
beats measured in it (scripts/song_map.py writes the file) instead of the campaign grid. --downbeat N overrides which beat is
bar 0's downbeat. Sung narration follows the singing, so narration has nothing to snap there.
"""
import argparse
import json
import os
import re
import subprocess
import sys

E8 = 0.53142          # eighth (the finest grid)
B0 = 0.092            # first eighth of the track
BEAT = 2 * E8         # 1.0628 s, the felt beat
HALF = 4 * E8         # 2.1257 s, half a bar
BAR = 8 * E8          # 4.2514 s, one bar; its first beat is the 重拍
PHRASE = 2 * BAR      # 8.5027 s

# Music sections, by bar index (bar n starts at B0 + n*BAR)
SECTIONS = [(0, "intro (hook)"), (4, "LIFT → title"), (18, "DIP"), (22, "LIFT → twist"), (37, "end (music stops)")]
# Mean loudness per bar (dB RMS of the track), measured; for picking which downbeats carry the big reveals
BAR_DB = [-12.3, -11.4, -12.5, -13.2, -7.5, -9.5, -7.7, -9.1, -7.4, -9.5, -7.4, -9.2, -10.2, -9.7, -10.3, -9.4,
          -10.8, -9.6, -13.4, -12.4, -13.5, -13.6, -9.5, -10.2, -9.7, -10.3, -9.4, -10.8, -9.6, -10.1, -10.2, -9.7,
          -10.3, -9.4, -10.8, -9.6, -10.5, -26.4]

LEVELS = [("phrase", PHRASE), ("bar", BAR), ("half", HALF), ("beat", BEAT), ("eighth", E8)]


def bar_t(n):
    return B0 + n * BAR


def nearest(t, step):
    k = round((t - B0) / step)
    g = B0 + k * step
    return g, t - g


def level_of(t, tol=0.07):
    """The coarsest grid level t sits on (within tol), or None."""
    for name, step in LEVELS:
        g, off = nearest(t, step)
        if abs(off) <= tol:
            return name, g, off
    g, off = nearest(t, E8)
    return None, g, off


def section_at(t):
    name = SECTIONS[0][1]
    for n, label in SECTIONS:
        if t >= bar_t(n) - 1e-6:
            name = label
    return name


def load_beatmap(path, downbeat=None):
    """A measured beat map (film seconds): (beats, index of bar 0's downbeat, beats per bar, {section: t}).
    Reads song_map.py's format and the older per-episode ones (first_downbeat_index, or pos with 1 on each downbeat)."""
    m = json.load(open(path, encoding="utf-8"))
    beats = [float(b) for b in m["beats"]]
    per_bar = int(m.get("beats_per_bar", 4))
    d = m.get("downbeat", m.get("first_downbeat_index"))
    if d is None and "pos" in m:
        d = m["pos"].index(1)
    if downbeat is not None:
        d = downbeat
    sec = m.get("sections") or {}
    if isinstance(sec, list):
        sec = {f"s{i + 1}": float(s[0] if isinstance(s, list) else s) for i, s in enumerate(sec)}
    return beats, int(d or 0), per_bar, sec


def grid_lists(a, length):
    """(name, grid times, tolerance) for bar, half-bar, beat and eighth: the campaign grid, or the beat map's."""
    if a.beatmap:
        beats, d, m, _ = load_beatmap(a.beatmap, a.downbeat)
        bars, halves = beats[d % m::m], beats[d % (m // 2)::m // 2]
        e8 = sorted(beats + [(x + y) / 2 for x, y in zip(beats, beats[1:])])
    else:
        e8 = [B0 + E8 * k for k in range(int(length / E8) + 2)]
        beats, halves, bars = e8[::2], e8[::4], e8[::8]
    return [("bar (重拍)", bars, 0.15), ("half-bar", halves, 0.15), ("beat", beats, 0.1), ("eighth", e8, 0.067)]


def nearest_in(grid, t):
    """The point of a sorted grid nearest to t, and t's signed offset from it."""
    import bisect
    i = min(max(bisect.bisect_left(grid, t), 1), len(grid) - 1)
    g = grid[i - 1] if t - grid[i - 1] <= grid[i] - t else grid[i]
    return g, t - g


def cmd_grid_beatmap(a):
    beats, d, m, sec = load_beatmap(a.beatmap, a.downbeat)
    gaps = sorted(y - x for x, y in zip(beats, beats[1:]))
    beat = gaps[len(gaps) // 2]
    print(f"{a.beatmap}: {len(beats)} beats, about {beat:.4f}s each ({60 / beat:.1f} BPM), {m} to a bar, "
          f"bar 0 = beat {d} at {beats[d]:.3f}s{' (after a pickup)' if d else ''}")
    marks = {}
    for name, t in sec.items():
        n = max(0, int((t - beats[d]) // (m * beat) + 1e-6)) if t >= beats[d] else -1
        marks.setdefault(n, []).append(f"{name} {t:.2f}")
    print(f"{'bar':>4} {'downbeat':>9}   beats 2–{m}")
    for n, i in enumerate(range(d, len(beats), m)):
        t = beats[i]
        if t < a.start - 8 * beat or t > a.end:
            continue
        rest = "  ".join(f"{x:6.2f}" for x in beats[i + 1:i + m])
        print(f"{n:4d} {'◆' if n % 2 == 0 else ' '}{t:8.2f}   {rest:<{8 * (m - 1)}}  {', '.join(marks.get(n, []))}")
    if d:
        print(f"\npickup before bar 0: {', '.join(f'{x:.2f}' for x in beats[:d])}")
    print("\n◆ = phrase start (2 bars). Scene changes on downbeats; the lyric's own words land where they are sung.")


def cmd_grid(a):
    if a.beatmap:
        return cmd_grid_beatmap(a)
    print(f"eighth {E8:.5f}s · beat {BEAT:.4f}s · half-bar {HALF:.4f}s · bar {BAR:.4f}s · phrase {PHRASE:.3f}s · first eighth {B0}s")
    print(f"{'bar':>4} {'downbeat':>9} {'half':>8}   beats 2–4                 loud  section")
    marks = dict(SECTIONS)
    for n, db in enumerate(BAR_DB):
        t = bar_t(n)
        if t < a.start - BAR or t > a.end:
            continue
        beats = "  ".join(f"{t + i * BEAT:6.2f}" for i in (1, 2, 3))
        bar = "█" * max(0, int((db + 16) * 2))
        tag = marks.get(n, "")
        ph = "◆" if n % 2 == 0 else " "
        print(f"{n:4d} {ph}{t:8.2f} {t + HALF:8.2f}   {beats}   {db:5.1f} {bar:<18} {tag}")
    print("\n◆ = phrase start (2 bars). Scene changes on downbeats, hook/concept/twist/金句 on the strongest ones;"
          "\nnarration groups on beats; second lines and mechanism events on beats or eighths.")


def cmd_snap(a):
    if a.beatmap:
        grids = grid_lists(a, 0)
        for s in a.times.split(","):
            t = float(s)
            print(f"{t:8.3f}s")
            for name, grid, _ in grids:
                g, off = nearest_in(grid, t)
                print(f"      {name.split()[0]:8s} {g:8.3f}  ({-off:+.3f}s)")
        return
    for s in a.times.split(","):
        t = float(s)
        print(f"{t:8.3f}s  ({section_at(t)})")
        for name, step in LEVELS:
            g, off = nearest(t, step)
            print(f"      {name:6s} {g:8.3f}  ({-off:+.3f}s)")


GROUP = re.compile(r"\{\s*t:\s*([\d.]+)\s*,\s*out:\s*([\d.]+)(.*?)lines:\s*\[(.*?)\]\s*\}", re.S)
AT = re.compile(r"at:\s*([\d.]+)")


def snap_start(t):
    """A group start: a downbeat or half-bar if close, else the nearest beat, else the nearest eighth."""
    for step, reach in ((BAR, 0.45), (HALF, 0.35), (BEAT, 0.3), (E8, 1.0)):
        g, off = nearest(t, step)
        if abs(off) <= reach:
            return round(g, 2)
    return round(t, 2)


def snap_line(t):
    for step, reach in ((BEAT, 0.25), (E8, 1.0)):
        g, off = nearest(t, step)
        if abs(off) <= reach:
            return round(g, 2)
    return round(t, 2)


def cmd_narration(a):
    beats_js = os.path.join(os.path.dirname(a.path), "beats.js")
    if os.path.exists(beats_js) and re.search(r"window\.BEATS\s*=\s*\[", open(beats_js, encoding="utf-8").read()):
        sys.exit("js/beats.js holds a song's beats: sung lines follow the singing (song_map.py), so there is nothing to snap. "
                 "Check them with check_narration.py; score the render with video --beatmap assets/beatmap.json.")
    src = open(a.path, encoding="utf-8").read()
    groups = [(m, float(m.group(1)), float(m.group(2))) for m in GROUP.finditer(src)]
    if not groups:
        sys.exit("no narration groups found")
    on = 0
    rows = []
    for i, (m, t, out) in enumerate(groups):
        lv, g, off = level_of(t)
        on += lv is not None
        txt = re.sub(r"[\[\]]", "", " / ".join(re.findall(r'text:\s*"((?:[^"\\]|\\.)*)"', m.group(4))))
        rows.append((i, t, out, lv, off, txt))
        flag = "  " if lv else "OFF"
        print(f"{flag} #{i + 1:02d} t {t:7.2f}  {('on ' + lv) if lv else f'{off:+.2f}s from grid':>16}  → {snap_start(t):7.2f}   {txt[:34]}")
        for am in AT.finditer(m.group(4)):
            at = float(am.group(1))
            llv, _, loff = level_of(at)
            if not llv:
                print(f"OFF       line at {at:6.2f}  {loff:+.2f}s from grid → {snap_line(at):7.2f}")
    print(f"\n{on}/{len(groups)} groups start on the grid (±70 ms). Target: all of them; hook, concept, twist and 金句 on downbeats.")
    if not a.write:
        return
    # Snap starts and line entries; keep each group's length, then keep ≥0.2 s before the next group.
    new_t = [snap_start(t) for _, t, _ in groups]
    pieces, last = [], 0
    for i, (m, t, out) in enumerate(groups):
        d = new_t[i] - t
        body = src[m.start():m.end()]
        body = re.sub(r"(\{\s*t:\s*)[\d.]+", lambda x: x.group(1) + f"{new_t[i]:g}", body, count=1)
        new_out = out + d
        if i + 1 < len(groups):
            new_out = min(new_out, new_t[i + 1] - 0.2)
        body = re.sub(r"(out:\s*)[\d.]+", lambda x: x.group(1) + f"{round(new_out, 2):g}", body, count=1)
        body = AT.sub(lambda x: f"at: {snap_line(float(x.group(1)) + d):g}", body)
        pieces.append(src[last:m.start()] + body)
        last = m.end()
    pieces.append(src[last:])
    dst = os.path.join(os.path.dirname(a.path), "narration.snapped.js")
    open(dst, "w", encoding="utf-8").write("".join(pieces))
    print(f"wrote {dst}. Run check_narration.py on it (reading speed, gaps), read the diff, then replace narration.js.")


def frames_diff(path):
    import numpy as np
    w, h = 160, 90
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vf", f"fps=30,scale={w}:{h},format=gray", "-f", "rawvideo", "-"],
                         capture_output=True, check=True).stdout
    F = np.frombuffer(raw, np.uint8).reshape(-1, h, w).astype(np.float32)
    d = np.abs(np.diff(F, axis=0)).mean(axis=(1, 2))
    return np.concatenate([[0.0], d])


def big_events(d, top, lo, hi):
    """The `top` most prominent peaks of the (smoothed) frame-difference curve: cuts, entrances, reveals."""
    import numpy as np
    ds = np.convolve(d, np.ones(3) / 3, mode="same")
    n = len(ds)
    cand = [i for i in range(1, n - 1) if ds[i] >= ds[i - 1] and ds[i] > ds[i + 1]]
    peaks = []
    for i in cand:
        a0, a1 = max(0, i - 60), min(n, i + 61)
        left = ds[a0:i + 1][::-1]
        right = ds[i:a1]
        def base(side):
            m = side[0]
            for v in side[1:]:
                if v > ds[i]:
                    break
                m = min(m, v)
            return m
        prom = ds[i] - max(base(left), base(right))
        t = i / 30.0
        if prom >= 0.15 and lo < t < hi:
            peaks.append((prom, i))
    peaks.sort(reverse=True)
    chosen = []
    for prom, i in peaks:
        if all(abs(i - j) >= 12 for _, j in chosen):
            chosen.append((prom, i))
        if len(chosen) >= top:
            break
    return sorted(chosen, key=lambda x: x[1])


def cmd_video(a):
    import numpy as np
    d = frames_diff(a.path)
    length = len(d) / 30.0
    ev = big_events(d, a.top, 0.3, length - 0.5 if a.beatmap else min(156.0, length - 0.5))
    ts = np.array([i / 30.0 - a.lag for _, i in ev])
    if not len(ts):
        sys.exit("no picture events found")
    print(f"{a.path}: {len(ts)} biggest picture changes (cuts, entrances, reveals)"
          f"{f', against {a.beatmap}' if a.beatmap else ''}\n")
    grids = grid_lists(a, length)
    for name, grid, tol in grids:
        off = np.array([nearest_in(grid, t)[1] for t in ts])
        hit = float(np.mean(np.abs(off) <= tol))
        rnd = 2 * tol / float(np.median(np.diff(grid)))
        print(f"  on the {name:10s} ±{tol * 1000:3.0f} ms: {hit:5.0%}   (random would be {rnd:4.0%}, ×{hit / rnd:.1f})")
    off_half = [abs(nearest_in(grids[1][1], t)[1]) for t in ts]
    worst = sorted(zip(off_half, ts, [p for p, _ in ev]), key=lambda x: -x[2])[:12]
    print("\n  biggest changes off the half-bar grid (fix these first; time → nearest beat):")
    for o, t, p in worst:
        if o > 0.15:
            print(f"    {t:7.2f}s  size {p:4.1f}  {o:+.2f}s off  → {nearest_in(grids[2][1], t)[0]:.2f}")
    if a.beatmap:
        print("\n  Same measure on our song episodes (2026-10, each against its own beat map), on the beat / on the bar:"
              "\n  冬冬鼓 82% / 32%, 你是哪一型 70% / 32%, 五音 68% / 35%, 意义 70% / 30%."
              "\n  Target: ≥ 60% on the beat and ≥ 30% on the bar.")
        return
    print("\n  Same measure on the references (2026-10-22): 比特新语's six hits 12–28% on the bar (mean 17%, ×2.4 random),"
          "\n  25% on the half-bar; 叁号暗房's four ~7% (random). Our first four episodes 0–8% on the bar, 5–18% on the half-bar."
          "\n  Target, since code can place every change exactly: ≥ 25% on the bar and ≥ 35% on the half-bar.")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    bm = argparse.ArgumentParser(add_help=False)
    bm.add_argument("--beatmap", help="a song's beat map (assets/beatmap.json) instead of the campaign grid")
    bm.add_argument("--downbeat", type=int, help="which beat in the beat map is bar 0's downbeat")
    g = sub.add_parser("grid", parents=[bm]); g.add_argument("--from", dest="start", type=float, default=0); g.add_argument("--to", dest="end", type=float, default=1e9)
    s = sub.add_parser("snap", parents=[bm]); s.add_argument("times")
    n = sub.add_parser("narration"); n.add_argument("path"); n.add_argument("--write", action="store_true")
    v = sub.add_parser("video", parents=[bm]); v.add_argument("path"); v.add_argument("--lag", type=float, default=0.0); v.add_argument("--top", type=int, default=40)
    a = ap.parse_args()
    {"grid": cmd_grid, "snap": cmd_snap, "narration": cmd_narration, "video": cmd_video}[a.cmd](a)


if __name__ == "__main__":
    main()
