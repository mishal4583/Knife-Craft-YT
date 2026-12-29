"""Shared by the stove's picture scripts (make-cook-kitchens.py, make-cook-food-art.py, make-cook-dishes.py): loading, trimming, and cutting Codex's sheets (Cook Assets/)."""
import os

import numpy as np
from PIL import Image, ImageChops, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FEST = os.path.join(ROOT, "Festival competition assets")
CODEX = os.path.join(ROOT, "Cook Assets")
PAINTED = os.path.join(CODEX, "painted")
OUT = os.path.join(ROOT, "public", "cook")
INK = (62, 40, 28)


def load(*parts):
    return Image.open(os.path.join(*parts)).convert("RGBA")


def box_of(im):
    return im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()


def trim(im, pad=2):
    x0, y0, x1, y1 = box_of(im)
    return im.crop((max(0, x0 - pad), max(0, y0 - pad), min(im.width, x1 + pad), min(im.height, y1 + pad)))


def whole_plate(cell):
    """A dish of the 2026-12-29 sheets (Bug Fix Assets/dishes-*.png): the cutting out ate specks of the white rim. Everything inside the plate's edge is solid again, and the pale haze
    outside it goes. `cell`: an RGBA array."""
    import cv2

    a = cell[..., 3]
    n, marks, stats, _ = cv2.connectedComponentsWithStats((a > 200).astype("uint8"), connectivity=8)
    big = np.isin(marks, [i for i in range(1, n) if stats[i, cv2.CC_STAT_AREA] > 60])
    pts = np.argwhere(big)[:, ::-1].astype(np.float32)
    hull = cv2.convexHull(pts)[:, 0]
    line = np.concatenate([np.linspace(hull[k], hull[(k + 1) % len(hull)], 12, endpoint=False) for k in range(len(hull))]).astype(np.float32)
    (cx, cy), (w, h), ang = cv2.fitEllipseDirect(line)
    t = np.radians(ang)
    y, x = np.mgrid[0 : cell.shape[0], 0 : cell.shape[1]]
    r = np.hypot(((x - cx) * np.cos(t) + (y - cy) * np.sin(t)) / (w / 2), (-(x - cx) * np.sin(t) + (y - cy) * np.cos(t)) / (h / 2))
    edge = np.clip((1.0 - r) * min(w, h) / 2 / 1.5 + 0.3, 0, 1) * 255
    rgb = cell[..., :3].astype(int)
    food = big & (rgb.max(2) - rgb.min(2) > 60) & (r >= 1)
    out = cell.copy()
    # (what was eaten is the rim's white)
    out[..., :3] = np.where(((a < 128) & (r < 1.02))[..., None], np.clip(rgb, 236, 255), rgb).astype("uint8")
    out[..., 3] = np.where(food, a, edge).astype("uint8")
    return out


def on_grid(im, cols, rows, count, cell=512):
    """A sheet whose plates do not keep to their cells (Bug Fix 2 Assets/plates-*.png, 2026-12-29): every plate is found by its own shape and laid in the middle of its cell."""
    import cv2

    a = np.asarray(im)
    solid = cv2.morphologyEx((a[..., 3] > 170).astype("uint8"), cv2.MORPH_CLOSE, np.ones((9, 9), "uint8"))
    # (some rims touch: the hearts of the plates are apart)
    heart = (cv2.distanceTransform(solid, cv2.DIST_L2, 5) > 70).astype("uint8")
    n, marks, stats, mid = cv2.connectedComponentsWithStats(heart, connectivity=4)
    big = sorted((i for i in range(1, n) if stats[i, cv2.CC_STAT_AREA] > 4000), key=lambda i: mid[i][1])
    assert len(big) == count, (len(big), count)
    across = 1 + max(sum(abs(mid[i][1] - mid[j][1]) < 120 for j in big if j != i) for i in big)
    order = [i for r in range(0, count, across) for i in sorted(big[r : r + across], key=lambda i: mid[i][0])]
    near = np.stack([cv2.distanceTransform((marks != i).astype("uint8"), cv2.DIST_L2, 5) for i in order])
    mine = near.argmin(0)
    out = Image.new("RGBA", (cols * cell, rows * cell))
    for k, i in enumerate(order):
        own = (mine == k) & (near[k] < 110)
        one = a.copy()
        one[~own] = 0
        y, x = np.nonzero(own & (a[..., 3] > 170))
        p = Image.fromarray(one).crop((max(0, x.min() - 4), max(0, y.min() - 4), min(im.width, x.max() + 5), min(im.height, y.max() + 5)))
        if max(p.size) > cell - 6:
            p = fit(p, cell - 6, cell - 6)
        out.paste(p, (k % cols * cell + (cell - p.width) // 2, k // cols * cell + (cell - p.height) // 2))
    return out


def fit(im, w, h=None):
    k = w / im.width if h is None else min(w / im.width, h / im.height)
    return im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)


def save(im, name, q=88):
    im.save(os.path.join(OUT, name + ".webp"), quality=q, method=4)
    print(name, im.size)
    return im


def bands(on, n):
    """The `n` runs of a sheet that hold something, split at the empty gaps (the painted pieces do not keep exactly to the grid)."""
    runs, start = [], None
    for i, v in enumerate(list(on) + [False]):
        if v and start is None:
            start = i
        elif not v and start is not None:
            if i - start > 12:
                runs.append((start, i))
            start = None
    assert len(runs) == n, (len(runs), n)
    return runs


def grid(sheet, cols, rows=4):
    """Where the pieces are: a list of rows, each a list of boxes. The columns are found row by row: a leaning piece may reach over its neighbour's column in another row."""
    solid = np.array(sheet.getchannel("A")) > 40
    out = []
    for y0, y1 in bands(solid.any(1), rows):
        try:
            out.append([(x0, y0, x1, y1) for x0, x1 in bands(solid[y0:y1].any(0), cols)])
        except AssertionError:  # two pieces lean over each other: tell them apart by shape
            found = shapes(solid[y0:y1:4, ::4])
            assert len(found) == cols, (len(found), cols)
            out.append([(x0 * 4, y0, x1 * 4 + 4, y1) for x0, x1 in found])
    return out


def shapes(on):
    """The left and right end of every separate shape in a small mask, from left to right."""
    left, out = on.copy(), []
    while left.any():
        y, x = map(int, np.argwhere(left)[0])
        todo, n, x0, x1 = [(y, x)], 0, x, x
        left[y, x] = False
        while todo:
            y, x = todo.pop()
            n, x0, x1 = n + 1, min(x0, x), max(x1, x)
            for v, u in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
                if 0 <= v < on.shape[0] and 0 <= u < on.shape[1] and left[v, u]:
                    left[v, u] = False
                    todo.append((v, u))
        if n > 60:
            out.append((x0, x1))
    return sorted(out)


def alone(im):
    """A piece cut out of its sheet without the tip of a neighbour that reached into its box: only the shape at the middle's side stays."""
    solid = np.array(im.getchannel("A")) > 8
    if not (solid[:, 0].any() or solid[:, -1].any()):
        gaps = np.flatnonzero(~solid.any(0))
        if not len(gaps[(gaps > 8) & (gaps < im.width - 9)]):
            return im
    small = solid[::2, ::2]
    left, best = small.copy(), None
    while left.any():
        todo = [tuple(map(int, np.argwhere(left)[0]))]
        left[todo[0]] = False
        mine = []
        while todo:
            y, x = todo.pop()
            mine.append((y, x))
            for v, u in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
                if 0 <= v < small.shape[0] and 0 <= u < small.shape[1] and left[v, u]:
                    left[v, u] = False
                    todo.append((v, u))
        if best is None or len(mine) > len(best):
            best = mine
    m = np.zeros(small.shape, "uint8")
    m[tuple(np.array(best).T)] = 255
    m = Image.fromarray(m).resize((small.shape[1] * 2, small.shape[0] * 2)).crop((0, 0, im.width, im.height)).filter(ImageFilter.MaxFilter(3))
    out = im.copy()
    out.putalpha(ImageChops.multiply(im.getchannel("A"), m))
    return out


def column(sheet, cols, c):
    """The four stages of one column, each in the same square, so a piece never moves between its stages."""
    at = grid(sheet, cols)
    ims = [alone(sheet.crop((at[r][c][0] - 4, at[r][c][1] - 4, at[r][c][2] + 4, at[r][c][3] + 4))) for r in range(4)]
    boxes = [box_of(x) for x in ims]
    side = max(max(b[2] - b[0], b[3] - b[1]) for b in boxes)
    out = []
    for im, b in zip(ims, boxes):
        mx, my = (b[0] + b[2]) / 2, (b[1] + b[3]) / 2
        out.append(im.crop((round(mx - side / 2) - 3, round(my - side / 2) - 3, round(mx + side / 2) + 3, round(my + side / 2) + 3)))
    return out


def lay(looks, cell, turns):
    """`looks`: a list of looks, each a list of stages. One picture: a row a stage, a column a look in each of the `turns` (angle, mirrored)."""
    n = len(looks[0])
    out = Image.new("RGBA", (cell[0] * len(looks) * len(turns), cell[1] * n))
    for a, look in enumerate(looks):
        for r, one in enumerate(look):
            for t, (angle, flip) in enumerate(turns):
                p = one.transpose(Image.FLIP_LEFT_RIGHT) if flip else one
                if angle:
                    p = trim(p.rotate(angle, Image.BICUBIC, expand=True))
                p = fit(p, cell[0] - 4, cell[1] - 4)
                x = (a * len(turns) + t) * cell[0]
                out.alpha_composite(p, (x + (cell[0] - p.width) // 2, r * cell[1] + (cell[1] - p.height) // 2))
    return out
