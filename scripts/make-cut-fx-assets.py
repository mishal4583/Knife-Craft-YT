"""
The cutting screen's effect sprites (developer 2026-12-15, "add more effects ... to make cutting less boring").

Reads the 57 transparent PNGs the artist made in `FX Assets/cut-fx/` (local only) and writes WebP files into `public/cut-fx/`, named the same.
A few frames ran right up to the edge of their square, so every frame gets a soft 10 px fade along its four edges: a glow can no longer end in a hard straight line.
The game's list of effects and frame counts is `src/game/scenes/cutSprites.ts` (`CUT_SPRITES`); `cut-fx-qa` checks that the two agree.
Run: python scripts/make-cut-fx-assets.py
"""
import os
import sys

from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SRC = os.path.join(ROOT, "FX Assets", "cut-fx")
OUT = os.path.join(ROOT, "public", "cut-fx")
os.makedirs(OUT, exist_ok=True)

FEATHER = 10  # px


def feather(im: Image.Image) -> Image.Image:
    """Fade the alpha to nothing over the outer FEATHER px of each edge."""
    w, h = im.size
    r, g, b, a = im.split()
    ramp_x = [min(1.0, min(x, w - 1 - x) / FEATHER) for x in range(w)]
    ramp_y = [min(1.0, min(y, h - 1 - y) / FEATHER) for y in range(h)]
    px = a.load()
    for y in range(h):
        ry = ramp_y[y]
        if ry >= 1.0:
            # only the left and right bands change
            for x in list(range(0, FEATHER)) + list(range(w - FEATHER, w)):
                px[x, y] = round(px[x, y] * min(1.0, ramp_x[x]))
        else:
            for x in range(w):
                px[x, y] = round(px[x, y] * min(ramp_x[x], ry))
    return Image.merge("RGBA", (r, g, b, a))


files = sorted(f for f in os.listdir(SRC) if f.endswith(".png"))
if not files:
    print("NO FILES in", SRC)
    sys.exit(1)
total = 0
for f in files:
    im = Image.open(os.path.join(SRC, f)).convert("RGBA")
    out = os.path.join(OUT, f[:-4] + ".webp")
    feather(im).save(out, "WEBP", quality=84, method=6)
    total += os.path.getsize(out)
print(f"{len(files)} files, {total // 1024} KB in all, biggest {max(os.path.getsize(os.path.join(OUT, x)) for x in os.listdir(OUT)) // 1024} KB")
