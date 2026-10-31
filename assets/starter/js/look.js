/* The look layer (VZ.L): what turns lines on a dark ground into a lit place.
   - post:      halation — the highlights, thresholded and blurred at quarter and eighth size, screened back over the frame
   - shafts:    light beams from a window or a lamp, with dust motes drifting inside them
   - bokeh:     big soft discs close to the lens (embers, dust, spray), screen space
   - plate:     a static backdrop painted once at build time with depth-of-field blur baked in; drawn with parallax
   - figure:    a seated person as a volumetric silhouette with period cues and two-tone rim light (no faces)
   - page:      a candle-lit manuscript page (paper texture, deckled edge, handwriting) shared by the scenes that show it
   - moonPath:  the moon's column and glints on night water
   - loupe:     a brass magnifier beside the subject, showing the same drawing closer (what is too small to see)
   - band:      a material band (membrane, ribbon, string bed): lit edge, gradient fill, a comb of fibres that glow where it moves
   - rule:      an engraved brass rule, ticks at their true positions, the two ends labelled
   - cutaway:   a vessel cut lengthwise (a bone canal, a pipe, a tunnel): porous walls lit from inside, fluid, windows, a round end
   - wipe:      a screen-space plate revealed from left to right with a soft edge (a place that builds itself around the subject)
   Everything per frame is a pure function of t; plates and textures are painted once. */
(function () {
  const K = VZ.K, TAU = K.TAU;
  const L = (VZ.L = {});
  const mk = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };

  /* ---------- halation ---------- */
  const q1 = mk(480, 270), q2 = mk(240, 135), g1 = q1.getContext("2d"), g2 = q2.getContext("2d");
  L.post = function (g, cv, o) {
    o = o || {};
    const near = o.near === undefined ? 0.5 : o.near, far = o.far === undefined ? 0.32 : o.far, thr = o.thr || "contrast(2.4) brightness(0.9)";
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "screen";
    if (near > 0) {
      g1.clearRect(0, 0, 480, 270); g1.filter = `${thr} blur(2.5px)`; g1.drawImage(cv, 0, 0, 480, 270); g1.filter = "none";
      g.globalAlpha = near; g.drawImage(q1, 0, 0, 1920, 1080);
    }
    if (far > 0) {
      g2.clearRect(0, 0, 240, 135); g2.filter = `${thr} blur(5px)`; g2.drawImage(cv, 0, 0, 240, 135); g2.filter = "none";
      g.globalAlpha = far; g.drawImage(q2, 0, 0, 1920, 1080);
    }
    g.restore();
  };

  /* ---------- light shafts with motes, in the current transform ---------- */
  L.shafts = function (g, t, o) {
    const n = o.n || 3, A = o.a === undefined ? 0.05 : o.a, rgb = o.rgb || "200,215,235", gap = o.gap || 60;
    const ca = Math.cos(o.angle), sa = Math.sin(o.angle), len = o.len || 1200, w0 = o.w0 || 30, w1 = o.w1 || 160, px = -sa, py = ca;
    for (let i = 0; i < n; i++) {
      const off = (i - (n - 1) / 2) * gap, ox = o.x + px * off, oy = o.y + py * off, ex = ox + ca * len, ey = oy + sa * len;
      const a = A * (0.65 + 0.35 * Math.sin(t * 0.37 + i * 1.9)) * (0.85 + 0.15 * Math.sin(t * 1.3 + i));
      const gr = g.createLinearGradient(ox, oy, ex, ey);
      gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(0.55, `rgba(${rgb},${a * 0.45})`); gr.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = gr; g.beginPath();
      g.moveTo(ox + px * w0 / 2, oy + py * w0 / 2); g.lineTo(ex + px * w1 / 2, ey + py * w1 / 2); g.lineTo(ex - px * w1 / 2, ey - py * w1 / 2); g.lineTo(ox - px * w0 / 2, oy - py * w0 / 2);
      g.closePath(); g.fill();
    }
    const m = o.motes === undefined ? 40 : o.motes;
    for (let j = 0; j < m; j++) {
      const h1 = K.hash(j * 97 + 11 + (o.seed || 0)), h2 = K.hash(j * 61 + 5), h3 = K.hash(j * 23 + 7);
      const u = (h1 + t * 0.012 * (0.5 + h3)) % 1, v = (h2 - 0.5) * 0.9 + 0.08 * Math.sin(t * 0.5 + j);
      const i = j % n, off = (i - (n - 1) / 2) * gap, ox = o.x + px * off, oy = o.y + py * off, w = w0 + (w1 - w0) * u;
      const x = ox + ca * len * u + px * v * w, y = oy + sa * len * u + py * v * w, tw = 0.5 + 0.5 * Math.sin(t * 2.1 + j * 1.7);
      g.fillStyle = `rgba(${rgb},${(o.moteA === undefined ? 0.5 : o.moteA) * (1 - u) * tw})`; g.beginPath(); g.arc(x, y, 0.8 + 1.3 * h3, 0, TAU); g.fill();
    }
  };

  /* ---------- out-of-focus discs close to the lens, screen space ---------- */
  L.bokeh = function (g, t, o) {
    const n = o.n || 12, rgb = o.rgb || "255,170,100", A = o.a === undefined ? 0.06 : o.a, S = o.seed || 1;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    for (let i = 0; i < n; i++) {
      const h1 = K.hash(S * 131 + i * 17), h2 = K.hash(S * 71 + i * 29), h3 = K.hash(S * 13 + i * 37), h4 = K.hash(S * 7 + i * 53);
      const r = o.r ? o.r[0] + (o.r[1] - o.r[0]) * h3 : 28 + 70 * h3;
      const vx = (o.vx === undefined ? 7 : o.vx) * (0.4 + h4), vy = (o.vy === undefined ? -5 : o.vy) * (0.4 + h1);
      const Wd = 1920 + 2 * r, Hd = 1080 + 2 * r;
      const x = (((h1 * Wd + vx * t) % Wd) + Wd) % Wd - r, y = (((h2 * Hd + vy * t) % Hd) + Hd) % Hd - r + 6 * Math.sin(t * 0.4 + i);
      const tw = 0.55 + 0.45 * Math.sin(t * (0.3 + h4) + i * 2.3);
      const gr = g.createRadialGradient(x, y, r * 0.5, x, y, r);
      gr.addColorStop(0, `rgba(${rgb},${A * tw * 0.8})`); gr.addColorStop(0.82, `rgba(${rgb},${A * tw})`); gr.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    }
    g.restore();
  };

  /* ---------- static plates: painted once, blur baked in, drawn with parallax ---------- */
  const cache = {};
  L.plate = function (key, w, h, blurPx, paint) {
    if (cache[key]) return cache[key];
    const raw = mk(w, h), rc = raw.getContext("2d"); paint(rc, w, h);
    const out = mk(w, h), oc = out.getContext("2d");
    oc.filter = `blur(${blurPx}px)`; oc.drawImage(raw, 0, 0); oc.filter = "none";
    return (cache[key] = out);
  };
  /* Draw a plate laid out for the camera `anchor` ({px,py,s,sx,sy}) at screen offset (dx,dy), seen through the scene's
     current camera `cam`. par 0 = pinned to the screen, 1 = locked to the world; 0.5 reads as far away. */
  L.plateSpace = function (g, cam, anchor, par, dx, dy) {   // set the transform drawPlate uses, so extra light can be drawn in plate pixels
    const s = anchor.s * Math.pow(cam.s / anchor.s, par);
    const px = VZ.mix(anchor.px, cam.px, par), py = VZ.mix(anchor.py, cam.py, par);
    const sx = cam.sx === undefined ? 960 : cam.sx, sy = cam.sy === undefined ? 540 : cam.sy;
    const asx = anchor.sx === undefined ? 960 : anchor.sx, asy = anchor.sy === undefined ? 540 : anchor.sy;
    const wx0 = anchor.px + ((dx || 0) - asx) / anchor.s, wy0 = anchor.py + ((dy || 0) - asy) / anchor.s, k = s / anchor.s;
    g.setTransform(k, 0, 0, k, sx - s * px + s * wx0, sy - s * py + s * wy0);
  };
  L.drawPlate = function (g, plate, cam, anchor, par, dx, dy, alpha) {
    const s = anchor.s * Math.pow(cam.s / anchor.s, par);
    const px = VZ.mix(anchor.px, cam.px, par), py = VZ.mix(anchor.py, cam.py, par);
    const sx = cam.sx === undefined ? 960 : cam.sx, sy = cam.sy === undefined ? 540 : cam.sy;
    const asx = anchor.sx === undefined ? 960 : anchor.sx, asy = anchor.sy === undefined ? 540 : anchor.sy;
    const wx0 = anchor.px + ((dx || 0) - asx) / anchor.s, wy0 = anchor.py + ((dy || 0) - asy) / anchor.s;
    g.save(); g.setTransform(s, 0, 0, s, sx - s * px, sy - s * py);
    if (alpha !== undefined) g.globalAlpha *= alpha;
    g.drawImage(plate, wx0, wy0, plate.width / anchor.s, plate.height / anchor.s);
    g.restore();
  };

  // silhouette helpers for the painters: dark shapes with a faint warm rim on their upper-left edges
  const SIL = "#070403", RIM = "rgba(200,150,90,0.16)";
  const rim = (c, path, w) => { c.save(); c.strokeStyle = RIM; c.lineWidth = w || 2; c.translate(-1.2, -1.2); c.stroke(path); c.restore(); };
  const fillP = (c, path, col) => { c.fillStyle = col || SIL; c.fill(path); rim(c, path); };
  const P2 = s => new Path2D(s);
  const books = (c, x, y, w, seed) => {
    let cx = x;
    const R = VZ.rng(seed);
    while (cx < x + w) {
      const bw = 12 + R() * 20, bh = 60 + R() * 70, lean = R() < 0.12 ? (R() - 0.5) * 0.3 : 0;
      c.save(); c.translate(cx + bw / 2, y); c.rotate(lean);
      const p = P2(`M ${-bw / 2} 0 L ${-bw / 2} ${-bh} L ${bw / 2} ${-bh} L ${bw / 2} 0 Z`); fillP(c, p, R() < 0.5 ? "#0A0604" : "#080503");
      c.strokeStyle = "rgba(200,150,90,0.07)"; c.lineWidth = 1; c.beginPath(); c.moveTo(-bw / 2 + 3, -bh * 0.2); c.lineTo(bw / 2 - 3, -bh * 0.2); c.moveTo(-bw / 2 + 3, -bh * 0.8); c.lineTo(bw / 2 - 3, -bh * 0.8); c.stroke();
      c.restore(); cx += bw + 1 + (R() < 0.15 ? 18 : 0);
    }
  };
  const globe = (c, x, y, r) => {
    fillP(c, P2(`M ${x - r * 0.5} ${y} L ${x + r * 0.5} ${y} L ${x + r * 0.15} ${y - r * 0.25} L ${x - r * 0.15} ${y - r * 0.25} Z`));
    fillP(c, P2(`M ${x - 4} ${y - r * 0.25} L ${x + 4} ${y - r * 0.25} L ${x + 4} ${y - r * 0.55} L ${x - 4} ${y - r * 0.55} Z`));
    const cy = y - r * 0.55 - r; const p = new Path2D(); p.arc(x, cy, r, 0, TAU); fillP(c, p, "#090503");
    c.strokeStyle = "rgba(200,150,90,0.12)"; c.lineWidth = 2; c.beginPath(); c.ellipse(x, cy, r * 0.45, r, 0.3, 0, TAU); c.stroke(); c.beginPath(); c.arc(x, cy, r + 6, Math.PI * 0.75, Math.PI * 2.25); c.stroke();
  };
  const armillary = (c, x, y, r) => {
    fillP(c, P2(`M ${x - r * 0.45} ${y} L ${x + r * 0.45} ${y} L ${x + 5} ${y - r * 0.5} L ${x - 5} ${y - r * 0.5} Z`));
    const cy = y - r * 0.5 - r;
    c.strokeStyle = "#0A0603"; c.lineWidth = 7;
    [[r, r, 0], [r, r * 0.35, 0.4], [r * 0.35, r, 0], [r, r * 0.6, -0.5]].forEach(([a, b, rot]) => { c.beginPath(); c.ellipse(x, cy, a, b, rot, 0, TAU); c.stroke(); });
    c.strokeStyle = "rgba(200,150,90,0.14)"; c.lineWidth = 1.5;
    [[r, r, 0], [r, r * 0.35, 0.4], [r * 0.35, r, 0], [r, r * 0.6, -0.5]].forEach(([a, b, rot]) => { c.beginPath(); c.ellipse(x - 1.5, cy - 1.5, a, b, rot, Math.PI, TAU); c.stroke(); });
  };
  const clock = (c, x, y, r) => {
    const p = new Path2D(); p.arc(x, y, r, 0, TAU); fillP(c, p, "#090503");
    c.strokeStyle = "rgba(200,150,90,0.12)"; c.lineWidth = 1.5; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; c.beginPath(); c.moveTo(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78); c.lineTo(x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9); c.stroke(); }
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + r * 0.5, y - r * 0.2); c.moveTo(x, y); c.lineTo(x - r * 0.1, y - r * 0.65); c.stroke();
  };
  const windowArch = (c, x, y, w, h, glass) => {
    const sky = c.createLinearGradient(0, y, 0, y + h);
    sky.addColorStop(0, glass || "rgba(70,92,125,0.55)"); sky.addColorStop(1, "rgba(30,40,58,0.45)");
    const p = P2(`M ${x} ${y + h} L ${x} ${y + w / 2} A ${w / 2} ${w / 2} 0 0 1 ${x + w} ${y + w / 2} L ${x + w} ${y + h} Z`);
    c.fillStyle = sky; c.fill(p);
    const glow = c.createRadialGradient(x + w / 2, y + h * 0.35, 0, x + w / 2, y + h * 0.35, w * 1.6);
    glow.addColorStop(0, "rgba(150,175,215,0.16)"); glow.addColorStop(1, "rgba(150,175,215,0)");
    c.fillStyle = glow; c.fillRect(x - w, y - w, w * 3, h + w * 2);
    c.strokeStyle = "#050302"; c.lineWidth = 8; c.stroke(p);
    c.lineWidth = 5; c.beginPath(); c.moveTo(x + w / 2, y); c.lineTo(x + w / 2, y + h);
    for (let k = 1; k < 4; k++) { c.moveTo(x, y + w / 2 + (k * (h - w / 2)) / 4); c.lineTo(x + w, y + w / 2 + (k * (h - w / 2)) / 4); }
    c.stroke();
  };
  const shelf = (c, x, y, w) => {
    fillP(c, P2(`M ${x} ${y} L ${x + w} ${y} L ${x + w} ${y + 12} L ${x} ${y + 12} Z`), "#0B0704");
    c.strokeStyle = "rgba(200,150,90,0.12)"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); c.stroke();
  };

  /* the atelier behind the brass machine: shelves of instruments on the left, a moonlit window on the right */
  L.atelier = () => L.plate("atelier", 2400, 1400, 2.6, (c, w, h) => {
    const wall = c.createLinearGradient(0, 0, 0, h); wall.addColorStop(0, "#120B07"); wall.addColorStop(0.7, "#0D0805"); wall.addColorStop(1, "#090504"); c.fillStyle = wall; c.fillRect(0, 0, w, h);
    // panelling, very faint
    c.strokeStyle = "rgba(200,150,90,0.035)"; c.lineWidth = 2;
    for (let x = 60; x < w; x += 300) c.strokeRect(x, 980, 240, 300);
    windowArch(c, 1980, 160, 300, 640);
    // left shelves
    [380, 640, 900].forEach((y, k) => { shelf(c, 90, y, 640); });
    books(c, 100, 380, 300, 11); globe(c, 560, 380, 70);
    clock(c, 200, 560, 52); books(c, 300, 640, 260, 23); armillary(c, 640, 640, 70);
    books(c, 100, 900, 220, 37); fillP(c, P2("M 400 900 L 400 840 Q 430 820 460 840 L 460 900 Z"), "#090503"); fillP(c, P2("M 500 900 L 500 860 L 560 860 L 560 900 Z"));
    // a tall cabinet bottom right with an hourglass
    fillP(c, P2("M 1880 1400 L 1880 900 L 2320 900 L 2320 1400 Z"), "#080503");
    fillP(c, P2("M 2050 900 L 2050 880 L 2130 880 L 2130 900 Z M 2060 880 Q 2090 840 2060 800 L 2120 800 Q 2090 840 2120 880 Z M 2050 800 L 2050 790 L 2130 790 L 2130 800 Z"));
    // a hanging lamp, top centre-left (unlit; the light pool comes from the scene)
    c.strokeStyle = "#060302"; c.lineWidth = 3; c.beginPath(); c.moveTo(860, 0); c.lineTo(860, 150); c.stroke();
    fillP(c, P2("M 820 150 L 900 150 L 880 200 L 840 200 Z"));
  });

  /* the forge wall: a chimney hood, tools on a rack, bricks in the firelight */
  L.forgeWall = () => L.plate("forge", 2200, 1300, 2.2, (c, w, h) => {
    const wall = c.createLinearGradient(0, 0, 0, h); wall.addColorStop(0, "#110906"); wall.addColorStop(1, "#0A0504"); c.fillStyle = wall; c.fillRect(0, 0, w, h);
    const R = VZ.rng(77);
    c.strokeStyle = "rgba(190,110,60,0.05)"; c.lineWidth = 1.5;
    for (let y = 20; y < h; y += 46) { const off = (Math.floor(y / 46) % 2) * 60; c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); for (let x = off; x < w; x += 120) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 46); c.stroke(); } }
    // hood over the forge (the fire sits around world x 300, so the hood is centred there in plate coordinates)
    fillP(c, P2("M 300 0 L 820 0 L 760 360 L 360 360 Z"), "#080403");
    fillP(c, P2("M 340 360 L 780 360 L 780 386 L 340 386 Z"), "#0A0604");
    // tool rack, right of the hood
    shelf(c, 980, 220, 520);
    const tool = (x, len, head) => { c.strokeStyle = "#070403"; c.lineWidth = 9; c.beginPath(); c.moveTo(x, 232); c.lineTo(x + (R() - 0.5) * 8, 232 + len); c.stroke(); c.strokeStyle = RIM; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 3, 232); c.lineTo(x - 3, 232 + len); c.stroke(); if (head) fillP(c, P2(head)); };
    tool(1020, 260, null); tool(1060, 280, null);                                   // tongs
    tool(1140, 200, "M 1118 432 L 1162 432 L 1162 470 L 1118 470 Z");               // hammer
    tool(1220, 230, "M 1196 462 L 1244 462 L 1238 500 L 1202 500 Z");
    c.strokeStyle = "#070403"; c.lineWidth = 10; c.beginPath(); c.arc(1340, 330, 46, Math.PI * 0.1, Math.PI * 0.9, true); c.stroke();   // a horseshoe
    tool(1440, 300, "M 1410 532 L 1470 532 L 1460 556 L 1420 556 Z");               // a poker
    // a bellows, left of the forge
    fillP(c, P2("M 60 900 Q 60 820 160 800 L 250 840 L 250 880 L 160 930 Q 60 960 60 900 Z"), "#0A0604");
  });

  /* the hall in Paris: panelled wall, two tall windows, books between them, a chandelier */
  L.hall = () => L.plate("hall", 2200, 1200, 1.8, (c, w, h) => {
    // plate pixel = world pixel + (140, 160): the hall's world spans x -140..2060, y -160..1040
    const X = x => x + 140, Y = y => y + 160;
    const wall = c.createLinearGradient(0, 0, 0, h); wall.addColorStop(0, "#110A06"); wall.addColorStop(0.75, "#0D0805"); wall.addColorStop(1, "#080504"); c.fillStyle = wall; c.fillRect(0, 0, w, h);
    c.strokeStyle = "rgba(200,150,90,0.045)"; c.lineWidth = 2;
    for (let x = -100; x < 2000; x += 220) { c.strokeRect(X(x), Y(470), 180, 120); c.strokeRect(X(x), Y(-120), 180, 200); }
    windowArch(c, X(340), Y(110), 160, 360, "rgba(80,100,135,0.6)");
    windowArch(c, X(1300), Y(110), 160, 360, "rgba(80,100,135,0.6)");
    // bookcases between the windows
    [210, 330, 450].forEach(y => shelf(c, X(560), Y(y), 800));
    books(c, X(570), Y(210), 780, 5); books(c, X(570), Y(330), 780, 9); books(c, X(570), Y(450), 780, 13);
    // the chandelier's frame (its flames are drawn live)
    c.strokeStyle = "#060302"; c.lineWidth = 3; c.beginPath(); c.moveTo(X(960), Y(-160)); c.lineTo(X(960), Y(36)); c.stroke();
    c.lineWidth = 6; c.beginPath(); c.ellipse(X(960), Y(60), 150, 22, 0, 0, TAU); c.stroke();
    c.strokeStyle = "rgba(200,150,90,0.18)"; c.lineWidth = 1.5; c.beginPath(); c.ellipse(X(960), Y(58), 150, 22, 0, Math.PI, TAU); c.stroke();
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; c.strokeStyle = "#060302"; c.lineWidth = 3; c.beginPath(); c.moveTo(X(960), Y(36)); c.lineTo(X(960 + 150 * Math.cos(a)), Y(60 + 22 * Math.sin(a))); c.stroke(); }
  });

  /* ---------- a seated person: volumetric silhouette, period cues, two-tone rim ---------- */
  // o: { s (scale), hair 0..3, prop "clasp"|"paper"|"chin"|"quill", shake (px), hot (0..1 hot rim), flick (candle 0..1) }
  L.figure = function (g, x, base, o) {
    o = o || {};
    const s = o.s || 1, hs = o.shake || 0, fl = o.flick === undefined ? 1 : o.flick;
    g.save(); g.translate(x, base); g.scale(s, s);
    // coat: dark at the shoulders, warmer near the candles below
    const coat = g.createLinearGradient(0, -140, 0, 0); coat.addColorStop(0, "#060403"); coat.addColorStop(1, `rgb(${22 * fl | 0},${13 * fl | 0},${8 * fl | 0})`);
    const torso = new Path2D("M -100 0 C -100 -62 -92 -102 -60 -120 C -48 -128 -36 -132 -26 -136 L 26 -136 C 36 -132 48 -128 60 -120 C 92 -102 100 -62 100 0 Z");
    g.fillStyle = coat; g.fill(torso);
    // lapels catching the candles
    g.strokeStyle = `rgba(150,96,55,${0.35 * fl})`; g.lineWidth = 2;
    g.beginPath(); g.moveTo(-24, -134); g.lineTo(-52, -40); g.moveTo(24, -134); g.lineTo(52, -40); g.stroke();
    // arms down to the table
    g.fillStyle = "#070403";
    g.fill(new Path2D("M -96 -50 C -88 -20 -70 -6 -40 -2 L -36 6 L -100 6 Z"));
    g.fill(new Path2D("M 96 -50 C 88 -20 70 -6 40 -2 L 36 6 L 100 6 Z"));
    // head, neck, standing collar, cravat
    g.save(); g.translate(hs, 0);
    g.fillStyle = "#050302"; g.fillRect(-13, -164, 26, 30);
    g.beginPath(); g.ellipse(0, -194, 31, 39, 0, 0, TAU); g.fill();
    const hair = [
      () => { g.beginPath(); g.ellipse(-28, -194, 12, 24, 0.15, 0, TAU); g.ellipse(28, -194, 12, 24, -0.15, 0, TAU); g.fill(); },         // receding, full at the sides
      () => { g.beginPath(); g.ellipse(0, -222, 34, 15, 0, 0, TAU); g.ellipse(-16, -212, 14, 10, 0.5, 0, TAU); g.ellipse(14, -212, 14, 10, -0.5, 0, TAU); g.fill(); },   // brushed forward
      () => { g.beginPath(); g.ellipse(0, -214, 40, 28, 0, 0, TAU); g.ellipse(-30, -196, 14, 20, 0, 0, TAU); g.ellipse(30, -196, 14, 20, 0, 0, TAU); g.fill(); },          // full
      () => { g.beginPath(); g.ellipse(8, -220, 36, 17, 0.12, 0, TAU); g.ellipse(-28, -200, 10, 16, 0, 0, TAU); g.fill(); },                                             // swept to one side
    ][o.hair || 0];
    hair();
    g.fillStyle = "#060403";
    g.fill(new Path2D("M -30 -132 L -25 -172 L -9 -150 Z M 30 -132 L 25 -172 L 9 -150 Z"));
    g.fillStyle = `rgba(206,184,150,${0.26 + 0.14 * fl})`;
    g.fill(new Path2D("M -12 -152 C -12 -136 -5 -126 0 -121 C 5 -126 12 -136 12 -152 Z"));
    // cool moonlight rim from the windows behind, along the outline of head and hair
    const RE = [[0, -194, 32, 40], [0, -203, 35, 46], [0, -204, 42, 47], [4, -205, 37, 46]][o.hair || 0];
    g.strokeStyle = "rgba(150,176,215,0.5)"; g.lineWidth = 2.2;
    g.beginPath(); g.ellipse(RE[0], RE[1], RE[2], RE[3], 0, Math.PI * 1.14, Math.PI * 1.86); g.stroke();
    if (o.hot > 0) {
      g.strokeStyle = `rgba(255,140,70,${0.85 * o.hot})`; g.lineWidth = 2.8;
      g.beginPath(); g.ellipse(RE[0], RE[1], RE[2] + 1, RE[3] + 1, 0, Math.PI * 1.02, Math.PI * 1.98); g.stroke();
      K.glow(g, 0, -180, 160, "255,120,60", 0.13 * o.hot);
    }
    g.restore();
    // cool rim on the shoulders
    g.strokeStyle = "rgba(150,176,215,0.35)"; g.lineWidth = 2;
    g.beginPath(); g.moveTo(-98, -40); g.bezierCurveTo(-96, -86, -86, -106, -60, -121); g.moveTo(98, -40); g.bezierCurveTo(96, -86, 86, -106, 60, -121); g.stroke();
    if (o.hot > 0) { g.strokeStyle = `rgba(255,140,70,${0.7 * o.hot})`; g.lineWidth = 2.6; g.beginPath(); g.moveTo(-99, -30); g.bezierCurveTo(-97, -86, -87, -106, -60, -121); g.stroke(); }
    // hands and props, lit from the table
    const hand = (hx, hy, rot) => { K.glow(g, hx, hy, 34, "255,170,100", 0.12 * fl); g.fillStyle = `rgba(206,170,134,${0.5 + 0.2 * fl})`; g.beginPath(); g.ellipse(hx, hy, 13, 8, rot || 0, 0, TAU); g.fill(); };
    if (o.prop === "clasp") { hand(-9, -8, 0.3); hand(9, -9, -0.3); }
    else if (o.prop === "paper") { g.save(); g.translate(0, -24); g.rotate(-0.12); g.fillStyle = `rgba(214,196,160,${0.4 + 0.2 * fl})`; g.fillRect(-44, -30, 78, 54); g.strokeStyle = "rgba(80,55,35,0.4)"; g.lineWidth = 1; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(-36, -20 + k * 9); g.lineTo(24, -20 + k * 9); g.stroke(); } g.restore(); hand(-40, -8); hand(34, -10); }
    else if (o.prop === "chin") { g.strokeStyle = "#070403"; g.lineWidth = 24; g.lineCap = "round"; g.beginPath(); g.moveTo(70, -20); g.lineTo(26 + hs, -150); g.stroke(); hand(22 + hs, -156, 1.2); hand(-36, -6); }
    else if (o.prop === "quill") { hand(-34, -6); hand(32, -8); g.strokeStyle = "rgba(220,205,180,0.6)"; g.lineWidth = 2; g.beginPath(); g.moveTo(30, -8); g.lineTo(74, -78); g.stroke(); g.fillStyle = "rgba(220,205,180,0.35)"; g.beginPath(); g.ellipse(64, -62, 6, 22, 0.55, 0, TAU); g.fill(); }
    g.restore();
  };

  /* ---------- the candle-lit manuscript page (the same picture in s04 and s05, so their seam is invisible) ---------- */
  const PX = 240, PY = 120, PW = 1440, PH = 660;
  L.pageTex = () => cache.page || (cache.page = (() => {
    const c = mk(PW, PH), x = c.getContext("2d"), R = VZ.rng(1807);
    // deckled edge
    const edge = new Path2D(); const N = 220;
    for (let i = 0; i <= N; i++) {
      const u = i / N, j = () => (R() - 0.5) * 7;
      let px, py;
      if (u < 0.25) { px = 6 + u * 4 * (PW - 12); py = 6 + j(); }
      else if (u < 0.5) { px = PW - 6 + j(); py = 6 + (u - 0.25) * 4 * (PH - 12); }
      else if (u < 0.75) { px = PW - 6 - (u - 0.5) * 4 * (PW - 12); py = PH - 6 + j(); }
      else { px = 6 + j(); py = PH - 6 - (u - 0.75) * 4 * (PH - 12); }
      if (u < 0.25 || (u >= 0.5 && u < 0.75)) py += j() * 0.6; else px += j() * 0.6;
      i ? edge.lineTo(px, py) : edge.moveTo(px, py);
    }
    edge.closePath();
    x.save(); x.clip(edge);
    const base = x.createRadialGradient(PW * 0.5, PH * 0.45, 40, PW * 0.5, PH * 0.5, PW * 0.62);
    base.addColorStop(0, "#544231"); base.addColorStop(0.6, "#44352A"); base.addColorStop(1, "#281C14");
    x.fillStyle = base; x.fillRect(0, 0, PW, PH);
    for (let i = 0; i < 2600; i++) { const fx = R() * PW, fy = R() * PH, a = R() * Math.PI, l = 4 + R() * 18; x.strokeStyle = `rgba(${R() < 0.5 ? "30,20,12" : "120,95,70"},${0.05 + R() * 0.07})`; x.lineWidth = 0.7; x.beginPath(); x.moveTo(fx, fy); x.lineTo(fx + Math.cos(a) * l, fy + Math.sin(a) * l); x.stroke(); }
    for (let i = 0; i < 160; i++) { const fx = R() * PW, fy = R() * PH, r = 6 + R() * 40, gg = x.createRadialGradient(fx, fy, 0, fx, fy, r); gg.addColorStop(0, `rgba(40,26,14,${0.05 + R() * 0.06})`); gg.addColorStop(1, "rgba(40,26,14,0)"); x.fillStyle = gg; x.fillRect(fx - r, fy - r, 2 * r, 2 * r); }
    // handwriting: the memoir's title and a few lines of script, in iron-gall ink
    x.fillStyle = "rgba(38,24,13,0.82)"; x.font = 'italic 400 34px Baskerville, serif'; x.textBaseline = "alphabetic";
    if (L.pageTitle) x.fillText(L.pageTitle, 60, 70);                        // set per episode, e.g. the memoir's title
    const script = (x0, y0, w, seed) => {
      const r = VZ.rng(seed); let cx = x0;
      x.strokeStyle = "rgba(38,24,13,0.55)"; x.lineWidth = 1.3; x.beginPath(); x.moveTo(cx, y0);
      while (cx < x0 + w) { const word = 20 + r() * 60; for (let k = 0; k < word; k += 2) { const yy = y0 - 5 * Math.abs(Math.sin((cx + k) * 0.55 + r())) * (0.6 + 0.4 * r()); x.lineTo(cx + k, yy); } cx += word + 10 + r() * 8; x.moveTo(cx, y0); }
      x.stroke();
    };
    script(60, 108, 560, 3); script(60, 136, 470, 5); script(PW - 520, PH - 46, 460, 7); script(PW - 480, PH - 22, 380, 9);
    // a vignette from the candle's fall-off and a darker rim
    const vg = x.createRadialGradient(PW * 0.5, PH * 0.5, PW * 0.3, PW * 0.5, PH * 0.5, PW * 0.72); vg.addColorStop(0, "rgba(10,6,4,0)"); vg.addColorStop(1, "rgba(10,6,4,0.55)"); x.fillStyle = vg; x.fillRect(0, 0, PW, PH);
    x.restore();
    x.strokeStyle = "rgba(20,12,7,0.6)"; x.lineWidth = 2; x.stroke(edge);
    return c;
  })());
  /* the page, in screen space, with the candle's warm light moving slightly across it */
  L.page = function (g, t, A) {
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha *= A;
    g.fillStyle = "rgba(0,0,0,0.45)"; g.filter = "blur(18px)"; g.fillRect(PX + 14, PY + 22, PW, PH); g.filter = "none";   // the page's shadow on the desk
    g.drawImage(L.pageTex(), PX, PY);
    const lx = 760 + 60 * Math.sin(t * 0.7), ly = 300 + 30 * Math.sin(t * 0.9 + 1);
    const cl = g.createRadialGradient(lx, ly, 0, lx, ly, 900); cl.addColorStop(0, "rgba(255,196,140,0.06)"); cl.addColorStop(1, "rgba(255,196,140,0)");
    g.fillStyle = cl; g.fillRect(PX, PY, PW, PH);
    g.restore();
  };
  L.PAGE = { x: PX, y: PY, w: PW, h: PH, ink: "rgba(38,24,13,0.86)", red: "#A8341A" };

  /* ---------- night water: the moon's column and its glints, in the current transform ----------
     o: { x (under the moon), hz (horizon y), bottom (y), rgb (column), a (column alpha), column (false: skip it),
          glints (false: skip them), glint (rgb), ga (glint alpha), rows, n (glints per row), y0, dy (row r sits at hz + y0 + r²·dy),
          spread (r => half-width of row r), flare (rows nearer than this may flare sideways), seed }
     Draw the column before the swell and the ships, and the glints after them. */
  L.moonPath = function (g, t, o) {
    const x0 = o.x, hz = o.hz, bot = o.bottom === undefined ? 1080 : o.bottom, S = o.seed || 0;
    if (o.column !== false) {
      const A = o.a === undefined ? 0.2 : o.a, rgb = o.rgb || "186,204,232", H = bot - hz + 10;
      for (let b = 0; b < 30; b++) {                       // stacked bands: narrow at the horizon, widening towards us
        const y0 = hz + Math.pow(b / 30, 1.5) * H, y1 = hz + Math.pow((b + 1) / 30, 1.5) * H, hw = 24 + (y0 - hz) * 0.6, a = A * (1 - 0.55 * b / 30);
        const cg = g.createLinearGradient(x0 - hw, 0, x0 + hw, 0);
        cg.addColorStop(0, `rgba(${rgb},0)`); cg.addColorStop(0.5, `rgba(${rgb},${a})`); cg.addColorStop(1, `rgba(${rgb},0)`);
        g.fillStyle = cg; g.fillRect(x0 - hw, y0, 2 * hw, y1 - y0 + 1);
      }
    }
    if (o.glints !== false) {
      const rows = o.rows || 34, n = o.n || 12, GA = o.ga === undefined ? 0.5 : o.ga, rgb = o.glint || "226,234,244";
      const y0 = o.y0 === undefined ? 5 : o.y0, dy = o.dy || 0.55, spread = o.spread || (r => 1.6 * (18 + r * 9)), fl = o.flare === undefined ? 16 : o.flare;
      for (let r = 0; r < rows; r++) {
        const y = hz + y0 + r * r * dy; if (y > bot) break;
        for (let k = 0; k < n; k++) {                      // glints crowd to the middle: the sum of two hashes is a triangular spread
          const x = x0 + (K.hash(r * 31 + k + S) + K.hash(r * 57 + k * 3 + S) - 1) * spread(r), f = Math.sin(t * (1.4 + K.hash(k * 7 + r + S)) + r * 1.7 + k);
          const a = GA * Math.max(0, f) * (1 - 0.6 * r / rows), w = 4 + r * 0.8;
          g.fillStyle = `rgba(${rgb},${a})`; g.fillRect(x, y - 0.7, w, 1.4);
          if (f > 0.93 && r < fl) { g.save(); g.translate(x + w / 2, y); g.scale(3.2, 0.55); K.glow(g, 0, 0, 6 + r * 0.4, rgb, 0.45 * (f - 0.93) / 0.07); g.restore(); }   // light on water flares sideways
        }
      }
    }
  };

  /* ---------- a loupe: what is too small to see, magnified in place ----------
     o: { x, y, r (the lens), zoom, at: [tx, ty] (where it looks), A, label (e.g. "×5"), line (rgb), glass (rgb), sheen (rgb) }
     draw(g, zoom) draws the scene's own geometry in world coordinates; it runs inside the lens with `at` at the lens centre,
     magnified by zoom, so divide line widths by zoom to keep them fine. Never draw a different illustration in it. */
  L.loupe = function (g, o, draw) {
    const LX = o.x, LY = o.y, LR = o.r, Z = o.zoom || 5, tx = o.at[0], ty = o.at[1], A = o.A === undefined ? 1 : o.A, line = o.line || "200,220,250";
    const ang = Math.atan2(ty - LY, tx - LX), ga = g.globalAlpha;
    g.globalAlpha = ga * A;
    g.strokeStyle = `rgba(${line},0.7)`; g.lineWidth = 1.1; g.beginPath(); g.arc(tx, ty, LR / Z, 0, TAU); g.stroke();   // where it looks
    K.line(g, [[tx - Math.cos(ang) * (LR / Z), ty - Math.sin(ang) * (LR / Z)], [LX + Math.cos(ang) * LR, LY + Math.sin(ang) * LR]], `rgba(${line},0.45)`, 1);
    g.save(); g.beginPath(); g.arc(LX, LY, LR, 0, TAU); g.clip();
    g.fillStyle = `rgba(${o.glass || "8,13,30"},0.94)`; g.fillRect(LX - LR, LY - LR, 2 * LR, 2 * LR);
    K.glow(g, LX - 40, LY - 50, LR * 1.3, o.sheen || "120,150,220", 0.12);
    g.strokeStyle = `rgba(${line},0.1)`; g.lineWidth = 1; g.beginPath();                                                   // a graticule on the glass
    for (let d = -LR; d <= LR; d += 25) { g.moveTo(LX + d, LY - LR); g.lineTo(LX + d, LY + LR); g.moveTo(LX - LR, LY + d); g.lineTo(LX + LR, LY + d); }
    g.stroke();
    g.translate(LX, LY); g.scale(Z, Z); g.translate(-tx, -ty);
    draw(g, Z);
    g.restore();
    K.brass(g, LX, LY, LR, 7, 1);
    if (o.label) K.text(g, o.label, LX + LR * 0.74, LY + LR * 0.9, { fam: "bask", size: 22, align: "center", color: "#D9B072", a: 0.85 });
    g.globalAlpha = ga;
  };

  /* ---------- a material band between two polylines (membrane, ribbon, string bed) ----------
     top, bot: [x, y] arrays of the same length; o: { y0, y1 (the fill's gradient span), fill: [top, middle, bottom colours],
     heat: [0..1 per sample] (the fibres there turn white-hot), step (fibre spacing in samples), edge, under (edge colours) } */
  L.band = function (g, top, bot, o) {
    o = o || {};
    const F = o.fill || ["rgba(186,104,52,0.66)", "rgba(122,62,30,0.62)", "rgba(60,28,12,0.62)"], fill = g.createLinearGradient(0, o.y0, 0, o.y1);
    fill.addColorStop(0, F[0]); fill.addColorStop(0.5, F[1]); fill.addColorStop(1, F[2]);
    g.fillStyle = fill; g.beginPath(); top.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); for (let i = bot.length - 1; i >= 0; i--) g.lineTo(bot[i][0], bot[i][1]); g.closePath(); g.fill();
    g.lineWidth = 1;
    for (let k = 0; k < top.length; k += o.step || 2) {
      const heat = o.heat ? o.heat[k] : 0;
      g.strokeStyle = `rgba(${240 + 15 * heat | 0},${196 - 46 * heat | 0},${136 - 76 * heat | 0},${0.2 + 0.62 * heat})`;
      g.beginPath(); g.moveTo(top[k][0], top[k][1] + 1); g.lineTo(bot[k][0], bot[k][1] - 1); g.stroke();
    }
    K.line(g, top, o.edge || "rgba(255,216,164,0.92)", 1.8); K.line(g, bot, o.under || "rgba(206,150,96,0.5)", 1.2);
  };

  /* ---------- an engraved brass rule: ticks at their true positions, only the two ends labelled ----------
     o: { x0, x1, y, ticks: [{ s (0..1 along the rule), major }], left, right (end labels), A } */
  L.rule = function (g, o) {
    const x0 = o.x0, x1 = o.x1, y = o.y, ga = g.globalAlpha;
    g.globalAlpha = ga * (o.A === undefined ? 1 : o.A);
    const rg = g.createLinearGradient(0, y - 3, 0, y + 4); rg.addColorStop(0, "#E8C489"); rg.addColorStop(0.5, "#9A7442"); rg.addColorStop(1, "#4A3218");
    g.fillStyle = rg; g.fillRect(x0, y - 3, x1 - x0, 7);
    g.strokeStyle = "rgba(236,198,134,0.85)"; g.lineWidth = 1.4; g.beginPath();
    (o.ticks || []).forEach(({ s, major }) => { const x = VZ.mix(x0, x1, s); g.moveTo(x, y + 4); g.lineTo(x, y + (major ? 22 : 13)); });
    g.stroke();
    if (o.left) K.text(g, o.left, x0, y + 52, { fam: "bask", size: 26, align: "center", color: "#D9B072" });
    if (o.right) K.text(g, o.right, x1, y + 52, { fam: "bask", size: 26, align: "center", color: "#D9B072" });
    g.globalAlpha = ga;
  };

  /* ---------- a vessel cut lengthwise: a bone canal, a pipe, a tunnel (painted once, screen space) ----------
     o: { key, x0, x1 (the open base and the start of the round far end), top(x), bot(x) (inner edges, x0..x1), wall (thickness),
          cap (depth of the far end), windows: [{ y0, y1 }] (openings through the base wall), cavity: { x, y, rx, ry } (a dark
          space beyond the base), seed }
     Returns { img, inner } — the plate, and the space inside as a Path2D to clip what floats in it (motes, glows). */
  const pore = (c, R, x, y, r, dir, rimA) => {               // a soft-edged cell, as in spongy bone; never a hard dot
    const e = 0.45 + R() * 0.55;
    c.save(); c.translate(x, y); c.rotate(R() * Math.PI); c.scale(1, e);
    const pg = c.createRadialGradient(0, 0, 0, 0, 0, r); pg.addColorStop(0, "rgba(9,5,3,0.8)"); pg.addColorStop(0.6, "rgba(9,5,3,0.55)"); pg.addColorStop(1, "rgba(9,5,3,0)");
    c.fillStyle = pg; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
    c.restore();
    c.strokeStyle = `rgba(236,200,150,${rimA})`; c.lineWidth = 0.9; c.beginPath();   // the pore's far lip catches the light from the canal
    c.arc(x, y + dir * r * 0.35, r * 0.9, dir > 0 ? 0.15 * Math.PI : 1.15 * Math.PI, dir > 0 ? 0.85 * Math.PI : 1.85 * Math.PI); c.stroke();
  };
  L.cutaway = function (o) {
    const key = "cut:" + o.key;
    if (cache[key]) return cache[key];
    const x0 = o.x0, x1 = o.x1, top = o.top, bot = o.bot, wall = o.wall || 64, cap = o.cap || 110, N = 96;
    const outline = off => {                                   // the inner outline grown by `off`: flat base, round far end
      const p = new Path2D(), cy = (top(x1) + bot(x1)) / 2, ry = (bot(x1) - top(x1)) / 2 + off;
      p.moveTo(x0 - off, top(x0) - off);
      for (let i = 0; i <= N; i++) { const x = VZ.mix(x0, x1, i / N); p.lineTo(x, top(x) - off); }
      p.ellipse(x1, cy, cap + off, ry, 0, -Math.PI / 2, Math.PI / 2);
      for (let i = N; i >= 0; i--) { const x = VZ.mix(x0, x1, i / N); p.lineTo(x, bot(x) + off); }
      p.lineTo(x0 - off, bot(x0) + off); p.closePath();
      return p;
    };
    const inner = outline(0);
    const img = L.plate(key + ":img", 1920, 1080, o.blur === undefined ? 0.8 : o.blur, (c, w, h) => {
      const R = VZ.rng(o.seed || 7);
      // the mass around it, in shadow, with a few large pores
      const mg = c.createLinearGradient(0, 0, 0, h); mg.addColorStop(0, "#0C0705"); mg.addColorStop(0.5, "#140D08"); mg.addColorStop(1, "#090504");
      c.fillStyle = mg; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 420; i++) pore(c, R, R() * w, R() * h, 3 + R() * R() * 16, R() < 0.5 ? 1 : -1, 0.05);
      if (o.cavity) {                                          // a dark space beyond the base (the middle ear, a chamber)
        const cv = o.cavity, cg = c.createRadialGradient(cv.x, cv.y, 0, cv.x, cv.y, Math.max(cv.rx, cv.ry));
        cg.addColorStop(0, "rgba(4,2,1,0.95)"); cg.addColorStop(0.75, "rgba(5,3,2,0.85)"); cg.addColorStop(1, "rgba(5,3,2,0)");
        c.save(); c.translate(cv.x, cv.y); c.scale(cv.rx / Math.max(cv.rx, cv.ry), cv.ry / Math.max(cv.rx, cv.ry)); c.translate(-cv.x, -cv.y);
        c.fillStyle = cg; c.beginPath(); c.arc(cv.x, cv.y, Math.max(cv.rx, cv.ry), 0, TAU); c.fill(); c.restore();
      }
      // the walls' cut faces, painted on their own layer: a dense lamina along the canal, spongy bone behind it (cells growing
      // larger away from the canal), mottled, then masked so the light from the canal falls off and the bone dissolves into the dark
      const D = wall * 1.5, bone = mk(w, h), b = bone.getContext("2d");
      b.fillStyle = "#4A3828"; b.fillRect(0, 0, w, h);
      for (let i = 0; i < 90; i++) { const x = R() * w, y = R() * h, r = 20 + R() * 70, gg = b.createRadialGradient(x, y, 0, x, y, r), lt = R() < 0.5; gg.addColorStop(0, lt ? "rgba(150,122,92,0.22)" : "rgba(20,13,8,0.3)"); gg.addColorStop(1, "rgba(0,0,0,0)"); b.fillStyle = gg; b.fillRect(x - r, y - r, 2 * r, 2 * r); }
      const cell = (x, y, d, dir) => { const f = Math.min(1, d / D); pore(b, R, x, y, 1 + (1.5 + 7 * f) * (0.4 + R()), dir, 0.18 * (1 - f)); };
      for (let i = 0; i < 1500; i++) {
        const x = VZ.mix(x0 - D, x1 + cap + D * 0.6, R()), up = R() < 0.5, d = 9 + Math.pow(R(), 0.8) * D, xx = Math.min(Math.max(x, x0), x1);
        cell(x, up ? top(xx) - d : bot(xx) + d, d, up ? 1 : -1);
      }
      for (let i = 0; i < 260; i++) { const d = 9 + R() * D; cell(x0 - d, VZ.mix(top(x0) - D, bot(x0) + D, R()), d, 1); }
      const mask = mk(w, h), m = mask.getContext("2d");
      for (let k = 12; k >= 1; k--) { m.strokeStyle = "rgba(0,0,0,0.13)"; m.lineWidth = (2 * D * k) / 12; m.lineJoin = "round"; m.stroke(inner); }
      m.fillStyle = "#000"; m.fill(inner);
      b.globalCompositeOperation = "destination-in"; b.drawImage(mask, 0, 0); b.globalCompositeOperation = "source-over";
      c.drawImage(bone, 0, 0);
      c.save(); c.lineJoin = "round";
      c.strokeStyle = "rgba(196,164,122,0.5)"; c.lineWidth = 16; c.stroke(inner);   // the dense lamina along the canal
      [6, 13].forEach((d, i) => { c.strokeStyle = `rgba(236,206,162,${0.14 - i * 0.05})`; c.lineWidth = 1; c.stroke(outline(d)); });
      c.restore();
      // the fluid inside, darker towards the walls so the canal reads as a tube
      const fg = c.createLinearGradient(0, top(x0), 0, bot(x0)); fg.addColorStop(0, "#160D07"); fg.addColorStop(0.5, "#24150B"); fg.addColorStop(1, "#130B06");
      c.fillStyle = fg; c.fill(inner);
      c.save(); c.clip(inner); c.lineJoin = "round";
      for (let k = 8; k >= 1; k--) { c.strokeStyle = "rgba(4,2,1,0.09)"; c.lineWidth = (2 * 70 * k) / 8; c.stroke(inner); }
      c.restore();
      // openings through the base wall, their edges lit
      (o.windows || []).forEach(wd => {
        c.fillStyle = "#0A0604"; c.beginPath(); c.roundRect(x0 - wall - 3, wd.y0, wall + 6, wd.y1 - wd.y0, 8); c.fill();
        c.strokeStyle = "rgba(240,210,166,0.4)"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x0 - wall, wd.y0); c.lineTo(x0, wd.y0); c.moveTo(x0 - wall, wd.y1); c.lineTo(x0, wd.y1); c.stroke();
      });
      c.strokeStyle = "rgba(240,210,166,0.5)"; c.lineWidth = 1.6; c.stroke(inner);   // the cut edge catches the light
    });
    return (cache[key] = { img, inner });
  };

  /* ---------- a screen-space plate revealed from left to right: p (0..1) is how far the edge has run, feather in px ---------- */
  L.wipe = function (g, img, p, feather) {
    if (p <= 0) return;
    const ga = g.globalAlpha;
    if (p >= 1) { g.drawImage(img, 0, 0); return; }
    const W = img.width, H = img.height, F = feather || 240, edge = -F + p * (W + 2 * F), S = 24;
    for (let x = 0; x < W; x += S) {
      const a = VZ.clamp01((edge - x) / F);
      if (a <= 0) break;
      g.globalAlpha = ga * a; g.drawImage(img, x, 0, S, H, x, 0, S, H);
    }
    g.globalAlpha = ga;
  };
})();
