#!/usr/bin/env python3
"""Make every platform's cover from one spec: 16:9, 4:3, 3:4, 9:16, 1:1 and YouTube 1280x720,
plus a profile-grid test (covers/_grid.jpg) that shows the 3:4 at the size people actually see it.

Each panel is a clean still (see clean_frame.sh) plus the subject box that must stay visible. The script
computes each size's crop from that box, so one spec survives every aspect ratio and the platforms' own crop tools.
- one panel: full bleed, title over a dark gradient
- two panels: side by side for wide sizes (panel 2 can be mirrored so the two subjects face each other),
  stacked for tall sizes, with the title in the middle
- "layout": "side": one tall subject beside the title on wide sizes, below it on tall ones

Usage: python3 make_covers.py cover.json            (writes <out>/cover_<ratio>.jpg, the HTML it rendered, and _grid.jpg)
Spec (paths relative to the spec file):
{
  "out": "covers",
  "title": "落款",                  the concept word, 2–4 字; "\\n" breaks a line; [..] colours a word (a question-title:
                                    "为什么三观越正的人，\\n反而[越难谈恋爱]？")
  "subtitle": "1455年的[AI焦虑]",    the hook line: a question or a claim that sounds wrong, ≤ 12 字 a line; same markup
  "seal": "款", "accent": "#D9472F", (seal colour)
  "highlight": "#F2A33A",           ([..] words; default warm orange, the hot covers' second colour)
  "font": "song",                   song (宋体 Black, default) | kai (楷体 Black) | wei (魏碑) | xing (行楷) | hei (兰亭特黑)
  "fill": "cream",                  cream | gold (metal gradient) | white
  "title_y": 0.40,                  (optional) centre of the title block as a fraction of the height, one-panel layouts
  "caps": "COLOPHON · MAINZ · 1456",                       (optional)
  "panels": [ {"img": "frames/a.png", "box": [x0, y0, x1, y1], "core": [..], "label": "1455", "mirror": false}, ... ],
                                                            (core: optional tighter box used when a panel is narrower than 4:5)
  "src_size": [3840, 2160],                                 (pixel size of the stills; box is in these pixels)
  "layout": "side",                                         (optional, see above)
  "bg": "#06070C",                                          (optional page colour behind side layouts; match the film's ground)
  "grid_with": ["../../dao-ten-layers/publish/covers/cover_3x4.jpg", …]   (optional; default: the other episodes' 3:4 covers)
}
"""
import glob, html, json, os, re, subprocess, sys

SIZES = {"16x9": (1920, 1080), "4x3": (1440, 1080), "3x4": (1080, 1440), "9x16": (1080, 1920), "1x1": (1080, 1080), "yt": (1280, 720)}
CHROME = os.environ.get("CHROME", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
FONTS = {  # family name used in CSS → local() names that Chrome resolves on macOS
    "song": ('local("Songti SC Black"), local("STSongti-SC-Black")', 0.02),
    "kai": ('local("Kaiti SC Black"), local("STKaitiSC-Black")', 0.06),
    "wei": ('local("Weibei SC Bold"), local("WeibeiSC-Bold")', 0.04),
    "xing": ('local("Xingkai SC Bold"), local("STXingkaiSC-Bold")', 0.04),
    "hei": ('local("Lantinghei SC Heavy"), local("FZLTZHK--GBK1-0")', 0.0),
}
FILLS = {
    "cream": "color:#F3EADA;text-shadow:0 0 40px rgba(242,160,74,.35),0 6px 30px rgba(0,0,0,.9)",
    "white": "color:#FFFFFF;text-shadow:0 0 36px rgba(255,255,255,.25),0 6px 30px rgba(0,0,0,.9)",
    "gold": "background:linear-gradient(180deg,#FFF6D8 0%,#F4D58A 38%,#D9A441 62%,#8E5E1E 100%);-webkit-background-clip:text;"
            "background-clip:text;color:transparent;filter:drop-shadow(0 0 22px rgba(232,180,90,.35)) drop-shadow(0 6px 18px rgba(0,0,0,.9))",
}


def region(box, pw, ph, sw, sh):
    """Smallest rect with the panel's aspect that contains box, centred on it, clamped to the image."""
    bx0, by0, bx1, by1 = box
    a = pw / ph
    bw, bh = bx1 - bx0, by1 - by0
    rw, rh = (bw, bw / a) if bw / bh > a else (bh * a, bh)
    if rw > sw: rw, rh = sw, sw / a
    if rh > sh: rh, rw = sh, sh * a
    cx, cy = (bx0 + bx1) / 2, (by0 + by1) / 2
    x0 = min(max(cx - rw / 2, 0), sw - rw)
    y0 = min(max(cy - rh / 2, 0), sh - rh)
    return x0, y0, rw, rh


def panel_html(p, x, y, w, h, sw, sh, base):
    # narrow panels frame the tighter "core" box (the figure itself) so the crop never cuts the subject
    box = p.get("core", p["box"]) if w / h < 0.8 else p["box"]
    x0, y0, rw, rh = region(box, w, h, sw, sh)
    s = w / rw
    img = os.path.abspath(os.path.join(base, p["img"]))
    flip = "transform:scaleX(-1);" if p.get("mirror") else ""
    return (f'<div class="pn" style="left:{x}px;top:{y}px;width:{w}px;height:{h}px;{flip}">'
            f'<img src="file://{img}" style="width:{sw * s:.1f}px;height:{sh * s:.1f}px;left:{-x0 * s:.1f}px;top:{-y0 * s:.1f}px"></div>')


def lines_of(s):
    """Visible lines of a marked-up string (no [ ], split on \\n)."""
    return re.sub(r"[\[\]]", "", s).split("\n") if s else []


def rich(s):
    """Markup → HTML: [..] becomes the highlight colour, \\n a line break."""
    out = html.escape(s)
    out = re.sub(r"\[([^\]]+)\]", r'<span class="kw">\1</span>', out)
    return out.replace("\n", "<br>")


def page(spec, base, W, H, metrics):
    sw, sh = spec.get("src_size", [3840, 2160])
    P = spec["panels"]
    acc = spec.get("accent", "#D9472F")
    hl = spec.get("highlight", "#F2A33A")
    font = spec.get("font", "song")
    face, track = FONTS[font]
    fill = FILLS[spec.get("fill", "cream")]
    u = min(W, H) / 1080  # type unit
    wide = W / H >= 1.2
    parts, labels = [], []
    side = spec.get("layout") == "side" and len(P) == 1
    t, sub, caps, seal = spec["title"], spec.get("subtitle", ""), spec.get("caps", ""), spec.get("seal", "")
    tl, sl = lines_of(t), lines_of(sub)
    tn = max(len(x) for x in tl)                     # longest title line, in characters
    sn = max((len(x) for x in sl), default=0)

    def title_size(span):
        # one character is about (1 + tracking) em wide; the seal adds ~0.35 em on the first line
        return min((300 if wide else 400) * u, span * (0.86 if wide else 0.92) / (tn * (1 + track) + (0.35 if seal else 0)))

    def sub_size(span):
        return min((70 if wide else 86) * u, span * 0.9 / max(sn, 1)) if sub else 0

    # title block's horizontal span
    bx, bw = 0, W
    if side and wide:
        bw = int(W * 0.40); bx = int(W * 0.03)
    tsize, ssize = title_size(bw), sub_size(bw)
    bh = tsize * 1.08 * len(tl) + (ssize * 1.3 * len(sl) + ssize * 0.35 if sub else 0) + (24 * u * 2.4 if caps else 0)
    top_mid = max(H * 0.15, H * 0.08 + bh / 2)   # clear of the 置顶/热点 badge
    if side and wide:
        px = int(W * 0.36)
        parts.append(panel_html(P[0], px, 0, W - px, H, sw, sh, base))
        parts.append(f'<div class="feather" style="left:{px}px;top:0;width:{int(W * 0.12)}px;height:{H}px;background:linear-gradient(90deg,{spec.get("bg", "#060504")},rgba(0,0,0,0))"></div>')
    elif side:
        py = int(max(H * 0.25, top_mid + bh / 2 + H * 0.02))
        parts.append(panel_html(P[0], 0, py, W, H - py, sw, sh, base))
        parts.append(f'<div class="feather" style="left:0;top:{py}px;width:{W}px;height:{int(H * 0.08)}px;background:linear-gradient(180deg,{spec.get("bg", "#060504")},rgba(0,0,0,0))"></div>')
    elif len(P) == 1:
        parts.append(panel_html(P[0], 0, 0, W, H, sw, sh, base))
    elif wide:
        parts += [panel_html(P[0], 0, 0, W // 2, H, sw, sh, base), panel_html(P[1], W // 2, 0, W - W // 2, H, sw, sh, base)]
        parts.append(f'<div class="seam" style="left:{W // 2 - 1}px;top:0;width:2px;height:{H}px"></div>')
        for i, p in enumerate(P[:2]):
            if p.get("label"):
                pos = "left" if i == 0 else "right"
                labels.append(f'<div class="lab" style="{pos}:{48 * u:.0f}px;bottom:{44 * u:.0f}px;font-size:{52 * u:.0f}px">{html.escape(p["label"])}</div>')
    else:
        band = int(H * 0.30)
        ph = (H - band) // 2
        parts += [panel_html(P[0], 0, 0, W, ph, sw, sh, base), panel_html(P[1], 0, H - ph, W, ph, sw, sh, base)]
        for i, p in enumerate(P[:2]):
            if p.get("label"):
                pos = f"top:{36 * u:.0f}px" if i == 0 else f"bottom:{40 * u:.0f}px"
                labels.append(f'<div class="lab" style="left:{44 * u:.0f}px;{pos};font-size:{52 * u:.0f}px">{html.escape(p["label"])}</div>')
    if side and wide:
        mid = H * 0.48
    elif side:
        mid = top_mid
    elif not wide and len(P) == 2:
        mid = H / 2
    else:
        mid = H * spec.get("title_y", 0.40)
    seal_html = (f'<span class="seal" style="width:{tsize * 0.27:.0f}px;height:{tsize * 0.27:.0f}px;font-size:{tsize * 0.17:.0f}px;'
                 f'margin-left:{tsize * 0.05:.0f}px;background:{acc}">{html.escape(seal)}</span>') if seal else ""
    block = (f'<div class="tb" style="top:{mid:.0f}px;left:{bx}px;width:{bw}px;right:auto">'
             f'<div class="t" style="font-size:{tsize:.0f}px"><span class="tt">{rich(t)}</span>{seal_html}</div>'
             + (f'<div class="sub" style="font-size:{ssize:.0f}px">{rich(sub)}</div>' if sub else "")
             + (f'<div class="caps" style="font-size:{24 * u:.0f}px">{html.escape(caps)}</div>' if caps else "")
             + '</div>')
    scrim = ("radial-gradient(ellipse 62% 46% at 50% " + ("50%" if (not wide and len(P) == 2) else f"{mid / H * 100:.0f}%")
             + ", rgba(6,5,4,.86), rgba(6,5,4,.55) 55%, rgba(6,5,4,0) 100%)")
    if side:
        scrim = "none"
    metrics.update(title_char=tsize / W, sub_char=ssize / W, top=(mid - bh / 2) / H, bottom=(mid + bh / 2) / H,
                   title_span=tsize * tn * (1 + track) / W)
    return f"""<!doctype html><html><head><meta charset="utf-8"><style>
@font-face {{ font-family: "CoverTitle"; src: {face}; }}
@font-face {{ font-family: "Songti SC"; font-weight: 900; src: local("Songti SC Black"), local("STSongti-SC-Black"); }}
@font-face {{ font-family: "Kaiti SC"; font-weight: 900; src: local("Kaiti SC Black"), local("STKaitiSC-Black"); }}
@font-face {{ font-family: "Baskerville"; src: local("Baskerville"); }}
*{{margin:0;padding:0;box-sizing:border-box}} html,body{{width:{W}px;height:{H}px;overflow:hidden;background:{spec.get("bg", "#060504")}}}
.pn{{position:absolute;overflow:hidden}} .pn img{{position:absolute;max-width:none}} .feather{{position:absolute}}
.seam{{position:absolute;background:linear-gradient(to bottom, rgba(217,71,47,0), {acc} 30%, {acc} 70%, rgba(217,71,47,0));opacity:.85}}
.scrim{{position:absolute;inset:0;background:{scrim}}}
.vig{{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,.55) 100%)}}
.tb{{position:absolute;left:0;right:0;transform:translateY(-50%);text-align:center}}
.t{{font-family:"CoverTitle","Songti SC";line-height:1.08;letter-spacing:{track}em;display:inline-flex;align-items:flex-start;justify-content:center}}
.tt{{{fill}}} .tt .kw{{color:{hl};-webkit-text-fill-color:{hl}}}
.seal{{display:inline-flex;align-items:center;justify-content:center;color:#F6EBDD;font-family:"Kaiti SC";font-weight:900;border-radius:6px;box-shadow:inset 0 0 0 3px rgba(246,235,221,.8);letter-spacing:0;text-shadow:none;flex:none}}
.sub{{font-family:"Songti SC";font-weight:900;color:#F3EADA;margin-top:.35em;line-height:1.3;letter-spacing:.04em;text-shadow:0 4px 24px rgba(0,0,0,.95),0 0 3px rgba(0,0,0,.9)}}
.sub .kw{{color:{hl}}}
.caps{{font-family:"Baskerville";color:#B9B0A2;letter-spacing:.34em;margin-top:1.1em;text-transform:uppercase}}
.lab{{position:absolute;font-family:Menlo,monospace;color:#F3EADA;letter-spacing:.08em;text-shadow:0 2px 14px rgba(0,0,0,.95)}}
</style></head><body>{''.join(parts)}<div class="vig"></div><div class="scrim"></div>{block}{''.join(labels)}</body></html>"""


def check(name, m, spec):
    """The thresholds come from the hot covers under #Vibe知识大赏 (publish.md §3): measured on the 3:4 grid."""
    warn = []
    if name == "3x4":
        if m["title_span"] < 0.62:
            warn.append(f"title spans {m['title_span']:.0%} of the width (hot covers: 75–95%); shorten it or split it on two lines")
        if spec.get("subtitle") and m["sub_char"] < 0.065:
            warn.append(f"hook line {m['sub_char'] * 100:.1f}%W per 字 (target ≥ 7%): shorten it or break it with \\n")
        if m["bottom"] > 0.88:
            warn.append(f"title block reaches {m['bottom']:.0%} of the height: the like count covers the bottom ~10%")
        if m["top"] < 0.06:
            warn.append(f"title block starts at {m['top']:.0%}: the 置顶/热点 badge sits in the top-left corner")
    return warn


def grid_test(spec, out, base):
    """The 3:4 cover among the other episodes' covers in a 3-column profile grid at phone size, with the like-count
    strip marked, and the same grid squinted (blurred, half size) to show what reads from across the room."""
    me = os.path.join(out, "cover_3x4.jpg")
    others = spec.get("grid_with")
    if others:
        others = [os.path.join(base, p) for p in others]
    else:
        root = os.path.abspath(os.path.join(base, "..", ".."))
        others = sorted(p for p in glob.glob(os.path.join(root, "*", "publish", "covers", "cover_3x4.jpg"))
                        if os.path.abspath(p) != os.path.abspath(me))
    tiles = [p for p in others[:1]] + [me] + [p for p in others[1:5]]
    while len(tiles) < 6:
        tiles.append(None)
    args, filt = [], []
    for i, p in enumerate(tiles[:6]):
        if p:
            args += ["-i", p]
        else:
            args += ["-f", "lavfi", "-i", "color=c=0x0d0e12:s=1080x1440:d=1"]
        filt.append(f"[{i}:v]scale=356:475,setsar=1,drawbox=x=0:y=430:w=356:h=45:color=black@0.45:t=fill,"
                    f"drawbox=x=10:y=440:w=118:h=26:color=white@0.55:t=fill"
                    + (",drawbox=x=0:y=0:w=356:h=475:color=0xF2A33A@0.9:t=4" if p == me else "") + f"[t{i}]")
    filt.append("[t0][t1][t2]hstack=3[r0];[t3][t4][t5]hstack=3[r1];[r0][r1]vstack=2,pad=iw+20:ih+20:10:10:0x111111[g]")
    filt.append("[g]split[a][b];[b]scale=iw/2:-2,gblur=sigma=2.2,pad=iw*2:ih:0:0:0x111111[s];[a][s]vstack=2")
    dst = os.path.join(out, "_grid.jpg")
    subprocess.run(["ffmpeg", "-v", "error", "-y", *args, "-filter_complex", ";".join(filt), "-frames:v", "1", "-q:v", "3", dst], check=True)
    return dst


def main():
    spec_path = sys.argv[1]
    base = os.path.dirname(os.path.abspath(spec_path))
    spec = json.load(open(spec_path, encoding="utf-8"))
    out = os.path.join(base, spec.get("out", "covers"))
    os.makedirs(out, exist_ok=True)
    for name in spec.get("sizes", list(SIZES)):
        W, H = SIZES[name]
        hp = os.path.join(out, f"cover_{name}.html")
        m = {}
        open(hp, "w", encoding="utf-8").write(page(spec, base, W, H, m))
        png = os.path.join(out, f"cover_{name}.png")
        subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", f"--window-size={W},{H}", "--virtual-time-budget=3000",
                        f"--screenshot={png}", "file://" + hp], check=True, stderr=subprocess.DEVNULL, stdout=subprocess.DEVNULL)
        jpg = os.path.join(out, f"cover_{name}.jpg")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", png, "-q:v", "2", jpg], check=True)
        os.remove(png)
        print(jpg, f"{W}x{H}", f"{os.path.getsize(jpg) / 1024:.0f} KB",
              f"· title {m['title_char'] * 100:.1f}%W/字, spans {m['title_span']:.0%} · hook {m['sub_char'] * 100:.1f}%W/字 · block {m['top']:.0%}–{m['bottom']:.0%}")
        for w in check(name, m, spec):
            print("  WARN", w)
    if "3x4" in spec.get("sizes", list(SIZES)):
        print(grid_test(spec, out, base), "· the 3:4 in a profile grid (top) and squinted (bottom)")


if __name__ == "__main__":
    main()
