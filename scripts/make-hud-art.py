"""
The Kitchen's HUD cards (developer 2026-12-30, their mock-up: "make these game screens cards properly designed like in the image: city ranking, daily gift and the left side bar") -> public/hud/

Everything is composed from the game's own painted art: the walnut of "Restaurant Progress Assets/RP-boards.png", the gold-rimmed plaque and the laurels of
"Business UI Assets/RB-pieces.png", and public/toon/. The three frames are nine-slice pictures (CSS border-image, src/styles.css "HUD FRAMES"): a corner is CORNER px of the picture.
Run: py -3 scripts/make-hud-art.py   (needs Pillow, numpy, opencv)
"""
import os

import cv2
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "hud")
CORNER = 96  # px of the picture that make one corner of a frame
S = 3.0  # px of the picture for one px on the screen, in the frames


def art(*path):
    return Image.open(os.path.join(ROOT, *path)).convert("RGBA")


def save(im, name, width=None, q=88):
    if width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    os.makedirs(OUT, exist_ok=True)
    f = os.path.join(OUT, name + ".webp")
    im.save(f, quality=q, method=6)
    print(name, im.size, f"{os.path.getsize(f) / 1024:.0f} kB")


def rgb(h):
    return np.array([int(h[i : i + 2], 16) for i in (1, 3, 5)], float)


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def box(x, y, w, h, r):
    """Distance to a rounded box round (0, 0): below 0 inside."""
    qx, qy = np.abs(x) - (w / 2 - r), np.abs(y) - (h / 2 - r)
    return np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r


def shape(w, h, notch, r):
    """A card whose corners step in (two crossed rounded boxes, melted together), as a distance in screen px."""
    y, x = np.mgrid[0:h, 0:w].astype(float)
    x, y = (x + 0.5 - w / 2) / S, (y + 0.5 - h / 2) / S
    W, H = w / S - 5, h / S - 5
    if not notch:
        return box(x, y, W, H, r)
    a, b = box(x, y, W, H - 2 * notch, r), box(x, y, W - 2 * notch, H, r)
    k = 3.0
    t = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    d = b * (1 - t) + a * t - k * t * (1 - t)
    # an even distance again (the melted one is only right at the edge)
    m = (d < 0).astype("uint8")
    return np.where(
        d < 0, -cv2.distanceTransform(m, cv2.DIST_L2, 5), cv2.distanceTransform(1 - m, cv2.DIST_L2, 5)
    ) / S


def walnut(w, h, dark, light):
    """The dark board's grain, evened out and mirrored into a sheet, between two colours."""
    src = np.array(art("Restaurant Progress Assets", "RP-boards.png").crop((62, 706, 458, 872)).convert("L"), float)
    src = src / cv2.GaussianBlur(src, (0, 0), 40)
    src = np.concatenate([src, src[:, ::-1]], 1)
    src = np.concatenate([src, src[::-1]], 0)
    # long and quiet: small words are read on it
    src = cv2.resize(src, None, fx=2.7, fy=0.95, interpolation=cv2.INTER_CUBIC)
    g = np.tile(src, (h // src.shape[0] + 1, w // src.shape[1] + 1))[:h, :w]
    g = np.clip(0.5 + (g - 1) * 0.72, 0, 1)[..., None]
    return rgb(dark) * (1 - g) + rgb(light) * g


def frame(name, w, h, fill, notch=0.0, r=16.0, rim=3.6, outline="#2a1105", line="#ffdb82", line_a=0.5, inner="#1d0b03", corner=None):
    d = shape(w, h, notch, r)
    gy, gx = np.gradient(cv2.GaussianBlur(d, (0, 0), 1.2))
    n = np.hypot(gx, gy) + 1e-6
    lit = -(gy / n) * 0.85 - (gx / n) * 0.35  # light from the upper left
    col = fill.copy()
    # the panel lies a little lower than its rim
    depth = -d - rim - 1.5
    shade = 1 - 0.5 * np.exp(-np.clip(depth, 0, None) / 5.0) * (0.6 + 0.4 * lit)
    if name == "card":
        shade = 1 - 0.16 * np.exp(-np.clip(depth, 0, None) / 7.0)
    col = col * shade[..., None]
    # a fine line inside the rim
    a = np.clip(1 - np.abs(depth - 4.2) / 0.55, 0, 1)[..., None] * line_a
    col = col * (1 - a) + rgb(line) * a
    if corner is not None:
        cw, ch = corner.size
        for fx in (0, 1):
            for fy in (0, 1):
                c = corner
                if not fx:
                    pass
                else:
                    c = c.transpose(Image.FLIP_LEFT_RIGHT)
                if not fy:
                    c = c.transpose(Image.FLIP_TOP_BOTTOM)
                m = round((rim + 7) * S)
                x0, y0 = (w - m - cw if fx else m), (h - m - ch if fy else m)
                p = np.array(c, float)
                al = p[..., 3:] / 255
                part = col[y0 : y0 + ch, x0 : x0 + cw]
                col[y0 : y0 + ch, x0 : x0 + cw] = part * (1 - al) + p[..., :3] * al
    # the gold rim: round, lit from above
    t = np.clip((-d - 1.4) / rim, 0, 1)
    side = np.where(t < 0.5, lit, -lit) * np.abs(2 * t - 1)
    v = np.clip(0.52 + 0.5 * side, 0, 1)[..., None]
    gold = np.where(v < 0.5, rgb("#8a4d0e") * (1 - 2 * v) + rgb("#e3a236") * 2 * v, rgb("#e3a236") * (2 - 2 * v) + rgb("#fff0b4") * (2 * v - 1))
    on = (smooth(1.1, 1.7, -d) * (1 - smooth(rim + 1.1, rim + 1.7, -d)))[..., None]
    under = (1 - smooth(rim + 1.6, rim + 3.0, -d))[..., None]
    col = col * (1 - under) + rgb(inner) * under
    col = col * (1 - on) + gold * on
    out = (1 - smooth(1.1, 1.7, -d))[..., None]
    col = col * (1 - out) + rgb(outline) * out
    alpha = np.clip(0.5 - d * S, 0, 1) * 255
    im = Image.fromarray(np.dstack([np.clip(col, 0, 255), alpha]).astype("uint8"), "RGBA")
    save(im, name)


def glow(w, h, top, k):
    y, x = np.mgrid[0:h, 0:w].astype(float)
    g = np.clip(1 - np.hypot((x / w - 0.5) / 0.75, y / h / top), 0, 1)
    return 1 + k * g[..., None]


def scroll(colour, alpha, size):
    """The kit's gold corner leaf in one colour."""
    c = art("public", "toon", "gift-corner.webp").resize((size, size), Image.LANCZOS)
    p = np.array(c, float)
    lum = p[..., :3].mean(-1, keepdims=True) / 200
    p[..., :3] = np.clip(rgb(colour) * lum, 0, 255)
    p[..., 3] *= alpha
    return Image.fromarray(p.astype("uint8"), "RGBA")


def frames():
    w, h = 1080, 600
    frame("board", w, h, walnut(w, h, "#2c1508", "#643618") * glow(w, h, 0.9, 0.22), notch=4, r=17, corner=scroll("#d99a35", 0.75, 60))
    w, h = 330, 960
    frame("rail", w, h, walnut(w, h, "#2b1508", "#5d3418") * glow(w, h, 0.5, 0.2), notch=4, r=19)
    w, h = 900, 480
    y = np.linspace(0, 1, h)[:, None, None]
    paper = rgb("#fffaea") * (1 - y) + rgb("#f8dfae") * y
    rnd = np.random.default_rng(7).normal(0, 1, (h // 6, w // 6))
    paper = np.broadcast_to(paper, (h, w, 3)) + cv2.resize(cv2.GaussianBlur(rnd, (0, 0), 2), (w, h))[..., None] * 9
    frame("card", w, h, np.clip(paper, 0, 255), notch=5, r=16, rim=4.4, outline="#6b3a10", line="#c78a35", line_a=0.85, inner="#8a5418", corner=scroll("#d9a352", 0.55, 60))


def pieces():
    kit = art("Business UI Assets", "RB-pieces.png")
    save(kit.crop((1272, 203, 1890, 404)), "sign", 420)
    # the cup between two laurel twigs
    left, right = kit.crop((151, 33, 460, 592)), kit.crop((821, 34, 1127, 592))
    cup = art("public", "toon", "trophy.webp")
    cup = cup.crop(cup.getchannel("A").point(lambda v: 255 if v > 200 else 0).getbbox())
    im = Image.new("RGBA", (560, 440))
    for twig, x in ((left, 0), (right, 560 - 205)):
        twig = twig.resize((205, 371), Image.LANCZOS)
        im.alpha_composite(twig, (x, 60))
    cup = cup.resize((round(cup.width * 400 / cup.height), 400), Image.LANCZOS)
    im.alpha_composite(cup, ((560 - cup.width) // 2, 12))
    save(im, "cup", 168)
    # the gift with leaves behind it
    im = Image.new("RGBA", (420, 330))
    leaf = art("public", "toon", "dress-sprig.webp")
    for flip in (0, 1):
        c = leaf.resize((190, round(190 * leaf.height / leaf.width)), Image.LANCZOS)
        c = (c.transpose(Image.FLIP_LEFT_RIGHT) if flip else c).rotate(24 if flip else -24, expand=True, resample=Image.BICUBIC)
        im.alpha_composite(c, (420 - c.width if flip else 0, 168))
    gift = art("public", "toon", "gift.webp").resize((310, 310), Image.LANCZOS)
    im.alpha_composite(gift, (55, 8))
    save(im, "gift", 210)
    # a twig, lying to the right
    twig = art("public", "toon", "dress-laurel.webp")
    # (without the pale edge it was cut with)
    p = np.array(twig)
    p[..., 3] = cv2.erode(p[..., 3], np.ones((3, 3), "uint8"), iterations=2)
    twig = Image.fromarray(p, "RGBA").rotate(-68, expand=True, resample=Image.BICUBIC)
    save(twig.crop(twig.getbbox()), "twig", 110)


if __name__ == "__main__":
    frames()
    pieces()
