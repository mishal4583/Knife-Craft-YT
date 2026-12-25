"""
THE STOVE'S PICTURES, part 3 of 3: EVERY OTHER FOOD, for all the levels (developer 2026-12-24) -> public/cook/

A food's picture is a sheet of loose pieces: 6 looks across, and down raw, half cooked, cooked, burnt (a food that is never cooked has the one raw row).
  - Codex's sheets (Cook Assets/, prompts in docs/planning/REAL-COOKING-CODEX-PROMPTS-2026-12-24.md) are used as soon as they are there: see CODEX_COOKED and CODEX_FRESH;
  - until then a food is made from pictures the game owns: a Codex piece of the same shape in the food's own colours, a painted ingredient, or a drawn cube or slice.
The same cell size either way, so a new sheet changes no code. Then the bowl, and each food heaped as it waits in its tray (the tray itself belongs to the kitchen: make-cook-kitchens.py).
Run after make-cook-art.py and make-cook-line-art.py:  py -3 scripts/make-cook-food-art.py   (needs Pillow, numpy). Some pictures only: name them after it.
"""
import math
import os
import random
import sys
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter

from cook_art import CODEX, FEST, INK, OUT, ROOT, box_of, column, fit, grid, lay, load, toon, trim
from cook_art import save as save_

ONLY = set(sys.argv[1:])  # py -3 scripts/make-cook-food-art.py pumpkin soup-curry : rebuild only these (and their trays)


def save(im, name, q=88):
    return save_(im, name, q) if not ONLY or name in ONLY else im


KIT = os.path.join(FEST, "00_shared", "ingredients")
LIB = os.path.join(ROOT, "assets", "ingredient_library")
SIX = ((0, 0), (0, 1), (-40, 0))  # each of two looks, three ways
SIX_ONE = ((0, 0), (0, 1), (-32, 0), (28, 0), (-60, 1), (62, 1))  # one look, six ways
FLAT = ((0, 0), (0, 1), (-9, 0), (10, 0), (-16, 1), (15, 1))  # one look that must not turn far (a slice in perspective)

veg, strips, veg2 = (load(CODEX, f"{n}-sheet.png") for n in ("veg", "strips", "veg2"))


# ---------------------------------------------------------------- colouring
def ramp(im, dark, mid, light, keep=0.0):
    """The same painting in other colours: its shadows become `dark`, its middle `mid`, its lights `light`; the ink outline and the white shine stay."""
    a = np.array(im).astype(float)
    lum = a[:, :, :3] @ np.array([0.3, 0.55, 0.15])
    solid = a[:, :, 3] > 200
    lo, hi = np.percentile(lum[solid], (12, 97))
    t = np.clip((lum - lo) / max(1, hi - lo), 0, 1.15)[:, :, None]
    d, m, l = (np.array(c, float) for c in (dark, mid, light))
    new = np.where(t < 0.5, d + (m - d) * (t / 0.5), m + (l - m) * np.clip((t - 0.5) / 0.5, 0, 1))
    new = new + (255 - new) * np.clip((t - 1) / 0.15, 0, 1) * 0.7
    ink = np.clip((lum[:, :, None] - lo * 0.45) / max(1, lo * 0.55), 0, 1)
    new = np.array(INK, float) * 0.8 * (1 - ink) + new * ink
    a[:, :, :3] = new * (1 - keep) + a[:, :, :3] * keep
    return Image.fromarray(np.clip(a, 0, 255).astype("uint8"), "RGBA")


def recolour(looks, dark, mid, light, brown=0.55, gold=None):
    """Codex's four stages of one shape in another food's colours: raw and half cooked in its own, then its own golden and burnt."""
    out = []
    warm = lambda c, k: tuple(round(v * (1 - k) + w * k) for v, w in zip(c, (232, 160, 62)))
    for raw, half, done, burnt in looks:
        out.append([
            ramp(raw, dark, mid, light),
            ramp(half, warm(dark, 0.08), warm(mid, 0.14), warm(light, 0.16)),
            ramp(done, *gold) if gold else Image.blend(ramp(done, warm(dark, 0.3), warm(mid, 0.36), warm(light, 0.3)), done, brown),
            burnt,
        ])
    return out


def tint(im, rgb, amount):
    a = im.getchannel("A")
    base = im.convert("RGB")
    out = Image.blend(base, ImageChops.multiply(base, Image.new("RGB", im.size, rgb)), amount).convert("RGBA")
    out.putalpha(a)
    return out


def freckle(im, rgb, n, r, alpha, seed):
    """Soft browned spots, only on the food."""
    rnd = random.Random(seed)
    spots = Image.new("L", im.size, 0)
    d = ImageDraw.Draw(spots)
    for _ in range(n):
        x, y, q = rnd.uniform(0, im.width), rnd.uniform(0, im.height), rnd.uniform(r * 0.5, r)
        d.ellipse((x - q * 1.5, y - q, x + q * 1.5, y + q), fill=alpha)
    spots = ImageChops.multiply(spots.filter(ImageFilter.GaussianBlur(r * 0.4)), im.getchannel("A"))
    lay_ = Image.new("RGBA", im.size, rgb + (0,))
    lay_.putalpha(spots)
    return Image.alpha_composite(im, lay_)


def stages(im, seed=1, brown=(226, 158, 82), limp=0.4, leaf=False):
    """Cooking a painted piece: a warm shine, golden spots, then black. Leaves darken and wilt instead of browning."""
    r = max(4, im.width * 0.085)
    if leaf:
        half = ImageEnhance.Color(tint(im, (196, 214, 150), 0.7)).enhance(1.1)
        done = freckle(tint(im, (140, 160, 84), 0.85), (92, 84, 26), 5, r, 120, seed)
    else:
        half = ImageEnhance.Color(tint(im, (255, 230, 184), 0.6)).enhance(1.08)
        done = freckle(tint(im, brown, limp + 0.2), (140, 74, 22), 8, r, 170, seed)
    black = ImageEnhance.Color(tint(im, (74, 50, 38), 0.95)).enhance(0.45)
    return [im, half, done, freckle(black, (16, 11, 9), 10, r * 1.3, 225, seed + 1)]


# ---------------------------------------------------------------- drawing what nothing in the game shows cut: a cube, a slice
K = 4


def grain(size, seed, amount):
    n = np.random.default_rng(seed).normal(0, 1, (size[1] // 6 + 1, size[0] // 6 + 1))
    n = Image.fromarray(np.clip(128 + n * 60, 0, 255).astype("uint8")).resize(size, Image.BICUBIC)
    return (np.array(n).astype(float) - 128) / 60 * amount


def finish(shape, S, seed, rough=5.0, shine=()):
    """Texture, soft light from the upper left, a thick ink outline."""
    a = np.array(shape).astype(float)
    a[:, :, :3] += grain(shape.size, seed, rough)[:, :, None]
    y, x = np.mgrid[0:shape.height, 0:shape.width]
    a[:, :, :3] += ((0.5 - x / shape.width) * 20 + (0.5 - y / shape.height) * 20)[:, :, None]
    im = Image.fromarray(np.clip(a, 0, 255).astype("uint8"), "RGBA")
    gloss = Image.new("RGBA", im.size, (255, 255, 246, 0))
    d = ImageDraw.Draw(gloss)
    for x0, y0, x1, y1, w, al in shine:
        d.line([(x0 * S, y0 * S), (x1 * S, y1 * S)], fill=(255, 255, 246, al), width=round(w * S))
        for px, py in ((x0, y0), (x1, y1)):
            d.ellipse(((px - w / 2) * S, (py - w / 2) * S, (px + w / 2) * S, (py + w / 2) * S), fill=(255, 255, 246, al))
    gloss = gloss.filter(ImageFilter.GaussianBlur(S * 0.012))
    gloss.putalpha(ImageChops.multiply(gloss.getchannel("A"), im.getchannel("A")))
    im.alpha_composite(gloss)
    solid = im.getchannel("A")
    fat = solid.resize((im.width // 2, im.height // 2)).filter(ImageFilter.MaxFilter(2 * (S // 70) + 1)).resize(im.size, Image.BICUBIC)
    under = Image.new("RGBA", im.size, INK + (0,))
    under.putalpha(fat)
    under.alpha_composite(im)
    return trim(under.resize((im.width // 2, im.height // 2), Image.LANCZOS))


def cube(top, left, right, seed, wide=1.0, skin=None):
    """A diced piece with soft corners, seen from above like the rest of the pan."""
    S = 110 * K
    im = Image.new("RGBA", (S, S))
    d = ImageDraw.Draw(im)
    rnd = random.Random(seed)
    j = lambda: rnd.uniform(-0.018, 0.018)
    w, h, z = 0.36 * wide, 0.17, 0.32
    c = (0.5, 0.36)
    T, R, B, L = (c[0] + j(), c[1] - h), (c[0] + w, c[1] + j()), (c[0] + j(), c[1] + h), (c[0] - w, c[1] + j())
    down = lambda p, s=0.93: (0.5 + (p[0] - 0.5) * s, p[1] + z)
    P = lambda pts: [(x * S, y * S) for x, y in pts]
    for pts, col in (([L, B, down(B), down(L)], left), ([B, R, down(R), down(B)], right), ([T, R, B, L], top)):
        d.polygon(P(pts), fill=col + (255,))
    if skin:
        d.polygon(P([(L[0], L[1] + z * 0.72), (B[0], B[1] + z * 0.76), down(B), down(L)]), fill=skin + (255,))
        d.polygon(P([(B[0], B[1] + z * 0.76), (R[0], R[1] + z * 0.72), down(R), down(B)]), fill=tuple(round(v * 0.8) for v in skin) + (255,))
    # soft corners: blur the shape and cut it hard again
    m = im.getchannel("A").filter(ImageFilter.GaussianBlur(S * 0.03)).point(lambda v: 255 if v > 128 else 0)
    im = im.filter(ImageFilter.GaussianBlur(S * 0.007))
    solid = Image.new("RGBA", im.size, left + (255,))
    solid.alpha_composite(im)
    solid.putalpha(ImageChops.multiply(m, m))
    return finish(solid, S, seed, shine=((c[0] - w * 0.5, c[1] - 0.01, c[0] - 0.02, c[1] - h * 0.56, 0.03, 190), (L[0] + 0.045, L[1] + 0.07, L[0] + 0.055, L[1] + z * 0.7, 0.022, 110)))


def slice_(flesh, rim, seed, mark=None, inner=None, thick=0.1, flat=0.62):
    """A round slice lying down: `rim` is its skin, `mark` draws what is inside."""
    S = 112 * K
    im = Image.new("RGBA", (S, S))
    d = ImageDraw.Draw(im)
    rx, ry, cx, cy = 0.44, 0.44 * flat, 0.5, 0.44
    E = lambda k, dy=0.0: ((cx - rx * k) * S, (cy + dy - ry * k) * S, (cx + rx * k) * S, (cy + dy + ry * k) * S)
    dark = tuple(round(v * 0.72) for v in rim)
    for i in range(24):
        d.ellipse(E(1, thick * (1 - i / 24)), fill=dark + (255,))
    d.ellipse(E(1), fill=rim + (255,))
    d.ellipse(E(0.9), fill=(inner or flesh) + (255,))
    d.ellipse(E(0.84), fill=flesh + (255,))
    if mark:
        mark(d, lambda u, v: ((cx + rx * u) * S, (cy + ry * v) * S), S)
    im = im.filter(ImageFilter.GaussianBlur(S * 0.004))
    return finish(im, S, seed, shine=((cx - rx * 0.62, cy - ry * 0.3, cx - rx * 0.2, cy - ry * 0.68, 0.026, 170),))


def dots(colour, rings, r, long=1.0):
    """Seeds or kernels in rings: (how many, how far out)."""
    def draw(d, at, S):
        for n, far in rings:
            for i in range(n):
                a = i / n * math.tau + far * 3
                x, y = at(math.cos(a) * far, math.sin(a) * far)
                q = r * S
                d.ellipse((x - q, y - q * 0.66 * long, x + q, y + q * 0.66 * long), fill=colour + (255,))
    return draw


def spokes(colour, n, width, reach=0.8, core=None):
    def draw(d, at, S):
        for i in range(n):
            a = i / n * math.tau
            d.line([at(math.cos(a) * 0.1, math.sin(a) * 0.1), at(math.cos(a) * reach, math.sin(a) * reach)], fill=colour + (255,), width=round(width * S))
        if core:
            d.ellipse((*at(-0.2, -0.2), *at(0.2, 0.2)), fill=core + (255,))
    return draw


def both(*marks):
    return lambda d, at, S: [m(d, at, S) for m in marks]


# ---------------------------------------------------------------- painted pieces the game owns
kit = lambda name: trim(load(KIT, f"ingredient_{name}.png"))
lib = lambda name: trim(load(LIB, f"{name}.png"))
small = lambda im, side=220: fit(im, side, side)


def outline(im, r=3):
    """The painted ingredients have a thin outline; in the pan they lie beside Codex's thick one."""
    im = small(im)
    pad = Image.new("RGBA", (im.width + 12, im.height + 12))
    pad.alpha_composite(im, (6, 6))
    solid = pad.getchannel("A").point(lambda v: 255 if v > 150 else 0)
    under = Image.new("RGBA", pad.size, INK + (0,))
    under.putalpha(solid.filter(ImageFilter.MaxFilter(2 * r + 1)).filter(ImageFilter.GaussianBlur(0.8)))
    body = pad.copy()
    body.putalpha(ImageChops.multiply(pad.getchannel("A"), solid))
    under.alpha_composite(body)
    return trim(under)


carrot = [column(veg, 8, c) for c in (0, 1)]
pepper = [column(veg, 8, c) for c in (2, 3)]
ginger = [column(veg, 8, c) for c in (6, 7)]
ring = [column(veg2, 4, c) for c in (2, 3)]


def dice(top, left, right, seed, **k):
    return [stages(cube(top, left, right, seed, **k), seed), stages(cube(top, left, right, seed + 9, wide=0.86, **k), seed + 9)]


def rounds(seed, limp=0.4, **k):
    return [stages(slice_(seed=seed, **k), seed, limp=limp)]


def festival(name, folder):
    """A festival food already painted in its four stages; one square box, so it does not move."""
    ims = [load(FEST, *folder, f"meat_{name}_{s}.png") for s in ("raw", "cooking", "cooked", "burnt")]
    return [fit(trim(i), 230) for i in ims]


def fillet():
    """A whole chicken breast, raw to burnt, with the grill's marks."""
    raw = fit(lib("chicken"), 236)
    half = Image.blend(raw, ramp(raw, (196, 120, 78), (240, 196, 152), (255, 232, 204)), 0.75)
    done = ramp(raw, (150, 74, 22), (226, 142, 58), (255, 206, 124))
    marks = Image.new("L", raw.size, 0)
    d = ImageDraw.Draw(marks)
    for i in range(6):
        x = raw.width * (0.1 + i * 0.16)
        d.line([(x, raw.height * 1.02), (x + raw.width * 0.16, -raw.height * 0.02)], fill=205, width=11)
    marks = ImageChops.multiply(marks.filter(ImageFilter.GaussianBlur(1.6)), raw.getchannel("A"))
    bars = Image.new("RGBA", raw.size, (84, 36, 12, 0))
    bars.putalpha(marks)
    done.alpha_composite(bars)
    return [outline(i, 2) for i in (raw, half, done, freckle(tint(done, (70, 46, 36), 0.95), (14, 10, 8), 12, 20, 235, 3))]


# ---------------------------------------------------------------- the foods
CELL = (112, 112)
BIG = (150, 150)
# Codex's sheets for the foods that are cooked: food -> (sheet, the first of its two columns). This is what is PAINTED on the sheets that came (2026-12-24), which is
# not always what the prompts asked for: look at a new sheet before adding it here. Not used: the shrimps (no dish has any), the whole mushrooms and the spring onion
# sticks (the player cut slices and rings, which veg2 and veg have).
CODEX_COOKED = {
    "salmon": ("fish", 0),
    "eggplant": ("grill-veg", 0), "corn": ("grill-veg", 2), "asparagus": ("grill-veg", 4), "onion": ("grill-veg", 6),
    "zucchini": ("pan-veg", 2), "potato": ("pan-veg", 4), "tomato": ("pan-veg", 6),
    "broccoli": ("wok-veg", 0), "cabbage": ("wok-veg", 2), "peapod": ("wok-veg", 4),
    "pumpkin": ("pot-veg", 0), "cauliflower": ("pot-veg", 2), "spinach": ("pot-veg", 4), "sweetpotato": ("pot-veg", 6),
    "turnip": ("root-veg", 0), "celery": ("root-veg", 2), "artichoke": ("root-veg", 4), "chilli": ("root-veg", 6),
}
# ... and for what goes on the plate uncooked: food -> (sheet, row, the first of its two columns)
CODEX_FRESH = {
    name: (f"fresh{s}", r, c * 2)
    for s, rows in ((1, (("cucumber", "lemon", "lime", "orange"), ("avocado", "basil", "parsley", "cilantro"), ("lettuce", "mozzarella", "radish", "fennel"), ("kiwi", "watermelon", "mango", "pineapple"))),
                    (2, (("grapes", "strawberry", "pear", "apple"), ("pomegranate", "peach", "cheddar", "beetroot"), ("zucchini", "coconut", "butter", "bread"), ("baguette", None, None, None))))
    for r, row in enumerate(rows)
    for c, name in enumerate(row)
    if name
}

g = lambda *c: c


@lru_cache(None)
def codex(name):
    path = os.path.join(CODEX, f"{name}-sheet.png")
    return load(path) if os.path.exists(path) else None


def flesh(im, skin, dark, mid, light):
    """Only the faces where `skin` (r, g, b -> true) shows, in the food's own flesh colours: the game peels its sweet potato, and its pumpkin is orange all over."""
    a = np.array(im).astype(float)
    r, gr, b = (np.array(Image.fromarray(a[:, :, i].astype("uint8")).filter(ImageFilter.GaussianBlur(3))).astype(float) for i in range(3))
    m = Image.fromarray((skin(r, gr, b) * 255).astype("uint8")).filter(ImageFilter.MedianFilter(9)).filter(ImageFilter.GaussianBlur(2.5))
    m = np.array(m).astype(float)[:, :, None] / 255
    lum = a[:, :, :3] @ np.array([0.3, 0.55, 0.15])
    face = (m[:, :, 0] > 0.6) & (a[:, :, 3] > 200)
    if face.sum() < 200:
        return im
    lo, hi = np.percentile(lum[face], (8, 97))
    t = np.clip((lum - lo) / max(1, hi - lo), 0, 1)[:, :, None]
    d, c, l = (np.array(v, float) for v in (dark, mid, light))
    new = np.where(t < 0.5, d + (c - d) * (t / 0.5), c + (l - c) * ((t - 0.5) / 0.5))
    ink = np.clip((lum[:, :, None] - lo * 0.4) / max(1, lo * 0.5), 0, 1)
    new = np.array(INK, float) * 0.8 * (1 - ink) + new * ink
    a[:, :, :3] = a[:, :, :3] * (1 - m) + new * m
    return Image.fromarray(np.clip(a, 0, 255).astype("uint8"), "RGBA")


green = lambda r, gr, b: (gr > r * 0.76) & (gr > b * 1.15)
purple = lambda r, gr, b: (b > gr * 0.56) & (r > gr * 1.3) & (r > 60)
SIDE = {  # food -> its skin, and the flesh of a face in the shade, for raw, half cooked and cooked (burnt stays as painted)
    "pumpkin": (green, (((196, 86, 8), (226, 118, 18), (246, 156, 48)), ((186, 80, 10), (218, 110, 18), (242, 148, 44)), ((150, 62, 12), (198, 92, 18), (232, 132, 38)))),
    "sweetpotato": (purple, (((200, 86, 24), (228, 114, 36), (250, 158, 80)), ((192, 82, 20), (222, 108, 30), (246, 150, 70)), ((158, 64, 16), (204, 92, 24), (236, 134, 54)))),
}


def painted(food):
    """Codex's looks of a food, each in its four stages, or None while its sheet has not come."""
    sheet_name, col = CODEX_COOKED.get(food, (None, 0))
    sheet = codex(sheet_name) if sheet_name else None
    if not sheet:
        return None
    n = 4 if sheet_name == "fish" else 8
    # (240 px is plenty for a 150 px cell, and colouring it is ten times faster than the sheet's own size)
    looks = [[fit(im, 240) for im in column(sheet, n, c)] for c in (col, col + 1)]
    if food in SIDE:
        skin, tones = SIDE[food]
        looks = [[flesh(im, skin, *tones[r]) if r < 3 else im for r, im in enumerate(look)] for look in looks]
    return looks


potato = painted("potato")


def cubes(dark, mid, light, seed, brown=0.5, **k):
    """A diced food without a sheet of its own: Codex's cubes in its colours."""
    return recolour(potato, dark, mid, light, brown) if potato else dice(light, mid, dark, seed, **k)


def slab(look, x0, x1, lean=0.1):
    """A slice cut across a fillet, in all its stages: a band of the painted fillet with an outline of its own."""
    out = []
    for im in look:
        m = Image.new("L", im.size, 0)
        w, h = im.size
        ImageDraw.Draw(m).polygon([((x0 + lean) * w, 0), ((x1 + lean) * w, 0), ((x1 - lean) * w, h), ((x0 - lean) * w, h)], fill=255)
        # soft corners and a smooth edge: the fillet's own painted edge is ragged when a thin slice of it is outlined
        m = ImageChops.multiply(im.getchannel("A"), m).filter(ImageFilter.GaussianBlur(w * 0.022)).point(lambda v: max(0, min(255, (v - 118) * 12)))
        piece = im.copy()
        piece.putalpha(ImageChops.multiply(im.getchannel("A"), m))
        out.append(outline(trim(piece), 2))
    return out


def salmon_slices():
    a, b = painted("salmon")
    return [slab(a, 0.3, 0.62), slab(b, 0.36, 0.68)]


def in_cubes(look, box, turns=(0, 90)):
    """Codex's cubes with a meat's own painted flesh on their faces (a window of it, `box`, where it is solid): the same marbling and sear as its strips. Burnt stays as painted."""
    out = []
    for shape, turn in zip(potato, turns):
        mine = []
        for r, im in enumerate(shape):
            if r == 3:
                mine.append(im)
                continue
            x0, y0, x1, y1 = box_of(look[r])
            w, h = x1 - x0, y1 - y0
            tex = look[r].crop((round(x0 + box[0] * w), round(y0 + box[1] * h), round(x0 + box[2] * w), round(y0 + box[3] * h)))
            tex = np.array(tex.rotate(turn, expand=True).resize(shape[0].size, Image.LANCZOS).convert("RGB")).astype(float)
            a = np.array(shape[0]).astype(float)  # (the raw cube's light and shade: the browned ones have spots of their own)
            lum = a[:, :, :3] @ np.array([0.3, 0.55, 0.15])
            solid = a[:, :, 3] > 200
            mid = np.percentile(lum[solid], 60)
            shade = np.clip(lum / mid, 0, 1.18)[:, :, None]
            a[:, :, :3] = np.clip(tex * (0.25 + 0.75 * shade) * np.clip(shade * 2.2 - 0.5, 0, 1) + np.array(INK, float) * 0.8 * (1 - np.clip(shade * 2.2 - 0.5, 0, 1)), 0, 255)
            mine.append(Image.fromarray(a.astype("uint8"), "RGBA"))
        out.append(mine)
    return out


def salmon_cubes():
    return in_cubes(painted("salmon")[1], (0.3, 0.2, 0.75, 0.62))


def meat_cubes(first):
    return in_cubes([fit(im, 240) for im in column(strips, 4, first)], (0.32, 0.36, 0.7, 0.6))


COOKED = {
    # meat diced before it is cooked, and salmon in slices or cubes
    "steak-cube": lambda: (meat_cubes(0), CELL, SIX),
    "chicken-cube": lambda: (meat_cubes(2), CELL, SIX),
    "salmon-strip": lambda: (salmon_slices(), BIG, SIX),
    "salmon-cube": lambda: (salmon_cubes(), CELL, SIX),
    "salmon": lambda: ([festival("salmon", ("gameplay", "healthy"))], BIG, FLAT),
    "tofu": lambda: (cubes(g(206, 184, 142), g(234, 220, 188), g(255, 251, 234), 3, 0.75), CELL, SIX),
    "onion": lambda: (recolour(ring, g(142, 44, 132), g(222, 170, 216), g(255, 244, 252), gold=(g(176, 92, 26), g(240, 176, 74), g(255, 230, 158))), CELL, SIX),
    "tomato": lambda: ([stages(outline(kit("tomato_slice")), 5, limp=0.2)], CELL, FLAT),
    "potato": lambda: (dice(g(250, 226, 142), g(236, 200, 108), g(220, 180, 88), 11), CELL, SIX),
    "sweetpotato": lambda: (dice(g(255, 160, 84), g(238, 128, 58), g(216, 106, 44), 13), CELL, SIX),
    "pumpkin": lambda: (dice(g(255, 184, 66), g(246, 150, 34), g(228, 126, 22), 15, skin=(206, 104, 20)), CELL, SIX),
    "turnip": lambda: (cubes(g(196, 172, 196), g(228, 212, 226), g(254, 250, 250), 17, skin=(176, 96, 168)), CELL, SIX),
    "beetroot": lambda: (rounds(19, flesh=g(176, 26, 74), rim=g(122, 16, 52), inner=g(196, 48, 96), mark=dots(g(206, 70, 116), ((1, 0.0),), 0.03)), CELL, FLAT),
    "cabbage": lambda: (recolour(pepper, g(108, 160, 62), g(196, 224, 134), g(246, 250, 214), 0.4), CELL, SIX),
    "celery": lambda: (recolour(pepper, g(96, 150, 44), g(168, 208, 92), g(228, 242, 176), 0.4), CELL, SIX),
    "greenbean": lambda: (recolour(ginger, g(40, 104, 24), g(92, 168, 48), g(176, 222, 104), 0.35), CELL, SIX),
    "chilli": lambda: (recolour(ring, g(150, 16, 12), g(226, 48, 32), g(255, 150, 110), 0.3), CELL, SIX),
    "broccoli": lambda: ([stages(outline(kit("broccoli_floret")), 23, limp=0.25)], CELL, FLAT),
    "cauliflower": lambda: ([stages(outline(ramp(small(kit("broccoli_floret")), g(186, 160, 104), g(246, 232, 196), g(255, 252, 238))), 25)], CELL, FLAT),
    "spinach": lambda: ([stages(outline(kit("spinach_leaves")), 27, leaf=True)], CELL, SIX_ONE),
    "peapod": lambda: ([stages(outline(lib("peapod")), 29, limp=0.2)], CELL, SIX_ONE),
    "asparagus": lambda: ([stages(outline(trim(load(FEST, "gameplay", "gourmet", "layer_asparagus.png"))), 31, limp=0.25)], BIG, SIX_ONE),
    "artichoke": lambda: ([stages(outline(lib("artichoke")), 33, limp=0.3)], CELL, FLAT),
    "corn": lambda: (rounds(35, flesh=g(255, 214, 70), rim=g(246, 184, 36), inner=g(255, 196, 44), thick=0.2, limp=0.3,
                            mark=both(dots(g(255, 232, 120), ((16, 0.72), (11, 0.48)), 0.042), dots(g(236, 214, 150), ((1, 0.0),), 0.1))), CELL, FLAT),
    "eggplant": lambda: (rounds(37, flesh=g(248, 236, 200), rim=g(92, 30, 98), inner=g(214, 190, 150), thick=0.13,
                                mark=dots(g(198, 164, 108), ((11, 0.6), (7, 0.34)), 0.016, 1.3)), CELL, FLAT),
    "zucchini": lambda: (rounds(39, flesh=g(238, 242, 188), rim=g(52, 112, 38), inner=g(196, 218, 130),
                                mark=dots(g(204, 208, 134), ((9, 0.42),), 0.024, 1.3)), CELL, FLAT),
    "coconut": lambda: (cubes(g(204, 194, 176), g(236, 230, 218), g(255, 255, 252), 41, skin=(112, 66, 34)), CELL, SIX),
    "mango": lambda: (cubes(g(222, 118, 12), g(252, 168, 30), g(255, 214, 96), 43), CELL, SIX),
}
wedge = lambda: small(kit("lemon_wedge"))


def hue(im, turn, light=1.0):
    h, s, v = im.convert("RGB").convert("HSV").split()
    out = Image.merge("HSV", (h.point(lambda q: (q + turn) % 256), s, v.point(lambda q: min(255, round(q * light))))).convert("RGBA")
    out.putalpha(im.getchannel("A"))
    return out


def peeled(im):
    """A citrus wedge without its two green leaves: only the warm colours stay."""
    a = np.array(im).astype(int)
    leaf = a[:, :, 1] > a[:, :, 0] + 6
    m = Image.fromarray((~leaf * 255).astype("uint8")).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3))
    im = im.copy()
    im.putalpha(ImageChops.multiply(im.getchannel("A"), m))
    # the biggest solid part only
    return trim(im)


RAW = {
    "cucumber": lambda: ([kit("cucumber_slice")], CELL, FLAT),
    "lemon": lambda: ([peeled(wedge())], CELL, SIX_ONE),
    "lime": lambda: ([hue(peeled(wedge()), 24, 0.9)], CELL, SIX_ONE),
    "orange": lambda: ([hue(peeled(wedge()), -18)], CELL, SIX_ONE),
    "avocado": lambda: ([lib("avocado")], CELL, SIX_ONE),
    "basil": lambda: ([kit("basil_sprig")], CELL, SIX_ONE),
    "parsley": lambda: ([lib("parsley")], CELL, FLAT),
    "cilantro": lambda: ([lib("cilantro")], CELL, FLAT),
    "lettuce": lambda: ([kit("lettuce_leaf")], BIG, SIX_ONE),
    "mozzarella": lambda: ([slice_(g(255, 253, 244), g(240, 232, 214), 51, thick=0.12)], CELL, FLAT),
    "radish": lambda: ([slice_(g(255, 250, 248), g(222, 44, 82), 53, mark=dots(g(248, 226, 230), ((8, 0.4),), 0.02), thick=0.05)], CELL, FLAT),
    "fennel": lambda: ([lib("fennel")], CELL, FLAT),
    "kiwi": lambda: ([slice_(g(132, 196, 46), g(126, 88, 44), 55, inner=g(108, 172, 34), mark=both(spokes(g(186, 226, 110), 18, 0.012, 0.7), dots(g(34, 30, 20), ((14, 0.4),), 0.017, 1.4), dots(g(244, 246, 210), ((1, 0.0),), 0.1)))], CELL, FLAT),
    "watermelon": lambda: ([lib("watermelon")], CELL, FLAT),
    "pineapple": lambda: ([look[0] for look in cubes(g(222, 158, 18), g(252, 208, 52), g(255, 238, 134), 57)], CELL, SIX),
    "grapes": lambda: ([lib("grapes")], CELL, FLAT),
    "strawberry": lambda: ([kit("strawberries")], CELL, FLAT),
    "pear": lambda: ([lib("pear")], CELL, FLAT),
    "apple": lambda: ([lib("apple")], CELL, FLAT),
    "pomegranate": lambda: ([lib("pomegranate")], CELL, FLAT),
    "peach": lambda: ([lib("peach")], CELL, FLAT),
    "cheddar": lambda: ([lib("cheddar")], CELL, FLAT),
    "butter": lambda: ([kit("butter_pat")], CELL, FLAT),
    "bread": lambda: ([kit("toast_slice")], BIG, FLAT),
    "baguette": lambda: ([slice_(g(250, 208, 122), g(190, 108, 38), 59, inner=g(236, 176, 84), thick=0.13, mark=dots(g(222, 160, 76), ((9, 0.6), (6, 0.3), (1, 0.05)), 0.03))], CELL, FLAT),
    "sashimi": lambda: ([look[0] for look in salmon_slices()], BIG, SIX),
    "sashimi-cube": lambda: ([look[0] for look in salmon_cubes()], CELL, SIX),
}


LEAN = ((0, 0), (0, 1), (-14, 0))  # pieces painted lying down, in perspective: they may lean, not stand on end
LYING = {"salmon", "potato", "pumpkin", "sweetpotato", "eggplant", "zucchini", "tomato", "corn", "broccoli", "cauliflower"}


def cook(food):
    if ONLY and food not in ONLY:
        return None
    looks, cell, turns = COOKED[food]()
    own = painted(food)
    if own:
        save(lay(own, cell, LEAN if food in LYING else SIX), food, 90)
        return None
    save(lay(looks, cell, LEAN if len(looks) == 2 and turns is FLAT else turns), food, 90)
    return food


def raw_only(food):
    if ONLY and food not in ONLY:
        return None
    make = RAW[food]
    sheet_name, row, col = CODEX_FRESH.get(food, (None, 0, 0))
    sheet = codex(sheet_name) if sheet_name else None
    looks, cell, turns = make()
    if sheet:
        looks = [trim(sheet.crop((x0 - 4, y0 - 4, x1 + 4, y1 + 4))) for x0, y0, x1, y1 in grid(sheet, 8)[row][col:col + 2]]
        turns = SIX
    else:
        looks = [i if i.width < 130 or len(looks) == 2 else outline(i) for i in looks]
        turns = LEAN if len(looks) == 2 and turns is FLAT else turns
    save(lay([[i] for i in looks], cell, turns), food, 90)
    return None if sheet else food


with ThreadPoolExecutor(5) as pool:  # (the picture library works outside Python's lock: five at a time)
    made = [f for f in [*pool.map(cook, COOKED), *pool.map(raw_only, RAW)] if f]

chicken = fillet()
S = Image.new("RGBA", (248, 172 * 4))
for i, im in enumerate(chicken):
    im = fit(im, 240, 164)
    S.alpha_composite(toon(im), ((248 - im.width) // 2, i * 172 + (172 - im.height) // 2))
save(S, "chicken", 90)

# ---------------------------------------------------------------- what the pot is filled with: Codex's painted pools without their outline, squashed into the pot by the game
pools = codex("soup-surface")
if pools:
    def pool(col, row, ramped=None, see=1.0):
        q = trim(pools.crop((col * 1024, row * 1024, col * 1024 + 1024, row * 1024 + 1024)))
        im = q.crop((round(q.width * 0.035), round(q.height * 0.035), round(q.width * 0.965), round(q.height * 0.965))).resize((760, 760), Image.LANCZOS)
        if ramped:
            im = ramp(im, *ramped)
        m = Image.new("L", im.size, 0)
        ImageDraw.Draw(m).ellipse((4, 4, 755, 755), fill=round(255 * see))
        im.putalpha(m)
        return im.resize((380, 380), Image.LANCZOS)

    save(pool(1, 0), "soup-tomato", 88)
    save(pool(0, 1), "soup-curry", 88)
    save(pool(0, 0, (g(188, 112, 14), g(232, 164, 40), g(255, 232, 150))), "soup-oil", 88)  # (clean frying oil is lighter than the painted broth)
    # the sheet has no cream and no water (and its green soup is for no dish): the curry's swirl and the broth's shine in their colours
    save(pool(0, 1, (g(214, 178, 122), g(246, 226, 180), g(255, 250, 230))), "soup-cream", 88)
    save(pool(0, 0, (g(138, 166, 176), g(188, 214, 220), g(242, 250, 252)), 0.78), "soup-water", 88)

bowls = codex("bowl")
bowl = trim(bowls.crop((0, 0, bowls.width // 2, bowls.height))) if bowls else trim(load(FEST, "gameplay", "pasta", "layer_pasta-bowl.png"))
save(fit(bowl, 520), "bowl", 90)

# ---------------------------------------------------------------- the cut food waiting on the counter
TRAY = (280, 191)


def heap(name, cell, n, size, seed):
    if ONLY and name not in ONLY:
        return
    pieces = load(OUT, name + ".webp")
    cols = pieces.width // cell[0]
    rr = random.Random(seed)
    spots = sorted(((rr.uniform(-1, 1), rr.uniform(-1, 1)) for _ in range(n)), key=lambda p: p[1])
    food = Image.new("RGBA", TRAY)
    for i, (u, v) in enumerate(spots):
        p = trim(pieces.crop(((i % cols) * cell[0], 0, (i % cols + 1) * cell[0], cell[1])))
        p = fit(p, max(1, round(p.width * size)))
        cx, cy = TRAY[0] * (0.5 + 0.3 * u * (1 - 0.18 * abs(v))), TRAY[1] * (0.35 + 0.14 * v)
        shadow = Image.new("RGBA", p.size, (40, 24, 14, 0))
        shadow.putalpha(p.getchannel("A").point(lambda q: q // 3))
        food.alpha_composite(shadow, (round(cx - p.width / 2), max(0, round(cy - p.height / 2) + 4)))
        food.alpha_composite(p, (round(cx - p.width / 2), max(0, round(cy - p.height / 2))))
    food.save(os.path.join(OUT, f"tray-{name}.webp"), quality=86, method=4)


HEAPS = {  # food: cell, pieces, size, seed
    "steak": ((248, 172), 3, 0.5, 12), "chicken": ((248, 172), 3, 0.5, 13),
    "steak-strip": (BIG, 10, 0.62, 5), "chicken-strip": (BIG, 10, 0.62, 5),
    "mushroom": ((104, 104), 15, 0.76, 6), "carrot": (CELL, 20, 0.62, 7), "pepper": (CELL, 18, 0.62, 8),
    "garlic": ((72, 72), 26, 0.62, 9), "ginger": ((80, 80), 30, 0.68, 10), "springonion": ((72, 72), 30, 0.62, 11),
    "salmon": (BIG, 3, 0.98, 14), "salmon-strip": (BIG, 9, 0.72, 14), "sashimi": (BIG, 9, 0.72, 15), "asparagus": (BIG, 7, 0.72, 16), "lettuce": (BIG, 6, 0.8, 17), "bread": (BIG, 4, 0.8, 18),
}
for i, food in enumerate([*COOKED, *RAW]):
    HEAPS.setdefault(food, (CELL, 14, 0.72, 20 + i))
for food in ("lemon", "lime", "orange", "avocado", "pear", "apple", "peach", "grapes", "strawberry", "pomegranate", "watermelon", "artichoke", "fennel", "cheddar", "butter", "parsley", "cilantro", "basil"):
    HEAPS[food] = (CELL, 8, 0.86, HEAPS[food][3])
with ThreadPoolExecutor(5) as pool:
    list(pool.map(lambda f: heap(f, *HEAPS[f]), HEAPS))

files = os.listdir(OUT)
print(f"public/cook: {len(files)} files, {sum(os.path.getsize(os.path.join(OUT, f)) for f in files) // 1024} KB")
if not ONLY:
    print("still made from the game's own pictures, no Codex sheet yet:", ", ".join(made))
