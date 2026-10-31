#!/usr/bin/env python3
"""Mix a film's sound-effects stem from a cue sheet.

    uv run --with numpy --with scipy python sfx_mix.py sound/cues.json assets/sfx-mix.wav [--report sound/REPORT.md]

The stem is one stereo WAV the length of the film. It goes into index.html as a single <audio>, next to the BGM,
so the Studio preview and the render carry it, and the same file is muxed onto the picture for the platforms that
add the campaign BGM themselves (publish.md). The cue sheet is the editable source.

cues.json:
{
  "duration": 161, "seed": 7, "headroom_db": -9,
  "cues": [
    { "id": "pen", "at": 0.3, "dur": 10.6, "gen": "pen_hiss", "args": {"seed": 1}, "gain_db": -24, "pan": 0.15, "width_ms": 7,
      "fade_in": 0.3, "fade_out": 0.6, "lp": 9000, "hp": 300 },
    { "id": "fire", "at": 22.6, "dur": 7.6, "file": "assets/sfx/fire.mp3", "offset": 3.0, "gain_db": -20, "fade_in": 1.2, "fade_out": 1.4 },
    { "id": "tick", "at": [0.5, 0.74, 1.01], "gen": "brass_tick", "args": {"size": 1.0}, "gain_db": -26, "pan": [-0.2, 0.0, 0.2], "rotate": true }
  ]
}
- `at` may be a list: the cue is placed at each time. With "rotate": true each placement uses seed + index, so repeated
  sounds are different takes (the same tick on every beat is the most common tell).
- `gen` names a generator in sfxlib.py; `args` are its keyword arguments (a generator that takes `dur` gets the cue's dur).
- `file` is decoded with ffmpeg (any format); `offset` skips that many seconds of the file.
- `dur` trims; `gain_db`, `pan` (-1..1, or a list per placement), `width_ms` (Haas width for mono sources),
  `fade_in` / `fade_out` seconds, `lp` / `hp` Hz, `norm_db` (peak-normalise the source first; default -3).
- The sum is peak-limited to `headroom_db` (default -9 dBFS) so the BGM above it never clips; the report lists each
  cue's placed peak so levels can be judged by numbers before anyone listens.
"""
import json, os, subprocess, sys
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sfxlib as L  # noqa: E402

SR = L.SR


def load_file(path, base):
    p = path if os.path.isabs(path) else os.path.join(base, path)
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, dtype=np.float32).reshape(-1, 2)
    return x


def render_source(cue, base, seed_offset=0):
    if "file" in cue:
        x = load_file(cue["file"], base)
        off = int(round(float(cue.get("offset", 0)) * SR))
        x = x[off:]
    else:
        gen = L.GENERATORS[cue["gen"]]
        args = dict(cue.get("args", {}))
        if "seed" in args:
            args["seed"] = int(args["seed"]) + seed_offset
        import inspect

        params = inspect.signature(gen).parameters
        if "dur" in params and "dur" not in args and "dur" in cue:
            args["dur"] = float(cue["dur"])
        if "seed" in params and "seed" not in args:
            args["seed"] = 1000 + seed_offset
        x = np.asarray(gen(**args), dtype=np.float32)
    if "dur" in cue:
        n = int(round(float(cue["dur"]) * SR))
        x = x[:n]
    if x.ndim == 1:
        if cue.get("hp"):
            x = L.filt(x, "hp", cue["hp"])
        if cue.get("lp"):
            x = L.filt(x, "lp", cue["lp"])
    else:
        if cue.get("hp"):
            x = L.filt(x, "hp", cue["hp"])
        if cue.get("lp"):
            x = L.filt(x, "lp", cue["lp"])
    x = L.peak_norm(x, float(cue.get("norm_db", -3)))
    x = L.fade(x, float(cue.get("fade_in", 0.005)), float(cue.get("fade_out", 0.01)))
    return x


def place(mix, x, at, gain_db, pan, width_ms):
    if x.ndim == 1:
        x = L.widen(x, width_ms) if width_ms else L.pan(x, pan)
        if width_ms and pan:
            a = (pan + 1) / 2 * np.pi / 2
            x = x * np.array([np.cos(a), np.sin(a)], np.float32) * 1.414
    x = x * L.db(gain_db)
    i = int(round(at * SR))
    if i < 0:
        x = x[-i:]
        i = 0
    n = min(len(x), len(mix) - i)
    if n > 0:
        mix[i : i + n] += x[:n]
    return 20 * np.log10(np.max(np.abs(x[:n])) + 1e-9) if n > 0 else -120


def true_peak_db(x):
    """4x-oversampled peak, measured only around the loudest 32 sample positions (the whole stem is too long to resample)."""
    from scipy.signal import resample_poly

    mono = np.max(np.abs(x), axis=1) if x.ndim == 2 else np.abs(x)
    idx = np.argsort(-mono)[:32]
    best = 0.0
    for i in idx:
        a, b = max(0, int(i) - 256), min(len(x), int(i) + 256)
        y = resample_poly(x[a:b], 4, 1, axis=0)
        best = max(best, float(np.max(np.abs(y))))
    return 20 * np.log10(best + 1e-9)


def main():
    spec_path = sys.argv[1]
    out = sys.argv[2]
    report = None
    if "--report" in sys.argv:
        report = sys.argv[sys.argv.index("--report") + 1]
    base = os.path.dirname(os.path.abspath(spec_path))
    base = os.path.abspath(os.path.join(base, ".."))  # cues.json lives in <project>/sound/; paths are project-relative
    spec = json.load(open(spec_path, encoding="utf-8"))
    dur = float(spec["duration"])
    mix = np.zeros((int(round(dur * SR)), 2), np.float32)
    rows = []
    for cue in spec["cues"]:
        ats = cue["at"] if isinstance(cue["at"], list) else [cue["at"]]
        pans = cue.get("pan", 0.0)
        pans = pans if isinstance(pans, list) else [pans] * len(ats)
        src_cache = None
        for k, at in enumerate(ats):
            if cue.get("rotate") or src_cache is None:
                src_cache = render_source(cue, base, seed_offset=k if cue.get("rotate") else 0)
            pk = place(mix, src_cache, float(at), float(cue.get("gain_db", -18)), float(pans[k % len(pans)]), float(cue.get("width_ms", 0)))
            rows.append((cue["id"], float(at), len(src_cache) / SR, pk))
    # safety: keep the stem under the headroom so the BGM on top never clips
    head = float(spec.get("headroom_db", -9))
    tp = true_peak_db(mix)
    if tp > head:
        mix *= L.db(head - tp)
        tp = head
    rms = 20 * np.log10(np.sqrt(np.mean(mix**2)) + 1e-9)
    # 16-bit with TPDF dither
    r = np.random.default_rng(int(spec.get("seed", 7)))
    d = (r.random(mix.shape) - r.random(mix.shape)) / 32768
    pcm = np.clip((mix + d) * 32767, -32768, 32767).astype("<i2")
    import wave

    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    with wave.open(out, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    lines = [f"# SFX stem report", "", f"- file: `{os.path.relpath(out, base)}` · {dur:.1f}s · stereo {SR} Hz", f"- true peak {tp:.1f} dBTP · RMS {rms:.1f} dBFS · {len(rows)} placements", "",
             "| cue | at (s) | len (s) | placed peak dBFS |", "|---|---|---|---|"]
    for cid, at, ln, pk in rows:
        lines.append(f"| {cid} | {at:.2f} | {ln:.2f} | {pk:.1f} |")
    txt = "\n".join(lines)
    if report:
        open(report, "w", encoding="utf-8").write(txt + "\n")
    print(f"{out}: true peak {tp:.1f} dBTP, RMS {rms:.1f} dBFS, {len(rows)} placements" + (f", report {report}" if report else ""))


if __name__ == "__main__":
    main()
