#!/usr/bin/env python3
"""A song's beats, sections and sung lines in film time, for song mode (references/song.md).

    python3 scripts/song_map.py videos/<slug> [--audio assets/song/<file>] [--cut 4.42] [--len 100.4] [--lag 0] [--clicks]
    uv run --with numpy python scripts/song_map.py videos/<slug> --audio assets/song/<file> --measure      (a song not from Suno)

Reads, in videos/<slug>/assets/song/:
  analysis.json   Suno's audio-analysis result, saved as returned: bpm, key, sections, every beat with its bar position
  alignment.json  Suno's audio-lyrics-alignment result, saved as returned: every sung word with its time (optional)
With --audio, the song file itself (needs ffmpeg; the checks need numpy): the film's audio is cut from it, the beat map is checked
against its onsets, and when there is no alignment.json, the timed lyrics that some Suno downloads carry are read from it.
With --measure there is no analysis.json: the beats are measured in the file (check them by ear with --clicks).

The film starts at the cut (film t = song t − cut). By default that is one beat before the beat on which the first word is sung,
so the first line is on screen from frame 0 and sung within the first second; --cut moves it (to one or two bars before a drop).

Writes, in videos/<slug>/:
  assets/beatmap.json        beats, bar 0's downbeat, sections, bpm, key, the cut (beat_grid.py --beatmap reads it)
  js/beats.js                the same for the scenes (VZ.G in js/lib.js reads it)
  content/lyric_timing.json  every sung line: start, end, the text as sung, the time of each sung character
  js/narration.song.js       a narration draft, one karaoke group per sung line, to edit into js/narration.js
  assets/bgm.wav             with --audio: the song from the cut, --len seconds long, the last 2.2 s faded
  review/beat_clicks.wav     with --clicks: bgm.wav with a click on every beat, higher on the downbeats, to check by ear
"""
import argparse
import json
import os
import re
import subprocess
import sys
import wave

UNSUNG = set(" \t\n，。、；：？！“”‘’「」『』《》（）【】—…·,.;:?!\"'()-")   # VZ.UNSUNG in js/lib.js
TAG = re.compile(r"(\[[^\]]*\]|\n)")
FADE = 2.2


def median_gap(ts):
    gaps = sorted(b - a for a, b in zip(ts, ts[1:]))
    return gaps[len(gaps) // 2]


def section_key(tag, seen):
    name = re.sub(r"[^0-9a-z]", "", tag.strip("[]").split(":")[0].lower()) or "section"
    seen[name] = seen.get(name, 0) + 1
    return name if seen[name] == 1 else f"{name}{seen[name]}"


def lines_from_words(words, shift):
    """Sung lines from aligned words: [{text, chars, end, check}] and {section: time of its first sung character}.
    A newline or a [section tag] ends a line; a word's sung characters spread evenly over its time."""
    lines, sections, seen = [], {}, {}
    cur, pending = None, None

    def close():
        nonlocal cur
        if cur and cur["chars"]:
            cur["text"] = cur["text"].strip()
            lines.append(cur)
        cur = None

    for w in words:
        a, b = float(w["start_s"]) + shift, float(w["end_s"]) + shift
        unsure = not w.get("success", True) or float(w.get("p_align", 1)) < 0.5
        n = sum(1 for ch in TAG.sub("", w["word"]) if ch not in UNSUNG)
        k = 0
        for tok in TAG.split(w["word"]):
            if tok == "\n" or tok.startswith("["):
                close()
                if tok.startswith("["):
                    pending = section_key(tok, seen)
                continue
            for ch in tok:
                if cur is None:
                    if ch in UNSUNG:
                        continue
                    cur = {"text": "", "chars": [], "end": b, "check": False}
                cur["text"] += ch
                if ch not in UNSUNG:
                    t = a + (b - a) * k / n if n > 1 else a
                    cur["chars"].append(t)
                    cur["end"] = b
                    k += 1
                    if pending:
                        sections[pending], pending = t, None
            if cur is not None and unsure:
                cur["check"] = True
    close()
    return lines, sections


def srt_words(path):
    """The timed lyric stream some Suno downloads carry, as one aligned 'word' per line."""
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-map", "0:s:0", "-f", "srt", "-"], capture_output=True, text=True)
    if r.returncode or not r.stdout.strip():
        return None
    words = []
    for block in re.split(r"\n\s*\n", r.stdout.strip()):
        m = re.search(r"(\d+):(\d+):(\d+)[,.](\d+)\s*-->\s*(\d+):(\d+):(\d+)[,.](\d+)\s*\n(.*)", block, re.S)
        if m:
            g = [int(x) for x in m.groups()[:8]]
            words.append({"word": m.group(9).strip() + "\n", "start_s": g[0] * 3600 + g[1] * 60 + g[2] + g[3] / 1000,
                          "end_s": g[4] * 3600 + g[5] * 60 + g[6] + g[7] / 1000})
    return words or None


def beats_from_analysis(an, shift):
    """[(song time, bar position 1..n)] and Suno's labelled sections [(start, end, label)], from audio-analysis."""
    raw = an["beats"]
    if raw and isinstance(raw[0], dict):
        beats = [(float(b["time_s"]) + shift, int(b.get("bar_position") or 0)) for b in raw]
    else:   # a compact copy: bare times, plus the first beat's bar position
        p0, m = int(an.get("bar_position_of_first", 1)), int(an.get("time_signature", 4))
        beats = [(float(t) + shift, (p0 - 1 + i) % m + 1) for i, t in enumerate(raw)]
    secs = [((float(s["start_s"]), float(s["end_s"]), s.get("label", "")) if isinstance(s, dict) else (float(s[0]), float(s[1]), s[2]))
            for s in an.get("sections", [])]
    return beats, [(a + shift, b + shift, lab) for a, b, lab in secs]


def decode(path, sr, seconds=None):
    import numpy as np
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path] + (["-t", str(seconds)] if seconds else []) +
                         ["-ac", "1", "-ar", str(sr), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32)


def onsets(audio, seconds=None, low=False):
    """Onset strength every 2.9 ms: linear spectral flux over 12 ms windows, which reads clicks at known times within 2 ms
    (longer or log-compressed windows read them 10–50 ms early). low=True keeps only the kick's band (below 200 Hz),
    over 93 ms windows."""
    import numpy as np
    sr, hop, n_fft = 11025, 32, 1024 if low else 128
    x = decode(audio, sr, seconds)
    frames = np.lib.stride_tricks.sliding_window_view(x, n_fft)[::hop] * np.hanning(n_fft)
    mag = np.abs(np.fft.rfft(frames, axis=1))
    if low:
        mag = mag[:, :int(200 * n_fft / sr) + 1]
    flux = np.concatenate([[0.0], np.maximum(0, np.diff(mag, axis=0)).sum(axis=1)])
    return (np.arange(len(flux)) * hop + n_fft / 2 - hop / 2) / sr, flux


def beats_measured(audio, bpm_hint=None):
    """Beats measured in a song file: the tempo from the onsets' autocorrelation (70–140 BPM unless hinted), refined by fitting
    one steady grid to the onsets; then the beats themselves by dynamic programming (Ellis 2007): the path through the onsets
    that best keeps that period, so a song whose tempo drifts keeps its beats. Also each beat's low-end strength, for the
    downbeat."""
    import numpy as np
    t_env, env = onsets(audio)
    dt = t_env[1] - t_env[0]
    env = env / (np.median(env) + 1e-9)
    if bpm_hint:
        p = 60.0 / bpm_hint
    else:
        e = env - env.mean()
        lags = np.arange(int(0.43 / dt), int(0.86 / dt))
        ac = [float(np.dot(e[:-k], e[k:])) for k in lags]
        p = lags[int(np.argmax(ac))] * dt

    def at(ts):
        i = np.clip(np.round((ts - t_env[0]) / dt).astype(int), 1, len(env) - 2)
        return np.maximum(np.maximum(env[i - 1], env[i]), env[i + 1])

    end, best = t_env[-1], (-1.0, p, 0.0)
    for q in p * (1 + np.linspace(-0.015, 0.015, 151)):
        phases = np.arange(0, q, 2 * dt)
        s = at(phases[:, None] + np.arange(int(end / q))[None, :] * q).mean(axis=1)
        j = int(np.argmax(s))
        if s[j] > best[0]:
            best = (float(s[j]), q, float(phases[j]))
    p = best[1]
    o = env / (env.std() + 1e-9)
    n, lo, hi = len(o), int(0.5 * p / dt), int(2.0 * p / dt)
    gaps = np.arange(lo, hi + 1)
    pen = -100.0 * np.log(gaps * dt / p) ** 2      # librosa's default tightness
    score, back = o.copy(), np.full(n, -1)
    for i in range(lo, n):
        g = gaps if i >= hi else gaps[gaps <= i]
        cand = score[i - g] + pen[:len(g)]
        j = int(np.argmax(cand))
        if cand[j] > 0:
            score[i] += cand[j]
            back[i] = i - g[j]
    i, idx = n - hi + int(np.argmax(score[n - hi:])), []
    while i >= 0:
        idx.append(i)
        i = back[i]
    beats = [float(t_env[k]) for k in reversed(idx)]
    lt, lo = onsets(audio, low=True)
    strength = list(np.interp(beats, lt, lo))
    bpm = round(60 * (len(beats) - 1) / (beats[-1] - beats[0]), 1)
    print(f"measured {len(beats)} beats in the file (about {bpm} BPM)")
    return beats, strength, bpm


def downbeat_phase(times, strength, section_starts, per_bar):
    """Which beat phase carries the downbeats: the one most section starts land on (within 150 ms), then the strongest low end."""
    def score(p):
        downs = times[p::per_bar]
        hits = sum(1 for s in section_starts if downs and min(abs(s - d) for d in downs) <= 0.15)
        low = strength[p::per_bar]
        return hits, sum(low) / max(1, len(low))
    return max(range(per_bar), key=score)


def check_lag(audio, beat_times):
    """How far the file's onsets sit from the beat map: the best shift within ±80 ms, and how much better it fits than none."""
    import numpy as np
    env_t, flux = onsets(audio, seconds=95)
    bt = np.array([t for t in beat_times if 1.0 < t < env_t[-1] - 1.0])

    def score(lag):
        i = np.clip(np.searchsorted(env_t, bt + lag), 1, len(flux) - 2)
        return float(np.mean(np.maximum(np.maximum(flux[i - 1], flux[i]), flux[i + 1])))

    lags = np.arange(-0.08, 0.0801, 0.002)
    scores = [score(lag) for lag in lags]
    k = int(np.argmax(scores))
    return float(lags[k]), scores[k] / max(score(0.0), 1e-9)


def cut_audio(audio, out, cut, length):
    fade = min(FADE, length / 4)
    af = f"afade=t=in:d=0.004,afade=t=out:st={length - fade:.3f}:d={fade:.3f}"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", f"{cut:.5f}", "-i", audio, "-t", f"{length:.3f}", "-af", af,
                    "-ar", "48000", "-ac", "2", out], check=True)


def write_clicks(bgm, out, beats, down, per_bar):
    import numpy as np
    sr = 48000
    x = decode(bgm, sr).copy()
    n = int(0.03 * sr)
    env = np.exp(-np.arange(n) / (0.006 * sr))
    for i, t in enumerate(beats):
        s = int(round(t * sr))
        if 0 <= s < len(x) - n:
            hz = 1760 if (i - down) % per_bar == 0 else 1100
            x[s:s + n] += 0.35 * env * np.sin(2 * np.pi * hz * np.arange(n) / sr)
    pcm = (np.clip(x, -1, 1) * 32767).astype("<i2")
    with wave.open(out, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes(pcm.tobytes())


def js_list(v):
    return "[" + ", ".join(f"{x:g}" for x in v) + "]"


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("project", help="videos/<slug>")
    ap.add_argument("--audio", help="the song file (relative to the project or absolute)")
    ap.add_argument("--cut", type=float, help="song time where the film starts (default: one beat before the first sung word's beat)")
    ap.add_argument("--len", dest="length", type=float, help="film length in seconds (default: to the song's end)")
    ap.add_argument("--lag", type=float, default=0.0, help="seconds the file plays later than Suno's analysis says (see the check)")
    ap.add_argument("--measure", action="store_true", help="no analysis.json: measure the beats in --audio")
    ap.add_argument("--bpm", type=float, help="with --measure: the tempo, when it is outside 70–140 BPM or read as double/half")
    ap.add_argument("--downbeat", type=int, help="which film beat is bar 0's downbeat, when the clicks say the guess is wrong")
    ap.add_argument("--clicks", action="store_true", help="also write review/beat_clicks.wav (needs --audio)")
    a = ap.parse_args()

    P = a.project
    song_dir = os.path.join(P, "assets", "song")
    path_in = lambda f: f if os.path.isabs(f) else os.path.join(P, f)
    audio = path_in(a.audio) if a.audio else None
    if audio and not os.path.exists(audio):
        sys.exit(f"no file at {audio}")

    words, lyric_source = None, None
    al_path = os.path.join(song_dir, "alignment.json")
    if os.path.exists(al_path):
        words, lyric_source = json.load(open(al_path, encoding="utf-8"))["words"], "Suno's lyric alignment"
    elif audio:
        words = srt_words(audio)
        lyric_source = "the lyric stream in the file" if words else None
    lines, sections = lines_from_words(words, a.lag) if words else ([], {})

    an = {}
    if a.measure:
        if not audio:
            sys.exit("--measure needs --audio")
        times, strength, bpm = beats_measured(audio, a.bpm)
        phase = downbeat_phase(times, strength, list(sections.values()), 4)
        beats = [(t + a.lag, (i - phase) % 4 + 1) for i, t in enumerate(times)]
        suno_secs, source, key = [], "beats measured in the file", None
    else:
        an_path = os.path.join(song_dir, "analysis.json")
        if not os.path.exists(an_path):
            sys.exit(f"no {an_path}: save Suno's audio-analysis result there (references/song.md), or use --audio … --measure")
        an = json.load(open(an_path, encoding="utf-8"))
        beats, suno_secs = beats_from_analysis(an, a.lag)
        bpm, source, key = an.get("bpm"), "Suno's audio-analysis", an.get("key")
    per_bar = int(an.get("time_signature") or 4)

    song_t = [t for t, _ in beats]
    first_word = lines[0]["chars"][0] if lines else None
    if a.cut is not None:
        cut = a.cut
    elif first_word is not None:
        j = min(range(len(song_t)), key=lambda i: abs(song_t[i] - first_word))
        cut = song_t[j - 1] if j else max(0.0, song_t[0] - median_gap(song_t))
    else:
        cut = 0.0
        print("no sung lines found, so the film starts at the song's 0 s; pass --cut to start elsewhere")

    film = [(round(t - cut, 3) + 0.0, pos) for t, pos in beats if t - cut > -0.02]
    bt = [t for t, _ in film]
    down = a.downbeat if a.downbeat is not None else next((i for i, (_, pos) in enumerate(film) if pos == 1), 0)
    duration = an.get("duration_s")
    if duration is None and audio:
        duration = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", audio],
                                        capture_output=True, text=True, check=True).stdout)
    song_end = round(duration + a.lag - cut, 3) if duration else None
    length = a.length or song_end or (bt[-1] + 1.0)

    kept = []
    for ln in lines:
        chars = [round(t - cut, 3) for t in ln["chars"]]
        if chars[0] < 0:
            continue
        if chars[0] < length:
            kept.append({"t": chars[0], "end": round(ln["end"] - cut, 3), "sung": ln["text"], "chars": chars, "check": ln["check"]})
    # a shout of one or two syllables right before a line (冬！) joins that line instead of flashing on its own
    for i in range(len(kept) - 2, -1, -1):
        shout, line = kept[i], kept[i + 1]
        if len(shout["chars"]) <= 2 and line["t"] - shout["chars"][-1] < 0.3:
            line.update(t=shout["t"], sung=shout["sung"] + " " + line["sung"], chars=shout["chars"] + line["chars"],
                        check=shout["check"] or line["check"])
            del kept[i]
    sec_film = {k: round(v - cut, 3) for k, v in sections.items() if v - cut >= 0}

    os.makedirs(os.path.join(P, "js"), exist_ok=True)
    os.makedirs(os.path.join(P, "content"), exist_ok=True)
    name = os.path.basename(os.path.normpath(P))
    meta = {"source": source, "audio_id": an.get("audio_id"), "song": os.path.relpath(audio, P) if audio else None, "cut": round(cut, 5),
            "lag": a.lag, "bpm": bpm, "key": key, "beats_per_bar": per_bar, "downbeat": down,
            "first_word": kept[0]["t"] if kept else None, "song_end": song_end, "beats": bt, "sections": sec_film,
            "song_sections": [[round(s - cut, 3), round(e - cut, 3), lab] for s, e, lab in suno_secs if e - cut > 0]}
    json.dump(meta, open(os.path.join(P, "assets", "beatmap.json"), "w", encoding="utf-8"), ensure_ascii=False)
    desc = ", ".join(x for x in (f"{bpm:g} BPM" if bpm else "", key or "", f"{per_bar} beats a bar") if x)
    first = f"; the first sung word is at {kept[0]['t']:.2f}" if kept else ""
    with open(os.path.join(P, "js", "beats.js"), "w", encoding="utf-8") as f:
        f.write(f"/* 《{name}》's beats in film time, from {source} (scripts/song_map.py): {desc}.\n"
                f"   The film starts {cut:.5f} s into the song (film t = song t − {cut:.5f}){first}. VZ.G (js/lib.js) reads these:\n"
                f"   bar(0) is BEATS[BEAT_DOWN], beat(-1) the pickup before it. Rewritten by song_map.py; don't edit by hand. */\n"
                f"window.BEAT_CUT = {cut:.5f};\n"
                f"window.BEATS = {js_list(bt)};\n"
                f"window.BEAT_DOWN = {down};\n"
                f"window.BEATS_PER_BAR = {per_bar};\n"
                f"window.SECTIONS = {json.dumps(sec_film, ensure_ascii=False)};\n")
    json.dump(kept, open(os.path.join(P, "content", "lyric_timing.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)

    # narration draft: each sung line on screen from when it is sung. Followed closely by the next line, it stays whole until
    # its last character has filled (or the next line enters, if that is sooner), then fades in 0.15–0.55 s, dissolving into
    # the next when they are tight; otherwise it holds 1.6 s and fades as usual.
    sec_sorted = sorted(sec_film.items(), key=lambda kv: kv[1])
    hook_end = sec_sorted[1][1] if len(sec_sorted) > 1 and sec_sorted[0][0].startswith("hook") else None
    rows = []
    for i, ln in enumerate(kept):
        nxt, last = (kept[i + 1]["t"] if i + 1 < len(kept) else None), ln["chars"][-1]
        if nxt is not None and nxt - ln["end"] < 1.6:
            if nxt - last >= 0.75:
                out, fade = nxt - 0.02, 0.55
            else:
                start = min(last + 0.1, nxt)
                fade = round(min(0.55, max(0.15, nxt - 0.02 - start)), 2)
                out = start + fade
        else:
            out, fade = ln["end"] + 1.6, 0.55
        out = round(min(out, length), 3)
        t = 0.01 if i == 0 and ln["t"] < 1.5 else ln["t"]
        opts = (', size: "hook"' if hook_end is not None and ln["t"] < hook_end else "") + (f", fade: {fade:g}" if fade < 0.55 else "")
        sing = js_list(round(c, 2) for c in ln["chars"])
        note = "  // check by ear: the alignment was unsure here" if ln["check"] else ""
        rows.append(f'  {{ t: {t:g}, out: {out:g}, in: 0.15{opts}, lines: [{{ at: {t:g}, text: {json.dumps(ln["sung"], ensure_ascii=False)}, '
                    f'sing: {sing} }}] }},{note}')
    with open(os.path.join(P, "js", "narration.song.js"), "w", encoding="utf-8") as f:
        f.write(f"/* Draft subtitles from {lyric_source or 'no lyric timing'} (scripts/song_map.py; film t = song t − {cut:.5f}). Each sung line\n"
                "   fills in as it is sung: sing lists the film time of every sung character. To use it: mark one keyword per line with [ ],\n"
                "   show the right characters where the lyrics spelled a homophone for the singer (keep the count), check the hook's size,\n"
                "   save it as js/narration.js, and run check_narration.py on it (references/song.md). */\n"
                "window.NARRATION = [\n" + "\n".join(rows) + "\n];\n")

    print(f"{name}: {desc} ({source}); {len(bt)} beats in the film")
    if first_word is not None:
        print(f"first sung word at {first_word:.3f} s of the song → the film starts at {cut:.5f}"
              f"{' (one beat before its beat)' if a.cut is None else ''}")
    print(f"bar 0 = film {bt[down]:.3f} s (beat {down}{', after a pickup' if down else ''}); beat ≈ {median_gap(bt):.4f} s")
    if sec_film:
        print("sections (film): " + " · ".join(f"{k} {v:.2f}" for k, v in sec_sorted))
    if meta["song_sections"]:
        print("Suno's sections (film): " + " · ".join(f"{lab} {s:.1f}–{e:.1f}" for s, e, lab in meta["song_sections"]))
    if kept:
        flagged = sum(ln["check"] for ln in kept)
        print(f"{len(kept)} sung lines from {lyric_source}{f', {flagged} to check by ear' if flagged else ''}")
        last = max(ln["end"] for ln in kept)
        bar_len = per_bar * median_gap(bt)
        after = next((t for t in bt[down::per_bar] if t >= last + 0.5 * bar_len), None)
        if after is not None:
            end_at = round(after + 2 * bar_len, 2)
            print(f"the last sung word ends at {last:.2f}; the song ends at {song_end}. An end card on the downbeat at {after:.2f}"
                  f" held two bars → --len {end_at} (the last {FADE} s fade)")
    else:
        print("no lyric timing: save Suno's audio-lyrics-alignment result as assets/song/alignment.json, or time the lines by ear")

    wrote = ["assets/beatmap.json", "js/beats.js", "content/lyric_timing.json", "js/narration.song.js"]
    if audio:
        try:
            lag, gain = check_lag(audio, [t + cut for t in bt])
            if abs(lag) >= 0.03 and gain >= 1.1:
                print(f"CHECK the file's beats sit {lag * 1000:+.0f} ms from the beat map (a {gain:.2f}× better fit): rerun with --lag {a.lag + lag:.3f}")
            else:
                print(f"the file's onsets sit on the beat map (best shift {lag * 1000:+.0f} ms, within the noise)")
        except ImportError:
            print("(numpy not found: run with uv run --with numpy to check the file against the beat map)")
        cut_audio(audio, os.path.join(P, "assets", "bgm.wav"), cut, length)
        wrote.append(f"assets/bgm.wav ({length:.2f} s)")
        if a.clicks:
            os.makedirs(os.path.join(P, "review"), exist_ok=True)
            write_clicks(os.path.join(P, "assets", "bgm.wav"), os.path.join(P, "review", "beat_clicks.wav"), bt, down, per_bar)
            wrote.append("review/beat_clicks.wav")
    print("wrote " + ", ".join(wrote))
    print(f"next: set data-duration=\"{length:g}\" on #root and the audio tags in index.html (src assets/bgm.wav), "
          "then edit js/narration.song.js into js/narration.js")


if __name__ == "__main__":
    main()
