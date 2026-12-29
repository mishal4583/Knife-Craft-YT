"""
BREAD BEFORE THE OVEN (developer 2026-12-29: "fix the bread logic"). The slices are dressed on a tray on the kitchen counter, then baked. Made from the game's own paintings:
  public/cook/oven-tray.webp              the baking tray, cut out of the painted oven (Bug Fix Assets/oven-wide.png)
  public/cook/bowl-{butter,garlicbutter}.webp    a crock of soft butter (the yogurt crock of the pantry, buttered), and with the garlic mashed in, and parsley
  public/cook/spoon-{butter,garlicbutter}.webp   the spoon in it, on a picture of the same size
  public/cook/slice-cheddar.webp          crostini with cheddar on: as laid, softening, melted, burnt (OvenStep.tsx, and on the plate: stoveDraw.ts)
  public/cook/tray-slice-cheddar.webp     waiting beside the stove, melted
Run after make-bread-art.py: py -3 scripts/make-bread-prep-art.py   (Pillow, numpy, OpenCV)
"""
import importlib
import os

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

from cook_art import OUT, ROOT, fit, load, save

bread = importlib.import_module("make-bread-art")
SRC = os.path.join(ROOT, "Bug Fix Assets")
CELL = bread.CELL
W, H = bread.SLICE
UP = 4  # shapes are drawn four times larger, so their edges are smooth


def soft(poly, size, round_, up=UP):
    """A polygon with its corners rounded by `round_` pixels, as a 0-1 mask."""
    im = Image.new("L", (size[0] * up, size[1] * up))
    ImageDraw.Draw(im).polygon([(x * up, y * up) for x, y in poly], fill=255)
    if round_:
        im = im.filter(ImageFilter.GaussianBlur(round_ * up))
        im = im.point(lambda v: 0 if v < 118 else 255 if v > 138 else (v - 118) * 255 // 20)
    return np.array(im.resize(size, Image.LANCZOS)).astype(float) / 255


def blur(a, r):
    return np.array(Image.fromarray(np.clip(a * 255, 0, 255).astype("uint8")).filter(ImageFilter.GaussianBlur(r))).astype(float) / 255


def rough(size, step, seed):
    rng = np.random.default_rng(seed)
    small = rng.integers(0, 255, (size[1] // step + 2, size[0] // step + 2), "uint8")
    return np.array(Image.fromarray(small).resize(size, Image.BICUBIC)).astype(float) / 255 - 0.5


# the tray in the 1600 px picture of the oven: its outline, and the piece of the picture it is cut from
TRAY_BOX = (150, 350, 1452, 758)
TRAY_EDGE = [
    (380, 359), (355, 362), (338, 372), (327, 390), (300, 440), (260, 510), (220, 582), (180, 652), (163, 678), (158, 692), (163, 706), (175, 718), (190, 726), (200, 741),
    (220, 747), (1385, 747), (1402, 741), (1412, 727), (1432, 718), (1443, 702), (1445, 686), (1440, 670), (1424, 641), (1400, 599), (1336, 492), (1295, 421), (1277, 389),
    (1266, 372), (1252, 363), (1235, 359),
]


def tray():
    room = Image.open(os.path.join(SRC, "oven-wide.png")).convert("RGB")
    room = room.resize((1600, round(room.height * 1600 / room.width)), Image.LANCZOS).crop(TRAY_BOX)
    size = room.size
    mask = soft([(x - TRAY_BOX[0], y - TRAY_BOX[1]) for x, y in TRAY_EDGE], size, 1.5)
    a = np.array(room).astype(float)
    # out of the oven the elements no longer glow in it: cooler, a little lighter
    grey = a.mean(2, keepdims=True)
    a = (a * 0.42 + grey * 0.58) * 1.22 + np.array([7, 5, 3])
    save(Image.fromarray(np.dstack([np.clip(a, 0, 255), mask * 255]).astype("uint8"), "RGBA"), "oven-tray", 84)


def apart(im):
    """The crock without its spoon, and the spoon alone. What the spoon hid of the rim and the butter is filled in from round it."""
    big = im.resize((540, 540), Image.LANCZOS)
    a = np.array(big)
    y, x = np.mgrid[0:540, 0:540]
    handle = Image.new("L", (540, 540))
    ImageDraw.Draw(handle).polygon([(278, 112), (330, 98), (368, 74), (440, 18), (478, 12), (508, 26), (510, 52), (488, 66), (400, 92), (362, 122), (336, 154), (300, 176), (258, 192)], fill=255)
    dollop = ((x - 250) / 78) ** 2 + ((y - 160) / 64) ** 2 < 1
    spoon = ((np.array(handle) > 0) | dollop) & (a[..., 3] > 40)
    spoon &= ~((y > 205) & (x > 262))
    s = a.copy()
    s[..., 3] = (a[..., 3] * blur(spoon.astype(float), 1.6)).astype("uint8")
    hole = cv2.dilate(spoon.astype("uint8"), np.ones((11, 11), "uint8"))
    crock = a.copy()
    crock[..., :3] = cv2.inpaint(a[..., :3].copy(), hole, 7, cv2.INPAINT_TELEA)
    # the far rim, whole again: a copy of the near-by rim, then only what lies inside the crock's round mouth
    mouth = ((x - 237) / 187.5) ** 2 + ((y - 233) / 89) ** 2 <= 1
    lip = mouth & (((x - 237) / 166) ** 2 + ((y - 240) / 74) ** 2 > 1) & (hole > 0)
    crock[lip, :3] = np.array([222, 200, 172]) - (np.clip((y - 146) / 26, 0, 1)[lip][:, None] * np.array([40, 44, 46])).astype(int)
    inner = mouth & ~lip & (((x - 237) / 156) ** 2 + ((y - 246) / 62) ** 2 > 1) & (hole > 0)
    crock[inner, :3] = (176, 150, 122)
    whole = np.where(y < 233, mouth, a[..., 3] > 128)
    crock[..., 3] = np.where(hole > 0, whole * 255, a[..., 3])
    crock[..., 3] = np.where((y < 233) & ~mouth, 0, crock[..., 3])
    small = lambda q: Image.fromarray(q.astype("uint8"), "RGBA").resize((220, 220), Image.LANCZOS)
    return small(crock), small(s)


def bowls():
    parts = apart(load(OUT, "basic-yogurt.webp"))
    for part, im in zip(("bowl", "spoon"), parts):
        butter(im, part)


def butter(im, part):
    a = np.array(im).astype(float)
    rgb = a[..., :3]
    y, x = np.mgrid[0 : im.height, 0 : im.width]
    k = im.width / 220
    inside = ((x / k - 96) / 64) ** 2 + ((y / k - 98) / 26) ** 2 < 1
    spoon = ((x / k - 101) / 32) ** 2 + ((y / k - 67) / 28) ** 2 < 1
    white = np.clip((rgb.min(2) - 105) / 30, 0, 1) * np.clip((78 - (rgb.max(2) - rgb.min(2))) / 22, 0, 1)
    m = blur((inside if part == "bowl" else spoon) * white, 0.8)[..., None]
    light = rgb.mean(2, keepdims=True) / 255
    yellow = np.clip(np.array([255, 222, 112]) * (0.36 + 0.7 * light), 0, 255)
    a[..., :3] = rgb * (1 - m) + yellow * m
    plain = Image.fromarray(a.astype("uint8"), "RGBA")
    save(plain, f"{part}-butter", 88)
    # garlic crumbs and parsley, only on the butter
    big = Image.new("RGBA", (im.width * UP, im.height * UP))
    d = ImageDraw.Draw(big)
    rng = np.random.default_rng(5)
    ok = np.argwhere(m[..., 0] > 0.85)
    for n in range(95 if part == "bowl" else 34):
        cy, cx = ok[rng.integers(len(ok))] * UP
        r = rng.uniform(1.5, 3.1) * UP * k
        leaf = n % 5 < 2
        fill = ((74, 128, 42), (98, 152, 54))[n % 2] if leaf else ((255, 250, 226), (244, 222, 160))[n % 2]
        pts = [(cx + np.cos(t) * r * rng.uniform(0.6, 1.1), cy + np.sin(t) * r * rng.uniform(0.45, 0.85)) for t in np.linspace(0, 6.28, 7)[:-1]]
        d.polygon([(px + UP, py + UP * 1.4) for px, py in pts], fill=(150, 104, 30, 120))
        d.polygon(pts, fill=(*fill, 255))
    bits = big.resize(im.size, Image.LANCZOS)
    keep = np.array(bits).astype(float)
    keep[..., 3] *= m[..., 0]
    plain.alpha_composite(Image.fromarray(keep.astype("uint8"), "RGBA"))
    save(plain, f"{part}-garlicbutter", 88)


# a slice of cheddar on each of the two looks of a baguette slice (parts of its cell): leaning as the bread does, one corner over the crust
SLAB = (
    ((0.23, 0.44), (0.60, 0.16), (0.82, 0.40), (0.46, 0.78)),
    ((0.24, 0.46), (0.62, 0.15), (0.84, 0.38), (0.47, 0.77)),
)


def cheddar(cell, look, stage):
    """One slice of bread with its cheddar, at one stage of the bake."""
    out = np.array(cell).astype(float)
    # (melting: it spreads, its corners go round, its edge runs)
    grow = (1.0, 1.05, 1.16, 1.14)[stage]
    round_ = (2.2, 7, 13, 13)[stage]
    pts = [(x * W, y * H) for x, y in SLAB[look]]
    cx, cy = np.mean(pts, axis=0)
    drop = (0, 2, 6, 6)[stage]
    pts = [(cx + (x - cx) * grow, cy + (y - cy) * grow + (drop if y > cy else 0)) for x, y in pts]
    m = soft(pts, (W, H), round_)
    if stage:
        edge = blur(m, 7) + rough((W, H), 26, 11 + look) * (0.16, 0.34, 0.34)[stage - 1]
        m = np.clip((edge - 0.46) * 9, 0, 1)
    on = blur((out[..., 3] > 200).astype(float), 1.5)
    # it hangs over the crust a little, never into the air
    down = np.maximum.reduce([np.roll(on, s, axis=0) for s in range(0, 5)])
    m = m * np.clip(down * 1.4 - 0.2, 0, 1)
    thick = (7, 6, 4, 4)[stage]
    side = np.maximum.reduce([np.roll(m, s, axis=0) for s in range(thick + 1)]) * np.clip(down * 1.4 - 0.2, 0, 1)
    shade = np.roll(np.roll(blur(side, 5), 7, axis=0), 3, axis=1)
    rgb = out[..., :3] * (1 - 0.5 * shade[..., None] * np.array([0.8, 0.95, 1.0]))
    col = np.array([(249, 172, 46), (250, 170, 40), (247, 160, 32), (150, 74, 22)][stage], float)
    dark = np.array([(205, 118, 18), (208, 116, 18), (206, 108, 14), (70, 32, 12)][stage], float)
    y, x = np.mgrid[0:H, 0:W]
    lit = 1.07 - 0.17 * ((x / W) * 0.4 + (y / H) * 0.6)
    grain = rough((W, H), 7, 31 + look) * 0.05 + rough((W, H), 40, 41 + look) * (0.05, 0.09, 0.16, 0.4)[stage]
    top = col * (lit + grain)[..., None]
    # light along the upper edge, shade along the lower: a slab at first, a melted pool later
    r = (2.2, 4, 7, 7)[stage]
    soft_m = blur(m, r)
    relief = np.roll(soft_m, 2, axis=0) - np.roll(soft_m, -2, axis=0)
    top = top - relief[..., None] * (110, 130, 190, 90)[stage]
    if stage == 2:
        # it shines, and has browned a little in spots
        shine = blur(np.clip(rough((W, H), 30, 71 + look) * 5 - 1.35, 0, 1) * np.clip(soft_m * 3 - 2, 0, 1), 2)
        top = top * (1 - 0.6 * shine[..., None]) + np.array([255, 233, 168]) * 0.6 * shine[..., None]
    if stage >= 2:
        spots = blur(np.clip(rough((W, H), 16, 91 + look) * 6 - (1.9, 0.6)[stage - 2], 0, 1) * m, 1.6)[..., None]
        top = top * (1 - 0.5 * spots) + np.array([(176, 88, 20), (44, 22, 12)][stage - 2]) * 0.5 * spots
    rgb = rgb * (1 - side[..., None]) + dark * side[..., None]
    rgb = rgb * (1 - m[..., None]) + top * m[..., None]
    alpha = np.maximum(out[..., 3], side * 255)
    return Image.fromarray(np.dstack([np.clip(rgb, 0, 255), alpha]).astype("uint8"), "RGBA")


def crostini():
    plain = load(OUT, "slice-baguette.webp")
    out = Image.new("RGBA", plain.size)
    small = Image.new("RGBA", (CELL * 2, CELL))
    for look in range(2):
        for stage in range(4):
            box = (look * W, stage * H, look * W + W, stage * H + H)
            one = cheddar(plain.crop(box), look, stage)
            out.paste(one, box[:2])
            if stage == 2:
                s = fit(one, CELL - 6)
                small.alpha_composite(s, (look * CELL + 3, (CELL - s.height) // 2))
    save(out, "slice-cheddar", 82)
    # the heap beside the stove: the two looks, three times over
    row = Image.new("RGBA", (CELL * 6, CELL))
    for n in range(3):
        row.paste(small, (n * CELL * 2, 0))
    bread.tray(row, 0, 5, "slice-cheddar")


if __name__ == "__main__":
    tray()
    bowls()
    crostini()
    for n in ("oven-tray", "bowl-butter", "bowl-garlicbutter", "spoon-butter", "spoon-garlicbutter", "slice-cheddar", "tray-slice-cheddar"):
        print(n, os.path.getsize(os.path.join(OUT, n + ".webp")) // 1024, "KB")
