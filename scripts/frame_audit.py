#!/usr/bin/env python3
"""Audit a rendered film frame by frame for what a contact sheet hides.

    uv run --with numpy python frame_audit.py renders/film.mp4 [--fps 2] [--accent "#FF7A3D"] [--dip 76.6,93.6]
                                              [--out review/audit] [--skip 0.3] [--tail 1.2]

Per sampled frame (480×270) it measures:
  struct  share of 16×16 blocks whose luma std is over 4: how much of the frame has something in it. The house look
          (soft, dark, bloomed) reads 0.10–0.45; a frame with nothing but a few stars reads 0.01.
  peak    99.5th-percentile luma minus the median: does anything stand out.
  detail  mean |∇luma| (0–255 scale). Soft, bloomed pictures read low here even when full, so it is reported, not flagged.
  luma    mean luma (0–255).
  bright  % of pixels with luma > 200: the small bright accents (the house look wants 0.1–3%).
  accent  % of pixels near the accent hue (saturated and bright).
  move    mean |Δ| against the previous sample: is anything moving.

Flags (calibrated on 傅里叶: its one truly empty frame read struct 0.01, peak 13; soft but full frames read struct ≥ 0.10):
  EMPTY   struct under 0.05 and peak under 30 — nothing in the frame and nothing standing out.
  THIN    struct under 0.10 for 2 s or more — a sparse stretch (fine at a seam or in the dip, worth a look elsewhere).
  DARK    luma under 9 outside the dip window and the tail — too dark to read on a phone.
  HOOK    in the first 3 s, struct under 0.12 or no bright accents — the money shot is not there yet;
          or the first 3 s barely change (see hook.md).
  FROZEN  3 s or more with move under 0.35 — a still frame posing as a scene.
  FLOOD   accent over 6% — the accent stops being an accent.

Writes <out>/audit.md (summary, flags, a per-second table) and <out>/flagged.jpg (a contact sheet of flagged frames,
each tile stamped with its time). Exit code 0 always; read the flags.
"""
import os, subprocess, sys
import numpy as np

W, H = 480, 270


def arg(name, default):
    if name in sys.argv:
        return sys.argv[sys.argv.index(name) + 1]
    return default


def hex_hue(hx):
    hx = hx.lstrip("#")
    r, g, b = (int(hx[i : i + 2], 16) / 255 for i in (0, 2, 4))
    mx, mn = max(r, g, b), min(r, g, b)
    if mx == mn:
        return 0.0
    if mx == r:
        h = ((g - b) / (mx - mn)) % 6
    elif mx == g:
        h = (b - r) / (mx - mn) + 2
    else:
        h = (r - g) / (mx - mn) + 4
    return h * 60


# a 5×7 bitmap font for the tile stamps: digits, '.', 's'
FONT = {
    "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"], "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
    "2": ["01110", "10001", "00001", "00010", "00100", "01000", "11111"], "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
    "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"], "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
    "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"], "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
    "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"], "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
    ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"], "s": ["00000", "00000", "01110", "10000", "01110", "00001", "11110"],
}


def stamp(img, text, x, y, k=3):
    for ch in text:
        rows = FONT.get(ch)
        if rows:
            for j, row in enumerate(rows):
                for i, c in enumerate(row):
                    if c == "1":
                        img[y + j * k : y + (j + 1) * k, x + i * k : x + (i + 1) * k] = (255, 220, 120)
        x += 6 * k


def main():
    src = sys.argv[1]
    fps = float(arg("--fps", 2))
    accent = arg("--accent", "#FF7A3D")
    dip = [float(v) for v in arg("--dip", "76.6,93.6").split(",")]
    skip = float(arg("--skip", 0.3))
    tail = float(arg("--tail", 1.2))
    out = arg("--out", os.path.join(os.path.dirname(os.path.abspath(src)), "..", "review", "audit"))
    os.makedirs(out, exist_ok=True)
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", src], capture_output=True, text=True, check=True).stdout)
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-vf", f"fps={fps},scale={W}:{H}:flags=area", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
    frames = np.frombuffer(raw, dtype=np.uint8).reshape(-1, H, W, 3)
    n = len(frames)
    ts = (np.arange(n) + 0.5) / fps
    ha = hex_hue(accent)
    rows = []
    prev = None
    for k in range(n):
        f = frames[k].astype(np.float32)
        Y = 0.2126 * f[..., 0] + 0.7152 * f[..., 1] + 0.0722 * f[..., 2]
        detail = (np.abs(np.diff(Y, axis=1)).mean() + np.abs(np.diff(Y, axis=0)).mean()) / 2
        b = 16
        blk = Y[: H // b * b, : W // b * b].reshape(H // b, b, W // b, b).transpose(0, 2, 1, 3).reshape(-1, b * b)
        struct = float((blk.std(1) > 4).mean())
        peak = float(np.percentile(Y, 99.5) - np.median(Y))
        rgb = f / 255
        mx, mn = rgb.max(-1), rgb.min(-1)
        s = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
        d = np.maximum(mx - mn, 1e-6)
        r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
        h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
        dh = np.minimum(np.abs(h - ha), 360 - np.abs(h - ha))
        acc = ((dh < 18) & (s > 0.45) & (mx > 0.45)).mean() * 100
        bright = (Y > 200).mean() * 100
        move = float(np.abs(Y - prev).mean()) if prev is not None else 9.9
        prev = Y
        rows.append((ts[k], detail, Y.mean(), bright, acc, move, struct, peak))
    A = np.array(rows)
    med = float(np.median(A[:, 1]))
    flags = []
    body = (A[:, 0] > skip) & (A[:, 0] < dur - tail)
    for t, det, lum, br, acc, mv, st, pk in A[body]:
        if st < 0.05 and pk < 30:
            flags.append((t, "EMPTY", f"struct {st:.3f}, peak {pk:.0f}"))
        if lum < 9 and not (dip[0] <= t <= dip[1]):
            flags.append((t, "DARK", f"luma {lum:.1f}"))
        if acc > 6:
            flags.append((t, "FLOOD", f"accent {acc:.1f}%"))
    thin = []
    for t, det, lum, br, acc, mv, st, pk in A[body]:
        if st < 0.10:
            thin.append(t)
        else:
            if len(thin) / fps >= 2:
                flags.append((thin[0], "THIN", f"{thin[0]:.1f}–{thin[-1]:.1f}s sparse (struct < 0.10)"))
            thin = []
    if len(thin) / fps >= 2:
        flags.append((thin[0], "THIN", f"{thin[0]:.1f}–{thin[-1]:.1f}s sparse (struct < 0.10)"))
    for t, det, lum, br, acc, mv, st, pk in A[(A[:, 0] <= 3.0) & (A[:, 0] > skip)]:
        if st < 0.12 or br < 0.05:
            flags.append((t, "HOOK", f"struct {st:.3f}, bright {br:.2f}%"))
    # Nothing changing in the first 3 s: the hits move 3.2–20 (mean luma change between samples 0.5 s apart);
    # 世界的本质 moved 1.7 and lost its viewers there (hook.md §1). Calibrated at --fps 2.
    early = A[(A[:, 0] > 0.75) & (A[:, 0] <= 3.0), 5]
    if len(early) and fps == 2 and early.mean() < 2.5:
        flags.append((1.0, "HOOK", f"first 3 s barely change (motion {early.mean():.1f}; the hits 3.2–20): start the change in frame 0"))
    run = []
    for t, det, lum, br, acc, mv, st, pk in A[body]:
        if mv < 0.35:
            run.append(t)
        else:
            if len(run) / fps >= 3:
                flags.append((run[0], "FROZEN", f"{run[0]:.1f}–{run[-1]:.1f}s barely moves"))
            run = []
    if len(run) / fps >= 3:
        flags.append((run[0], "FROZEN", f"{run[0]:.1f}–{run[-1]:.1f}s barely moves"))
    flags.sort()
    # contact sheet of flagged frames (unique times, up to 24)
    seen, tiles = set(), []
    for t, kind, why in flags:
        k = int(round(t * fps - 0.5))
        if k in seen or not (0 <= k < n):
            continue
        seen.add(k)
        tile = frames[k].copy()
        stamp(tile, f"{t:.1f}s", 8, 8)
        tiles.append(tile)
        if len(tiles) == 24:
            break
    sheet = os.path.join(out, "flagged.jpg")
    if tiles:
        cols = 4
        rowsn = (len(tiles) + cols - 1) // cols
        grid = np.zeros((rowsn * H, cols * W, 3), np.uint8)
        for i, tile in enumerate(tiles):
            grid[(i // cols) * H : (i // cols + 1) * H, (i % cols) * W : (i % cols + 1) * W] = tile
        ppm = os.path.join(out, "flagged.ppm")
        with open(ppm, "wb") as fh:
            fh.write(f"P6 {grid.shape[1]} {grid.shape[0]} 255\n".encode())
            fh.write(grid.tobytes())
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", ppm, "-q:v", "3", sheet], check=True)
        os.remove(ppm)
    # report
    kinds = {}
    for _, kd, _ in flags:
        kinds[kd] = kinds.get(kd, 0) + 1
    B_ = A[body]
    lines = [f"# Frame audit · {os.path.basename(src)}", "",
             f"- {n} frames at {fps:g} fps over {dur:.1f}s · median struct {np.median(A[:, 6]):.3f} · median peak {np.median(A[:, 7]):.0f} · median detail {med:.2f} · median luma {np.median(A[:, 2]):.1f} · median bright {np.median(A[:, 3]):.2f}% · median accent {np.median(A[:, 4]):.2f}%",
             f"- struct < 0.10 (thin): {int((B_[:, 6] < 0.10).sum())} frames · struct < 0.05 and peak < 30 (empty): {int(((B_[:, 6] < 0.05) & (B_[:, 7] < 30)).sum())} frames · flags: " + (", ".join(f"{k} {v}" for k, v in sorted(kinds.items())) or "none"),
             f"- first 3 s: min struct {A[A[:, 0] <= 3][:, 6].min():.3f}, max bright {A[A[:, 0] <= 3][:, 3].max():.2f}%", ""]
    if flags:
        lines += ["## Flags", "", "| t (s) | flag | why |", "|---|---|---|"] + [f"| {t:.1f} | {kd} | {why} |" for t, kd, why in flags] + [""]
        lines += [f"Contact sheet of flagged frames: `{os.path.relpath(sheet)}`", ""]
    lines += ["## Per second", "", "| s | struct | peak | detail | luma | bright % | accent % | move |", "|---|---|---|---|---|---|---|---|"]
    for sec in range(int(np.ceil(dur))):
        m = (A[:, 0] >= sec) & (A[:, 0] < sec + 1)
        if m.any():
            B = A[m]
            lines.append(f"| {sec} | {B[:, 6].mean():.3f} | {B[:, 7].mean():.0f} | {B[:, 1].mean():.2f} | {B[:, 2].mean():.1f} | {B[:, 3].mean():.2f} | {B[:, 4].mean():.2f} | {B[:, 5].mean():.2f} |")
    md = os.path.join(out, "audit.md")
    open(md, "w", encoding="utf-8").write("\n".join(lines) + "\n")
    print("\n".join(lines[:6]))
    if flags:
        print("flags:")
        for t, kd, why in flags[:40]:
            print(f"  {t:6.1f}s  {kd:<6} {why}")
    print(f"report: {md}" + (f" · sheet: {sheet}" if tiles else ""))


if __name__ == "__main__":
    main()
