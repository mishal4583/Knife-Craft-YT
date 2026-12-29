"""
THE BREAD, ONE SHAPE FROM THE MARKET TO THE PLATE (bug document 2026-12-29, issues 1-3; Codex's pictures in `Bug Fix Assets/`).
The game has two breads: the long country loaf (its slices are broad ovals) and the baguette (small slanted ovals). Each is the same bread everywhere:
  public/business/ingredients(-spoiled)/bread.webp   the loaf in the Market, the fridge and the lists (it was a round bun, with slices no bun gives)
  public/board/{bread,baguette}.webp                 the loaf on the cutting board (textures/boardPhotos.ts), in the board's own outline
  public/cook/slice-{bread,baguette,garlic}.webp     two slices, down: as cut, half, golden, burnt (OvenStep.tsx, and on the plate: stoveDraw.ts); slice-fresh is never toasted
  public/cook/tray-slice-*.webp                      waiting beside the stove, toasted (the cold board's as cut)
  public/cook/room-oven-{wide,tall}.webp             the open oven with its empty tray
Run: py -3 scripts/make-bread-art.py   (Pillow, numpy)
"""
import importlib
import os

import numpy as np
from PIL import Image, ImageEnhance, ImageFilter

from cook_art import OUT, ROOT, box_of, column, fit, lay, load, save, trim

food = importlib.import_module("make-cook-food-art")
SRC = os.path.join(ROOT, "Bug Fix Assets")
CELL = 150
SLICE = (360, 258)


def slices(stages, name):
    """Two looks across, four stages down, each look in the same place in every stage."""
    looks = []
    for one in stages:
        b = [box_of(im) for im in one]
        box = (min(x[0] for x in b), min(x[1] for x in b), max(x[2] for x in b), max(x[3] for x in b))
        looks.append([im.crop(box) for im in one])
    im = save(lay(looks, SLICE, ((0, 0),)), f"slice-{name}", 80)
    if name == "baguette":  # (on a cold board: never toasted)
        save(im.crop((0, 0, im.width, SLICE[1])), "slice-fresh", 80)
    return lay(looks, (CELL, CELL), food.LEAN)


def tray(small, row, seed, out):
    """The heap in its tray, of the slices as they are in this row of the small sheet."""
    small.crop((0, row * CELL, CELL * 6, (row + 1) * CELL)).save(os.path.join(OUT, "_row.webp"), lossless=True)
    food.BIG_PIECES["_row"] = (4, 0.72)
    # (the first heap that lies whole inside its tray: no slice cut by the tray's side)
    made = os.path.join(OUT, "tray-_row.webp")
    for s in range(seed, seed + 80):
        food.heap("_row", (CELL, CELL), s)
        a = np.array(load(made))[..., 3]
        if a[:110, :20].max() < 30 and a[:110, -20:].max() < 30:
            break
    os.replace(os.path.join(OUT, "tray-_row.webp"), os.path.join(OUT, f"tray-{out}.webp"))
    os.remove(os.path.join(OUT, "_row.webp"))


def main():
    sheet = load(SRC, "bread-stages.png")
    bread = slices([column(sheet, 4, 0), column(sheet, 4, 1)], "bread")
    baguette = slices([column(sheet, 4, 2), column(sheet, 4, 3)], "baguette")
    # garlic bread: its stages lie side by side, its two slices one above the other
    g = load(SRC, "garlic-bread-stages.png")
    garlic = slices([[g.crop((c * 512, r * 512, c * 512 + 512, r * 512 + 512)) for c in range(4)] for r in range(2)], "garlic")
    tray(bread, 2, 3, "slice-bread")
    tray(baguette, 2, 5, "slice-baguette")
    tray(garlic, 2, 7, "slice-garlic")
    tray(baguette, 0, 9, "slice-fresh")

    loaves = load(SRC, "loaves.png")
    half = loaves.height // 2
    board = os.path.join(ROOT, "public", "board")
    os.makedirs(board, exist_ok=True)
    for name, box in (("bread", (0, 0, loaves.width, half)), ("baguette", (0, half, loaves.width, loaves.height))):
        im = trim(loaves.crop(box), 0)
        fit(im, 900).save(os.path.join(board, name + ".webp"), quality=80, method=5)
        print("board", name, im.size)

    # the Market's loaf: turned a little, like the other foods there
    loaf = trim(fit(trim(loaves.crop((0, 0, loaves.width, half))), 640).rotate(24, Image.BICUBIC, expand=True))
    def icon(im, folder):
        im = fit(im, 150, 150)
        out = Image.new("RGBA", (160, 160))
        out.alpha_composite(im, ((160 - im.width) // 2, (160 - im.height) // 2))
        out.save(os.path.join(ROOT, "public", "business", folder, "bread.webp"), quality=90, method=5)
    icon(loaf, "ingredients")
    old = ImageEnhance.Brightness(ImageEnhance.Color(loaf).enhance(0.5)).enhance(0.74)
    a = np.array(old).astype(float)
    rng = np.random.default_rng(12)
    h, w = a.shape[:2]
    y, x = np.mgrid[0:h, 0:w]
    rough = np.array(Image.fromarray(rng.integers(0, 255, (h // 9, w // 9), "uint8")).resize((w, h), Image.BICUBIC)) / 255
    for u, v, r in ((0.27, 0.62, 0.12), (0.5, 0.42, 0.1), (0.68, 0.5, 0.075), (0.78, 0.26, 0.09), (0.42, 0.72, 0.07)):
        d = np.hypot(x - u * w, y - v * h) / (r * w) + (rough - 0.5) * 0.7
        k = np.clip((1 - d) * 2.6, 0, 0.86)[..., None]
        mould = np.array([104, 128, 104]) + (rough[..., None] - 0.5) * 90
        a[..., :3] = a[..., :3] * (1 - k) + mould * k
    icon(Image.fromarray(np.clip(a, 0, 255).astype("uint8")), "ingredients-spoiled")

    for name, w in (("wide", 1600), ("tall", 1080)):
        im = Image.open(os.path.join(SRC, f"oven-{name}.png")).convert("RGB")
        im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(os.path.join(OUT, f"room-oven-{name}.webp"), quality=80, method=5)
    for n in sorted(os.listdir(OUT)):
        if "slice-" in n or "room-oven" in n:
            print(n, os.path.getsize(os.path.join(OUT, n)) // 1024, "KB")


if __name__ == "__main__":
    main()
