/* Vibe 知识视频 starter — shared drawing, camera and narration helpers.
   Everything here is deterministic: seeded PRNG only, no clocks.
   Edit VZ.C per episode: one accent that belongs to the key concept, plus a cool/warm supporting pair. */
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const VZ = (window.VZ = {});

  VZ.C = {
    bg: "#06070C", raise: "#0E1018", fg: "#ECE5D6", dim: "#9C9A93", note: "#85837C",
    accent: "#E8C277", accentHot: "#FFF1CC", cool: "#BFD6D9", warm: "#8A6B48", ember: "#B5432A", seal: "#C23B2A", grey: "#8D9196",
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
  /* The campaign BGM's grid (references/beat.md): write scene times as VZ.G.bar(9) or VZ.G.beat(37), not 38.4.
     bar(n) is a downbeat (the 重拍, every 4.251 s); beat(n) every 1.063 s; e8(n) every 0.531 s; all from 0.092 s.
     Sections: bar 4 = 17.10 (lift → title), bar 18 = 76.62 (dip), bar 22 = 93.62 (lift → twist), bar 37 = 157.39 (end). */
  VZ.G = (function () {
    const E8 = 0.53142, B0 = 0.092, R = v => Math.round(v * 1000) / 1000;
    const steps = { e8: E8, beat: 2 * E8, half: 4 * E8, bar: 8 * E8 };
    return {
      E8, BEAT: 2 * E8, BAR: 8 * E8, B0,
      e8: n => R(B0 + n * E8), beat: n => R(B0 + n * 2 * E8), half: n => R(B0 + n * 4 * E8), bar: n => R(B0 + n * 8 * E8),
      beats: n => R(n * 2 * E8),   // a duration of n beats
      snap: (t, unit) => { const s = steps[unit || "beat"]; return R(B0 + Math.round((t - B0) / s) * s); },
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
  // groups: [{ t, out, pos, size, in, lines: [{ text, at, q }] }] ; [..] marks the keyword
  // in: entrance seconds (default 0.9, a soft blur-in). Use 0.35 for a line that should hit its beat (hook, concept, twist).
  VZ.narrate = function (tl, layer, groups) {
    groups.forEach(gr => {
      const box = VZ.h("div", { class: "narr " + (gr.pos || "bottom") + " " + (gr.size || "") }, layer);
      if (gr.style) Object.assign(box.style, gr.style);
      const lines = gr.lines.map(ln => {
        const html = ln.text.replace(/\[([^\]]+)\]/g, '<span class="kw">$1</span>');
        const el = VZ.h("div", { class: "ln" + (ln.q ? " q" : "") }, box, html);
        return { el, at: ln.at === undefined ? gr.t : ln.at };
      });
      const din = gr.in || 0.9, k = din / 0.9;
      lines.forEach(({ el, at }) => {
        tl.fromTo(el, { opacity: 0, y: 16 * Math.min(1, k + 0.2), filter: `blur(${(10 * Math.min(1, k + 0.2)).toFixed(1)}px)` }, { opacity: 1, y: 0, filter: "blur(0px)", duration: din, ease: din < 0.6 ? "expo.out" : "power2.out" }, at);
        el.querySelectorAll(".kw").forEach(kw => {
          tl.fromTo(kw, { "--kw": 0 }, { "--kw": 1, duration: 0.45, ease: "power2.out" }, at + 0.35 * k);
          tl.fromTo(kw, { "--kw": 1 }, { "--kw": 0.55, duration: 0.9, ease: "sine.out", immediateRender: false }, at + 0.35 * k + 0.45);
        });
      });
      tl.fromTo(lines.map(l => l.el), { opacity: 1, y: 0, filter: "blur(0px)" }, { opacity: 0, y: -6, filter: "blur(6px)", duration: 0.55, ease: "power1.in", immediateRender: false }, gr.out - 0.55);
    });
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
