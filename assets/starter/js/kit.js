/* Canvas kit (VZ.K): a scene is one <canvas> redrawn from global time t, so seeking anywhere renders the same picture.
   Easings (io/out/lin/win), K.drive (one proxy per scene), K.cam, glows, red-hot lines (K.hot), brass rings, canvas text, stars,
   and K.strings (waves stacked in depth that turn into plucked strings). First used in 《傅里叶变换》; see references/motion.md. */
(function () {
  const K = (VZ.K = {});
  K.TAU = Math.PI * 2;
  K.io = (a, b, t) => { const x = VZ.clamp01((t - a) / (b - a)); return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; };
  K.out = (a, b, t) => { const x = VZ.clamp01((t - a) / (b - a)); return 1 - (1 - x) * (1 - x); };
  K.lin = (a, b, t) => VZ.clamp01((t - a) / (b - a));
  K.win = (a, b, c, d, t) => Math.min(VZ.smooth(a, b, t), 1 - VZ.smooth(c, d, t));   // fade in a→b, out c→d
  K.hash = n => { n = (n * 374761393) ^ (n >> 13); n = Math.imul(n, 1274126177); return ((n ^ (n >> 16)) & 0x7fffffff) / 0x7fffffff; };

  K.scene = function (root, id) {
    const { el, world } = VZ.scene(root, id);
    const cv = VZ.h("canvas", { width: 1920, height: 1080, class: "layer" }, world);
    return { el, world, cv, g: cv.getContext("2d") };
  };
  /* Call fn(t) for global t in [a, b]; also once at build time. */
  K.drive = function (tl, a, b, fn) {
    fn(a);
    const p = { t: a };
    tl.fromTo(p, { t: a }, { t: b, duration: b - a, ease: "none", onUpdate: () => fn(p.t) }, a);
  };
  K.clear = function (g, fill) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (fill) { g.fillStyle = fill; g.fillRect(0, 0, 1920, 1080); } else g.clearRect(0, 0, 1920, 1080);
  };
  /* camera: world point (px,py) lands on screen (sx,sy) at scale s */
  K.cam = function (g, px, py, s, sx, sy) { g.setTransform(s, 0, 0, s, (sx === undefined ? 960 : sx) - s * px, (sy === undefined ? 540 : sy) - s * py); };

  K.glow = function (g, x, y, r, rgb, a) {
    if (a <= 0) return;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  };
  /* warm workshop ground with a pool of light and an engraved grid */
  K.ground = function (g, cx, cy, gridA) {
    g.fillStyle = "#0B0706"; g.fillRect(-3000, -3000, 8000, 8000);
    K.glow(g, cx, cy, 820, "120,78,40", 0.3);
    if (gridA > 0) {
      g.strokeStyle = `rgba(182,138,78,${0.05 * gridA})`; g.lineWidth = 1; g.beginPath();
      for (let x = -480; x <= 2400; x += 48) { g.moveTo(x, -480); g.lineTo(x, 1560); }
      for (let y = -480; y <= 1560; y += 48) { g.moveTo(-480, y); g.lineTo(2400, y); }
      g.stroke();
    }
  };

  /* a red-hot polyline: wide soft glow + bright core. heat 0..1 shifts ember → white-hot */
  K.hot = function (g, pts, o) {
    o = o || {};
    if (pts.length < 2) return;
    const heat = o.heat === undefined ? 0.6 : o.heat, A = o.a === undefined ? 1 : o.a, w = o.w || 3;
    g.lineCap = "round"; g.lineJoin = "round";
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.strokeStyle = `rgba(255,${90 + 70 * heat | 0},40,${(0.14 + 0.2 * heat) * A})`; g.lineWidth = w * 4.5; g.stroke();
    g.strokeStyle = `rgba(${215 + 40 * heat | 0},${90 + 150 * heat | 0},${40 + 150 * heat * heat | 0},${(0.85 + 0.15 * heat) * A})`; g.lineWidth = w; g.stroke();
  };
  K.line = function (g, pts, color, w) {
    if (pts.length < 2) return;
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.strokeStyle = color; g.lineWidth = w; g.lineCap = "round"; g.lineJoin = "round"; g.stroke();
  };
  /* a bevelled brass ring (no arm) */
  K.brass = function (g, x, y, r, w, A) {
    A = A === undefined ? 1 : A;
    g.lineWidth = w + 2; g.strokeStyle = `rgba(30,18,8,${0.8 * A})`; g.beginPath(); g.arc(x, y, r, 0, K.TAU); g.stroke();
    const gr = g.createLinearGradient(x - r, y - r, x + r, y + r);
    gr.addColorStop(0, `rgba(246,214,150,${0.95 * A})`); gr.addColorStop(0.45, `rgba(186,138,74,${0.85 * A})`); gr.addColorStop(1, `rgba(96,62,30,${0.8 * A})`);
    g.lineWidth = w; g.strokeStyle = gr; g.beginPath(); g.arc(x, y, r, 0, K.TAU); g.stroke();
  };
  K.ticks = function (g, x, y, r, n, len, A, rot) {
    g.strokeStyle = `rgba(226,186,120,${0.45 * A})`; g.lineWidth = 1; g.beginPath();
    for (let j = 0; j < n; j++) {
      const a = (j / n) * K.TAU + (rot || 0), l = j % 10 === 0 ? len * 2 : j % 5 === 0 ? len * 1.4 : len;
      g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.lineTo(x + Math.cos(a) * (r - l), y + Math.sin(a) * (r - l));
    }
    g.stroke();
  };
  K.hub = function (g, x, y, r, A) {
    g.fillStyle = `rgba(40,24,10,${0.9 * A})`; g.beginPath(); g.arc(x, y, r + 1.5, 0, K.TAU); g.fill();
    g.fillStyle = `rgba(250,222,166,${A})`; g.beginPath(); g.arc(x, y, r, 0, K.TAU); g.fill();
  };
  K.nib = function (g, x, y, R, A) {
    const gr = g.createRadialGradient(x, y, 0, x, y, R);
    gr.addColorStop(0, `rgba(255,248,230,${A})`); gr.addColorStop(0.14, `rgba(255,190,110,${0.9 * A})`); gr.addColorStop(0.45, `rgba(255,110,50,${0.3 * A})`); gr.addColorStop(1, "rgba(255,90,40,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, R, 0, K.TAU); g.fill();
  };
  /* canvas text; fam: "song" | "kai" | "mono" | "bask" */
  K.text = function (g, str, x, y, o) {
    o = o || {};
    const fam = { song: '"Songti SC", serif', kai: '"Kaiti SC", serif', mono: '"IBM Plex Mono", monospace', bask: 'Baskerville, serif' }[o.fam || "song"];
    g.font = `${o.weight || 400} ${o.size || 26}px ${fam}`;
    g.textAlign = o.align || "left"; g.textBaseline = o.base || "alphabetic";
    if (o.ls) g.letterSpacing = o.ls + "px"; else g.letterSpacing = "0px";
    g.fillStyle = o.color || "rgba(239,228,210,0.9)";
    const ga = g.globalAlpha;                      // respect any fade already applied by the caller
    g.globalAlpha = ga * (o.a === undefined ? 1 : o.a);
    if (o.shadow) { g.shadowColor = o.shadow; g.shadowBlur = o.blur || 16; }
    g.fillText(str, x, y);
    g.shadowBlur = 0; g.globalAlpha = ga; g.letterSpacing = "0px";
  };

  /* seeded starfield in screen space (for the Ptolemy sky) */
  K.stars = function (seed, n) {
    const R = VZ.rng(seed);
    return Array.from({ length: n }, () => ({ x: R() * 1920, y: R() * 1080, r: R() < 0.02 ? 1.1 + R() * 0.9 : 0.3 + R() * 0.7, a: R() < 0.02 ? 0.6 + R() * 0.4 : 0.06 + R() * 0.38, ph: R() * 6.28 }));
  };
  K.drawStars = function (g, st, t, A, ox, oy) {
    st.forEach(s => {
      const a = s.a * A * (0.75 + 0.25 * Math.sin(t * 1.7 + s.ph));
      g.fillStyle = `rgba(215,228,255,${a})`; g.beginPath(); g.arc(s.x + (ox || 0), s.y + (oy || 0), s.r, 0, K.TAU); g.fill();
    });
  };

  /* ---------- the 3D "strings" view: waves stacked in depth by frequency, seen from the front (a tangle)
     or from the side (a row of strings).
     comps: [{f, a, ph}]; o.yaw (0 front … ±π/2 side); o.spread (0 all waves in one plane … 1 pulled apart in depth);
     o.flow (phase, makes the waves travel); o.pluck [t per string] (string rings out after its pluck);
     o.labels (时间 / 频率 axis captions). ---------- */
  K.strings = function (g, t, comps, o) {
    const yaw = o.yaw, pitch = o.pitch === undefined ? 0.2 : o.pitch, cx = o.cx || 960, cy = o.cy || 470;
    const n = comps.length, spread = o.spread === undefined ? 1 : o.spread;
    const Wd = o.w || 1300, dz = (o.dz || 120) * spread, D = o.D || 2600, F = o.F || 2300;
    const cs = Math.cos(yaw), sn = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const P = (x, y, z) => {
      const x1 = x * cs - z * sn, z1 = x * sn + z * cs;
      const y1 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
      const k = F / (D + z2);
      return [cx + x1 * k, cy - y1 * k, z2];
    };
    const zOf = i => (i - (n - 1) / 2) * dz;
    const side = VZ.smooth(0.9, 1.45, Math.abs(yaw));          // 0 front … 1 side
    const flow = o.flow || 0, ga = g.globalAlpha, zFront = zOf(0) - (o.dz || 120) * 0.9 * spread;
    const ring = i => {                                         // pluck: a decaying ring-out and a flash
      const tp = o.pluck ? o.pluck[i] : -1e9, d = t - tp;
      if (d < 0) return { on: 0, vib: 1, flash: 0 };
      return { on: VZ.smooth(0, 0.18, d), vib: 1 + 0.22 * Math.exp(-d * 1.5) * Math.sin(d * 26 + i), flash: Math.exp(-d * 3) };
    };
    // axes: time runs left→right in front of the stack; frequency runs back into depth
    const axA = o.axisA === undefined ? 0.35 : o.axisA;
    const tA = P(-Wd / 2, 0, zFront), tB = P(Wd / 2, 0, zFront), fA = P(0, 0, zOf(0) - 90), fB = P(0, 0, zOf(n - 1) + 90);
    K.line(g, [tA, tB], `rgba(182,138,78,${axA * (1 - side)})`, 1);
    K.line(g, [fA, fB], `rgba(182,138,78,${axA * side})`, 1);
    if (o.labels) {
      K.text(g, "时间  →", tB[0] - 10, tB[1] + 46, { fam: "kai", size: 32, align: "right", color: "#D9B072", a: (1 - VZ.smooth(0.2, 0.7, Math.abs(yaw))) * o.labels });
      K.text(g, "频率  →", (yaw < 0 ? Math.max(fA[0], fB[0]) : Math.min(fA[0], fB[0])) + (yaw < 0 ? -10 : 10), fA[1] + 64, { fam: "kai", size: 32, align: yaw < 0 ? "right" : "left", color: "#FF9A60", a: side * o.labels });
    }
    // components, back to front
    const order = comps.map((c, i) => i).sort((a, b) => P(0, 0, zOf(b))[2] - P(0, 0, zOf(a))[2]);
    order.forEach(i => {
      const c = comps[i], z = zOf(i), pts = [], r = ring(i);
      for (let s = 0; s <= 200; s++) { const x = -Wd / 2 + (Wd * s) / 200; pts.push(P(x, c.a * Math.sin(K.TAU * c.f * (s / 200) + c.ph - flow * c.f), z)); }
      const A = (o.compA === undefined ? 0.75 : o.compA) * (1 - 0.8 * side);
      K.line(g, pts, `rgba(217,176,114,${A})`, 1.6);
      // the string: a vertical brass wire spanning ±a at this frequency
      const show = side * (o.pluck ? r.on : 1);
      if (show > 0.01) {
        const vib = o.pluck ? r.vib : 1 + 0.05 * Math.sin(t * (6 + i * 2.3)) * (o.vib || 0);
        const top = P(0, c.a * vib, z), bot = P(0, -c.a * vib, z), mid = (top[1] + bot[1]) / 2;
        g.globalAlpha = ga * show;
        K.glow(g, top[0], mid, Math.abs(bot[1] - top[1]) * 0.55 + 20, "255,140,70", 0.12 + 0.45 * r.flash);
        // the wire wobbles along its length while it rings
        const wire = []; for (let k = 0; k <= 24; k++) { const u = k / 24; wire.push([top[0] + (vib - 1) * 60 * Math.sin(Math.PI * u), VZ.mix(top[1], bot[1], u)]); }
        K.hot(g, wire, { heat: 0.6 + 0.35 * r.flash, w: 4 });
        K.hub(g, top[0], top[1], 4.5, 1); K.hub(g, bot[0], bot[1], 4.5, 1);
        g.globalAlpha = ga;
      }
    });
    // the sum (the tangle) in front, fading as we turn
    const sumA = (o.sumA === undefined ? 1 : o.sumA) * (1 - VZ.smooth(0.25, 0.85, Math.abs(yaw)));
    if (sumA > 0.01) {
      const pts = [];
      for (let s = 0; s <= 400; s++) {
        const u = s / 400; let y = 0;
        comps.forEach(c => { y += c.a * Math.sin(K.TAU * c.f * u + c.ph - flow * c.f); });
        pts.push(P(-Wd / 2 + Wd * u, y * (o.sumScale || 0.62), zFront));
      }
      K.hot(g, pts, { heat: 0.5, w: 3.2, a: sumA });
    }
    return { P, zOf, side };
  };
})();
