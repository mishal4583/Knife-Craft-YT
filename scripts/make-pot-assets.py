"""
The Quick Cut POT version's art (developer 2026-12-16; plan docs/planning/QUICK-CUT-POT-PLAN-2026-12-16.md).

Reads the seven sheets the artist made in `Quick Cut Assets/` (local only) and writes small WebP pieces into `public/quick-cut-pot/`.
The transparent sheets carry a faint haze (alpha 1-2) around every sprite; it is zeroed here, then each sprite is cut out by its box.
Only the pieces in KEEP are written (an unused file would fail `unused-assets-qa`). The scene (`PrepRushScene.ts`) loads them in the background,
after the first touch, and draws its own shapes until they arrive.
The foods are NOT on the sheets any more (developer 2026-12-17: the realistic painted foods were refused): they are the cartoon, peeled sprites in
`Quick Cut Assets/food-sprites/` (1024 px PNGs, made with the Codex prompt of 2026-12-17): the four whole foods and a flat "cut face" disc for each, the
inside that every sliced piece shows (`<food>-face`).
Run: python scripts/make-pot-assets.py
"""
import os
import sys

import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SRC = os.path.join(ROOT, "Quick Cut Assets")
OUT = os.path.join(ROOT, "public", "quick-cut-pot")
os.makedirs(OUT, exist_ok=True)

HAZE = 12  # alpha below this is the sheet's haze, not art
PAD = 4


def sheet(n: int) -> str:
    for f in os.listdir(SRC):
        if f.startswith(f"quick-cut-sheet-{n}-") and f.endswith(".png"):
            return os.path.join(SRC, f)
    sys.exit(f"sheet {n} missing in {SRC}")


# name -> (sheet, x, y, w, h, max side in px). Boxes found by alpha >= 128 components (see the plan's art notes).
BOXES = {
    # sheet 2: belt, chute, bucket
    "belt": (2, 24, 179, 466, 180, 466),
    "chute": (2, 1072, 99, 440, 338, 440),
    "bucket": (2, 602, 620, 333, 335, 333),
    # sheet 3: stove (flame 0..3), pot, broth, stars
    "stove-1": (3, 535, 74, 467, 387, 467),
    "stove-2": (3, 1047, 74, 467, 387, 467),
    "stove-3": (3, 1559, 74, 468, 387, 468),
    "pot": (3, 520, 598, 496, 363, 496),
    "broth": (3, 1056, 650, 448, 242, 448),
    "star-lit": (3, 586, 1100, 366, 350, 160),
    # (sheet 4, the realistic painted foods, is no longer used: see FOODS below)
    # sheet 6: the interface pieces, shown by the screen (DOM, not Phaser) at about half this size; the words and numbers on them are drawn by the game
    "ui-pause": (6, 75, 585, 354, 364, 128),
    "ui-stopwatch": (6, 73, 1010, 371, 493, 200),
    "ui-star": (6, 551, 1062, 411, 388, 96),
    "ui-pill": (6, 491, 636, 533, 262, 200),
    "ui-stars-pill": (6, 1038, 642, 476, 245, 240),
    "ui-next-pill": (6, 1055, 189, 446, 221, 220),
    "ui-bubble": (6, 534, 97, 451, 385, 240),
    "ui-hand": (6, 1053, 1071, 443, 355, 180),
}
# sheet 5: 256 px cells, 8 columns x 4 rows: name -> (column, row, max side)
CELLS = {
    "steam-1": (4, 1, 128),
    "steam-3": (6, 1, 160),
    "splash-1": (0, 2, 200),
    "splash-2": (1, 2, 200),
    "splash-3": (2, 2, 200),
    "splash-4": (3, 2, 220),
    "splash-5": (4, 2, 200),
    "splash-6": (5, 2, 200),
    "bubble-2": (2, 3, 96),
}
# the cartoon foods: name -> (source file in food-sprites/, max side in px)
FOODS = {
    "tomato": ("tomato-clean.png", 256),
    "onion": ("onion-peeled.png", 256),
    "potato": ("potato-peeled.png", 256),
    "carrot": ("carrot-peeled.png", 256),
    "tomato-face": ("face-tomato.png", 192),
    "onion-face": ("face-onion.png", 192),
    "potato-face": ("face-potato.png", 192),
    "carrot-face": ("face-carrot.png", 192),
}
KEEP = set(BOXES) | set(CELLS) | set(FOODS)


def clean(im: Image.Image) -> Image.Image:
    a = np.array(im.convert("RGBA"))
    a[..., 3][a[..., 3] < HAZE] = 0
    # the haze keeps colour in its RGB; drop it where there is no alpha so WebP does not spend bytes on it
    a[a[..., 3] == 0] = 0
    return Image.fromarray(a, "RGBA")


def save(name: str, im: Image.Image, side: int) -> int:
    w, h = im.size
    k = min(1.0, side / max(w, h))
    if k < 1.0:
        im = im.resize((max(1, round(w * k)), max(1, round(h * k))), Image.LANCZOS)
    path = os.path.join(OUT, name + ".webp")
    im.save(path, "WEBP", quality=82, method=6, alpha_quality=90)
    return os.path.getsize(path)


cache: dict[int, Image.Image] = {}


def get(n: int) -> Image.Image:
    if n not in cache:
        cache[n] = clean(Image.open(sheet(n)))
    return cache[n]


total = 0
sizes = {}
for name, (n, x, y, w, h, side) in BOXES.items():
    if name not in KEEP:
        continue
    im = get(n)
    crop = im.crop((max(0, x - PAD), max(0, y - PAD), min(im.width, x + w + PAD), min(im.height, y + h + PAD)))
    sizes[name] = save(name, crop, side)
for name, (c, r, side) in CELLS.items():
    if name not in KEEP:
        continue
    cell = get(5).crop((c * 256, r * 256, c * 256 + 256, r * 256 + 256))
    bb = Image.fromarray((np.array(cell)[..., 3] >= 100).astype(np.uint8) * 255).getbbox()
    if not bb:
        sys.exit(f"{name}: empty cell")
    crop = cell.crop((max(0, bb[0] - PAD), max(0, bb[1] - PAD), min(256, bb[2] + PAD), min(256, bb[3] + PAD)))
    sizes[name] = save(name, crop, side)

# the cartoon foods: haze zeroed, cropped to the picture, small
for name, (src, side) in FOODS.items():
    path = os.path.join(SRC, "food-sprites", src)
    if not os.path.exists(path):
        sys.exit(f"{name}: {path} missing")
    im = clean(Image.open(path))
    bb = Image.fromarray((np.array(im)[..., 3] >= 100).astype(np.uint8) * 255).getbbox()
    if not bb:
        sys.exit(f"{name}: empty picture")
    im = im.crop((max(0, bb[0] - PAD), max(0, bb[1] - PAD), min(im.width, bb[2] + PAD), min(im.height, bb[3] + PAD)))
    sizes[name] = save(name, im, side)

# the two backdrops: an opaque picture, small
for name, n, size, q in (("backdrop", 1, (720, 1280), 72), ("backdrop-wide", 7, (1280, 720), 72)):
    im = Image.open(sheet(n)).convert("RGB").resize(size, Image.LANCZOS)
    path = os.path.join(OUT, name + ".webp")
    im.save(path, "WEBP", quality=q, method=6)
    sizes[name] = os.path.getsize(path)

for k, v in sizes.items():
    print(f"{k:14s} {v // 1024:4d} KB")
art = sum(v for k, v in sizes.items() if not k.startswith("backdrop"))
print(f"pieces {art // 1024} KB, backdrops {(sizes['backdrop'] + sizes['backdrop-wide']) // 1024} KB")
