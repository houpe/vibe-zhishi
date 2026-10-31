/* Silhouette primitives for illustrated worlds: buildings, trees, figures, deities, animals, ghosts, flames.
   Dark shapes (SIL) read best standing on a lit platform with a coloured glow behind them.
   For light-drawn scenes, recolour a whole primitive with VZ.P.tint(group, color). */
(function () {
  const { s } = VZ;
  const SIL = "#08090E";

  /* ---------- silhouette primitives (scenery units: draw inside a group scaled 0.5, so 100 units = 50 px; ground ≈ y 0) ---------- */
  const P = {};
  P.path = (g, d, fill, ex) => s("path", Object.assign({ d, fill: fill === undefined ? SIL : fill }, ex || {}), g);
  P.line = (g, d, w, color, ex) => s("path", Object.assign({ d, fill: "none", stroke: color || SIL, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" }, ex || {}), g);
  P.roof = (g, x, y, w, h, fill) => P.path(g, `M${x - 0.22 * w} ${y - h} L${x + 0.22 * w} ${y - h} Q${x + 0.3 * w} ${y - 0.18 * h} ${x + 0.58 * w} ${y - 0.32 * h} L${x + 0.44 * w} ${y} L${x - 0.44 * w} ${y} L${x - 0.58 * w} ${y - 0.32 * h} Q${x - 0.3 * w} ${y - 0.18 * h} ${x - 0.22 * w} ${y - h} Z`, fill);
  P.hall = (g, x, base, w, h, o) => {
    o = o || {};
    const gg = s("g", {}, g);
    s("rect", { x: x - 0.52 * w, y: base - 0.08 * h, width: 1.04 * w, height: 0.08 * h, fill: SIL }, gg);
    s("rect", { x: x - 0.38 * w, y: base - 0.56 * h, width: 0.76 * w, height: 0.5 * h, fill: SIL }, gg);
    if (o.win) for (let k = -1; k <= 1; k++) s("rect", { x: x + k * 0.24 * w - 0.05 * w, y: base - 0.44 * h, width: 0.1 * w, height: 0.3 * h, fill: o.win, opacity: 0.92 }, gg);
    if (o.double) {
      P.roof(gg, x, base - 0.52 * h, w, 0.2 * h);
      s("rect", { x: x - 0.27 * w, y: base - 0.8 * h, width: 0.54 * w, height: 0.22 * h, fill: SIL }, gg);
      if (o.win) s("rect", { x: x - 0.07 * w, y: base - 0.75 * h, width: 0.14 * w, height: 0.12 * h, fill: o.win, opacity: 0.92 }, gg);
      P.roof(gg, x, base - 0.76 * h, 0.8 * w, 0.26 * h);
    } else P.roof(gg, x, base - 0.52 * h, w, 0.42 * h);
    return gg;
  };
  P.pavilion = (g, x, base, w, h) => {
    const gg = s("g", {}, g);
    s("rect", { x: x - 0.42 * w, y: base - 0.06 * h, width: 0.84 * w, height: 0.06 * h, fill: SIL }, gg);
    [-0.3, 0.3].forEach(f => s("rect", { x: x + f * w - 0.035 * w, y: base - 0.54 * h, width: 0.07 * w, height: 0.5 * h, fill: SIL }, gg));
    P.roof(gg, x, base - 0.52 * h, w, 0.48 * h);
    return gg;
  };
  P.pine = (g, x, base, h, lean) => {
    lean = lean === undefined ? 0.12 : lean;
    const gg = s("g", {}, g);
    P.path(gg, `M${x - 0.04 * h} ${base} Q${x + lean * 0.3 * h} ${base - 0.5 * h} ${x + lean * h} ${base - 0.95 * h} L${x + lean * h + 0.035 * h} ${base - 0.93 * h} Q${x + lean * 0.3 * h + 0.07 * h} ${base - 0.5 * h} ${x + 0.04 * h} ${base} Z`);
    [[0.48, 0.38, -0.14], [0.64, 0.32, 0.12], [0.79, 0.26, -0.08], [0.93, 0.16, 0.05]].forEach(([f, r, off]) =>
      s("ellipse", { cx: x + lean * f * h + off * h, cy: base - f * h, rx: r * h, ry: 0.07 * h, fill: SIL }, gg));
    return gg;
  };
  P.tree = (g, x, base, h) => {
    const gg = s("g", {}, g);
    s("rect", { x: x - 0.04 * h, y: base - 0.5 * h, width: 0.08 * h, height: 0.5 * h, fill: SIL }, gg);
    [[0, -0.66, 0.3], [-0.2, -0.56, 0.22], [0.2, -0.58, 0.22], [0, -0.86, 0.2]].forEach(([dx, dy, r]) => s("circle", { cx: x + dx * h, cy: base + dy * h, r: r * h, fill: SIL }, gg));
    return gg;
  };
  P.willow = (g, x, base, h) => {
    const gg = s("g", {}, g);
    P.path(gg, `M${x - 0.05 * h} ${base} L${x - 0.02 * h} ${base - 0.72 * h} L${x + 0.03 * h} ${base - 0.72 * h} L${x + 0.05 * h} ${base} Z`);
    s("ellipse", { cx: x, cy: base - 0.8 * h, rx: 0.3 * h, ry: 0.16 * h, fill: SIL }, gg);
    for (let k = -5; k <= 5; k++) P.line(gg, `M${x + k * 0.052 * h} ${base - 0.76 * h} q${0.02 * h} ${0.24 * h} ${-0.012 * h} ${(0.46 - Math.abs(k) * 0.03) * h}`, 0.018 * h);
    return gg;
  };
  P.deadTree = (g, x, base, h) => {
    const gg = s("g", {}, g), w = 0.035 * h;
    P.line(gg, `M${x} ${base} Q${x - 0.04 * h} ${base - 0.5 * h} ${x + 0.02 * h} ${base - 0.78 * h}`, w * 1.6);
    P.line(gg, `M${x - 0.02 * h} ${base - 0.42 * h} Q${x - 0.2 * h} ${base - 0.52 * h} ${x - 0.3 * h} ${base - 0.78 * h} M${x - 0.18 * h} ${base - 0.56 * h} L${x - 0.12 * h} ${base - 0.74 * h}`, w);
    P.line(gg, `M${x} ${base - 0.6 * h} Q${x + 0.2 * h} ${base - 0.66 * h} ${x + 0.32 * h} ${base - 0.9 * h} M${x + 0.2 * h} ${base - 0.72 * h} L${x + 0.3 * h} ${base - 0.7 * h}`, w);
    P.line(gg, `M${x + 0.02 * h} ${base - 0.78 * h} L${x - 0.06 * h} ${base - h} M${x + 0.02 * h} ${base - 0.8 * h} L${x + 0.1 * h} ${base - 0.96 * h}`, w * 0.8);
    return gg;
  };
  P.figure = (g, x, base, h, o) => {
    o = o || {};
    const gg = s("g", {}, g), d = o.face || 1;
    s("circle", { cx: x, cy: base - 0.88 * h, r: 0.085 * h, fill: SIL }, gg);
    s("circle", { cx: x - 0.02 * h * d, cy: base - 0.985 * h, r: 0.045 * h, fill: SIL }, gg);
    P.path(gg, `M${x - 0.1 * h} ${base - 0.78 * h} Q${x - 0.2 * h} ${base - 0.35 * h} ${x - 0.25 * h} ${base} L${x + 0.25 * h} ${base} Q${x + 0.2 * h} ${base - 0.35 * h} ${x + 0.1 * h} ${base - 0.78 * h} Q${x} ${base - 0.83 * h} ${x - 0.1 * h} ${base - 0.78 * h} Z`);
    P.path(gg, `M${x + 0.07 * h * d} ${base - 0.72 * h} Q${x + 0.32 * h * d} ${base - 0.58 * h} ${x + 0.3 * h * d} ${base - 0.36 * h} L${x + 0.14 * h * d} ${base - 0.42 * h} Z`);
    if (o.staff) P.line(gg, `M${x + 0.31 * h * d} ${base} L${x + 0.36 * h * d} ${base - 1.1 * h}`, 0.03 * h);
    return gg;
  };
  P.seated = (g, x, base, h) => {
    const gg = s("g", {}, g);
    s("circle", { cx: x, cy: base - 0.8 * h, r: 0.1 * h, fill: SIL }, gg);
    s("circle", { cx: x, cy: base - 0.93 * h, r: 0.045 * h, fill: SIL }, gg);
    P.path(gg, `M${x - 0.38 * h} ${base} Q${x - 0.43 * h} ${base - 0.3 * h} ${x - 0.17 * h} ${base - 0.6 * h} Q${x} ${base - 0.7 * h} ${x + 0.17 * h} ${base - 0.6 * h} Q${x + 0.43 * h} ${base - 0.3 * h} ${x + 0.38 * h} ${base} Z`);
    return gg;
  };
  P.deity = (g, x, base, h, attr, glow) => {
    const gg = s("g", {}, g);
    P.path(gg, `M${x - 0.47 * h} ${base} Q${x - 0.5 * h} ${base - 0.14 * h} ${x - 0.3 * h} ${base - 0.2 * h} L${x + 0.3 * h} ${base - 0.2 * h} Q${x + 0.5 * h} ${base - 0.14 * h} ${x + 0.47 * h} ${base} Z`);
    P.path(gg, `M${x - 0.15 * h} ${base - 0.67 * h} Q${x - 0.3 * h} ${base - 0.62 * h} ${x - 0.35 * h} ${base - 0.42 * h} Q${x - 0.42 * h} ${base - 0.24 * h} ${x - 0.31 * h} ${base - 0.15 * h} L${x + 0.31 * h} ${base - 0.15 * h} Q${x + 0.42 * h} ${base - 0.24 * h} ${x + 0.35 * h} ${base - 0.42 * h} Q${x + 0.3 * h} ${base - 0.62 * h} ${x + 0.15 * h} ${base - 0.67 * h} Z`);
    s("rect", { x: x - 0.045 * h, y: base - 0.73 * h, width: 0.09 * h, height: 0.08 * h, fill: SIL }, gg);
    s("ellipse", { cx: x, cy: base - 0.8 * h, rx: 0.088 * h, ry: 0.098 * h, fill: SIL }, gg);
    P.path(gg, `M${x - 0.075 * h} ${base - 0.875 * h} L${x - 0.05 * h} ${base - 0.965 * h} L${x + 0.05 * h} ${base - 0.965 * h} L${x + 0.075 * h} ${base - 0.875 * h} Z`);
    P.line(gg, `M${x - 0.11 * h} ${base - 0.93 * h} L${x + 0.11 * h} ${base - 0.93 * h}`, 0.016 * h);
    if (attr === "pearl") {
      s("circle", { cx: x, cy: base - 0.34 * h, r: 0.13 * h, fill: glow, opacity: 0.9 }, gg);
      s("circle", { cx: x, cy: base - 0.34 * h, r: 0.045 * h, fill: "#FFFFFF" }, gg);
    }
    if (attr === "ruyi") {
      P.line(gg, `M${x - 0.06 * h} ${base - 0.3 * h} Q${x - 0.22 * h} ${base - 0.46 * h} ${x - 0.34 * h} ${base - 0.66 * h}`, 0.035 * h);
      [[-0.36, -0.71, 0.05], [-0.42, -0.66, 0.04], [-0.31, -0.76, 0.04]].forEach(([dx, dy, r]) => s("circle", { cx: x + dx * h, cy: base + dy * h, r: r * h, fill: SIL }, gg));
    }
    if (attr === "fan") {
      P.line(gg, `M${x + 0.06 * h} ${base - 0.3 * h} L${x + 0.3 * h} ${base - 0.62 * h}`, 0.028 * h);
      s("ellipse", { cx: x + 0.35 * h, cy: base - 0.73 * h, rx: 0.1 * h, ry: 0.12 * h, fill: SIL }, gg);
    }
    return gg;
  };
  P.standingCrane = (g, x, base, h) => {
    const gg = s("g", {}, g);
    P.line(gg, `M${x - 0.04 * h} ${base} L${x - 0.02 * h} ${base - 0.4 * h} M${x + 0.05 * h} ${base} L${x + 0.03 * h} ${base - 0.4 * h}`, 0.025 * h);
    P.path(gg, `M${x - 0.26 * h} ${base - 0.5 * h} Q${x - 0.1 * h} ${base - 0.68 * h} ${x + 0.12 * h} ${base - 0.6 * h} Q${x + 0.16 * h} ${base - 0.46 * h} ${x} ${base - 0.4 * h} Q${x - 0.16 * h} ${base - 0.38 * h} ${x - 0.26 * h} ${base - 0.5 * h} Z`);
    P.line(gg, `M${x + 0.1 * h} ${base - 0.6 * h} Q${x + 0.2 * h} ${base - 0.82 * h} ${x + 0.14 * h} ${base - 0.98 * h}`, 0.035 * h);
    s("circle", { cx: x + 0.15 * h, cy: base - 0.99 * h, r: 0.035 * h, fill: SIL }, gg);
    P.line(gg, `M${x + 0.17 * h} ${base - 0.99 * h} L${x + 0.3 * h} ${base - 0.95 * h}`, 0.018 * h);
    return gg;
  };
  P.chessTable = (g, x, base, w) => {
    const gg = s("g", {}, g);
    s("rect", { x: x - 0.08 * w, y: base - 0.4 * w, width: 0.16 * w, height: 0.4 * w, fill: SIL }, gg);
    s("ellipse", { cx: x, cy: base - 0.42 * w, rx: 0.5 * w, ry: 0.1 * w, fill: SIL }, gg);
    return gg;
  };
  P.earthGod = (g, x, base, h) => {
    const gg = s("g", {}, g);
    P.path(gg, `M${x - 0.1 * h} ${base - 0.74 * h} Q${x - 0.22 * h} ${base - 0.34 * h} ${x - 0.26 * h} ${base} L${x + 0.22 * h} ${base} Q${x + 0.18 * h} ${base - 0.36 * h} ${x + 0.12 * h} ${base - 0.72 * h} Q${x} ${base - 0.8 * h} ${x - 0.1 * h} ${base - 0.74 * h} Z`);
    s("circle", { cx: x + 0.02 * h, cy: base - 0.82 * h, r: 0.085 * h, fill: SIL }, gg);
    s("ellipse", { cx: x + 0.02 * h, cy: base - 0.9 * h, rx: 0.12 * h, ry: 0.04 * h, fill: SIL }, gg);
    P.path(gg, `M${x + 0.04 * h} ${base - 0.76 * h} Q${x + 0.12 * h} ${base - 0.6 * h} ${x + 0.04 * h} ${base - 0.52 * h} L${x} ${base - 0.7 * h} Z`, "#E8E2D2", { opacity: 0.85 });
    P.line(gg, `M${x + 0.26 * h} ${base} L${x + 0.3 * h} ${base - 0.9 * h} Q${x + 0.3 * h} ${base - 1.0 * h} ${x + 0.2 * h} ${base - 0.98 * h}`, 0.03 * h);
    return gg;
  };
  P.lotus = (g, x, base, w, fill) => {
    let d = `M${x - w / 2} ${base}`;
    const n = 7;
    for (let k = 0; k < n; k++) {
      const x0 = x - w / 2 + (k * w) / n, x1 = x0 + w / n;
      d += ` Q${(x0 + x1) / 2} ${base - w * (0.3 - Math.abs(k - 3) * 0.04)} ${x1} ${base}`;
    }
    d += ` Q${x} ${base + w * 0.14} ${x - w / 2} ${base} Z`;
    return P.path(g, d, fill);
  };
  P.cloud = (g, x, y, w, fill, op) => {
    const gg = s("g", { opacity: op === undefined ? 1 : op }, g);
    [[-0.3, 0, 0.17], [-0.1, -0.1, 0.23], [0.15, -0.06, 0.2], [0.34, 0.01, 0.14]].forEach(([dx, dy, r]) => s("circle", { cx: x + dx * w, cy: y + dy * w, r: r * w, fill }, gg));
    s("ellipse", { cx: x + 0.02 * w, cy: y + 0.06 * w, rx: 0.48 * w, ry: 0.1 * w, fill }, gg);
    return gg;
  };
  P.mountains = (g, x0, x1, base, peaks, fill) => {
    let d = `M${x0} ${base}`;
    for (let x = x0; x <= x1; x += 5) {
      let hh = 0;
      peaks.forEach(([px, ph, pw]) => { const f = 1 - Math.abs(x - px) / pw; if (f > 0) hh = Math.max(hh, ph * Math.pow(f, 1.5)); });
      hh += hh > 4 ? 2.5 * Math.sin(x * 0.41) + 1.5 * Math.sin(x * 1.3) : 0;
      d += ` L${x} ${(base - hh).toFixed(1)}`;
    }
    d += ` L${x1} ${base} Z`;
    return P.path(g, d, fill);
  };
  P.crane = (g, sc) => {
    const gg = s("g", {}, g);
    s("ellipse", { cx: 0, cy: 0, rx: 16 * sc, ry: 4.5 * sc, fill: SIL }, gg);
    P.line(gg, `M${12 * sc} ${-2 * sc} Q${22 * sc} ${-5 * sc} ${30 * sc} ${-3 * sc}`, 2.4 * sc);
    s("circle", { cx: 31 * sc, cy: -3 * sc, r: 2.8 * sc, fill: SIL }, gg);
    P.line(gg, `M${33 * sc} ${-3 * sc} L${41 * sc} ${-1.5 * sc}`, 1.4 * sc);
    P.line(gg, `M${-14 * sc} ${1 * sc} L${-31 * sc} ${4 * sc}`, 1.4 * sc);
    const wing = P.path(gg, `M${-7 * sc} 0 Q${-3 * sc} ${-26 * sc} ${10 * sc} ${-36 * sc} Q${6 * sc} ${-15 * sc} ${9 * sc} 0 Z`);
    return { g: gg, wing };
  };
  P.bird = (g, sc) => P.line(g, `M${-8 * sc} ${-3 * sc} Q${-4 * sc} ${-6 * sc} 0 0 Q${4 * sc} ${-6 * sc} ${8 * sc} ${-3 * sc}`, 1.6 * sc);
  P.ox = (g, x, base, L) => {
    const k = L / 100, gg = s("g", { transform: `translate(${x} ${base}) scale(${k})` }, g);
    P.path(gg, "M-48 -38 Q-50 -54 -30 -56 L20 -56 Q30 -62 38 -54 L50 -50 Q60 -48 63 -40 L66 -31 L59 -28 L50 -31 L44 -30 L41 -19 L41 0 L34 0 L33 -18 L19 -20 L17 0 L10 0 L9 -21 L-21 -21 L-23 0 L-30 0 L-31 -21 L-37 -23 L-39 0 L-46 0 L-46 -25 Q-52 -31 -48 -38 Z");
    P.path(gg, "M50 -50 Q46 -63 37 -65 L40 -60 Q44 -56 45 -50 Z M54 -48 Q60 -60 68 -60 L64 -56 Q60 -54 58 -47 Z");
    P.line(gg, "M-48 -40 Q-58 -27 -55 -9", 3);
    return gg;
  };
  P.horse = (g, x, base, L) => {
    const k = L / 100, gg = s("g", { transform: `translate(${x} ${base}) scale(${k})` }, g);
    P.path(gg, "M-44 -52 Q-46 -66 -30 -66 L16 -66 Q28 -68 34 -78 L46 -100 Q50 -107 57 -105 L68 -97 Q72 -92 67 -88 L58 -87 L49 -72 L45 -58 L41 -46 L41 0 L35 0 L33 -42 L19 -44 L17 0 L11 0 L10 -46 L-22 -46 L-24 0 L-30 0 L-32 -44 L-38 -46 L-40 0 L-46 0 L-46 -46 Q-50 -48 -44 -52 Z");
    P.path(gg, "M50 -104 L49 -114 L55 -106 Z");
    P.line(gg, "M-44 -58 Q-60 -52 -60 -26", 5);
    P.line(gg, "M36 -80 Q42 -94 50 -102", 3);
    return gg;
  };
  P.deer = (g, x, base, L) => {
    const k = L / 100, gg = s("g", { transform: `translate(${x} ${base}) scale(${k})` }, g);
    P.path(gg, "M-36 -48 Q-38 -58 -24 -58 L20 -58 Q28 -60 32 -66 L38 -84 Q40 -90 46 -90 L53 -86 Q57 -83 52 -80 L46 -78 L40 -62 L36 -50 L34 0 L30 0 L28 -46 L18 -48 L17 0 L13 0 L12 -48 L-20 -48 L-21 0 L-25 0 L-27 -46 L-31 -47 L-32 0 L-36 0 L-36 -50 Z");
    P.line(gg, "M43 -90 L38 -104 L31 -112 M38 -104 L44 -113 M47 -90 L51 -104 L58 -110 M51 -104 L48 -114", 2.4);
    return gg;
  };
  P.dog = (g, x, base, L) => {
    const k = L / 100, gg = s("g", { transform: `translate(${x} ${base}) scale(${k})` }, g);
    P.path(gg, "M-30 -30 Q-32 -38 -20 -38 L16 -38 L22 -45 L30 -47 L37 -42 L35 -36 L28 -34 L26 -26 L26 0 L21 0 L20 -24 L-14 -24 L-15 0 L-20 0 L-22 -24 L-28 -26 L-30 0 L-35 0 Z M25 -45 L27 -53 L31 -46 Z");
    P.line(gg, "M-30 -34 Q-41 -46 -36 -55", 3);
    return gg;
  };
  P.ghost = (g, x, base, h, reach, fill) => {
    const gg = s("g", fill ? { opacity: 0.62 } : {}, g), w = 0.05 * h, SILs = SIL;
    const SIL_ = fill || SILs;
    P.line(gg, `M${x - 0.06 * h} ${base - 0.3 * h} L${x - 0.12 * h} ${base}`, w, SIL_);
    P.line(gg, `M${x + 0.06 * h} ${base - 0.3 * h} L${x + 0.1 * h} ${base}`, w, SIL_);
    s("ellipse", { cx: x, cy: base - 0.42 * h, rx: 0.15 * h, ry: 0.16 * h, fill: SIL_ }, gg);
    P.line(gg, `M${x} ${base - 0.56 * h} Q${x + 0.04 * h} ${base - 0.68 * h} ${x + 0.08 * h} ${base - 0.78 * h}`, w * 0.9, SIL_);
    s("circle", { cx: x + 0.1 * h, cy: base - 0.87 * h, r: 0.11 * h, fill: SIL_ }, gg);
    P.line(gg, `M${x + 0.02 * h} ${base - 0.6 * h} Q${x + 0.2 * h} ${base - 0.74 * h} ${x + 0.27 * h} ${base - (reach ? 1.05 : 0.7) * h}`, w * 0.8, SIL_);
    P.line(gg, `M${x - 0.02 * h} ${base - 0.58 * h} Q${x - 0.2 * h} ${base - 0.6 * h} ${x - 0.25 * h} ${base - (reach ? 0.92 : 0.45) * h}`, w * 0.8, SIL_);
    return gg;
  };
  P.gate = (g, x, base, w, h) => {
    const gg = s("g", {}, g);
    [-0.42, 0.42].forEach(f => s("rect", { x: x + f * w - 0.045 * w, y: base - h, width: 0.09 * w, height: h, fill: SIL }, gg));
    s("rect", { x: x - 0.52 * w, y: base - 0.84 * h, width: 1.04 * w, height: 0.08 * h, fill: SIL }, gg);
    s("rect", { x: x - 0.46 * w, y: base - 0.66 * h, width: 0.92 * w, height: 0.05 * h, fill: SIL }, gg);
    P.roof(gg, x, base - 0.86 * h, 1.15 * w, 0.26 * h);
    return gg;
  };
  P.judge = (g, x, base, h) => {
    const gg = s("g", {}, g);
    P.path(gg, `M${x - 0.36 * h} ${base - 0.34 * h} Q${x - 0.34 * h} ${base - 0.66 * h} ${x} ${base - 0.72 * h} Q${x + 0.34 * h} ${base - 0.66 * h} ${x + 0.36 * h} ${base - 0.34 * h} Z`);
    s("circle", { cx: x, cy: base - 0.84 * h, r: 0.11 * h, fill: SIL }, gg);
    s("rect", { x: x - 0.11 * h, y: base - 1.03 * h, width: 0.22 * h, height: 0.13 * h, rx: 0.04 * h, fill: SIL }, gg);
    s("rect", { x: x - 0.44 * h, y: base - 0.98 * h, width: 0.88 * h, height: 0.04 * h, fill: SIL }, gg);
    s("rect", { x: x - 0.64 * h, y: base - 0.36 * h, width: 1.28 * h, height: 0.36 * h, fill: SIL }, gg);
    return gg;
  };
  P.guard = (g, x, base, h, kind, face) => {
    const gg = s("g", {}, g), d = face || 1;
    P.path(gg, `M${x - 0.12 * h} ${base - 0.72 * h} Q${x - 0.21 * h} ${base - 0.3 * h} ${x - 0.21 * h} ${base} L${x + 0.21 * h} ${base} Q${x + 0.21 * h} ${base - 0.3 * h} ${x + 0.12 * h} ${base - 0.72 * h} Z`);
    if (kind === "ox") {
      s("ellipse", { cx: x + 0.02 * h * d, cy: base - 0.82 * h, rx: 0.12 * h, ry: 0.1 * h, fill: SIL }, gg);
      P.path(gg, `M${x - 0.08 * h} ${base - 0.88 * h} Q${x - 0.22 * h} ${base - 0.94 * h} ${x - 0.17 * h} ${base - 1.08 * h} Q${x - 0.14 * h} ${base - 0.97 * h} ${x - 0.03 * h} ${base - 0.91 * h} Z`);
      P.path(gg, `M${x + 0.08 * h} ${base - 0.88 * h} Q${x + 0.22 * h} ${base - 0.94 * h} ${x + 0.17 * h} ${base - 1.08 * h} Q${x + 0.14 * h} ${base - 0.97 * h} ${x + 0.03 * h} ${base - 0.91 * h} Z`);
    } else {
      P.path(gg, `M${x - 0.07 * h * d} ${base - 0.74 * h} L${x - 0.09 * h * d} ${base - 0.93 * h} Q${x - 0.05 * h * d} ${base - 1.03 * h} ${x + 0.04 * h * d} ${base - 0.99 * h} L${x + 0.23 * h * d} ${base - 0.85 * h} Q${x + 0.26 * h * d} ${base - 0.78 * h} ${x + 0.18 * h * d} ${base - 0.76 * h} Z`);
      P.path(gg, `M${x - 0.03 * h * d} ${base - 0.99 * h} L${x - 0.06 * h * d} ${base - 1.1 * h} L${x + 0.02 * h * d} ${base - 1.01 * h} Z`);
    }
    const wx = x + 0.27 * h * d;
    P.line(gg, `M${wx} ${base} L${wx} ${base - 1.26 * h}`, 0.03 * h);
    if (kind === "ox") P.line(gg, `M${wx - 0.08 * h} ${base - 1.38 * h} L${wx - 0.08 * h} ${base - 1.24 * h} L${wx + 0.08 * h} ${base - 1.24 * h} L${wx + 0.08 * h} ${base - 1.38 * h} M${wx} ${base - 1.4 * h} L${wx} ${base - 1.24 * h}`, 0.025 * h);
    else P.path(gg, `M${wx} ${base - 1.42 * h} L${wx - 0.045 * h} ${base - 1.24 * h} L${wx + 0.045 * h} ${base - 1.24 * h} Z`);
    return gg;
  };
  P.house = (g, x, base, w, h, win) => {
    const gg = s("g", {}, g);
    s("rect", { x: x - 0.4 * w, y: base - 0.6 * h, width: 0.8 * w, height: 0.6 * h, fill: SIL }, gg);
    P.roof(gg, x, base - 0.56 * h, w, 0.44 * h);
    if (win) s("rect", { x: x - 0.13 * w, y: base - 0.44 * h, width: 0.26 * w, height: 0.22 * h, fill: win, opacity: 0.95 }, gg);
    return gg;
  };
  P.banner = (g, x, base, h, color) => {
    const gg = s("g", {}, g);
    P.line(gg, `M${x} ${base} L${x} ${base - h}`, 0.03 * h);
    P.path(gg, `M${x} ${base - h} L${x + 0.3 * h} ${base - 0.96 * h} L${x + 0.3 * h} ${base - 0.55 * h} L${x + 0.17 * h} ${base - 0.63 * h} L${x} ${base - 0.56 * h} Z`, color, { opacity: 0.85 });
    return gg;
  };
  P.cauldron = (g, x, base, w) => {
    const gg = s("g", {}, g);
    [-0.3, 0.3].forEach(f => s("rect", { x: x + f * w - 0.03 * w, y: base - 0.14 * w, width: 0.06 * w, height: 0.14 * w, fill: SIL }, gg));
    P.path(gg, `M${x - 0.5 * w} ${base - 0.5 * w} Q${x - 0.48 * w} ${base - 0.12 * w} ${x} ${base - 0.1 * w} Q${x + 0.48 * w} ${base - 0.12 * w} ${x + 0.5 * w} ${base - 0.5 * w} Z`);
    return gg;
  };
  P.spikes = (g, x0, x1, base, n, hmax, R, fill) => {
    let d = "";
    for (let k = 0; k < n; k++) {
      const x = x0 + ((k + 0.2 + R() * 0.6) * (x1 - x0)) / n, w = 7 + R() * 9, h = hmax * (0.45 + R() * 0.55);
      d += `M${(x - w).toFixed(1)} ${base} L${(x + (R() - 0.5) * 8).toFixed(1)} ${(base - h).toFixed(1)} L${(x + w).toFixed(1)} ${base} Z `;
    }
    return P.path(g, d, fill);
  };
  P.flameD = (x, base, w, h, sway) =>
    `M${x - w} ${base} Q${x - w * 1.15} ${base - h * 0.45} ${x - w * 0.35 + sway * 0.5} ${base - h * 0.72} Q${x - w * 0.12 + sway} ${base - h * 0.9} ${x + sway} ${base - h} Q${x + w * 0.3 + sway * 0.6} ${base - h * 0.78} ${x + w * 0.42} ${base - h * 0.55} Q${x + w * 1.15} ${base - h * 0.35} ${x + w} ${base} Z`;
  VZ.P = P;
  /* Recolour every filled/stroked part of a primitive (e.g. pale pines, golden deer). */
  P.tint = (gg, color) => {
    gg.querySelectorAll("path,ellipse,circle,rect").forEach(e => {
      if (e.getAttribute("fill") && e.getAttribute("fill") !== "none") e.setAttribute("fill", color);
      if (e.getAttribute("stroke")) e.setAttribute("stroke", color);
    });
    if (gg.getAttribute && gg.getAttribute("fill") && gg.getAttribute("fill") !== "none") gg.setAttribute("fill", color);
    if (gg.getAttribute && gg.getAttribute("stroke")) gg.setAttribute("stroke", color);
    return gg;
  };
})();
