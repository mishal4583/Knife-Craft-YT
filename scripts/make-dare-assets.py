"""
The Dare popup's art (developer 2026-11-29, the mock-up; docs/planning/SAUCE-AND-DARE-ART-CODEX-PROMPT-2026-11-29.md, part B).

D03 (a stack of clean plates, for "No Mercy Prep") is no longer built: it read as plates to be washed (bug report 2026-11-29); the game's knife
icon stands for that cutting dare.

Reads the generated PNGs from `Dare Popup Assets/` (local only, gitignored) and writes the game's WebP files into `public/dare/`. Each picture is
cleared of its faint haze and trimmed to what is painted. A missing file stops the run, except D07 (the sponge): the game's own sponge icon
(public/icons/sponge.webp) stands for "Clean Freak", so it never has to be generated.

Run: python scripts/make-dare-assets.py
"""
import os
import sys

from PIL import Image, ImageChops, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SRC = os.path.join(ROOT, "Dare Popup Assets")
OUT = os.path.join(ROOT, "public", "dare")

# (source, output name, the longest side of the built picture, quality)
JOBS = [
    ("D01-ribbon", "ribbon", 760, 84),
    ("D02-spoons-crossed", "spoons", 96, 86),
    ("D04-prop-perfect-chef", "prop-perfect-chef", 256, 82),
    ("D05-prop-speed-demon", "prop-speed-demon", 256, 82),
    ("D06-prop-zero-waste", "prop-zero-waste", 256, 82),
]


def dehaze(im: Image.Image) -> Image.Image:
    """Drops the faint cloud round a picture: only what lies within a few pixels of its solid paint is kept."""
    a = im.getchannel("A")
    near = a.point(lambda v: 255 if v >= 150 else 0).filter(ImageFilter.MaxFilter(9))
    out = im.copy()
    out.putalpha(ImageChops.multiply(a, near))
    return out


def main() -> int:
    os.makedirs(OUT, exist_ok=True)
    total = 0
    for src, name, side, quality in JOBS:
        path = os.path.join(SRC, src + ".png")
        if not os.path.exists(path):
            print(f"MISSING {src}.png")
            return 1
        im = Image.open(path)
        if "A" not in im.getbands() or im.getchannel("A").getextrema()[0] > 0:
            print(f"REDO {src}: no real transparency")
            return 1
        im = dehaze(im.convert("RGBA"))
        im = im.crop(im.getchannel("A").point(lambda v: 255 if v > 150 else 0).getbbox())
        im.thumbnail((side, side), Image.LANCZOS)
        dest = os.path.join(OUT, name + ".webp")
        im.save(dest, "WEBP", quality=quality, method=6)
        total += os.path.getsize(dest)
        print(f"  {name:18s} {im.width} x {im.height}  {os.path.getsize(dest) / 1024:.0f} KB")
    print(f"total {total / 1024:.0f} KB (loaded only when the popup opens)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
