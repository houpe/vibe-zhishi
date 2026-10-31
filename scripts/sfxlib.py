#!/usr/bin/env python3
"""Procedural foley for the vibe-zhishi episodes.

Recordings (Openverse, the bundled library) are better for anything that exists in the world: fire, sea, wind, paper.
This module makes the sounds a library cannot give, because they follow the picture exactly or they *are* the maths:
a red-hot pen drawing, brass ticks on a turning ring, a plucked wire tuned to a harmonic, a sine growing into a
square wave as circles arrive. Every generator is deterministic (seeded) and returns float32 at SR, mono (n,) or
stereo (n, 2). Levels are left to the mixer (sfx_mix.py), which normalises and places cues.

Run through the mixer: uv run --with numpy --with scipy python sfx_mix.py cues.json out.wav
"""
import numpy as np
from scipy import signal

SR = 48000
TAU = 2 * np.pi


# ---------- basics ----------
def t_axis(dur):
    return np.arange(int(round(dur * SR)), dtype=np.float64) / SR


def rng(seed):
    return np.random.default_rng(int(seed) & 0xFFFFFFFF)


def db(x):
    return 10 ** (x / 20)


def _sos(kind, fc, order=2):
    btype = {"lp": "lowpass", "hp": "highpass", "bp": "bandpass"}[kind]
    if kind == "bp":
        fc = [max(12.0, float(fc[0])), min(SR / 2 - 200.0, float(fc[1]))]
    else:
        fc = min(max(12.0, float(fc)), SR / 2 - 200.0)
    return signal.butter(order, fc, btype=btype, fs=SR, output="sos")


def filt(x, kind, fc, order=2):
    """Butterworth filter. kind: lp | hp | bp. fc: Hz, or (lo, hi) for bp."""
    if x.ndim == 2:
        return np.stack([filt(x[:, c], kind, fc, order) for c in range(x.shape[1])], 1)
    return signal.sosfilt(_sos(kind, fc, order), x).astype(np.float32)


def noise(dur, seed, color="white"):
    n = int(round(dur * SR))
    x = rng(seed).standard_normal(n).astype(np.float32)
    if color == "pink":  # Paul Kellet's economical pink filter
        b = [0.049922035, -0.095993537, 0.050612699, -0.004408786]
        a = [1, -2.494956002, 2.017265875, -0.522189400]
        x = signal.lfilter(b, a, x).astype(np.float32)
    elif color == "brown":
        x = np.cumsum(x)
        x = x - np.linspace(x[0], x[-1], len(x))
    return (x / (np.max(np.abs(x)) + 1e-9)).astype(np.float32)


def smoothstep(a, b, t):
    x = np.clip((t - a) / (b - a), 0, 1)
    return x * x * (3 - 2 * x)


def io(a, b, t):  # the kit's K.io (quadratic in-out), so sound can follow the picture's easing exactly
    x = np.clip((t - a) / (b - a), 0, 1)
    return np.where(x < 0.5, 2 * x * x, 1 - (-2 * x + 2) ** 2 / 2)


def fade(x, fi=0.0, fo=0.0):
    n = len(x)
    t = np.arange(n) / SR
    e = np.ones(n, np.float32)
    if fi > 0:
        e *= np.clip(t / fi, 0, 1) ** 0.6
    if fo > 0:
        e *= np.clip((n / SR - t) / fo, 0, 1) ** 0.6
    return (x.T * e).T if x.ndim == 2 else x * e


def slow_lfo(dur, seed, rates=(0.07, 0.19, 0.41), depth=1.0):
    """A sum of three slow sines with random phases: an organic wander in -1..1, no repetition the ear can catch."""
    t = t_axis(dur)
    r = rng(seed)
    v = sum(np.sin(TAU * f * t + r.uniform(0, TAU)) * w for f, w in zip(rates, (0.5, 0.3, 0.2)))
    return (v * depth).astype(np.float32)


def pan(x, p=0.0):
    """Equal-power pan of a mono signal; p in -1 (left) .. 1 (right). Stereo input is passed through."""
    if x.ndim == 2:
        return x
    a = (p + 1) / 2 * np.pi / 2
    return np.stack([x * np.cos(a), x * np.sin(a)], 1).astype(np.float32)


def widen(x, ms=9.0, mix=1.0):
    """Mono → stereo with a short inter-channel delay (Haas): width without changing the sound."""
    if x.ndim == 2:
        return x
    d = int(ms * SR / 1000)
    r = np.concatenate([np.zeros(d, np.float32), x[:-d]]) if d < len(x) else x
    return np.stack([x, x * (1 - mix) + r * mix], 1).astype(np.float32)


def peak_norm(x, dbfs=-3.0):
    p = np.max(np.abs(x)) + 1e-9
    return (x * (db(dbfs) / p)).astype(np.float32)


# ---------- metal, wood, wire ----------
def modal(dur, freqs, decays, amps, seed=0, strike=0.004, strike_band=(1500, 9000)):
    """A struck object: decaying sines at inharmonic ratios plus a short noise strike."""
    t = t_axis(dur)
    x = np.zeros_like(t)
    r = rng(seed)
    for f, d, a in zip(freqs, decays, amps):
        x += a * np.sin(TAU * f * t + r.uniform(0, TAU)) * np.exp(-t / d)
    sl = strike * 3
    st = filt(noise(sl, seed + 11), "bp", strike_band) * np.exp(-t_axis(sl) / strike)
    m = min(len(st), len(x))
    x[:m] += st[:m] * 0.6 * max(amps)
    return x.astype(np.float32)


def brass_tick(seed, size=1.0):
    """A ratchet tick on a brass ring. size > 1 is a bigger ring (lower)."""
    r = rng(seed)
    base = 2600 / size * r.uniform(0.86, 1.14)
    return modal(0.09, [base, base * 1.52, base * 2.31, base * 3.7], [0.018, 0.012, 0.008, 0.005], [1, 0.6, 0.35, 0.2], seed)


def pulley_clunk(seed):
    """A heavier wood-and-brass knock, for pulleys and drums."""
    r = rng(seed)
    f = r.uniform(240, 420)
    x = modal(0.35, [f, f * 1.9, f * 2.7], [0.08, 0.05, 0.03], [1, 0.5, 0.25], seed, strike=0.006)
    th = filt(noise(0.06, seed + 7), "lp", 260) * np.exp(-t_axis(0.06) / 0.015)
    x[: len(th)] += th * 1.4
    return x.astype(np.float32)


def settle(seed, size=1.0):
    """A warm low metal settle, for when a drawing completes: low modes plus a brief air swell."""
    x = modal(1.6, [120 / size, 183 / size, 310 / size, 470 / size], [0.55, 0.35, 0.22, 0.12], [1, 0.55, 0.3, 0.15], seed, strike=0.01, strike_band=(300, 2500))
    sw = filt(noise(0.5, seed + 3), "lp", 1400) * (np.sin(np.pi * t_axis(0.5) / 0.5) ** 2) * 0.35
    x[: len(sw)] += sw
    return x.astype(np.float32)


def karplus(freq, dur, seed, bright=0.5, vel=1.0):
    """A plucked wire (Karplus-Strong). bright 0..1 is the pick's position and hardness; vel 0..1 how hard."""
    n = int(dur * SR)
    N = max(2, int(round(SR / freq)))
    r = rng(seed)
    buf = r.uniform(-1, 1, N).astype(np.float32)
    buf = filt(buf, "lp", 1200 + 7000 * bright * (0.4 + 0.6 * vel))
    loss = 0.986 + 0.012 * bright  # higher = longer sustain
    periods = n // N + 2
    out = np.empty(periods * N, np.float32)
    last = 0.0
    for k in range(periods):
        out[k * N : (k + 1) * N] = buf
        prevs = np.concatenate(([last], buf[:-1]))
        last = float(buf[-1])
        buf = (loss * 0.5 * (buf + prevs)).astype(np.float32)
    return (out[:n] * vel).astype(np.float32)


# ---------- the maths, audible ----------
def additive(f0, dur, schedule, lp=7000.0):
    """A sine growing into a square wave. schedule = [(t, count)]: a piecewise-linear number of odd harmonics
    present at time t (clip seconds); each new harmonic fades in over its own fraction so nothing clicks.
    Amplitudes are 1/m for harmonic m (the Fourier series of the square wave), which is the point."""
    t = t_axis(dur)
    cnt = np.interp(t, [s[0] for s in schedule], [s[1] for s in schedule])
    x = np.zeros_like(t)
    for k in range(1, int(np.ceil(cnt.max())) + 1):
        m = 2 * k - 1
        f = f0 * m
        if f > lp:
            break
        w = np.clip(cnt - (k - 1), 0, 1)
        w = w * w * (3 - 2 * w)
        x += (w / m) * np.sin(TAU * f * t)
    return (x * 4 / np.pi).astype(np.float32)


def chord(freqs, dur, attack=0.8, release=1.2, seed=0, breath=0.15):
    """A soft sustained chord (sine with faint 2nd and 3rd partials) with a slow attack; a little filtered breath under it."""
    t = t_axis(dur)
    x = np.zeros_like(t)
    r = rng(seed)
    for f in freqs:
        ph = r.uniform(0, TAU)
        x += np.sin(TAU * f * t + ph) + 0.22 * np.sin(TAU * 2 * f * t + ph) + 0.08 * np.sin(TAU * 3 * f * t)
    env = np.minimum(np.clip(t / attack, 0, 1) ** 1.5, np.clip((dur - t) / release, 0, 1) ** 1.5)
    br = filt(noise(dur, seed + 5, "pink"), "bp", (min(freqs) * 0.8, max(freqs) * 2.2)) * breath
    return ((x / len(freqs) + br) * env).astype(np.float32)


# ---------- textures ----------
def crackle(dur, seed, rate=20.0, band=(2000, 9000), length=(0.005, 0.03), rate_env=None, amp_env=None):
    """Random short bursts (fire, sparks, dust). rate_env / amp_env: [(t, factor)] over clip seconds."""
    n = int(round(dur * SR))
    r = rng(seed)
    out = np.zeros(n, np.float32)
    t = 0.0
    while True:
        rr = rate * (np.interp(t, [p[0] for p in rate_env], [p[1] for p in rate_env]) if rate_env else 1.0)
        t += r.exponential(1 / max(rr, 1e-3))
        if t >= dur:
            break
        L = r.uniform(*length)
        m = int(L * SR)
        i = int(t * SR)
        if m < 4 or i >= n:
            continue
        b = filt(noise(L + 0.004, int(r.integers(1 << 30))), "bp", band)[:m] * np.exp(-np.arange(m) / SR / (L / 3))
        a = r.uniform(0.3, 1.0) * (np.interp(t, [p[0] for p in amp_env], [p[1] for p in amp_env]) if amp_env else 1.0)
        seg = out[i : i + m]
        seg += b[: len(seg)] * a
    return out


def pen_hiss(dur, seed, wander=0.6):
    """A red-hot pen drawing: a thin hiss that breathes, with fine sparks riding on it."""
    x = filt(noise(dur, seed), "bp", (1800, 9000), 2)
    a = 1 + wander * slow_lfo(dur, seed + 1, rates=(0.37, 1.1, 2.9))
    cr = crackle(dur, seed + 2, rate=18, band=(3000, 11000), length=(0.004, 0.02))
    return (x * a * 0.5 + cr * 0.8).astype(np.float32)


def sparks(dur, seed, rate=26.0, rate_env=None):
    """Sparks flying off a nib: brighter, sparser crackle."""
    return crackle(dur, seed, rate=rate, band=(3500, 12000), length=(0.003, 0.012), rate_env=rate_env)


def fire(dur, seed):
    """A forge: crackle, a few bigger pops, a low breathing rumble."""
    c = crackle(dur, seed, rate=24, band=(1200, 7000), length=(0.006, 0.04))
    pops = crackle(dur, seed + 1, rate=1.6, band=(300, 2500), length=(0.02, 0.06))
    t = t_axis(dur)
    rum = filt(noise(dur, seed + 2, "brown"), "lp", 160) * (0.7 + 0.3 * slow_lfo(dur, seed + 3, rates=(0.21, 0.5, 1.3)))
    return (c * 0.6 + pops * 0.9 + rum * 0.9).astype(np.float32)


def sea(dur, seed, period=8.5):
    """Night surf: a far layer and a near wash, each swelling on its own slow cycle, foam hiss on the break."""
    t = t_axis(dur)
    r = rng(seed)
    far = filt(noise(dur, seed, "pink"), "lp", 900)
    near = filt(noise(dur, seed + 1, "pink"), "bp", (300, 3200))
    foam = filt(noise(dur, seed + 2), "hp", 2200)
    s1 = np.sin(TAU * t / period + r.uniform(0, TAU)) ** 2
    s2 = np.sin(TAU * t / (period * 1.37) + r.uniform(0, TAU)) ** 2
    ds = np.clip(np.gradient(s2) * SR, 0, None)
    ds = ds / (ds.max() + 1e-9)
    return (far * (0.5 + 0.5 * s1) + near * s2 * 0.7 + foam * ds * 0.35).astype(np.float32)


def wind(dur, seed):
    """Cold wind: band-passed noise whose centre wanders, swelling and dying."""
    n = int(round(dur * SR))
    base = noise(dur, seed)
    centre = 420 * 2 ** (0.9 * slow_lfo(dur, seed + 1, rates=(0.05, 0.13, 0.31)))
    # approximate a wandering band-pass by crossfading three fixed bands
    bands = [filt(base, "bp", (160, 360), 2), filt(base, "bp", (330, 760), 2), filt(base, "bp", (700, 1600), 2)]
    c = np.log2(centre / 250)
    w0 = np.clip(1 - np.abs(c - 0), 0, 1)
    w1 = np.clip(1 - np.abs(c - 1), 0, 1)
    w2 = np.clip(1 - np.abs(c - 2), 0, 1)
    x = bands[0] * w0 + bands[1] * w1 + bands[2] * w2
    amp = 0.55 + 0.45 * slow_lfo(dur, seed + 2, rates=(0.09, 0.23, 0.6))
    return (x * amp).astype(np.float32)


def room_tone(dur, seed, hum_hz=0.0):
    """A quiet workshop: pink noise rolled off, an optional faint hum."""
    x = filt(noise(dur, seed, "pink"), "lp", 500) * 0.8
    if hum_hz:
        t = t_axis(dur)
        x += 0.12 * np.sin(TAU * hum_hz * t) + 0.05 * np.sin(TAU * 2 * hum_hz * t)
    return x.astype(np.float32)


def swell(dur, seed, f_lo=250.0, f_hi=7000.0, curve=2.5, sub_hz=0.0):
    """An air swell: noise whose brightness and level rise to the end (for a bloom or a reveal)."""
    t = t_axis(dur)
    u = np.clip(t / dur, 0, 1)
    base = noise(dur, seed)
    lo = filt(base, "lp", f_lo)
    mid = filt(base, "bp", (f_lo, (f_lo * f_hi) ** 0.5))
    hi = filt(base, "bp", ((f_lo * f_hi) ** 0.5, f_hi))
    x = lo * (1 - u) + mid * (1 - np.abs(u - 0.5) * 2) + hi * u
    x *= u**curve
    if sub_hz:
        x += 0.8 * np.sin(TAU * sub_hz * t) * u**4
    return x.astype(np.float32)


def rumble(dur, seed, fc=90.0, decay=1.6, thump_hz=42.0):
    """A deep quake: brown noise under a lowpass, decaying, with a sub thump at the start."""
    t = t_axis(dur)
    x = filt(noise(dur, seed, "brown"), "lp", fc) * np.exp(-t / decay) * np.clip(t / 0.05, 0, 1)
    x += 0.6 * np.sin(TAU * thump_hz * t) * np.exp(-t / 0.6)
    return x.astype(np.float32)


def gliss_noise(dur, seed, path, bw=0.5, amp_path=None):
    """Band-passed noise whose centre follows path = [(t, hz)]; bw is the band width in octaves."""
    t = t_axis(dur)
    base = noise(dur, seed)
    centre = np.interp(t, [p[0] for p in path], [p[1] for p in path])
    # crossfade between log-spaced fixed bands
    edges = 2 ** np.arange(np.log2(min(centre) / 2), np.log2(max(centre) * 2) + 1, 1.0)
    x = np.zeros_like(base)
    lc = np.log2(centre)
    for e in edges:
        band = filt(base, "bp", (e * 2 ** (-bw / 2), e * 2 ** (bw / 2)), 2)
        x += band * np.clip(1 - np.abs(lc - np.log2(e)), 0, 1)
    if amp_path:
        x *= np.interp(t, [p[0] for p in amp_path], [p[1] for p in amp_path])
    return x.astype(np.float32)


def hum(dur, seed, f0=48.0, harmonics=(1, 0.5, 0.3), am=0.25):
    """A running machine: a low harmonic hum with slow amplitude movement and a little lowpassed noise."""
    t = t_axis(dur)
    x = sum(a * np.sin(TAU * f0 * (i + 1) * t) for i, a in enumerate(harmonics))
    x = x * (1 + am * slow_lfo(dur, seed, rates=(0.3, 0.8, 1.9)))
    x += 0.4 * filt(noise(dur, seed + 1, "pink"), "lp", 220)
    return x.astype(np.float32)


def dust(dur, seed, rate=14.0, rate_env=None, amp_env=None):
    """Stardust: tiny very high bursts, nothing tonal."""
    return crackle(dur, seed, rate=rate, band=(6000, 14000), length=(0.002, 0.008), rate_env=rate_env, amp_env=amp_env)


def scratch(dur, seed, drive=None):
    """A pen on a paper drum: a scratchy band modulated by the signal's own movement (drive = [(t, 0..1)])."""
    x = filt(noise(dur, seed), "bp", (900, 3400), 2)
    t = t_axis(dur)
    a = 0.5 + 0.5 * slow_lfo(dur, seed + 1, rates=(2.1, 4.7, 9.3))
    if drive:
        a = a * (0.4 + 0.6 * np.interp(t, [p[0] for p in drive], [p[1] for p in drive]))
    return (x * a).astype(np.float32)


# ---------- instrument notes in the BGM's key (卡点 accents, beat.md §6) ----------
# The campaign BGM is F major, with F-minor colour in the intro (0–17 s) and the dip (77–94 s). F, C and G belong to
# both and are safe anywhere; A and D (completing the major pentatonic) only in the two main sections. A note in key
# on a beat sounds like part of the music instead of an effect on top of it.
SAFE = ["F", "C", "G"]
PENTA = ["F", "G", "A", "C", "D"]
_SEMI = {"C": 0, "C#": 1, "Db": 1, "D": 2, "D#": 3, "Eb": 3, "E": 4, "F": 5, "F#": 6, "Gb": 6, "G": 7, "G#": 8, "Ab": 8,
         "A": 9, "A#": 10, "Bb": 10, "B": 11}


def note_hz(note):
    """'F3' → 174.61, 'C5' → 523.25. A number passes through."""
    if isinstance(note, (int, float)):
        return float(note)
    name, octave = note[:-1], int(note[-1])
    return 440.0 * 2 ** ((_SEMI[name] + 12 * (octave + 1) - 69) / 12)


def bell(note="C5", dur=2.4, seed=0, bright=0.5):
    """A celesta / music-box note: a near-harmonic struck bar with a soft felt strike. For a reveal, a number, a star."""
    f = note_hz(note)
    ratios, decays, amps = [1, 2.0, 3.0, 4.02, 5.4], [0.9, 0.45, 0.25, 0.14, 0.08], [1, 0.32 * bright + 0.1, 0.18 * bright, 0.12 * bright, 0.05 * bright]
    x = modal(dur, [f * r for r in ratios], [d * dur / 2.4 for d in decays], amps, seed, strike=0.002, strike_band=(2500, 9000))
    return (x * np.clip(t_axis(dur) / 0.003, 0, 1)).astype(np.float32)


def pluck(note="F3", dur=2.0, seed=0, bright=0.45, vel=0.8):
    """A plucked string on a note name (guqin-ish when low and dark, harp-ish when high and bright)."""
    return karplus(note_hz(note), dur, seed, bright=bright, vel=vel)


def soft_piano(note="A4", dur=2.6, seed=0, vel=0.7):
    """A felt-piano note: slightly stretched partials, a fast attack, a long two-stage decay, a little hammer thump."""
    f = note_hz(note)
    t = t_axis(dur)
    x = np.zeros_like(t)
    r = rng(seed)
    for m in range(1, 9):
        fm = f * m * np.sqrt(1 + 0.0004 * m * m)
        if fm > 9000:
            break
        a = (vel ** (0.6 + 0.15 * m)) / m ** 1.3
        x += a * np.sin(TAU * fm * t + r.uniform(0, TAU)) * (0.65 * np.exp(-t / (0.35 + 0.9 / m)) + 0.35 * np.exp(-t / (1.8 / m ** 0.5)))
    th = filt(noise(0.04, seed + 9), "lp", 900) * np.exp(-t_axis(0.04) / 0.008) * 0.3 * vel
    x[: len(th)] += th
    return (x * np.clip(t / 0.004, 0, 1)).astype(np.float32)


GENERATORS = {
    "brass_tick": brass_tick, "pulley_clunk": pulley_clunk, "settle": settle, "karplus": karplus, "additive": additive,
    "chord": chord, "crackle": crackle, "pen_hiss": pen_hiss, "sparks": sparks, "fire": fire, "sea": sea, "wind": wind,
    "room_tone": room_tone, "swell": swell, "rumble": rumble, "gliss_noise": gliss_noise, "hum": hum, "dust": dust,
    "scratch": scratch, "modal": modal, "bell": bell, "pluck": pluck, "soft_piano": soft_piano,
}
