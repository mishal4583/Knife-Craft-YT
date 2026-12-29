"""
WHAT IS WET ON THE STOVE (bug document 2026-12-29, issue 4: "the oil is not proper inside the pot"): Bug Fix Assets/liquids.png -> public/cook/

  film-oil, film-oil-hot, film-butter     the thin layer on the bottom of a pan or wok: cold oil, hot oil that shimmers, butter that foams
  soup-oil, soup-oil-hot                  a pot of frying oil: still, and frying
  soup-water                              a pot of water (its boiling bubbles are drawn by the game)

Codex painted the light on black. Here black becomes clear glass: only the light is left, so the pan is seen through it. The edge fades out: oil has no hard edge.
Run: py -3 scripts/make-liquid-art.py
"""
import os

import numpy as np
from PIL import Image

from cook_art import OUT, ROOT

SIZE = (440, 300)
#        name: cell (column, row), how much of its rim is kept (1: up to its painted edge), size
CELLS = {
    "film-oil": (0, 0, 0.97),
    "film-oil-hot": (1, 0, 0.97),
    "film-butter": (2, 0, 1.0),
    "soup-oil": (0, 1, 1.0),
    "soup-oil-hot": (1, 1, 1.0),
    "soup-water": (2, 1, 1.0),
}

if __name__ == "__main__":
    sheet = np.asarray(Image.open(os.path.join(ROOT, "Bug Fix Assets", "liquids.png")).convert("RGB")).astype(np.float32)
    for name, (c, r, keep) in CELLS.items():
        cell = sheet[r * 512 : (r + 1) * 512, c * 512 : (c + 1) * 512]
        light = cell.max(2)
        ys, xs = np.nonzero(light > 42)
        x0, x1, y0, y1 = np.percentile(xs, 0.1), np.percentile(xs, 99.9), np.percentile(ys, 0.1), np.percentile(ys, 99.9)
        cx, cy, rad = (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0 + y1 - y0) / 4 * keep
        y, x = np.mgrid[0:512, 0:512]
        far = np.hypot(x - cx, y - cy) / rad
        # black -> clear; what is left is pure light
        a = np.clip((light - 10) / 245, 0, 1)
        rgb = cell / np.maximum(1, light)[..., None] * 255
        soft = np.clip((1.0 - far) / (0.42 if name.startswith("film") else 0.02), 0, 1)
        a = a * soft * soft * (3 - 2 * soft)
        out = Image.fromarray(np.dstack([rgb, a * 255]).clip(0, 255).astype("uint8"), "RGBA")
        box = (cx - rad, cy - rad, cx + rad, cy + rad)
        out = out.resize(SIZE, Image.LANCZOS, box=box)
        path = os.path.join(OUT, name + ".webp")
        out.save(path, quality=86, method=5)
        print(name, out.size, os.path.getsize(path) // 1024, "KB")
