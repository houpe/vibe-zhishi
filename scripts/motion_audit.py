#!/usr/bin/env python3
"""Audit a render's motion at its own frame rate: what stills and a 2 fps audit cannot see.

    uv run --with numpy python motion_audit.py renders/film.mp4 [--seams 21.2,37.85:1.0,...] [--strip 77.4-79.0,108.8-110.4]
                                               [--out review/motion] [--skip 0.3] [--tail 1.2]

Every frame is decoded at 320×180 luma and averaged into 4×4 blocks (80×45), so the film grain, whose changes have
random signs, cancels out, while anything that appears, moves or brightens does not. Per frame:
  move    mean |ΔY| of the block image against the previous frame (0–255): how much changes, how fast.
  cells   the same on a 16×9 grid (each cell 120 px of the 1920 frame), to find local events.
  luma    mean luma, for flashes.

Flags (calibrated on 傅里叶, a soft, dark, bloomed film whose scenes always carry some ambient life):
  CUT     a one-frame change over most of the frame. Right on a planned hard cut; anywhere else a scene starts or ends a
          frame early, or a layer blinks.
  POP     a one-frame change in a few cells, with calm frames either side: something appeared or vanished without a fade.
  HOLD    a frame that repeats the one before while the frames around it move: seen as a stutter.
  JOLT    the whole picture's speed jumps between two frames: a camera or a crossfade starting or stopping dead.
  FLASH   three or more fast swings (20+ levels of mean luma, each in 0.5 s or less) within one second, the way to
          WCAG 2.3.1's three flashes; or one jump of 40+ levels in 0.3 s.
  STILL   2 s or more in which nothing moves, outside the tail.
Seams given with --seams (time, or time:duration of the crossfade) are marked on the curve; flags on a seam say so.

Writes <out>/motion.md (summary, flags, pace per segment, per-second move), <out>/curve.jpg (move over the film, seams
in grey, flags in red, mean luma in amber) and, for each --strip window, <out>/strip-<t0>.jpg: ten frames a second in
colour, stamped with their times, so a transition or a camera move can be read in order. Exit code 0 always.
"""
import os, subprocess, sys
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from frame_audit import arg, stamp  # noqa: E402

W, H, B = 320, 180, 4          # decode size, block size
BW, BH, CB = W // B, H // B, 5  # block image 80×45, cells of 5×5 blocks → 16×9


def probe(src):
    q = lambda e, s: subprocess.run(["ffprobe", "-v", "error"] + s + ["-show_entries", e, "-of", "default=nw=1:nk=1", src], capture_output=True, text=True, check=True).stdout.split()[0]
    num, den = q("stream=r_frame_rate", ["-select_streams", "v:0"]).split("/")
    return float(q("format=duration", [])), float(num) / float(den)


def save_jpg(img, path):
    ppm = path[:-4] + ".ppm"
    with open(ppm, "wb") as fh:
        fh.write(f"P6 {img.shape[1]} {img.shape[0]} 255\n".encode())
        fh.write(np.ascontiguousarray(img).tobytes())
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", ppm, "-q:v", "3", path], check=True)
    os.remove(ppm)


def runs(mask, ts, fps, min_s):
    out, start = [], None
    for k, m in enumerate(list(mask) + [False]):
        if m and start is None:
            start = k
        elif not m and start is not None:
            if (k - start) / fps >= min_s:
                out.append((ts[start], ts[k - 1]))
            start = None
    return out


def main():
    src = sys.argv[1]
    skip, tail = float(arg("--skip", 0.3)), float(arg("--tail", 1.2))
    seams = []
    for s in filter(None, arg("--seams", "").split(",")):
        t, _, d = s.partition(":")
        seams.append((float(t), float(d or 1.0)))
    strips = [tuple(float(v) for v in s.split("-")) for s in filter(None, arg("--strip", "").split(","))]
    out = arg("--out", os.path.join(os.path.dirname(os.path.abspath(src)), "..", "review", "motion"))
    os.makedirs(out, exist_ok=True)
    dur, fps = probe(src)

    # one pass over every frame, streamed: only the previous block image is kept
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-i", src, "-vf", f"scale={W}:{H}:flags=area", "-f", "rawvideo", "-pix_fmt", "gray", "-"], stdout=subprocess.PIPE)
    move, luma, cells, prev = [], [], [], None
    while True:
        buf = p.stdout.read(W * H)
        if len(buf) < W * H:
            break
        f = np.frombuffer(buf, np.uint8).astype(np.float32).reshape(H, W)
        blk = f.reshape(BH, B, BW, B).mean((1, 3))
        if prev is None:
            move.append(0.0)
            cells.append(np.zeros(16 * 9, np.float32))
        else:
            d = np.abs(blk - prev)
            move.append(float(d.mean()))
            cells.append(d.reshape(9, CB, 16, CB).mean((1, 3)).ravel())
        luma.append(float(f.mean()))
        prev = blk
    p.wait()
    M, L, Cl = np.array(move), np.array(luma), np.array(cells)
    n = len(M)
    ts = np.arange(n) / fps
    body = (ts > skip) & (ts < dur - tail)

    def on_seam(t):
        for T, d in seams:
            if abs(t - T) <= d / 2 + 0.15:
                return T
        return None

    flags = []  # (t, kind, why)
    # CUT / POP: a cell changes in one frame and is calm on both sides
    for i in range(1, n - 1):
        if not body[i]:
            continue
        e, nb = Cl[i], np.maximum(Cl[i - 1], Cl[i + 1])
        spike = (e > 8) & (e > 4 * nb + 2)
        k = int(spike.sum())
        if k == 0:
            continue
        if k > 0.5 * spike.size:
            flags.append((ts[i], "CUT", f"{k}/144 cells change in one frame"))
        else:
            ys, xs = np.nonzero(spike.reshape(9, 16))
            flags.append((ts[i], "POP", f"{k} cell{'s' if k > 1 else ''} at x {xs.min() * 120}–{xs.max() * 120 + 120}, y {ys.min() * 120}–{ys.max() * 120 + 120}, Δ {e[spike].max():.0f}"))
    # HOLD: a repeated frame inside motion
    for i in range(1, n - 1):
        if body[i] and min(M[i - 1], M[i + 1]) > 0.25 and M[i] < 0.12 * min(M[i - 1], M[i + 1]):
            flags.append((ts[i], "HOLD", f"move {M[i]:.2f} between {M[i - 1]:.2f} and {M[i + 1]:.2f}"))
    # JOLT: speed steps between two frames instead of easing
    last = -9
    for i in range(7, n - 7):
        if not body[i] or ts[i] - last < 0.5:
            continue
        a, b = np.median(M[i - 6 : i]), np.median(M[i : i + 6])
        hi, lo = max(a, b), min(a, b)
        if hi > 1.0 and hi > 3.5 * lo + 0.3 and abs(M[i] - M[i - 1]) > 0.6 * (hi - lo):
            flags.append((ts[i], "JOLT", f"speed {a:.2f} → {b:.2f} in one frame"))
            last = ts[i]
    # FLASH: the extrema of the mean luma with a 20-level hysteresis; a swing is fast when it takes 0.5 s or less
    Ls = np.array([np.median(L[max(0, i - 1) : i + 2]) for i in range(n)])
    ext, hi, lo, dirn = [], (ts[0], Ls[0]), (ts[0], Ls[0]), 0
    for i in range(1, n):
        if Ls[i] > hi[1]:
            hi = (ts[i], Ls[i])
        if Ls[i] < lo[1]:
            lo = (ts[i], Ls[i])
        if dirn >= 0 and hi[1] - Ls[i] >= 20:
            ext.append(hi); dirn, lo = -1, (ts[i], Ls[i])
        elif dirn <= 0 and Ls[i] - lo[1] >= 20:
            ext.append(lo); dirn, hi = 1, (ts[i], Ls[i])
    last_ext = hi if dirn > 0 else lo
    if ext and abs(last_ext[1] - ext[-1][1]) >= 20:
        ext.append(last_ext)
    fast = [(a[0], abs(b[1] - a[1]), b[0] - a[0]) for a, b in zip(ext[:-1], ext[1:]) if b[0] - a[0] <= 0.5]
    done = -9
    for t, amp, dt in fast:
        if not (skip < t < dur - tail):
            continue
        within = [s for s in fast if t <= s[0] < t + 1.0]
        if len(within) >= 3 and t > done:
            flags.append((t, "FLASH", f"{len(within)} fast luma swings of 20+ within 1 s"))
            done = t + 1.0
        if amp >= 40 and dt <= 0.3:
            flags.append((t, "FLASH", f"luma jumps {amp:.0f} levels in {dt:.2f}s"))
    # STILL
    for t0, t1 in runs(body & (M < 0.06), ts, fps, 2.0):
        flags.append((t0, "STILL", f"{t0:.1f}–{t1:.1f}s nothing moves"))
    flags = sorted((t, kd, why + (f" · seam {on_seam(t):g}s" if on_seam(t) is not None and kd in ("CUT", "POP", "JOLT", "FLASH") else "")) for t, kd, why in flags)

    # curve: move per pixel column (mean as a bar, max as a dot), luma in amber, seams grey, flags red
    CW, CH, base, top = 1610, 420, 380, 30
    img = np.full((CH, CW, 3), 14, np.uint8)
    vmax = max(4.0, float(np.percentile(M[body], 99)))
    y_of = lambda v: int(base - np.sqrt(min(v, vmax) / vmax) * (base - top))
    xs = np.clip((ts / dur * (CW - 10)).astype(int) + 5, 0, CW - 1)
    for x in range(CW):
        m = xs == x
        if m.any():
            img[y_of(M[m].mean()) : base, x] = (120, 84, 52)
            img[max(0, y_of(M[m].max()) - 1) : y_of(M[m].max()) + 1, x] = (238, 176, 108)
            yl = int(base - min(L[m].mean(), 80) / 80 * (base - top))
            img[yl : yl + 2, x] = (230, 170, 90)
    for T, d in seams:
        x = int(T / dur * (CW - 10)) + 5
        img[top:base:4, x] = (150, 150, 150)
    for t, kd, why in flags:
        x = int(t / dur * (CW - 10)) + 5
        img[4:22, max(0, x - 1) : x + 2] = (235, 64, 52) if "seam" not in why else (150, 110, 110)
    img[base, :] = (70, 70, 70)
    for s in range(0, int(dur) + 1, 10):
        x = int(s / dur * (CW - 10)) + 5
        img[base : base + 6, x] = (160, 160, 160)
        stamp(img, f"{s}", min(x + 3, CW - 30), base + 10, k=2)
    curve = os.path.join(out, "curve.jpg")
    save_jpg(img, curve)

    # strips: ten frames a second in colour
    sheets = []
    for t0, t1 in strips:
        tw, th = 480, 270
        raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{t0}", "-i", src, "-t", f"{t1 - t0}", "-vf", f"fps=10,scale={tw}:{th}:flags=area", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
        fr = np.frombuffer(raw, np.uint8).reshape(-1, th, tw, 3)
        cols, rows_ = 4, (len(fr) + 3) // 4
        grid = np.zeros((rows_ * th, cols * tw, 3), np.uint8)
        for k, tile in enumerate(fr):
            tile = tile.copy()
            stamp(tile, f"{t0 + k / 10:.1f}s", 8, 8)
            grid[(k // cols) * th : (k // cols + 1) * th, (k % cols) * tw : (k % cols + 1) * tw] = tile
        path = os.path.join(out, f"strip-{t0:g}.jpg")
        save_jpg(grid, path)
        sheets.append(path)

    # report
    kinds = {}
    for _, kd, why in flags:
        key = kd + (" (seam)" if "seam" in why else "")
        kinds[key] = kinds.get(key, 0) + 1
    edges = [0.0] + [T for T, _ in seams] + [dur]
    lines = [f"# Motion audit · {os.path.basename(src)}", "",
             f"- {n} frames at {fps:g} fps over {dur:.1f}s · median move {np.median(M[body]):.2f} · 90th pct {np.percentile(M[body], 90):.2f} · frames with move < 0.06: {int((M[body] < 0.06).sum())}",
             "- flags: " + (", ".join(f"{k} {v}" for k, v in sorted(kinds.items())) or "none"), ""]
    if flags:
        lines += ["## Flags", "", "| t (s) | flag | why |", "|---|---|---|"] + [f"| {t:.2f} | {kd} | {why} |" for t, kd, why in flags] + [""]
    lines += [f"Curve: `{os.path.relpath(curve)}`" + ("" if not sheets else " · strips: " + ", ".join(f"`{os.path.relpath(s)}`" for s in sheets)), ""]
    if seams:
        lines += ["## Pace per segment", "", "| from | to | median move | 90th pct | calm frames (move < 0.3) |", "|---|---|---|---|---|"]
        for a, b in zip(edges[:-1], edges[1:]):
            m = (ts >= a) & (ts < b) & body
            if m.any():
                lines.append(f"| {a:g} | {b:g} | {np.median(M[m]):.2f} | {np.percentile(M[m], 90):.2f} | {int((M[m] < 0.3).mean() * 100)}% |")
        lines += [""]
    lines += ["## Per second", "", "| s | move mean | move max | max frame-to-frame step | luma |", "|---|---|---|---|---|"]
    for sec in range(int(np.ceil(dur))):
        m = (ts >= sec) & (ts < sec + 1)
        if m.any():
            idx = np.nonzero(m)[0]
            step = np.abs(np.diff(M[max(1, idx[0]) : idx[-1] + 1])).max() if len(idx) > 2 else 0
            lines.append(f"| {sec} | {M[m].mean():.2f} | {M[m].max():.2f} | {step:.2f} | {L[m].mean():.1f} |")
    md = os.path.join(out, "motion.md")
    open(md, "w", encoding="utf-8").write("\n".join(lines) + "\n")
    print("\n".join(lines[:4]))
    for t, kd, why in flags[:60]:
        print(f"  {t:7.2f}s  {kd:<5} {why}")
    print(f"report: {md} · curve: {curve}" + "".join(f" · {s}" for s in sheets))


if __name__ == "__main__":
    main()
