/* Vibe 知识视频 starter — shared drawing, camera and narration helpers.
   Everything here is deterministic: seeded PRNG only, no clocks.
   Edit VZ.C per episode: one accent that belongs to the key concept, plus a cool/warm supporting pair. */
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const VZ = (window.VZ = {});

  VZ.C = {
    bg: "#06070C", raise: "#0E1018", fg: "#ECE5D6", dim: "#9C9A93", note: "#85837C",
    accent: "#E8C277", accentHot: "#FFF1CC", cool: "#BFD6D9", warm: "#8A6B48", ember: "#B5432A", seal: "#C23B2A", grey: "#8D9196",
    sung: "#F2B49A",   // karaoke: a sung character turns this colour (a sung keyword turns accent); fg must match .narr .ln in index.html
  };

  VZ.rng = function (seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  VZ.shade = function (hex, k) {
    const n = parseInt(hex.slice(1), 16);
    return "#" + [(n >> 16) & 255, (n >> 8) & 255, n & 255]
      .map(v => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, "0")).join("");
  };
  /* The beat grid (references/beat.md): write scene times as VZ.G.bar(9) or VZ.G.beat(37), not 38.4.
     bar(n) is a downbeat (the 重拍); beat(n) counts beats from bar 0 (beat(-1) is a pickup before it); half(n) is a half-bar, e8(n) an
     eighth; fractions interpolate. beats(n) is a duration of n beats, snap(t, "bar" | "half" | "beat" | "e8") the nearest grid point,
     index(t) the beat number of a time, S the sections.
     With js/beats.js empty this is the campaign BGM: a beat every 1.063 s, a bar every 4.251 s, from 0.092 s; S.title = bar 4 = 17.10
     (lift), S.dip = bar 18 = 76.62, S.twist = bar 22 = 93.62 (lift), S.end = bar 37 = 157.39 (the music stops).
     For a song or any other track, scripts/song_map.py writes the beats measured in it into js/beats.js (references/song.md), and the
     same calls read those. */
  VZ.G = (function () {
    const R = v => Math.round(v * 1000) / 1000, M = window.BEATS_PER_BAR || 4;
    const raw = Array.isArray(window.BEATS) && window.BEATS.length > 1 ? window.BEATS : null, N = raw ? raw.length : 0;
    const D = raw ? window.BEAT_DOWN || 0 : 0;
    const P = raw ? raw.slice(1).map((b, i) => b - raw[i]).sort((a, b) => a - b)[(N - 1) >> 1] : 2 * 0.53142;
    const B0 = raw ? raw[D] : 0.092;
    const beat = n => {
      if (!raw) return R(B0 + n * P);
      const i = n + D;
      if (i <= 0) return R(raw[0] + i * P);
      if (i >= N - 1) return R(raw[N - 1] + (i - N + 1) * P);
      const k = Math.floor(i);
      return R(raw[k] + (i - k) * (raw[k + 1] - raw[k]));
    };
    const index = t => {
      if (!raw) return (t - B0) / P;
      if (t <= raw[0]) return (t - raw[0]) / P - D;
      if (t >= raw[N - 1]) return N - 1 + (t - raw[N - 1]) / P - D;
      let lo = 0, hi = N - 1;
      while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (raw[mid] <= t) lo = mid; else hi = mid; }
      return lo + (t - raw[lo]) / (raw[lo + 1] - raw[lo]) - D;
    };
    const step = { e8: 0.5, beat: 1, half: M / 2, bar: M };
    return {
      BEAT: P, BAR: M * P, E8: P / 2, B0, M,
      beat, bar: n => beat(M * n), half: n => beat((M / 2) * n), e8: n => beat(n / 2),
      beats: n => R(n * P),   // a duration of n beats
      index,
      snap: (t, unit) => { const s = step[unit || "beat"]; return beat(Math.round(index(t) / s) * s); },
      S: window.SECTIONS || (raw ? {} : { title: beat(4 * M), dip: beat(18 * M), twist: beat(22 * M), end: beat(37 * M) }),
    };
  })();

  VZ.clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
  VZ.smooth = (a, b, t) => { const x = VZ.clamp01((t - a) / (b - a)); return x * x * (3 - 2 * x); };
  VZ.mix = (a, b, k) => a + (b - a) * k;

  VZ.s = function (tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };
  VZ.h = function (tag, attrs, parent, html) {
    const e = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      if (k === "style" && typeof attrs[k] === "object") Object.assign(e.style, attrs[k]);
      else e.setAttribute(k, attrs[k]);
    }
    if (html !== undefined) e.innerHTML = html;
    if (parent) parent.appendChild(e);
    return e;
  };
  /* An absolutely positioned HTML text block. */
  VZ.txt = function (parent, cls, x, y, html, style) {
    return VZ.h("div", { class: "abs " + cls, style: Object.assign({ left: x + "px", top: y + "px", whiteSpace: "nowrap" }, style || {}) }, parent, html);
  };
  VZ.svgText = function (parent, x, y, str, attrs) {
    const e = VZ.s("text", Object.assign({ x, y }, attrs || {}), parent);
    e.textContent = str;
    return e;
  };

  /* A full-frame SVG with the shared gradient set, ids prefixed per scene. */
  VZ.stage = function (parent, p, size) {
    const W = (size && size.w) || 1920, H = (size && size.h) || 1080;
    const svg = VZ.s("svg", { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: "stage" }, parent);
    if (size) { svg.style.width = W + "px"; svg.style.height = H + "px"; }
    const defs = VZ.s("defs", {}, svg);
    const grad = (id, type, attrs, stops) => {
      const g = VZ.s(type, Object.assign({ id: p + "-" + id }, attrs), defs);
      stops.forEach(([o, c, a]) => VZ.s("stop", { offset: o, "stop-color": c, "stop-opacity": a === undefined ? 1 : a }, g));
      return g;
    };
    const C = VZ.C;
    grad("accent", "radialGradient", { cx: 0.5, cy: 0.5, r: 0.5 }, [[0, C.accentHot, 0.9], [0.22, C.accent, 0.45], [0.6, C.accent, 0.1], [1, C.accent, 0]]);
    grad("accentSoft", "radialGradient", { cx: 0.5, cy: 0.5, r: 0.5 }, [[0, C.accent, 0.32], [1, C.accent, 0]]);
    grad("cool", "radialGradient", { cx: 0.5, cy: 0.5, r: 0.5 }, [[0, C.cool, 0.26], [1, C.cool, 0]]);
    grad("warm", "radialGradient", { cx: 0.5, cy: 0.5, r: 0.5 }, [[0, C.warm, 0.4], [1, C.warm, 0]]);
    grad("ember", "radialGradient", { cx: 0.5, cy: 0.5, r: 0.5 }, [[0, "#FF8A4C", 0.55], [0.4, C.ember, 0.22], [1, C.ember, 0]]);
    grad("dark", "radialGradient", { cx: 0.5, cy: 0.5, r: 0.5 }, [[0, C.bg, 0.92], [1, C.bg, 0]]);
    grad("sheen", "radialGradient", { cx: 0.5, cy: 0.32, r: 0.62 }, [[0, "#FFFFFF", 0.32], [1, "#FFFFFF", 0]]);
    grad("axis", "linearGradient", { x1: 0, y1: 0, x2: 0, y2: 1 }, [[0, C.accent, 0], [0.08, C.accent, 1], [0.92, C.accent, 1], [1, C.accent, 0]]);
    const gt = VZ.s("filter", { id: p + "-glowT", x: "-60%", y: "-60%", width: "220%", height: "220%" }, defs);
    VZ.s("feGaussianBlur", { stdDeviation: 4, result: "b" }, gt);
    const gm = VZ.s("feMerge", {}, gt);
    ["b", "b", "SourceGraphic"].forEach(k => VZ.s("feMergeNode", { in: k }, gm));
    [2, 4, 8, 16].forEach(sd => {
      const f = VZ.s("filter", { id: p + "-blur" + sd, x: "-50%", y: "-50%", width: "200%", height: "200%" }, defs);
      VZ.s("feGaussianBlur", { stdDeviation: sd }, f);
    });
    const u = id => "url(#" + p + "-" + id + ")";
    return { svg, defs, u, p, grad };
  };

  /* ---------- background sky (static) ---------- */
  VZ.paintSky = function (canvas, seed, opt) {
    opt = opt || {};
    const ctx = canvas.getContext("2d"), R = VZ.rng(seed);
    const g = ctx.createLinearGradient(0, 0, 0, 1080);
    g.addColorStop(0, "#0A0C15"); g.addColorStop(0.6, "#07080E"); g.addColorStop(1, "#05060A");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 1920, 1080);
    const mist = (cx, cy, rx, ry, rgb, a) => {
      ctx.save(); ctx.translate(cx, cy); ctx.scale(1, ry / rx);
      const r = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
      r.addColorStop(0, `rgba(${rgb},${a})`); r.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = r; ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    };
    mist(960, 380, 980, 420, "120,146,160", 0.075);
    mist(960, 1010, 1200, 240, "138,107,72", 0.07);
    const n = opt.count || 700;
    for (let i = 0; i < n; i++) {
      const x = R() * 1920, y = R() * 1000, big = R() < 0.02;
      ctx.fillStyle = big ? `rgba(236,229,214,${0.55 + R() * 0.4})` : `rgba(191,214,217,${0.07 + R() * 0.33})`;
      ctx.beginPath(); ctx.arc(x, y, big ? 1.1 + R() * 0.8 : 0.35 + R() * 0.7, 0, Math.PI * 2); ctx.fill();
    }
  };

  /* ---------- line art + text helpers ---------- */
  VZ.draw = function (tl, path, t, d, ease) {
    const L = path.getTotalLength();
    path.setAttribute("stroke-dasharray", L + " " + L);
    tl.fromTo(path, { attr: { "stroke-dashoffset": L } }, { attr: { "stroke-dashoffset": 0 }, duration: d, ease: ease || "power2.inOut" }, t);
    return L;
  };
  /* Ink bloom for HTML text: out of a soft blur, settling from a hair larger. */
  VZ.ink = function (tl, el, t, opt) {
    opt = opt || {};
    tl.fromTo(el, { opacity: 0, filter: `blur(${opt.blur === undefined ? 14 : opt.blur}px)`, scale: opt.scale || 1.1 },
      { opacity: opt.to === undefined ? 1 : opt.to, filter: "blur(0px)", scale: 1, duration: opt.d || 0.9, ease: "power2.out" }, t);
  };
  VZ.fadeIn = (tl, el, t, d, to) => tl.fromTo(el, { opacity: 0 }, { opacity: to === undefined ? 1 : to, duration: d || 0.6, ease: "power1.out" }, t);
  VZ.fadeTo = (tl, el, from, to, t, d) => tl.fromTo(el, { opacity: from }, { opacity: to, duration: d || 0.6, ease: "power1.inOut", immediateRender: false }, t);

  VZ.seal = function (parent, x, y, size, ch) {
    const d = VZ.h("div", { class: "abs", style: { left: x + "px", top: y + "px", width: size + "px", height: size + "px", background: VZ.C.seal, borderRadius: "5px" } }, parent);
    VZ.h("div", { class: "abs", style: { left: "5px", top: "5px", right: "5px", bottom: "5px", border: "2px solid rgba(246,235,221,0.85)", borderRadius: "3px" } }, d);
    VZ.h("div", { class: "abs kai", style: { left: 0, top: 0, width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: Math.round(size * 0.6) + "px", color: "#F6EBDD", lineHeight: 1 } }, d, ch);
    return d;
  };

  /* A ring that swells and fades n times; driven by a proxy so rewinding never leaves it lit. */
  VZ.pulse = function (tl, ring, t, n, r0, r1, period, peak) {
    const p = { v: 0 };
    tl.fromTo(p, { v: 0 }, { v: n, duration: n * period, ease: "none", onUpdate: () => {
      const f = p.v % 1, done = p.v >= n;
      ring.setAttribute("r", (r0 + (r1 - r0) * (1 - (1 - f) * (1 - f))).toFixed(1));
      ring.setAttribute("opacity", done ? 0 : (Math.sin(Math.PI * f) * (peak || 0.8)).toFixed(3));
    } }, t);
  };

  /* ---------- camera ---------- */
  /* keys[0] is the opening framing; each later key moves (px,py) in world space to screen (sx,sy) at scale s. */
  VZ.camera = function (tl, el, keys) {
    const base = Object.assign({ sx: 960, sy: 540 }, keys[0]);
    const st = { px: base.px, py: base.py, s: base.s, sx: base.sx, sy: base.sy };
    const apply = () => { el.style.transform = `translate(${(st.sx - st.s * st.px).toFixed(2)}px, ${(st.sy - st.s * st.py).toFixed(2)}px) scale(${st.s.toFixed(4)})`; };
    el.style.transformOrigin = "0 0";
    apply();
    let prev = { px: base.px, py: base.py, s: base.s, sx: base.sx, sy: base.sy };
    for (let i = 1; i < keys.length; i++) {
      const k = Object.assign({}, prev, keys[i]);
      const to = { px: k.px, py: k.py, s: k.s, sx: k.sx, sy: k.sy };
      tl.fromTo(st, Object.assign({}, prev), Object.assign({}, to, { duration: k.d, ease: k.ease || "sine.inOut", onUpdate: apply, immediateRender: false }), k.t);
      prev = to;
    }
    return st;
  };

  /* ---------- narration ---------- */
  // groups: [{ t, out, pos, size, in, fade, lines: [{ text, at, q, in, parts, sing, singAt }] }] ; [..] marks the keyword
  // in: entrance seconds (default 0.9, a soft blur-in). Use 0.35 for a line that should hit its beat (hook, concept, twist).
  // fade: exit seconds, ending at out (default 0.55); sung lines that run into the next one use about 0.15.
  // size: "hook" sets a line big and heavy. parts: [{ text, at }] stamps a line in word by word, each part on its own beat.
  // sing (song mode, references/song.md): the line fills in as it is sung (karaoke). Either the film time of every sung character, as
  // scripts/song_map.py writes them from the lyric alignment, or a duration in seconds from singAt (default: the line's at).
  VZ.narrate = function (tl, layer, groups) {
    const kwHtml = s => s.replace(/\[([^\]]+)\]/g, '<span class="kw">$1</span>');
    const kwOn = (kw, a) => {
      tl.fromTo(kw, { "--kw": 0 }, { "--kw": 1, duration: 0.45, ease: "power2.out" }, a);
      tl.fromTo(kw, { "--kw": 1 }, { "--kw": 0.55, duration: 0.9, ease: "sine.out", immediateRender: false }, a + 0.45);
    };
    groups.forEach(gr => {
      const box = VZ.h("div", { class: "narr " + (gr.pos || "bottom") + " " + (gr.size || "") }, layer);
      if (gr.style) Object.assign(box.style, gr.style);
      const din0 = gr.in || 0.9, all = [];
      gr.lines.forEach(ln => {
        const at = ln.at === undefined ? gr.t : ln.at, din = ln.in === undefined ? din0 : ln.in, k = din / 0.9;
        const el = VZ.h("div", { class: "ln" + (ln.q ? " q" : "") }, box, ln.parts ? "" : kwHtml(ln.text));
        all.push(el);
        if (ln.parts) {
          // the line's box fades up; each part lands on its beat with a small stamp
          tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: "power1.out" }, at);
          ln.parts.forEach(pt => {
            const sp = VZ.h("span", { style: { display: "inline-block" } }, el, kwHtml(pt.text));
            tl.fromTo(sp, { opacity: 0, scale: 1.18, filter: "blur(6px)" }, { opacity: 1, scale: 1, filter: "blur(0px)", duration: pt.in || 0.16, ease: "expo.out" }, pt.at);
            sp.querySelectorAll(".kw").forEach(kw => kwOn(kw, pt.at + 0.1));
          });
          return;
        }
        tl.fromTo(el, { opacity: 0, y: 16 * Math.min(1, k + 0.2), filter: `blur(${(10 * Math.min(1, k + 0.2)).toFixed(1)}px)` }, { opacity: 1, y: 0, filter: "blur(0px)", duration: din, ease: din < 0.6 ? "expo.out" : "power2.out" }, at);
        if (ln.sing) VZ.karaoke(tl, el, ln.sing, ln.singAt === undefined ? at : ln.singAt, kwOn);
        else el.querySelectorAll(".kw").forEach(kw => kwOn(kw, at + 0.35 * k));
      });
      const fade = gr.fade || 0.55;
      tl.fromTo(all, { opacity: 1, y: 0, filter: "blur(0px)" }, { opacity: 0, y: -6, filter: "blur(6px)", duration: fade, ease: "power1.in", immediateRender: false }, gr.out - fade);
    });
  };

  /* Karaoke: one span per character; each sung character (not punctuation or space) turns from VZ.C.fg to VZ.C.sung, or to
     VZ.C.accent inside a keyword, at its time, and a keyword glows as its first character is sung. If the times don't match the
     sung characters one to one (the text was changed), the fill spreads evenly between the first and last time. */
  VZ.UNSUNG = /[\s，。、；：？！“”‘’「」『』《》（）【】—…·,.;:?!"'()\-]/;
  VZ.karaoke = function (tl, el, sing, from, kwOn) {
    const chars = [];
    const split = node => [...node.childNodes].forEach(nd => {
      if (nd.nodeType !== 3) return split(nd);
      const frag = document.createDocumentFragment();
      [...nd.textContent].forEach(ch => { const sp = document.createElement("span"); sp.textContent = ch; frag.appendChild(sp); chars.push(sp); });
      node.replaceChild(frag, nd);
    });
    split(el);
    const sung = chars.filter(c => !VZ.UNSUNG.test(c.textContent)), n = sung.length;
    if (!n) return;
    const times = !Array.isArray(sing) ? sung.map((_, i) => from + (sing * i) / n)
      : sing.length === n ? sing
      : sung.map((_, i) => sing[0] + ((sing[sing.length - 1] - sing[0]) * i) / Math.max(1, n - 1));
    sung.forEach((c, i) => tl.fromTo(c, { color: VZ.C.fg }, { color: c.closest(".kw") ? VZ.C.accent : VZ.C.sung, duration: 0.12, ease: "none" }, times[i]));
    el.querySelectorAll(".kw").forEach(kw => { const first = sung.findIndex(c => kw.contains(c)); if (first >= 0) kwOn(kw, times[first]); });
  };

  /* Impact: a quick push of the whole scene and a slower settle (no bounce). Use on a target nothing else transforms. */
  VZ.punch = function (tl, target, t, amt, settle) {
    amt = amt || 0.015;
    tl.fromTo(target, { scale: 1 }, { scale: 1 + amt, duration: 0.07, ease: "power2.out", immediateRender: false }, t);
    tl.fromTo(target, { scale: 1 + amt }, { scale: 1, duration: settle || 0.5, ease: "power2.out", immediateRender: false }, t + 0.07);
  };
  /* A puff of dust at (x, y) in an svg: n motes thrown sideways and fading, driven by one proxy. */
  VZ.puff = function (tl, svg, x, y, t, o) {
    o = o || {};
    const R = VZ.rng(o.seed || 5), n = o.n || 18, d = o.d || 0.9;
    const motes = Array.from({ length: n }, () => ({ e: VZ.s("circle", { cx: x, cy: y, r: (1.5 + R() * 3).toFixed(1), fill: o.color || "#C8C0B0", opacity: 0 }, svg),
      vx: (R() - 0.5) * (o.spread || 520), vy: -20 - R() * 90 }));
    const p = { k: 0 };
    tl.fromTo(p, { k: 0 }, { k: 1, duration: d, ease: "none", immediateRender: false, onUpdate: () => {
      const e = 1 - (1 - p.k) * (1 - p.k);
      motes.forEach(m => { m.e.setAttribute("cx", (x + m.vx * e).toFixed(1)); m.e.setAttribute("cy", (y + m.vy * e + 40 * p.k * p.k).toFixed(1)); m.e.setAttribute("opacity", (p.k < 1 ? 0.7 * (1 - p.k) : 0).toFixed(3)); });
    } }, t);
  };

  /* Scene handoff: blur crossfade, both sides at the same time. */
  VZ.xfade = function (tl, a, b, T, opt) {
    opt = opt || {};
    const d = opt.d || 1.0, blur = opt.blur === undefined ? 14 : opt.blur, t = T - d / 2;
    if (a) tl.fromTo(a, { autoAlpha: 1, filter: "blur(0px)" }, { autoAlpha: 0, filter: `blur(${blur}px)`, duration: d, ease: "power1.inOut", immediateRender: false }, t);
    if (b) {
      tl.fromTo(b, { autoAlpha: 0, filter: `blur(${blur}px)` }, { autoAlpha: 1, filter: "blur(0px)", duration: d, ease: "power1.inOut", immediateRender: false }, t);
      tl.set(b, { filter: "none" }, T + d / 2 + 0.01);
    }
  };

  /* Scene container + its camera world. */
  VZ.scene = function (root, id) {
    const el = VZ.h("div", { class: "scene", id }, root);
    const world = VZ.h("div", { class: "world" }, el);
    return { el, world };
  };
})();
