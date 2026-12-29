"""
THE FINISHED DISH ON THE STOVE'S PLATE (developer 2026-12-26: "the made dish also should match the served food assets") -> public/cook/dish/<recipe id>.webp

The same painting the guest is served (Dish Sheets Assets/DS-*.png, scripts/dish-sheets.json), made ready to stand on the counter: the plate's rim is found, a plate painted at a tilt is
turned level, every plate gets the same size and shape in the picture (PLATE: the empty plate of the stove lies exactly under it) and the pale shadow painted under it is left out.
public/dishes/ (the cards and the tables) is not touched.
Run: py -3 scripts/make-cook-dishes.py [sheet ...]   (needs Pillow, numpy, opencv)
"""
import json
import os
import sys
from concurrent.futures import ProcessPoolExecutor

import cv2
import numpy as np
from PIL import Image

from cook_art import OUT, ROOT, on_grid, whole_plate

CELL = 512
SIZE = (460, 400)
PLATE = (230, 226, 214, 158)  # the rim in the picture: middle, half width, half height (also DISH in stoveLayout.ts)


def ellipse(pts):
    """The ellipse most of the points lie on."""
    keep = pts
    for _ in range(10):
        (cx, cy), (d1, d2), ang = cv2.fitEllipseDirect(keep.astype(np.float32))
        t = np.radians(ang)
        d = pts - (cx, cy)
        off = np.abs(np.hypot(d @ (np.cos(t), np.sin(t)) / (d1 / 2), d @ (-np.sin(t), np.cos(t)) / (d2 / 2)) - 1)
        good = pts[off < max(0.012, np.percentile(off, 65))]
        if len(good) < 30:
            break
        keep = good
    if d1 < d2:
        d1, d2, ang = d2, d1, ang - 90
    return cx, cy, d1 / 2, d2 / 2, (ang + 90) % 180 - 90, float(np.median(off))


def hull(mask):
    contour = np.concatenate([c for c in cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0] if len(c) > 12])
    pts = cv2.convexHull(contour)[:, 0].astype(np.float32)
    step = lambda a, b: np.linspace(a, b, max(2, int(np.hypot(*(b - a)) / 3)), endpoint=False)
    return np.concatenate([step(pts[k], pts[(k + 1) % len(pts)]) for k in range(len(pts))])


def rim(cell):
    """The outer edge of the plate, whatever food hangs over it. A pale shadow is painted under some plates, so the SHAPE is taken from the thin blue line in the rim, and how far
    the white goes beyond that line from the plate's upper half, where no shadow is."""
    rgb, a = cell[:, :, :3].astype(int), cell[:, :, 3]
    solid = a > 215
    white = (solid & (rgb.min(2) > 168) & (rgb.max(2) - rgb.min(2) < 62)).astype("uint8")
    white = cv2.morphologyEx(white, cv2.MORPH_OPEN, np.ones((3, 3), "uint8"))
    outer = ellipse(hull(white))
    y, x = np.mgrid[0:CELL, 0:CELL]

    def far(e):
        t = np.radians(e[4])
        return np.hypot(((x - e[0]) * np.cos(t) + (y - e[1]) * np.sin(t)) / e[2], (-(x - e[0]) * np.sin(t) + (y - e[1]) * np.cos(t)) / e[3])

    r = far(outer)
    blue = (solid & (rgb[:, :, 2] > rgb[:, :, 0] + 14) & (rgb[:, :, 2] >= rgb[:, :, 1]) & (rgb.min(2) > 110) & (r > 0.78) & (r < 1.02)).astype("uint8")
    if blue.sum() < 300:
        return outer
    line = ellipse(hull(cv2.morphologyEx(blue, cv2.MORPH_CLOSE, np.ones((3, 3), "uint8"))))
    r = far(line)
    k = []
    for deg in range(195, 346, 5):  # over the top, from left to right
        d = (np.cos(np.radians(deg)), np.sin(np.radians(deg)))
        steps = np.arange(line[2] * 0.6, line[2] * 1.4, 0.5)
        px, py = np.clip((line[0] + steps * d[0]).astype(int), 0, CELL - 1), np.clip((line[1] + steps * d[1]).astype(int), 0, CELL - 1)
        on = np.flatnonzero(white[py, px])
        if len(on):
            k.append(r[py[on[-1]], px[on[-1]]])
    k = float(np.median(k)) if k else 1.03
    if not 0.99 < k < 1.14 or line[5] > 0.02:
        return outer
    return line[0], line[1], line[2] * k, line[3] * k, line[4], line[5]


def ready(cell):
    cx, cy, rx, ry, ang, off = rim(cell)
    level = 0 if rx / ry < 1.06 else ang
    t = np.radians(level)
    y, x = np.mgrid[0:CELL, 0:CELL]
    u = (x - cx) * np.cos(t) + (y - cy) * np.sin(t)
    v = -(x - cx) * np.sin(t) + (y - cy) * np.cos(t)
    r = np.hypot(u / rx, v / ry)
    rgb = cell[:, :, :3].astype(int)
    colour = rgb.max(2) - rgb.min(2)
    # outside the rim only food may stay: it has colour and hangs together with the dish
    food = (cell[:, :, 3] > 150) & (colour > 46) & (r < 1.3)
    food = cv2.morphologyEx(food.astype("uint8"), cv2.MORPH_OPEN, np.ones((5, 5), "uint8"))
    n, marks = cv2.connectedComponents(((r < 1.0) | (food > 0)).astype("uint8"))
    whole = marks == marks[int(cy), int(cx)]
    soft = np.clip((1.006 - r) * min(rx, ry) / 1.6 + 0.5, 0, 1)
    over = cv2.GaussianBlur((whole & (food > 0) & (r >= 0.99)).astype(np.float32), (0, 0), 0.8)
    a = cell.astype(np.float32)
    a[:, :, 3] *= np.maximum(soft, over)
    a[:, :, :3] *= a[:, :, 3:] / 255
    sx, sy = PLATE[2] / rx, PLATE[3] / ry
    m = np.float32([
        [np.cos(t) * sx, np.sin(t) * sx, PLATE[0] - (cx * np.cos(t) + cy * np.sin(t)) * sx],
        [-np.sin(t) * sy, np.cos(t) * sy, PLATE[1] - (-cx * np.sin(t) + cy * np.cos(t)) * sy]])
    out = cv2.warpAffine(a, m, SIZE, flags=cv2.INTER_CUBIC)
    out = np.clip(out, 0, 255)
    out[:, :, :3] = np.where(out[:, :, 3:] > 0, np.minimum(255, out[:, :, :3] * 255 / np.maximum(1, out[:, :, 3:])), 0)
    return Image.fromarray(out.astype("uint8"), "RGBA"), (level, ry / rx, off)


def sheet(sh):
    im = Image.open(os.path.join(ROOT, sh.get("folder", "Dish Sheets Assets"), sh["sheet"] + ".png")).convert("RGBA")
    im = np.array(on_grid(im, sh["cols"], sh["rows"], len(sh["dishes"])) if sh["sheet"].startswith("plates-") else im)
    rows = []
    for i, dish in enumerate(sh["dishes"]):
        if dish["id"] in sh["newer"]:
            continue
        r, c = divmod(i, sh["cols"])
        cell = im[r * CELL : (r + 1) * CELL, c * CELL : (c + 1) * CELL].copy()
        pic, facts = ready(whole_plate(cell) if "folder" in sh else cell)
        pic.save(os.path.join(OUT, "dish", dish["id"] + ".webp"), quality=77, method=4)
        rows.append((dish["id"], *facts))
    return rows


if __name__ == "__main__":
    os.makedirs(os.path.join(OUT, "dish"), exist_ok=True)
    sheets = json.load(open(os.path.join(ROOT, "scripts", "dish-sheets.json"), encoding="utf8"))
    for k, sh in enumerate(sheets):  # (a dish painted again: the later sheet's picture is the one)
        sh["newer"] = {d["id"] for later in sheets[k + 1 :] for d in later["dishes"]}
    if sys.argv[1:]:  # only these sheets
        sheets = [sh for sh in sheets if sh["sheet"] in sys.argv[1:]]
    with ProcessPoolExecutor(5) as pool:
        rows = [r for part in pool.map(sheet, sheets) for r in part]
    folder = os.path.join(OUT, "dish")
    print(len(rows), "dishes,", sum(os.path.getsize(os.path.join(folder, f)) for f in os.listdir(folder)) // 1024, "KB; turned level:", sum(abs(r[1]) > 4 for r in rows))
    print("look at:", [r for r in rows if r[3] > 0.02 or not 0.62 < r[2] <= 1.01][:12])
