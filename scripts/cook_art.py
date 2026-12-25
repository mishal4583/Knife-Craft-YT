"""Shared by the stove's picture scripts (make-cook-line-art.py, make-cook-food-art.py): loading, trimming, and cutting Codex's sheets (Cook Assets/)."""
import os

import cv2
import numpy as np
from PIL import Image, ImageChops, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FEST = os.path.join(ROOT, "Festival competition assets")
CODEX = os.path.join(ROOT, "Cook Assets")
OUT = os.path.join(ROOT, "public", "cook")
INK = (62, 40, 28)


def load(*parts):
    return Image.open(os.path.join(*parts)).convert("RGBA")


def box_of(im):
    return im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()


def trim(im, pad=2):
    x0, y0, x1, y1 = box_of(im)
    return im.crop((max(0, x0 - pad), max(0, y0 - pad), min(im.width, x1 + pad), min(im.height, y1 + pad)))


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


def toon(im):
    """The festival's look (developer 2026-12-24: "not matching to the festival and its ingredients"): the fine grain painted out, clear flat colours, brighter and more
    saturated. What is burnt has little colour and stays dark. For pieces already near their final size."""
    a = np.array(im)
    rgb = cv2.cvtColor(a[:, :, :3], cv2.COLOR_RGB2BGR)
    for _ in range(3):
        rgb = cv2.bilateralFilter(rgb, 7, 38, 5)
    h, s, v = [c.astype(float) for c in cv2.split(cv2.cvtColor(rgb, cv2.COLOR_BGR2HSV))]
    lit = np.clip((v - 70) / 90, 0, 1)  # (the ink outline and what is black keep their darkness)
    s = np.clip(s * (1 + 0.16 * lit), 0, 255)
    v = np.clip(v + lit * (18 + 16 * (v / 255)) , 0, 255)
    rgb = cv2.cvtColor(cv2.merge([c.astype("uint8") for c in (h, s, v)]), cv2.COLOR_HSV2RGB)
    return Image.fromarray(np.dstack([rgb, a[:, :, 3]]), "RGBA")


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
                p = toon(fit(p, cell[0] - 4, cell[1] - 4))
                x = (a * len(turns) + t) * cell[0]
                out.alpha_composite(p, (x + (cell[0] - p.width) // 2, r * cell[1] + (cell[1] - p.height) // 2))
    return out


def cells(sheet, cols, picks, cell, turns):
    """Columns `picks` of a 4-row Codex sheet, each in the `turns`."""
    return lay([column(sheet, cols, c) for c in picks], cell, turns)
