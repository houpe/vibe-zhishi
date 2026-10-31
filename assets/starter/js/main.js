/* Assemble the film on one paused timeline: shared sky, scene layers, handoffs, narration, grain.
   index.html registers the returned timeline as window.__timelines["main"]. */
window.VZ_BUILD = function () {
  const tl = gsap.timeline({ paused: true });
  const $ = id => document.getElementById(id);
  const LEN = +$("root").dataset.duration;   // the film's length: data-duration on #root in index.html

  VZ.paintSky($("sky"), 2026, { count: 700 });
  tl.fromTo($("bg"), { y: 0 }, { y: -18, duration: LEN, ease: "none" }, 0);

  const built = {};
  window.SCENES.forEach(sc => { built[sc.id] = sc.build(tl, $("scenes")); });
  const el = id => built[id].el;

  // open out of black
  tl.fromTo(el("s01"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.8, ease: "power1.out" }, 0);
  // hook → title: the hook's light floods the frame, the title surfaces from it
  tl.fromTo($("bloom"), { opacity: 0, scale: 0.55 }, { opacity: 0.92, scale: 1, duration: 0.9, ease: "power2.in" }, 15.2);
  tl.fromTo($("bloom"), { opacity: 0.92, scale: 1 }, { opacity: 0, scale: 1.25, duration: 1.4, ease: "power1.out", immediateRender: false }, 16.1);
  tl.fromTo(el("s01"), { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.3, ease: "none", immediateRender: false }, 15.95);
  tl.fromTo(el("s02"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5, ease: "power1.out", immediateRender: false }, 15.9);
  // every later handoff is a calm blur crossfade, e.g.:
  //   VZ.xfade(tl, el("s02"), el("s03"), 21.0, { d: 1.2, blur: 18 });
  // until s03 exists, let the sample title leave on its own:
  VZ.xfade(tl, el("s02"), null, 21.0, { d: 1.2, blur: 18 });

  VZ.narrate(tl, $("narr-layer"), window.NARRATION);

  // living grain: the noise tile jumps 12 times a second, seeded
  const grain = $("grain"), g = { t: 0 };
  const hash = n => { n = (n * 374761393) ^ (n >> 13); n = Math.imul(n, 1274126177); return ((n ^ (n >> 16)) & 0x7fffffff) / 0x7fffffff; };
  tl.fromTo(g, { t: 0 }, { t: LEN, duration: LEN, ease: "none", onUpdate: () => {
    const k = Math.floor(g.t * 12);
    grain.style.transform = `translate(${Math.floor(hash(k) * 256)}px, ${Math.floor(hash(k + 7919) * 256)}px)`;
  } }, 0);

  // the very end: a slow fade to black
  tl.fromTo($("fade"), { opacity: 0 }, { opacity: 1, duration: 1.0, ease: "power1.in" }, LEN - 1);
  return tl;
};
