/* Sample scenes showing the house patterns. Replace them with the episode's own:
   s01 — a hook inside one illustrated world: a floating island town, backlit silhouettes, ambient life,
         a camera that starts close and pulls back, a marker for "you".
   s02 — the title surfacing out of light, with a seal. */
window.SCENES = window.SCENES || [];
(function () {
  const { C, s, h, P } = VZ;

  window.SCENES.push({
    id: "s01", t0: 0, t1: 16.3,
    build(tl, root) {
      const { el, world } = VZ.scene(root, "s01");
      const st = VZ.stage(world, "s01");
      const CX = 960, GY = 640, RX = 620, RY = 56;   // the island: disc centre and radii (screen px)

      // light behind the world, the island's face and underside
      s("ellipse", { cx: CX, cy: GY - 160, rx: RX * 1.1, ry: 300, fill: st.u("accentSoft") }, st.svg);
      st.grad("face", "linearGradient", { x1: 0, y1: 0, x2: 0, y2: 1 }, [[0, VZ.shade(C.accent, 0.5), 1], [1, VZ.shade(C.accent, 0.95), 1]]);
      let under = `M${CX - RX} ${GY} A${RX} ${RY} 0 0 0 ${CX + RX} ${GY}`;
      const R = VZ.rng(11);
      for (let x = CX + RX; x >= CX - RX; x -= 24) { const e = Math.sqrt(Math.max(0, 1 - ((x - CX) / RX) ** 2)); under += ` L${x} ${(GY + RY * e + 22 * e * (0.7 + R() * 0.6)).toFixed(1)}`; }
      P.path(st.svg, under + " Z", VZ.shade(C.warm, 0.45));
      s("ellipse", { cx: CX, cy: GY, rx: RX, ry: RY, fill: st.u("face") }, st.svg);

      // the town, drawn in scenery units (100 units = 50 px)
      const town = s("g", { transform: `translate(${CX} ${GY}) scale(0.5)` }, st.svg);
      const W = "#FFC97A";
      [-1000, -880, -760, -640, -380, -260, 260, 380, 640, 760, 880, 1000].forEach((x, k) => P.house(town, x, -40 + (k % 2) * 6, 70 + (k % 3) * 8, 58 + (k % 2) * 10, k === 4 ? W : k % 3 ? W : null));
      P.hall(town, 0, -36, 190, 120, { double: true, win: W });
      P.willow(town, -520, 40, 110); P.pine(town, 520, 40, 120);
      const folk = [[-300, 40], [-120, 52], [140, 46], [320, 58]].map(([x, b], k) => ({ g: P.figure(town, 0, b, 30, { face: k % 2 ? -1 : 1 }), x, ph: k * 1.7 }));
      const smoke = [];
      [-760, -260, 380, 880].forEach(x => { for (let k = 0; k < 3; k++) smoke.push({ e: s("circle", { r: 6, fill: "#D8CFC0", opacity: 0 }, town), x, ph: k / 3 }); });
      const birds = [0, 1, 2, 3, 4].map(k => ({ e: P.bird(town, 3), k }));
      s("path", { d: `M${CX - RX} ${GY} A${RX} ${RY} 0 0 0 ${CX + RX} ${GY}`, fill: "none", stroke: C.accentHot, "stroke-width": 2, opacity: 0.8 }, st.svg);

      // "you": one lit window with a marker
      const mx = CX - 190, my = GY - 30;
      const mark = s("g", { opacity: 0 }, st.svg);
      s("circle", { cx: mx, cy: my, r: 48, fill: st.u("accent") }, mark);
      const ring = s("circle", { cx: mx, cy: my, r: 14, fill: "none", stroke: C.accent, "stroke-width": 1.8, opacity: 0 }, mark);
      s("circle", { cx: mx, cy: my, r: 7, fill: C.accentHot }, mark);
      s("line", { x1: mx - 18, y1: my, x2: mx - 70, y2: my - 50, stroke: C.accent, "stroke-width": 1.4 }, mark);
      VZ.svgText(mark, mx - 80, my - 56, "你", { fill: C.accent, "font-family": "Songti SC", "font-weight": 700, "font-size": 40, "text-anchor": "end" });
      tl.fromTo(mark, { opacity: 0 }, { opacity: 1, duration: 0.6 }, 6.6);
      VZ.pulse(tl, ring, 6.7, 3, 8, 36, 1.0, 0.9);

      // ambient life: every position is a pure function of t
      const amb = { t: 0 };
      const tick = t => {
        folk.forEach(f => f.g.setAttribute("transform", `translate(${(f.x + 24 * Math.sin(t * 0.4 + f.ph)).toFixed(1)} 0)`));
        smoke.forEach(m => { const f = (m.ph + t * 0.22) % 1; m.e.setAttribute("cx", (m.x + 12 * f).toFixed(1)); m.e.setAttribute("cy", (-110 - f * 70).toFixed(1)); m.e.setAttribute("r", (5 + f * 10).toFixed(1)); m.e.setAttribute("opacity", (Math.sin(Math.PI * f) * 0.35).toFixed(2)); });
        birds.forEach(b => { const f = (b.k * 0.2 + t * 0.04) % 1; b.e.setAttribute("transform", `translate(${(-1100 + f * 2200).toFixed(1)} ${(-330 - (b.k % 3) * 22 + 8 * Math.sin(t * 2 + b.k)).toFixed(1)}) scale(1 ${(0.6 + 0.4 * Math.cos(t * 6 + b.k)).toFixed(2)})`); });
      };
      tick(0);
      tl.fromTo(amb, { t: 0 }, { t: 16.3, duration: 16.3, ease: "none", onUpdate: () => tick(amb.t) }, 0);

      // camera: start close on the lit window, pull back to the whole island
      VZ.camera(tl, world, [
        { px: mx, py: my - 20, s: 2.4, sy: 470 },
        { t: 0.8, d: 6.0, px: CX, py: GY - 120, s: 1.0, sy: 500, ease: "power2.inOut" },
      ]);
      const crown = s("ellipse", { cx: CX, cy: GY - 140, rx: 420, ry: 220, fill: st.u("accent"), opacity: 0 }, st.svg);
      tl.fromTo(crown, { opacity: 0 }, { opacity: 0.9, duration: 1.4, ease: "power2.in" }, 14.0);
      return { el };
    },
  });

  window.SCENES.push({
    id: "s02", t0: 15.8, t1: 21.7,
    build(tl, root) {
      const { el, world } = VZ.scene(root, "s02");
      const st = VZ.stage(world, "s02");
      const halo = s("ellipse", { cx: 960, cy: 420, rx: 520, ry: 330, fill: st.u("accentSoft"), opacity: 0 }, st.svg);
      const big = h("div", { class: "abs kai", style: { left: "0px", top: "250px", width: "1920px", textAlign: "center", fontWeight: 900, fontSize: "260px", lineHeight: "1", color: C.fg,
        textShadow: "0 0 60px rgba(232,194,119,0.35), 0 0 18px rgba(6,7,12,0.9)" } }, world, "题");
      const sub = h("div", { class: "abs song", style: { left: "0px", top: "560px", width: "1920px", textAlign: "center", fontWeight: 900, fontSize: "84px", lineHeight: "1", letterSpacing: "0.32em", paddingLeft: "0.32em", color: C.fg } }, world, "片名四字");
      const caps = h("div", { class: "abs caps", style: { left: "0px", top: "690px", width: "1920px", textAlign: "center" } }, world, "English Caps Line");
      const seal = VZ.seal(world, 1110, 270, 66, "题");
      tl.fromTo(halo, { opacity: 0 }, { opacity: 1, duration: 1.6, ease: "power1.out" }, 15.9);
      VZ.ink(tl, big, 16.0, { blur: 30, scale: 1.16, d: 1.5 });
      tl.fromTo(sub, { opacity: 0, letterSpacing: "0.6em", y: 12 }, { opacity: 1, letterSpacing: "0.32em", y: 0, duration: 1.2, ease: "power2.out" }, 16.9);
      tl.fromTo(caps, { opacity: 0 }, { opacity: 1, duration: 0.9, ease: "power1.out" }, 17.6);
      tl.fromTo(seal, { opacity: 0, scale: 1.7 }, { opacity: 1, scale: 1, duration: 0.32, ease: "power3.in" }, 18.3);
      tl.fromTo(world, { scale: 1 }, { scale: 1.035, duration: 5.6, ease: "none" }, 15.9);
      return { el };
    },
  });
})();
