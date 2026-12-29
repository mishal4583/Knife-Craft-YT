"""
THE DISH BEFORE ITS GARNISH (developer 2026-12-29: "it goes to this without even garnishing") -> public/cook/dish/bare/<recipe id>.webp

The player tosses the plate, and it is the painted dish WITHOUT its garnish; the garnish button then adds the garnish and nothing else changes. So every painting
(public/cook/dish/) needs one patch: the food that lies under its garnish, painted from the food round it (exemplar inpainting, only pixels of the same painting).
The upper half of the file is that patch, as big as the painting and see-through everywhere else; the lower half is the garnish itself, cut out (stoveDraw.ts lets it fall).
WHERE holds, for each dish, the ovals (`at`) its garnish lies in, in thousandths of the picture; `chop`: small bits all over (chopped herbs, spring onion) are taken off as well.
In pixels of the picture: `plate`, where nothing but the plate is under the garnish; `slices`, whole round slices under it from the back to the front (what is hidden of one is
turned over from its other side); `part`, the garnish's own outline where colour cannot tell it from the food; `wide`, how far its shade reaches; `stamps`, one whole slice laid on top; `fine`, rounds of smoothing;
`thin`, a garnish with leaves as thin as a hair.
Run: py -3 scripts/make-dish-bare.py [id ...]   (needs Pillow, numpy, opencv)
"""
import json
import os
import sys
from concurrent.futures import ProcessPoolExecutor

import cv2
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "public", "cook", "dish")
OUT = os.path.join(SRC, "bare")
WHERE = os.path.join(ROOT, "scripts", "dish-garnish.json")
P = 7  # half a brush
cv2.setNumThreads(1)


def green(rgb):
    h, s, v = cv2.split(cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV))
    return ((h > 30) & (h < 92) & (s > 62) & (v > 20)).astype(np.uint8)


def paint(rgb, hole, ok):
    """Fills `hole` stroke by stroke from the outside in, each stroke copied from the place in `ok` that continues what lies round it best."""
    img = rgb.astype(np.float32)
    todo = hole.copy()
    n = 2 * P + 1
    # a brush stroke may only be taken from where every pixel is good
    good = cv2.erode(ok & (1 - hole), np.ones((n, n), np.uint8), borderValue=0)
    if good.sum() < 60:
        good = cv2.erode(ok & (1 - hole), np.ones((9, 9), np.uint8), borderValue=0)
    trust = 1.0 - hole.astype(np.float32)
    guard = 0
    while todo.any() and guard < 1500:
        guard += 1
        edge = todo & cv2.dilate(1 - todo, np.ones((3, 3), np.uint8))
        conf = cv2.blur(trust, (n, n))
        grey = cv2.cvtColor(np.clip(img, 0, 255).astype(np.uint8), cv2.COLOR_RGB2GRAY).astype(np.float32)
        gx, gy = cv2.Sobel(grey, cv2.CV_32F, 1, 0), cv2.Sobel(grey, cv2.CV_32F, 0, 1)
        away = cv2.dilate(todo, np.ones((3, 3), np.uint8)) > 0
        gx[away] = gy[away] = 0
        power = cv2.dilate(np.hypot(gx, gy), np.ones((5, 5), np.uint8))
        rank = np.where(edge > 0, conf * (0.15 + power / 400.0), -1)
        y, x = np.unravel_index(int(rank.argmax()), rank.shape)
        y0, y1, x0, x1 = y - P, y + P + 1, x - P, x + P + 1
        known = (1 - todo[y0:y1, x0:x1]).astype(np.float32)
        want = img[y0:y1, x0:x1]
        # look near by first: the same food lies there
        for R in (72, 130, 460):
            wy0, wy1 = max(0, y - R), min(img.shape[0], y + R)
            wx0, wx1 = max(0, x - R), min(img.shape[1], x + R)
            g = good[wy0 + P : wy1 - P, wx0 + P : wx1 - P]
            if g.any():
                break
        else:
            break
        area = img[wy0:wy1, wx0:wx1]
        cost = cv2.matchTemplate(area, want, cv2.TM_SQDIFF, mask=np.repeat(known[:, :, None], 3, 2))
        cost = np.where(g > 0, cost, np.inf)
        cy, cx = np.unravel_index(int(np.argmin(cost)), cost.shape)
        take = area[cy : cy + n, cx : cx + n]
        new = todo[y0:y1, x0:x1] > 0
        img[y0:y1, x0:x1][new] = take[new]
        trust[y0:y1, x0:x1][new] = conf[y, x] * 0.95
        todo[y0:y1, x0:x1] = 0
    out = np.clip(img, 0, 255).astype(np.uint8)
    if todo.any():
        out = cv2.inpaint(out, todo, 5, cv2.INPAINT_TELEA)
    return out


def agree(img, hole, ok, rounds):
    """The strokes agree with each other: every little square in the hole is matched again with the whole picture round it, and where they overlap they are mixed."""
    n = 2 * P + 1
    good = cv2.erode(ok & (1 - hole), np.ones((n, n), np.uint8), borderValue=0)
    img = img.astype(np.float32)
    ys, xs = np.nonzero(cv2.dilate(hole, np.ones((P, P), np.uint8)))
    spots = [(y, x) for y, x in zip(ys, xs) if y % 4 == 0 and x % 4 == 0 and P <= y < img.shape[0] - P and P <= x < img.shape[1] - P]
    g1 = cv2.getGaussianKernel(n, 3.2)
    bump = (g1 @ g1.T).astype(np.float32)[:, :, None]
    for k in range(rounds):
        R = 80
        total, weight = np.zeros_like(img), np.zeros(hole.shape + (1,), np.float32)
        for y, x in spots:
            wy0, wy1, wx0, wx1 = max(0, y - R), min(img.shape[0], y + R), max(0, x - R), min(img.shape[1], x + R)
            g = good[wy0 + P : wy1 - P, wx0 + P : wx1 - P]
            if not g.any():
                continue
            area = img[wy0:wy1, wx0:wx1]
            cost = np.where(g > 0, cv2.matchTemplate(area, img[y - P : y + P + 1, x - P : x + P + 1], cv2.TM_SQDIFF), np.inf)
            cy, cx = np.unravel_index(int(np.argmin(cost)), cost.shape)
            w = bump / (1 + cost[cy, cx] / (n * n * 900))
            total[y - P : y + P + 1, x - P : x + P + 1] += area[cy : cy + n, cx : cx + n] * w
            weight[y - P : y + P + 1, x - P : x + P + 1] += w
        new = (hole > 0) & (weight[:, :, 0] > 0)
        img[new] = (total / np.maximum(weight, 1e-6))[new]
    return np.clip(img, 0, 255).astype(np.uint8)


def stamp(rgb, a, s):
    """A whole slice laid on top, its own shade under it: copied from this painting, or from another one (`of`)."""
    H, W = a.shape
    src = rgb
    if s.get("of"):
        src = np.array(Image.open(os.path.join(SRC, f"camp-{s['of']}.webp")).convert("RGB"))
    (cx, cy, rx, ry), (tx, ty), k = s["from"], s["to"], s.get("size", 1)
    c, sn = np.cos(np.radians(s.get("turn", 0))), np.sin(np.radians(s.get("turn", 0)))
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    # (turned in the plate's own plane, which is seen at a slant)
    q = ry / rx
    u, v = (xx - tx) / k, (yy - ty) / k / q
    u, v = u * c + v * sn, (-u * sn + v * c) * q
    if s.get("half"):
        # (only one quarter of it is clean: that one in a mirror, both ways)
        u, v = np.abs(u), np.abs(v)
    piece = cv2.remap(src, (cx + u).astype(np.float32), (cy + v).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
    if s.get("half"):
        # (its herbs and oil in a mirror would look like a face: a plain slice of mozzarella, flat on top, with the little holes and grains the painted ones have)
        r = np.hypot((xx - tx) / (rx * k), (yy - ty) / (ry * k))[:, :, None]
        rnd = np.random.default_rng(int(tx * 1000 + ty))
        grain = cv2.GaussianBlur(rnd.normal(0, 1, (H, W)).astype(np.float32), (0, 0), 1.6)[:, :, None] * 9
        cheese = np.array([244, 234, 213], np.float32) + grain * np.array([0.7, 0.9, 1.5], np.float32)
        for _ in range(26):
            px, py, pr = tx + rnd.normal(0, rx * k * 0.42), ty + rnd.normal(0, ry * k * 0.42), rnd.uniform(0.9, 2.1)
            cheese = cheese - np.exp(-(((xx - px) / pr) ** 2 + ((yy - py) / (pr * 0.75)) ** 2))[:, :, None] * np.array([12, 26, 62], np.float32)
        side = np.clip((r - 0.9) / 0.1, 0, 1) * np.clip((yy - ty) / (ry * k) + 0.35, 0, 1)[:, :, None]
        piece = cheese * (1 - side * np.array([0.09, 0.13, 0.2], np.float32))
    far = np.hypot((xx - tx) / (rx * k), (yy - ty) / (ry * k))
    on = np.clip((1 - far) * rx * k / 1.4, 0, 1)[:, :, None]
    dark = np.clip(1.09 - np.hypot((xx - tx) / (rx * k), (yy - ty - 5) / (ry * k)), 0, 0.16)[:, :, None] / 0.16 * 0.42
    out = rgb.astype(np.float32) * (1 - dark * (1 - on))
    rgb[:] = np.clip(out * (1 - on) + piece * on, 0, 255).astype(np.uint8)
    return ((on[:, :, 0] > 0.02) | (dark[:, :, 0] > 0.02)).astype(np.uint8)


def on_plate(rgb, a, hole, part):
    """The bare plate: the white round about runs in from every side until it lies still (a stretched skin), so there is no seam."""
    v = rgb.astype(np.float32)
    white = ((rgb.min(2) > 150) & (rgb.max(2).astype(int) - rgb.min(2) < 34) & (a > 250) & (hole == 0)).astype(np.uint8)
    # (the garnish's own soft shade on the plate goes with it)
    H, W = a.shape
    yy, xx = np.mgrid[0:H, 0:W]
    inside = ((xx - 230) / 215) ** 2 + ((yy - 204) / 159) ** 2 < 0.6  # (never the blue line of the rim)
    shade = inside & (cv2.dilate(part.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (19, 19))) > 0) & (white > 0)
    part = part | shade
    hole[shade] = 1
    known = (cv2.erode(white, np.ones((3, 3), np.uint8)) > 0) & ~part
    w = known.astype(np.float32)
    first = cv2.GaussianBlur(v * w[:, :, None], (0, 0), 24) / np.maximum(cv2.GaussianBlur(w, (0, 0), 24), 1e-4)[:, :, None]
    v[part] = first[part]
    live = (known | part).astype(np.float32)
    n = np.maximum(cv2.blur(live, (3, 3)), 1e-4)[:, :, None]
    for _ in range(700):
        v[part] = (cv2.blur(v * live[:, :, None], (3, 3)) / n)[part]
    rgb[part] = np.clip(v, 0, 255)[part]
    hole[part] = 0


def by_slices(rgb, hole, slices, ok, corner=False):
    """What is hidden of a round slice, from the other side of the same slice (turned round, or in a mirror; `corner`: only its upper left is clean)."""
    H, W = hole.shape
    yy, xx = np.mgrid[0:H, 0:W]
    top = np.full((H, W), -1)
    for i, (cx, cy, rx, ry) in enumerate(slices):
        top[((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 <= 1] = i
    was, first = rgb.copy(), hole.copy()
    for i, (cx, cy, *_ ) in enumerate(slices):
        for sx, sy in ((-1, -1), (-1, 1), (1, -1), (0, 0))[3 if corner else 0 :]:
            y, x = np.nonzero((hole > 0) & (top == i))
            u = cx + sx * (x - cx) if sx else cx - np.abs(x - cx)
            w = cy + sy * (y - cy) if sy else cy - np.abs(y - cy)
            u, w = np.clip(np.round(u).astype(int), 0, W - 1), np.clip(np.round(w).astype(int), 0, H - 1)
            fine = (first[w, u] == 0) & (top[w, u] == i) & (ok[w, u] > 0)
            rgb[y[fine], x[fine]] = was[w[fine], u[fine]]
            hole[y[fine], x[fine]] = 0
    return top >= 0


def one(job):
    rid, spec = job
    im = np.array(Image.open(os.path.join(SRC, f"camp-{rid}.webp")).convert("RGBA"))
    rgb, a = im[:, :, :3].copy(), im[:, :, 3]
    H, W = a.shape
    # (some paintings have see-through pinholes: they are painted like the rest)
    a = cv2.morphologyEx(a, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    leaf = green(rgb)
    hole = np.zeros((H, W), np.uint8)
    herb = np.zeros((H, W), np.uint8)
    yy, xx = np.mgrid[0:H, 0:W]
    for cx, cy, rx, ry in spec.get("at", []):
        oval = (((xx - cx * W / 1000) / (rx * W / 1000)) ** 2 + ((yy - cy * H / 1000) / (ry * H / 1000)) ** 2 <= 1).astype(np.uint8)
        if spec.get("whole"):
            hole |= oval
            herb |= cv2.morphologyEx(leaf & oval, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
            continue
        if spec.get("dark"):
            # dill over pale slices: as green as they are, but darker
            h, st, v = cv2.split(cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV))
            oval &= ((v < 172) & (st > 95)).astype(np.uint8)
        part = cv2.morphologyEx(leaf & oval, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
        herb |= part
        # (the leaf's own shade goes with it)
        hole |= cv2.dilate(part, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11))) & cv2.dilate(oval, np.ones((7, 7), np.uint8))
    if spec.get("part"):
        poly = np.zeros((H, W), np.uint8)
        cv2.fillPoly(poly, [np.array(spec["part"], np.int32)], 1)
        hole |= poly
        herb |= poly & leaf
    if spec.get("wide"):
        hole = cv2.dilate(hole, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (spec["wide"],) * 2))
    # no speck of the garnish left inside its own outline
    hole = cv2.morphologyEx(hole, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11)))
    if spec.get("chop"):
        k, lab, stats, _ = cv2.connectedComponentsWithStats(leaf)
        small = np.isin(lab, [i for i in range(1, k) if 5 <= stats[i, cv2.CC_STAT_AREA] < spec["chop"]]).astype(np.uint8)
        hole |= cv2.dilate(small, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    hole &= (a > 250).astype(np.uint8)
    if not hole.any():
        return rid, 0
    ok = (a > 250).astype(np.uint8)
    if not spec.get("whole"):
        # never paint with a leaf where there is no other green in the dish
        ok &= 1 - cv2.dilate(cv2.morphologyEx(leaf, cv2.MORPH_OPEN, np.ones((2, 2), np.uint8)), np.ones((3, 3), np.uint8)) if spec.get("clean") else 1
    all_of_it, before = hole.copy(), rgb.astype(int).copy()
    on_slice = np.zeros((H, W), bool)
    if spec.get("slices"):
        on_slice = by_slices(rgb, hole, spec["slices"], ok, spec.get("corner", False))
    if spec.get("plate"):
        part = np.zeros((H, W), np.uint8)
        cv2.fillPoly(part, [np.array(spec["plate"], np.int32)], 1)
        on_plate(rgb, a, hole, (part > 0) & (hole > 0) & ~on_slice)
    all_of_it |= (np.abs(rgb.astype(int) - before).max(2) > 2).astype(np.uint8)
    # big holes stroke by stroke, the little bits by running the colours round them in
    big = np.zeros_like(hole)
    k, lab, stats, _ = cv2.connectedComponentsWithStats(hole)
    for i in range(1, k):
        if stats[i, cv2.CC_STAT_AREA] >= 260:
            big[lab == i] = 1
    out = cv2.inpaint(rgb, cv2.dilate(hole & (1 - big), np.ones((3, 3), np.uint8)) & (1 - big), 3, cv2.INPAINT_TELEA)
    if big.any():
        pad = lambda m: cv2.copyMakeBorder(m, P + 1, P + 1, P + 1, P + 1, cv2.BORDER_REPLICATE)
        out = paint(pad(out), pad(big), pad(ok))
        if spec.get("fine"):
            out = agree(out, pad(big), pad(ok), spec["fine"])
        out = out[P + 1 : -P - 1, P + 1 : -P - 1]
    hole = all_of_it
    for s in spec.get("stamps", []):
        hole |= stamp(out, a, s) & (a > 250).astype(np.uint8)
    soft = cv2.GaussianBlur(cv2.dilate(hole, np.ones((3, 3), np.uint8)).astype(np.float32), (0, 0), 1.3)
    alpha = np.where(a > 250, np.clip(soft * 1.5, 0, 1) * 255, 0).astype(np.uint8)
    os.makedirs(OUT, exist_ok=True)
    f = os.path.join(OUT, f"camp-{rid}.webp")
    if spec.get("thin"):
        # thyme and dill: leaves a pixel or two wide, half of them the colour of the food behind them
        h, st, v = cv2.split(cv2.cvtColor(im[:, :, :3].copy(), cv2.COLOR_RGB2HSV))
        faint = ((h > 24) & (h < 95) & (st > 48) & (v < 190)).astype(np.uint8) & all_of_it
        differs = (np.abs(im[:, :, :3].astype(int) - out).max(2) > 26).astype(np.uint8)
        herb |= cv2.morphologyEx(faint & differs, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    # under it the garnish itself, cut out along its own edge: it falls onto the plate in one piece
    k, lab, stats, _ = cv2.connectedComponentsWithStats(herb & (a > 250).astype(np.uint8))
    herb = np.isin(lab, [i for i in range(1, k) if stats[i, cv2.CC_STAT_AREA] >= 30]).astype(np.float32)
    cut = np.clip(cv2.GaussianBlur(herb, (0, 0), 0.8) * 1.7 - 0.35, 0, 1) * 255
    whole = np.vstack([np.dstack([out, alpha]), np.dstack([im[:, :, :3], cut.astype(np.uint8)])])
    whole[whole[:, :, 3] == 0] = 0
    Image.fromarray(whole).save(f, quality=88, method=6, exact=False)
    return rid, os.path.getsize(f)


if __name__ == "__main__":
    where = json.load(open(WHERE, encoding="utf8"))
    want = sys.argv[1:] or list(where)
    with ProcessPoolExecutor(4) as pool:
        done = list(pool.map(one, [(i, where[i]) for i in want], chunksize=4))
    print(len(done), "dishes,", sum(n for _, n in done) // 1024, "KB; without a patch:", [i for i, n in done if not n])
