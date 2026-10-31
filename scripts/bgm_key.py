#!/usr/bin/env python3
"""Estimate a music track's key (per section) and tempo, so tuned sound effects sit in the same key as the BGM.

    uv run --with numpy python bgm_key.py assets/bgm.m4a [--sections 0,16,18,77,78,93,94,156]

Decodes with ffmpeg, builds a chroma (12 pitch classes, 55–2000 Hz) from 8192-point frames, and correlates it with the
Krumhansl–Kessler major/minor profiles. Prints the top three keys for the whole track and for each section, plus a tempo
guess from the onset envelope's autocorrelation. The campaign BGM reads F major overall, F minor in the intro and the dip."""
import subprocess, sys
import numpy as np

SR = 22050
NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
MAJ = np.array([6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88])
MIN = np.array([6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17])


def main():
    path = sys.argv[1]
    secs = [0, 16, 18, 77, 78, 93, 94, 156]
    if "--sections" in sys.argv:
        secs = [float(v) for v in sys.argv[sys.argv.index("--sections") + 1].split(",")]
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, dtype=np.float32)
    N, hop = 8192, 4096
    win = np.hanning(N)
    starts = range(0, len(x) - N, hop)
    freqs = np.fft.rfftfreq(N, 1 / SR)
    pc = np.round(12 * np.log2(np.maximum(freqs, 1e-6) / 440) + 69).astype(int) % 12
    band = (freqs > 55) & (freqs < 2000)
    chroma = np.zeros((12, len(starts)))
    env = np.zeros(len(starts))
    for i, s in enumerate(starts):
        S = np.abs(np.fft.rfft(x[s : s + N] * win)) ** 2
        env[i] = S.sum()
        for p in range(12):
            chroma[p, i] = S[band & (pc == p)].sum()
    t = np.array(list(starts)) / SR

    def keys(mask):
        c = chroma[:, mask].mean(1)
        c = c / (c.sum() + 1e-9)
        out = []
        for k in range(12):
            out.append((np.corrcoef(c, np.roll(MAJ, k))[0, 1], NAMES[k] + " major"))
            out.append((np.corrcoef(c, np.roll(MIN, k))[0, 1], NAMES[k] + " minor"))
        out.sort(reverse=True)
        return out[:3]

    print(f"whole track: " + "  ".join(f"{n} {r:.2f}" for r, n in keys(np.ones(len(t), bool))))
    for a, b in zip(secs[0::2], secs[1::2]):
        m = (t >= a) & (t < b)
        if m.any():
            print(f"{a:>5.0f}–{b:<5.0f}s: " + "  ".join(f"{n} {r:.2f}" for r, n in keys(m)))
    d = np.maximum(np.diff(env), 0)
    d -= d.mean()
    ac = np.correlate(d, d, "full")[len(d) - 1 :]
    lag = np.arange(len(ac)) * hop / SR
    m = (lag > 0.4) & (lag < 2.5)
    best = lag[m][np.argmax(ac[m])]
    print(f"beat period ≈ {best:.3f}s → {60 / best:.1f} BPM (or {120 / best:.1f})")


if __name__ == "__main__":
    main()
