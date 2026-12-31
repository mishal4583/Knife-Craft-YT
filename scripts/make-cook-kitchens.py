"""
THE SIX COOKING KITCHENS, painted (developer 2026-12-26; prompts docs/planning/PAINTED-COOKING-CODEX-PROMPTS-2026-12-27.md) -> public/cook/

From Codex's pictures in Cook Assets/painted/ (not committed):
  station-<1-6>-wide / -tall   the room, the hob with an empty top and the worktop it stands on -> k<n>-wide / k<n>-tall. Every picture is brought to the SAME three lines
                               (LINES, also in stoveLayout.ts): the hob's far edge, its near edge, its foot on the worktop; so one layout fits all six;
                               The same rooms with no hob (k<n>-bare-wide / -bare-tall) and a small one-burner hob (k<n>-solo) are for the grill, which stands on the worktop;
  cookware-<1-6>               burner, grill, pot, tray, bell, cloth -> k<n>-<piece> (pan and wok: make-cook-hand-art.py), every kitchen's piece in the same box, so one opening fits all six;
  basics, liquids-flames       bottles, plate, oven, what is in the pot, the flame -> basic-*, plate, oven, soup-*, flame.
Run: py -3 scripts/make-cook-kitchens.py   (needs Pillow, numpy, opencv)
"""
import os
from concurrent.futures import ThreadPoolExecutor

import cv2
import numpy as np
from PIL import Image

from cook_art import OUT, PAINTED, load, trim

# where the lines are in each picture (parts of its height), and where they go
FOUND = {
    "wide": [(0.558, 0.690, 0.799), (0.556, 0.689, 0.800), (0.557, 0.689, 0.798), (0.557, 0.689, 0.799), (0.553, 0.686, 0.799), (0.537, 0.681, 0.799)],
    "tall": [(0.423, 0.543, 0.609), (0.425, 0.540, 0.609), (0.423, 0.542, 0.609), (0.423, 0.542, 0.608), (0.446, 0.552, 0.612), (0.427, 0.553, 0.616)],
}
# (the last line is the worktop's front edge: under it the cabinets show)
LINES = {"wide": (0.4634, 0.5734, 0.6667, 0.9228), "tall": (0.426, 0.545, 0.61, 0.9487)}
SIZE = {"wide": (2200, 1188), "tall": (1080, 2340)}
TALLER = 216  # rows added under the wide pictures (2400 x 1080), for a deeper worktop and the cabinets


def bands(im, found, lines, size):
    """The four bands of a picture, each stretched to its place."""
    w, h = size
    out = Image.new("RGB", size)
    src, dst = [0, *found, 1], [0, *lines, 1]
    for i in range(len(src) - 1):
        y0, y1 = round(dst[i] * h), round(dst[i + 1] * h)
        box = (0, src[i] * im.height, im.width, src[i + 1] * im.height)
        out.paste(im.resize((w, y1 - y0), Image.LANCZOS, box=box), (0, y0))
    return out


# the hob in each wide picture: its left side, its right side, its foot; and the row where the back worktop's front edge begins (picture 2400 x 1080)
HOB = [(511, 1941, 850), (484, 1946, 851), (509, 1941, 849), (503, 1946, 850), (499, 1912, 850), (439, 1963, 850)]
NOSE = [724, 725, 725, 730, 724, 738]

# THE WORKTOP (developer 2026-12-30: "the wooden table or slab currently looks like wooden floor and everything is kept on the floor"): long planks from wall to wall
# with no edge anywhere read as floorboards. Now it is one slab of stone, it ends in a thick front edge, and the kitchen's own green cabinets stand under it.
# The four wooden kitchens' stones: their colour, their veins' colour, how strong the veins are, and which way round the pattern lies
STONE = {
    1: ((214, 168, 116), (128, 80, 42), 0.60, (False, False)),
    2: ((196, 166, 132), (104, 78, 56), 0.62, (True, False)),
    3: ((226, 191, 144), (150, 102, 58), 0.56, (False, True)),
    4: ((229, 204, 170), (136, 108, 82), 0.58, (True, True)),
}
# where the worktop begins behind the pots of the wooden kitchens, left of the hob: the wall, round the foot of each thing, then down along the hob
AROUND = {
    1: [(0, 677), (306, 611), (316, 611), (320, 623), (326, 632), (340, 636), (375, 637), (392, 634), (399, 628), (404, 614), (413, 614), (416, 623), (424, 634),
        (438, 642), (462, 645), (478, 642), (488, 633), (495, 622), (500, 614), (505, 621), (514, 632), (530, 638), (550, 637), (562, 631), (571, 620), (576, 612),
        (581, 612), (584, 620), (590, 625), (605, 627), (626, 625), (640, 622), (600, 650), (567, 680), (533, 710), (513, 727)],
    2: [(0, 681), (312, 611), (321, 611), (323, 623), (328, 637), (337, 643), (365, 645), (390, 644), (401, 641), (408, 628), (412, 614), (416, 629), (422, 641),
        (435, 645), (450, 647), (465, 646), (475, 642), (481, 630), (484, 622), (488, 631), (500, 633), (520, 633), (532, 630), (538, 620), (540, 612), (557, 612),
        (560, 620), (565, 626), (580, 629), (595, 628), (598, 626), (567, 652), (533, 682), (500, 710), (484, 730)],
    3: [(0, 674), (230, 625), (235, 625), (239, 632), (246, 637), (275, 638), (300, 637), (309, 631), (314, 620), (317, 614), (352, 614), (353, 631), (392, 651),
        (418, 643), (421, 629), (565, 625), (572, 627), (600, 627), (612, 628), (600, 642), (567, 673), (533, 703), (512, 727)],
    4: [(0, 676), (313, 611), (316, 611), (319, 622), (324, 631), (340, 634), (375, 635), (392, 632), (400, 625), (405, 613), (413, 613), (416, 623), (424, 633),
        (438, 641), (462, 643), (478, 640), (489, 632), (496, 621), (500, 613), (507, 623), (513, 631), (530, 634), (548, 633), (557, 626), (568, 616), (574, 611),
        (581, 611), (584, 621), (591, 625), (610, 626), (628, 625), (638, 621), (600, 646), (567, 676), (533, 706), (505, 730)],
}


def stone(n, w, h, black):
    """A slab w x h for a wooden kitchen, its veins those painted in the sixth kitchen's black marble (`black`)."""
    base, dark, strong, (mirror, turn) = STONE[n]
    a = np.array(black).astype(np.float32).mean(2)
    vein = np.clip(a / np.maximum(cv2.GaussianBlur(a, (0, 0), 22), 1) - 1.12, 0, 1)
    vein = vein[::-1] if turn else vein
    vein = vein[:, ::-1] if mirror else vein
    vein = np.clip(cv2.resize(vein, (w, h), interpolation=cv2.INTER_CUBIC), 0, 1)[:, :, None]
    # (a faint cloudiness, and a breath of colour round each vein)
    rng = np.random.default_rng(n)
    cloud = sum(cv2.resize(rng.normal(0, 1, (h // s + 2, w // (s * 3) + 2)).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC) * k for s, k in ((90, 0.022), (30, 0.014), (7, 0.008)))
    halo = cv2.GaussianBlur(vein[:, :, 0], (0, 0), 14)[:, :, None]
    mix = np.clip(vein * 1.5 + halo * 0.9, 0, 1) * strong
    return (np.float32(base) * (1 - mix) + np.float32(dark) * mix) * (1 + cloud[:, :, None])


def light_of(wood, soft):
    """The light on a painted wooden worktop (sun, shade, the shadows of the pots), without its grain and the dark lines between its boards."""
    grey = cv2.morphologyEx(wood.astype(np.float32).mean(2), cv2.MORPH_CLOSE, np.ones((13, 3), np.uint8))
    return cv2.GaussianBlur(grey, (0, 0), soft)


def lit(slab, light, mean, strong=0.8):
    """`slab` in that light: where the sun falls it is warmer too."""
    k = np.clip(light / mean, 0.28, 1.7)[:, :, None] ** strong
    return slab * k * (1 + np.float32([0.05, 0.0, -0.10]) * np.clip(k - 1, 0, 0.6) / 0.6)


def restone(n, a, slab):
    """The wooden worktop on both sides of the hob turned to stone (`slab` lies from row 560 down); everything on it stays."""
    H, W = a.shape[:2]
    x0, x1, _ = HOB[n - 1]
    m = np.zeros((H * 2, W * 2), "uint8")
    end = NOSE[n - 1] + 60
    left = AROUND[n] + [(x0 - 2, end), (0, end)]
    r = FAR[n - 1][1]
    right = [(r + 5, WALL[n - 1]), (W, WALL[n - 1]), (W, end), (x1 + 2, end), (x1 + 2, NOSE[n - 1] - 2), (r + 12, 611)]
    for shape in (left, right):
        cv2.fillPoly(m, [np.int32(np.array(shape) * 2)], 255)
    m = cv2.GaussianBlur(cv2.resize(m, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32) / 255, (0, 0), 0.8)[:, :, None]
    light = light_of(a, 6)
    new = lit(slab[:H - 560], light[560:], np.median(light[660:710][:, np.r_[0:x0 - 40, x1 + 60:W]]), 0.7)
    out = a.copy()
    out[560:H] = a[560:H] * (1 - m[560:H]) + new * m[560:H]
    return out


def under_the_top(n, wide, slab_row, w, h, zoom):
    """The worktop's front edge and the cabinets under it, w x h, drawn `zoom` times as big as in the wide painting."""
    y = NOSE[n - 1] + 33
    tile = np.array(wide.crop((44, y, HOB[n - 1][0] - 9, y + 92))).astype(np.float32)
    tile = cv2.resize(tile, None, fx=zoom, fy=zoom, interpolation=cv2.INTER_CUBIC)
    nose = round(27 * zoom)
    out = np.zeros((h, w, 3), np.float32)
    rows = min(h - nose, tile.shape[0])
    start = -((round(w / tile.shape[1]) * tile.shape[1] - w) // 2)
    x = start - tile.shape[1]
    while x < w:
        a, b = max(0, x), min(w, x + tile.shape[1])
        if b > a:
            out[nose:nose + rows, a:b] = tile[:rows, a - x:b - x]
        x += tile.shape[1]
    out[nose + rows:] = out[nose + rows - 1]
    # the shade under the edge
    t = np.arange(h - nose)[:, None, None] / (30 * zoom)
    out[nose:] *= 0.42 + 0.62 * np.clip(t, 0, 1)
    # the edge itself: rounded, bright along the top, dark where it turns under
    t = np.linspace(0, 1, nose)[:, None, None]
    face = cv2.resize(slab_row, (w, nose), interpolation=cv2.INTER_LINEAR)
    shape = np.interp(t, [0, 0.1, 0.24, 0.42, 0.8, 1], [1.22, 1.34, 1.02, 0.72, 0.56, 0.3])
    out[:nose] = face * shape
    return out


PAINTED_H = 1080


def quilt(tile, w, h, size=72, lap=24, seed=5):
    """A bigger piece of a stone, laid from bits of a small one with the seams cut where they show least."""
    rng = np.random.default_rng(seed)
    tile = tile.astype(np.float32)
    out = np.zeros((h + size, w + size, 3), np.float32)
    step = size - lap
    for y in range(0, h, step):
        for x in range(0, w, step):
            best, cost = None, 1e18
            for _ in range(60):
                ty, tx = rng.integers(0, tile.shape[0] - size + 1), rng.integers(0, tile.shape[1] - size + 1)
                bit = tile[ty:ty + size, tx:tx + size]
                c = 0.0
                if x:
                    c += ((bit[:, :lap] - out[y:y + size, x:x + lap]) ** 2).sum()
                if y:
                    c += ((bit[:lap] - out[y:y + lap, x:x + size]) ** 2).sum()
                if c < cost:
                    best, cost = bit, c
            keep = np.ones((size, size), np.float32)
            for along in (0, 1):
                if (x if along == 0 else y) == 0:
                    continue
                old = out[y:y + size, x:x + size]
                e = ((best - old) ** 2).sum(2)
                e = (e if along == 0 else e.T)[:, :lap].copy()
                for r in range(1, size):
                    pad = np.pad(e[r - 1], 1, constant_values=1e12)
                    e[r] += np.minimum(np.minimum(pad[:-2], pad[1:-1]), pad[2:])
                cut = np.ones((size, size), np.float32)
                c = int(e[-1].argmin())
                for r in range(size - 1, -1, -1):
                    cut[r, :c] = 0
                    if r:
                        lo = max(0, c - 1)
                        c = lo + int(e[r - 1, lo:c + 2].argmin())
                keep *= cut if along == 0 else cut.T
            keep = cv2.GaussianBlur(keep, (0, 0), 1.0)[:, :, None] if x or y else keep[:, :, None]
            out[y:y + size, x:x + size] = best * keep + out[y:y + size, x:x + size] * (1 - keep)
    return out[:h, :w]


def on_the_table(n, wide, tall, black):
    """
    The hob STANDS on the worktop (developer 2026-12-28: "the stove is not properly sitting on the table"). Codex painted it hanging in front of the cupboards with a second
    counter before it. The cupboards and that counter go: the back worktop runs on to the front as one table (the upright picture's own worktop, seen lower), and the hob
    has feet and a shadow on it.
    """
    a = np.array(wide).astype(np.float32)
    black = black.crop((0, round(0.63 * black.height), black.width, round(0.925 * black.height)))
    if n in STONE:
        slab = stone(n, a.shape[1], a.shape[0] + TALLER - 560, black)
        a = restone(n, a, slab)
    a = np.concatenate([a, np.repeat(a[-1:], TALLER, 0)])
    H, W = a.shape[:2]
    x0, x1, foot = HOB[n - 1]
    top = NOSE[n - 1] - 22
    if n in STONE:
        # the light of the window falls on it as it does on the painted table
        wood = tall.crop((0, round(0.63 * tall.height), tall.width, round(0.925 * tall.height)))
        glow = cv2.resize(cv2.GaussianBlur(light_of(np.array(wood), 8), (0, 0), 24), (W, H - top), interpolation=cv2.INTER_CUBIC)
        table = lit(slab[top - 560:], glow, glow.mean(), 0.6)
    elif n == 5:  # (its worktop is green stone, the upright picture's is wood)
        bit = np.array(wide.crop((1990, 628, 2400, 722))).astype(np.float32)
        light = cv2.GaussianBlur(bit, (0, 0), 24)
        bit = np.clip(((bit / light - 1) * 0.5 + 1) * light.mean((0, 1)), 0, 255)  # (calm: the food lies on it)
        bit = cv2.resize(bit, None, fx=1.7, fy=1.5, interpolation=cv2.INTER_CUBIC)
        table = quilt(bit, W, H - top)
        # the light of the window falls on it as it does on the wood
        wood = np.array(tall.crop((0, round(0.63 * tall.height), tall.width, round(0.925 * tall.height)))).astype(np.float32).mean(2)
        glow = cv2.resize(cv2.GaussianBlur(wood, (0, 0), 30), (W, H - top), interpolation=cv2.INTER_CUBIC)
        table = table * ((glow / glow.mean()) ** 0.8)[:, :, None]
    else:
        slab = tall.crop((0, round(0.63 * tall.height), tall.width, round(0.925 * tall.height)))
        table = np.array(slab.resize((W, H - top), Image.LANCZOS)).astype(np.float32)
    if n == 6:  # (a patch of sun on black marble looks like a smear)
        light = cv2.GaussianBlur(table.mean(2), (0, 0), 40)
        table = table * ((light.mean() / light) ** 0.65)[:, :, None]
    # as bright and as warm as the worktop it goes on from, easing into its own colour toward the front
    sides = np.r_[0:x0 - 40, x1 + 40:W]
    was = np.median(a[top - 30:top][:, sides], (0, 1))
    now = np.median(table[:60][:, sides], (0, 1))
    ease = np.clip(1 - np.arange(H - top) / (H - top) * 0.6, 0, 1)[:, None, None]
    table = table * (1 + (was / now - 1) * ease)
    plain = a.copy()  # (the same worktop with nothing on it, for the grill)
    ease_in = np.clip((np.arange(H) - top) / 24, 0, 1)[:, None, None]
    plain[top:] = table
    plain = np.where(np.arange(H)[:, None, None] < top, a, a * (1 - ease_in) + plain * ease_in)
    # the hob's own shape below that row
    s = 4
    m = np.zeros((H * s, W * s), "uint8")
    t = NOSE[n - 1]
    left = [(x0 + 30, t - 34), (x0 + 12, t - 6), (x0 + 3, t + 6), (x0 - 1, t + 20), (x0 - 1, foot - 14), (x0 + 3, foot - 4), (x0 + 12, foot + 1)]
    right = [(x1 + x0 - x, y) for x, y in left][::-1]
    cv2.fillPoly(m, [np.int32(np.array(left + right) * s)], 255)
    hob = cv2.resize(m, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32)[:, :, None] / 255
    # shadows: dark right under it, soft in front of it, and longer on the side away from the window
    def soft(points, blur, dark):
        k = np.zeros((H, W), np.float32)
        cv2.fillPoly(k, [np.int32(points)], 1.0)
        return 1 - cv2.GaussianBlur(k, (0, 0), blur) * dark
    ground = foot + 13
    shade = soft([(x0 + 6, foot - 12), (x1 - 2, foot - 12), (x1 - 8, ground), (x0 + 12, ground)], 3, 0.82)
    shade *= soft([(x0 - 6, t + 10), (x1 + 26, t - 20), (x1 + 34, ground), (x1 + 10, ground + 14), (x0 + 6, ground + 12)], 13, 0.55)
    full = a.copy()
    full[top:] = table
    fade = np.clip((np.arange(H) - top) / 24, 0, 1)[:, None, None]
    full = (a * (1 - fade) + full * fade) * shade[:, :, None]
    # (above the row where the worktop's edge was, everything stays as it was painted)
    full = np.where(np.arange(H)[:, None, None] < top, a, full)
    # its feet
    for x in (x0 + 70, x0 + 470, x1 - 470, x1 - 70):
        cv2.rectangle(full, (x - 20, foot - 4), (x + 20, ground - 2), (30, 24, 20), -1, cv2.LINE_AA)
        cv2.line(full, (x - 17, foot + 6), (x + 17, foot + 6), (74, 62, 52), 2, cv2.LINE_AA)
    full = full * (1 - hob) + a * hob
    front = round(LINES["wide"][3] * H)
    bare = bare_wide(n, plain, a, top)
    for x in (full, bare):
        x[front:] = under_the_top(n, wide, x[front - 30:front - 4].copy(), W, H - front, 1)
    picture = lambda x: Image.fromarray(np.clip(x, 0, 255).astype("uint8"))
    return picture(full), picture(bare), solo(n, a[:PAINTED_H])


# the hob's far corners in the wide pictures, and the row where the worktop meets the wall; the hob's far edge in the upright ones
FAR = [(660, 1830), (628, 1830), (655, 1830), (655, 1830), (648, 1800), (600, 1822)]
WALL = [609, 611, 607, 608, 599, 586]
FAR_TALL = [986, 992, 986, 988, 1044, 1002]


def laid(bit, w, h, top, bottom):
    """A piece of worktop w x h: the grain of `bit`, its light going evenly from the colour `top` (at the wall) to the row of colours `bottom`."""
    bit = cv2.resize(bit, (w, h), interpolation=cv2.INTER_AREA if bit.shape[0] > h else cv2.INTER_CUBIC)
    grain = bit / np.maximum(cv2.GaussianBlur(bit, (0, 0), 34), 1)
    t = np.linspace(0, 1, h)[:, None, None]
    return grain * (np.float32(top)[None, None] * (1 - t) + bottom[None] * t)


def bare_wide(n, plain, a, top):
    """The wide room without the hob (developer 2026-12-28: "when grill is needed remove the stove ... place the grill in place of the stove")."""
    H, W = plain.shape[:2]
    x0, x1, _ = HOB[n - 1]
    l, r = FAR[n - 1]
    wall = WALL[n - 1]
    out = plain.copy()
    # the wall comes down to the worktop behind it
    back = round(FOUND["wide"][n - 1][0] * PAINTED_H) - 5
    span = slice(l - 14, r + 14)
    if wall > back:
        out[back - 40:wall, span] = cv2.resize(a[back - 40:back, span], (r - l + 28, wall - back + 40), interpolation=cv2.INTER_CUBIC)
    y1 = top + 44
    h = y1 - wall
    slope = (l - x0) / (NOSE[n - 1] + 8 - back), (x1 - r) / (NOSE[n - 1] + 8 - back)
    left = lambda y: l - 8 - slope[0] * (y - back)
    right = lambda y: r + 8 + slope[1] * (y - back)
    under = cv2.GaussianBlur(plain[y1:y1 + 40], (0, 0), 26).mean(0)
    # its light goes over from the painted worktop on its left to the one on its right (on the left, pots stand on the upper rows)
    smooth = cv2.GaussianBlur(plain, (0, 0), 14)
    cr = np.array([smooth[y, round(right(y)) + 26] for y in range(wall + 8, y1)])
    cl = np.array([smooth[max(y, wall + 62), max(20, round(left(max(y, wall + 62))) - 26)] for y in range(wall + 8, y1)])
    cr, cl = (np.concatenate([np.repeat(c[:1], 8, 0), c]) for c in (cr, cl))
    x = np.arange(W)[None, :, None]
    ys = np.arange(wall, y1)[:, None, None]
    across = np.clip((x - left(ys)) / (right(ys) - left(ys)), 0, 1)
    light = cl[:, None] * (1 - across) + cr[:, None] * across
    down = ((ys - wall) / h) ** 1.6
    light = light * (1 - down) + under[None] * down
    grain = laid(plain[top + 60:top + 60 + round(h * 1.3), ::-1].copy(), W, h, (1, 1, 1), np.ones((W, 3), np.float32))
    fill = grain * light
    fill[:9] *= np.linspace(0.55, 1, 9)[:, None, None]  # (the shade in the corner)
    # (soft at the sides, softer on the right where nothing stands)
    soft = 14 + 60 * np.clip((ys - wall - 44) / 40, 0, 1)
    m = np.clip((x - left(ys) + soft + (12 if n == 6 else -4)) / soft, 0, 1) * np.clip((right(ys) + 70 - x) / 70, 0, 1) * np.clip((y1 - ys) / 36, 0, 1)
    out[wall:y1] = out[wall:y1] * (1 - m) + fill * m
    return out


def stone_tall(n, tall, wide, black):
    """The upright room with the same worktop as the wide one, its front edge and the cabinets."""
    a = np.array(tall).astype(np.float32)
    H, W = a.shape[:2]
    y = round(FOUND["tall"][n - 1][2] * H)
    front = round(LINES["tall"][3] * H)
    if n != 6:
        if n == 5:
            bit = np.array(wide.crop((1990, 628, 2400, 722))).astype(np.float32)
            soft = cv2.GaussianBlur(bit, (0, 0), 24)
            bit = np.clip(((bit / soft - 1) * 0.5 + 1) * soft.mean((0, 1)), 0, 255)
            slab = quilt(cv2.resize(bit, None, fx=1.3, fy=1.3, interpolation=cv2.INTER_CUBIC), W, H - y) * 1.15
        else:
            slab = stone(n, W, H - y, black.crop((0, round(0.63 * black.height), black.width, round(0.925 * black.height))))
        wood = a[y:round(0.93 * H)]
        light = np.zeros((H - y, W), np.float32)
        light[:len(wood)] = light_of(wood, 9)
        light[len(wood):] = light[len(wood) - 60:len(wood)].mean()
        light = cv2.GaussianBlur(light, (0, 0), sigmaX=46, sigmaY=30)  # (sun and shade only: the boards' own dark stripes are gone)
        new = lit(slab, light, np.median(light), 0.8)
        ease = np.clip(np.arange(H - y) / 5, 0, 1)[:, None, None]
        a[y:] = a[y:] * (1 - ease) + new * ease
    a[front:] = under_the_top(n, wide, a[front - 34:front - 4].copy(), W, H - front, 1.17)
    return a


def bare_tall(n, a):
    a = a.copy()
    H, W = a.shape[:2]
    far, y1 = FAR_TALL[n - 1] - 4, round(0.655 * H)
    h = y1 - far
    slab = a[round(0.68 * H):round(0.915 * H), ::-1].copy()
    front = cv2.GaussianBlur(a[y1:y1 + 60], (0, 0), 40).mean(0)
    fill = laid(slab, W, h, front.mean(0) * 0.8, front)
    fill[:16] *= np.linspace(0.45, 1, 16)[:, None, None]
    m = np.zeros((H, W), np.float32)
    cv2.fillPoly(m, [np.int32([(-4, far), (W + 4, far), (W + 4, y1), (-4, y1)])], 1.0)
    m = cv2.GaussianBlur(m, (0, 0), 2.0)[far:y1, :, None]
    m = m * np.clip((y1 - np.arange(far, y1)) / 90, 0, 1)[:, None, None]
    a[far:y1] = a[far:y1] * (1 - m) + fill * m
    return Image.fromarray(np.clip(a, 0, 255).astype("uint8"))


# where the left knob is on each wide hob (kitchen 2: between its first two), so a small hob of the same make has it in the middle
KNOB = [809, 838, 809, 809, 800, 768]
SOLO = (640, 300)
SOLO_LINES = (0.03, 0.56, 0.95)


def solo(n, a):
    """A small hob with one burner, of the same make: it stands beside the grill when a dish needs a pan too."""
    x0, x1, foot = HOB[n - 1]
    l, r = FAR[n - 1]
    H = a.shape[0]
    far, near = (round(FOUND["wide"][n - 1][i] * H) for i in (0, 1))
    y0, y1 = far - 6, foot + 14
    t = NOSE[n - 1]
    m = np.zeros((H * 2, a.shape[1] * 2), "uint8")
    up = far + (7 if n == 6 else 0)
    left = [(l + 22, up), (l + 9, up + 5), (x0 + 48, t - 36), (x0 + 22, t - 11), (x0 + 6, t + 4), (x0, t + 20), (x0, foot - 14), (x0 + 4, foot - 4), (x0 + 12, foot)]
    right = [(r - (38 if n == 6 else 22), up), (r - (20 if n == 6 else 9), up + 5), *[(x1 + x0 - x, y) for x, y in left[2:]]]
    cv2.fillPoly(m, [np.int32(np.array(left + right[::-1]) * 2)], 255)
    alpha = cv2.resize(m, (a.shape[1], H), interpolation=cv2.INTER_AREA).astype(np.float32)[:, :, None]
    whole = np.concatenate([a, alpha], 2)[y0:y1]
    cap, soft, pad = 180, 24, 8
    width = 2 * (KNOB[n - 1] - x0)
    out = np.zeros((y1 - y0, width + 2 * pad, 4), np.float32)
    cut = width - cap
    out[:, :cut + pad] = whole[:, x0 - pad:x0 + cut]
    out[:, cut + pad:] = whole[:, x1 - cap:x1 + pad]
    k = np.linspace(0, 1, soft)[None, :, None]
    out[:, cut + pad - soft:cut + pad] = whole[:, x0 + cut - soft:x0 + cut] * (1 - k) + whole[:, x1 - cap - soft:x1 - cap] * k
    feet = out.copy()
    for x in (pad + 60, pad + width - 60):
        cv2.rectangle(feet, (x - 20, foot - y0 - 6), (x + 20, foot - y0 + 11), (30, 24, 20, 255), -1, cv2.LINE_AA)
    k = out[:, :, 3:] / 255
    out = np.concatenate([out[:, :, :3] * k + feet[:, :, :3] * (1 - k), np.maximum(out[:, :, 3:], feet[:, :, 3:])], 2)
    im = Image.fromarray(np.clip(out, 0, 255).astype("uint8"), "RGBA").convert("RGBa")
    w, h = SOLO
    src = [0, far - y0, near - y0, foot + 11 - y0, y1 - y0]
    dst = [0, *(round(v * h) for v in SOLO_LINES), h]
    made = Image.new("RGBa", SOLO)
    for i in range(4):
        made.paste(im.resize((w, dst[i + 1] - dst[i]), Image.LANCZOS, box=(0, src[i], im.width, src[i + 1])), (0, dst[i]))
    return made.convert("RGBA")


def station(n):
    pics = {o: load(PAINTED, f"station-{n}-{o}.png").convert("RGB") for o in ("wide", "tall")}
    black = load(PAINTED, "station-6-tall.png").convert("RGB")
    upright = stone_tall(n, pics["tall"], pics["wide"], black)
    bare = {"tall": bare_tall(n, upright)}
    pics["wide"], bare["wide"], small = on_the_table(n, pics["wide"], pics["tall"], black)
    pics["tall"] = Image.fromarray(np.clip(upright, 0, 255).astype("uint8"))
    small.save(os.path.join(OUT, f"k{n}-solo.webp"), quality=88, method=5)
    for o in ("wide", "tall"):
        part = PAINTED_H / (PAINTED_H + TALLER) if o == "wide" else 1
        found = (*(v * part for v in FOUND[o][n - 1]), LINES[o][3])
        for im, name in ((pics[o], o), (bare[o], f"bare-{o}")):
            bands(im, found, LINES[o], SIZE[o]).save(os.path.join(OUT, f"k{n}-{name}.webp"), quality=80, method=5)


def clean(sheet):
    """A sheet with a clear background: one that came on white is cut out, a faint haze between the pieces is taken away."""
    a = np.array(sheet)
    if a[5, 5, 3] > 200:
        rgb = a[:, :, :3]
        white = (rgb.min(2) > 243) & (rgb.max(2).astype(int) - rgb.min(2) < 8)
        n, marks, stats, _ = cv2.connectedComponentsWithStats(white.astype("uint8"), connectivity=4)
        # the ground itself, and the holes it shows through (inside a handle); a shine on the bell stays
        ground = np.zeros(white.shape, bool)
        for i in range(1, n):
            mine = stats[i, cv2.CC_STAT_AREA]
            x, y = stats[i, 0] / a.shape[1] * 3, stats[i, 1] / a.shape[0] * 3
            handles = (1 < y < 2 and (x < 1 or x > 2)) or (y < 1 and x > 2)  # the pot's, the wok's, the grill's: nowhere else has a hole
            if mine > 100000 or (mine > 90 and handles and rgb[marks == i].min(1).mean() > 248):
                ground |= marks == i
        solid = cv2.erode((~ground).astype("uint8") * 255, np.ones((3, 3), "uint8"))
        a[:, :, 3] = cv2.GaussianBlur(solid, (0, 0), 1.0)
        # the white that shone into the edge
        edge = (a[:, :, 3] < 250)[:, :, None]
        dark = cv2.erode(rgb, np.ones((5, 5), "uint8"))
        a[:, :, :3] = np.where(edge, dark, rgb)
    alpha = a[:, :, 3].astype(float)
    a[:, :, 3] = np.clip((alpha - 70) / 150 * 255, 0, 255).astype("uint8")
    return Image.fromarray(a, "RGBA")


def pieces(sheet, rows=3, cols=3):
    """The pieces of a grid sheet, row by row: each shape goes to the cell its middle is in."""
    a = np.array(sheet)
    n, marks, stats, mid = cv2.connectedComponentsWithStats((a[:, :, 3] > 60).astype("uint8"))
    cells = {}
    for i in range(1, n):
        if stats[i, cv2.CC_STAT_AREA] > 400:
            cells.setdefault((int(mid[i][1] * rows / a.shape[0]), int(mid[i][0] * cols / a.shape[1])), []).append(i)
    out = []
    for r in range(rows):
        for c in range(cols):
            keep = cv2.dilate(np.isin(marks, cells[(r, c)]).astype("uint8"), np.ones((5, 5), "uint8"))
            b = a.copy()
            b[:, :, 3] = b[:, :, 3] * keep
            out.append(trim(Image.fromarray(b, "RGBA"), 0))
    return out


def lying(im, w, h, far=0.8):
    """The burner is painted from straight above: laid down on the hob, its far side narrower."""
    a = np.array(im.convert("RGBa").resize((w * 2, w * 2), Image.LANCZOS))
    s, k = w * 2, 2
    m = cv2.getPerspectiveTransform(
        np.float32([[0, 0], [s, 0], [s, s], [0, s]]),
        np.float32([[w * k * (1 - far) / 2, 0], [w * k * (1 + far) / 2, 0], [w * k, h * k], [0, h * k]]))
    out = cv2.warpPerspective(a, m, (w * k, h * k), flags=cv2.INTER_AREA)
    return Image.fromarray(out, "RGBa").convert("RGBA").resize((w, h), Image.LANCZOS)


def deeper(im, cut, top, w):
    """Its upper part (down to `cut`) `top` times as deep: the grate has two rows of food on it, the tray shows what lies in it."""
    y = round(im.height * cut)
    a = im.crop((0, 0, im.width, y)).resize((im.width, round(y * top)), Image.LANCZOS)
    b = im.crop((0, y, im.width, im.height))
    out = Image.new("RGBA", (im.width, a.height + b.height))
    out.paste(a, (0, 0))
    out.paste(b, (0, a.height))
    return out.resize((w, round(out.height * w / out.width)), Image.LANCZOS)


# every kitchen's piece in the same box (stoveLayout.ts ART has these shapes)
BOX = {"pot": (620, 392), "tray": (280, 191), "bell": (240, 220), "cloth": (620, 350), "grill": (720, 460)}


def cookware(n):
    burner, _, grill, pot, _, _, tray, bell, cloth = pieces(clean(load(PAINTED, f"cookware-{n}.png")))
    put = lambda im, name: im.save(os.path.join(OUT, f"k{n}-{name}.webp"), quality=86, method=5)
    put(lying(burner, 520, 250), "burner")
    put(deeper(grill, 0.56, 1.2, 720).resize(BOX["grill"], Image.LANCZOS), "grill")
    put(deeper(tray, 0.6, 1.0, 280).resize(BOX["tray"], Image.LANCZOS), "tray")
    # (the pan and the wok get their handles in make-cook-hand-art.py)
    for name, im in (("pot", pot), ("cloth", cloth)):
        put(im.resize(BOX[name], Image.LANCZOS), name)
    bell.thumbnail(BOX["bell"], Image.LANCZOS)
    put(bell, "bell")


def shared():
    put = lambda im, name, q=88: im.save(os.path.join(OUT, f"{name}.webp"), quality=q, method=5)
    basics = pieces(clean(load(PAINTED, "basics.png")))
    for name, im in zip(("oil", "salt", "soy", "water", "stock", "spice"), basics):
        im.thumbnail((210, 210), Image.LANCZOS)
        square = Image.new("RGBA", (220, 220))
        square.paste(im, ((220 - im.width) // 2, 214 - im.height))
        put(square, f"basic-{name}")
    put(basics[6].resize((560, 414), Image.LANCZOS), "plate", 90)
    put(basics[8].resize((640, 470), Image.LANCZOS), "oven")
    pools = pieces(load(PAINTED, "liquids-flames.png"))
    for name, im in zip(("water", "broth", "oil", "tomato", "curry", "cream"), pools):
        if name in ("water", "oil"):  # (since 2026-12-29 from make-liquid-art.py)
            continue
        put(im.resize((480, 200), Image.LANCZOS), f"soup-{name}")
    flame = Image.new("RGBA", (480 * 3, 210))
    for i, im in enumerate(pools[6:]):
        flame.paste(im.resize((480, 210), Image.LANCZOS), (480 * i, 0))
    put(flame, "flame")


if __name__ == "__main__":
    with ThreadPoolExecutor(3) as pool:
        jobs = [pool.submit(f, n) for n in range(1, 7) for f in (station, cookware)] + [pool.submit(shared)]
        for j in jobs:
            j.result()
    mine = [f for f in os.listdir(OUT) if f.split("-")[-1] in {"wide.webp", "tall.webp", "solo.webp", "burner.webp", "grill.webp", "pot.webp", "pan.webp", "wok.webp", "tray.webp", "bell.webp", "cloth.webp"}]
    print(len(mine), "kitchen pictures,", sum(os.path.getsize(os.path.join(OUT, f)) for f in mine) // 1024, "KB")
