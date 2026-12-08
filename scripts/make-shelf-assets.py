"""
Builds the "Stock the shelves" cabinet and its two rooms (developer 2026-12-09: "make the shelf sort game appearance like this, let the shelf
sit on the floor and generate backgrounds suitable for all kinds of shelf layouts and for mobile and landscape layouts").
Prompt: docs/planning/SHELF-CABINET-CODEX-PROMPT-2026-12-09.txt.

Run:  python scripts/make-shelf-assets.py      (needs Pillow)

Input (LOCAL ONLY, gitignored): Shelf Assets/shelf-*.png.

Output:
  public/business/stockroom/backdrop.webp    720 x 1280   the room behind the cabinet on an upright screen
  public/landscape-art/true/game-stockroom.webp  1600 x 900   the same room, wide
  public/business/stockroom/cubby.webp       one compartment, tiled edge to edge (its half dividers make the cabinet's uprights)
  public/business/stockroom/unit-top.webp    the crown      unit-plinth.webp  the base
  public/business/stockroom/unit-post.webp   the left pillar (the game mirrors it)     unit-sign.webp  the blank name board

The game draws the sign's words. Where the floor is in each room is FLOOR_WIDE / FLOOR_TALL in StockroomSortGame.tsx: measure again after
a repaint.
"""

import os
import sys

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "Shelf Assets")
OUT = os.path.join(ROOT, "public", "business", "stockroom")
WIDE_OUT = os.path.join(ROOT, "public", "landscape-art", "true", "game-stockroom.webp")

# (source, output name, output width, quality)
PARTS = [
    ("shelf-cell", "cubby", 520, 76),
    ("shelf-crown", "unit-top", 720, 74),
    ("shelf-plinth", "unit-plinth", 720, 74),
    ("shelf-post", "unit-post", 56, 80),
    ("shelf-sign", "unit-sign", 460, 76),
]


def source(name: str) -> Image.Image:
    path = os.path.join(SRC, f"{name}.png")
    if not os.path.exists(path):
        sys.exit(f"missing {path}")
    return Image.open(path)


def main() -> int:
    total = 0
    for name, out, width, quality in PARTS:
        img = source(name).convert("RGBA")
        # crop to the visible wood: a faint haze around it would make the picture bigger than the piece it shows
        box = img.getchannel("A").point(lambda v: 255 if v > 40 else 0).getbbox()
        img = img.crop(box)
        img = img.resize((width, round(img.height * width / img.width)), Image.LANCZOS)
        path = os.path.join(OUT, f"{out}.webp")
        img.save(path, "WEBP", quality=quality, method=6, alpha_quality=85)
        total += os.path.getsize(path)
        print(f"{out:14s} {img.width} x {img.height}   {os.path.getsize(path) // 1024} KB")
    for name, path, size, quality in (
        ("shelf-room-tall", os.path.join(OUT, "backdrop.webp"), (720, 1280), 66),
        ("shelf-room-wide", WIDE_OUT, (1600, 900), 80),
    ):
        source(name).convert("RGB").resize(size, Image.LANCZOS).save(path, "WEBP", quality=quality, method=6)
        total += os.path.getsize(path)
        print(f"{os.path.basename(path):14s} {size[0]} x {size[1]}   {os.path.getsize(path) // 1024} KB")
    print(f"total {total // 1024} KB")
    return 0


if __name__ == "__main__":
    sys.exit(main())
