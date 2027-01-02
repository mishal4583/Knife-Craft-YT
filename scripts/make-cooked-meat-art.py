"""
GRILLED MEAT THAT LOOKS GRILLED (bug document 2026-12-29, issue 7: "make the grilled chicken more realistic"; Codex's pictures in `Bug Fix Assets/`).
The board used to brown the raw picture with a wash and seven straight bars. Now it shows a painting, bent into the very outline the board cuts along (scripts/meat-outlines.json,
from the game's own shape code), so no cut, grade or piece changes:
  public/board/cooked-{chicken,steak,salmon}.webp   on the cutting board after the stove (textures/cookedMeat.ts)
  public/cook/chicken.webp, tray-chicken.webp       the same breast on the grill and in its tray: raw, half, golden, burnt
Run: npx tsx scripts/meat-outlines.mts && py -3 scripts/make-cooked-meat-art.py
"""
import importlib
import json
import os

import numpy as np
from PIL import Image

from cook_art import OUT, ROOT, load, save, trim

SRC = os.path.join(ROOT, "Bug Fix Assets")
RAILS = json.load(open(os.path.join(ROOT, "scripts", "meat-outlines.json")))
W = 900
SPARE = 1.06  # the picture reaches a little past the outline: the board's clip always finds meat there


def sample(a, x, y):
    """Bilinear, colours only."""
    h, w = a.shape[:2]
    x, y = np.clip(x, 0, w - 1.001), np.clip(y, 0, h - 1.001)
    x0, y0 = x.astype(int), y.astype(int)
    fx, fy = (x - x0)[..., None], (y - y0)[..., None]
    return (a[y0, x0] * (1 - fx) + a[y0, x0 + 1] * fx) * (1 - fy) + (a[y0 + 1, x0] * (1 - fx) + a[y0 + 1, x0 + 1] * fx) * fy


def smooth(v, n):
    pad = np.pad(v, n, mode="edge")
    return np.convolve(pad, np.ones(2 * n + 1) / (2 * n + 1), "valid")


def board(name, im, outline=None):
    im = trim(im, 0)
    a = np.array(im).astype(float)
    solid = a[..., 3] > 200
    w = im.width
    cols = [np.where(solid[:, x])[0] for x in range(w)]
    first, last = next(x for x in range(w) if len(cols[x]) > 8), next(x for x in range(w - 1, 0, -1) if len(cols[x]) > 8)
    top = smooth(np.array([cols[min(max(x, first), last)].min() for x in range(w)], float), 5)
    low = smooth(np.array([cols[min(max(x, first), last)].max() for x in range(w)], float), 5)
    # (`outline`: the meat whose shape it lies in, when it is not its own: a Wellington is cut along the steak in it)
    tall = RAILS[outline or name]["tall"]
    rails = np.array(RAILS[outline or name]["rails"])
    H = round(W * tall * SPARE)
    s = (np.arange(W) + 0.5) / W
    lo = np.interp(s, np.linspace(0, 1, len(rails)), rails[:, 0])
    hi = np.interp(s, np.linspace(0, 1, len(rails)), rails[:, 1])
    # the painting's own columns, a little inside its two ends (the last pixels of a round end are only rim)
    sx = first + (last - first) * (0.022 + s * 0.963)
    t, b = np.interp(sx, np.arange(w), top) + 3, np.interp(sx, np.arange(w), low) - 3
    y = ((np.arange(H) + 0.5) / H * 2 - 1) * SPARE
    v = (y[:, None] - lo[None]) / np.maximum(hi - lo, 0.02)[None]
    out = sample(a[..., :3], np.broadcast_to(sx, (H, W)), t[None] + np.clip(v, 0.0, 1.0) * (b - t)[None])
    shape = np.clip((0.5 - np.abs(v - 0.5)) * (hi - lo)[None] * W * tall / 2 + 9, 0, 1)
    done = Image.fromarray(np.dstack([out, shape * 255]).clip(0, 255).astype("uint8"))
    path = os.path.join(ROOT, "public", "board", f"cooked-{name}.webp")
    done.save(path, quality=82, method=5)
    print("board", name, done.size, os.path.getsize(path) // 1024, "KB")


def main():
    stages = load(SRC, "chicken-stages.png")
    hw, hh = stages.width // 2, stages.height // 2
    four = [stages.crop((c * hw, r * hh, c * hw + hw, r * hh + hh)) for r in range(2) for c in range(2)]
    # (the four lie at the same place in their cells: one frame for all, so nothing jumps while it browns)
    box = (18, 156, 1008, 640)
    four = [im.crop(box) for im in four]
    meat = load(SRC, "cooked-meat.png")
    board("chicken", four[2])
    board("steak", meat.crop((0, 0, meat.width, 800)))
    board("salmon", meat.crop((0, 830, meat.width, 1450)))
    # on the grill: seen at the stove's angle, so a little flatter
    sheet = Image.new("RGBA", (248, 172 * 4))
    for r, im in enumerate(four):
        im = im.rotate(8, Image.BICUBIC, expand=True)
        im = trim(im).resize((246, 122), Image.LANCZOS)
        sheet.alpha_composite(im, (1, r * 172 + 25))
    save(sheet, "chicken", 90)
    food = importlib.import_module("make-cook-food-art")
    food.BIG_PIECES["chicken"] = (2, 0.66)
    food.heap("chicken", (248, 172), 1)


if __name__ == "__main__":
    main()
