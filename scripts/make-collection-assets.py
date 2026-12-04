"""
The Collection, chest, cast and Quick Cut art (YouTube build, developer 2026-12-04; docs/planning/CAST-ART-PROMPTS-2026-12-04.md).

Reads the 41 generated PNGs from `Collection Assets/` (local only, gitignored) and writes the game's WebP files into `public/collection/`.
- Each GUEST CARD is composed here, once: a warm parchment, the character cropped to what is painted and fitted into the frame's opening
  (above the name ribbon), the frame on top. The game then shows one picture per card and draws the NAME on the ribbon itself.
- The locked card, frames, chest, belts, splashes, chaos icons, stars, ribbon, tiles and headers are resized.
A missing file stops the run. Run: python scripts/make-collection-assets.py
"""
import os
import sys

from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SRC = os.path.join(ROOT, "Collection Assets")
OUT = os.path.join(ROOT, "public", "collection")
os.makedirs(OUT, exist_ok=True)

CAST = ["sir-slice", "toasty", "judge-onion", "captain-carrot", "baron-bagel", "professor-pickle"]
# the frame's opening (share of the card), measured on the generated frames
HOLE = {"": (0.078, 0.078, 0.921, 0.802), "-wide": (0.056, 0.05, 0.927, 0.833)}
CARD_SIZE = {"": (480, 600), "-wide": (800, 450)}
PAD = 0.035  # empty space between the character and the opening's edge
sizes = {}


def load(name: str) -> Image.Image:
    path = os.path.join(SRC, name + ".png")
    if not os.path.exists(path):
        print(f"MISSING {name}.png")
        sys.exit(1)
    return Image.open(path).convert("RGBA")


def save(im: Image.Image, name: str, quality: int = 80) -> None:
    path = os.path.join(OUT, name + ".webp")
    im.save(path, "WEBP", quality=quality, method=6)
    sizes[name] = os.path.getsize(path)


def resize(name: str, out: str, size: tuple, quality: int = 82) -> None:
    save(load(name).resize(size, Image.LANCZOS), out, quality)


def parchment(w: int, h: int) -> Image.Image:
    top, bottom = (250, 238, 207), (233, 208, 160)
    im = Image.new("RGBA", (w, h))
    px = im.load()
    for y in range(h):
        t = y / max(1, h - 1)
        c = tuple(round(top[i] + (bottom[i] - top[i]) * t) for i in range(3)) + (255,)
        for x in range(w):
            px[x, y] = c
    return im


def card(character: str, frame: str, wide: str) -> Image.Image:
    w, h = CARD_SIZE[wide]
    # work at twice the output size, then shrink, so the edges stay clean
    W, H = w * 2, h * 2
    base = parchment(W, H)
    hx0, hy0, hx1, hy1 = HOLE[wide]
    box = (hx0 * W, hy0 * H, hx1 * W, hy1 * H)
    bw, bh = box[2] - box[0], box[3] - box[1]
    ch = load(character)
    ch = ch.crop(ch.split()[3].point(lambda v: 255 if v > 20 else 0).getbbox())
    k = min(bw * (1 - 2 * PAD) / ch.width, bh * (1 - 2 * PAD) / ch.height)
    ch = ch.resize((max(1, round(ch.width * k)), max(1, round(ch.height * k))), Image.LANCZOS)
    base.alpha_composite(ch, (round(box[0] + (bw - ch.width) / 2), round(box[1] + (bh - ch.height) / 2)))
    fr = load(frame).resize((W, H), Image.LANCZOS)
    base.alpha_composite(fr)
    return base.resize((w, h), Image.LANCZOS)


for wide in ("", "-wide"):
    for c in CAST:
        save(card(f"card-{c}{wide}", f"card-frame{wide}", wide), f"card-{c}{wide}", 80)
    w, h = CARD_SIZE[wide]
    resize(f"card-locked{wide}", f"card-locked{wide}", (w, h), 80)

for n in ("chest-closed", "chest-open", "chest-glow"):
    resize(n, n, (256, 256))
resize("chest-badge", "chest-badge", (96, 96))
for n in ("copper", "mint", "berry", "midnight"):
    resize(f"belt-{n}", f"belt-{n}", (600, 150))
for n in ("tomato", "lime", "berry", "sun", "rose"):
    resize(f"splash-{n}", f"splash-{n}", (128, 128))
for n in ("storm", "double", "giant", "golden"):
    resize(f"chaos-{n}", f"chaos-{n}", (128, 128))
resize("golden-sparkle", "golden-sparkle", (256, 256))
resize("star-full", "star-full", (96, 96), 88)
resize("star-empty", "star-empty", (96, 96), 88)
resize("new-ribbon", "new-ribbon", (192, 72), 88)
resize("quickcut-tile", "tile-quickcut", (96, 96), 88)
resize("collection-tile", "tile-collection", (96, 96), 88)
resize("book-header", "book-header", (1200, 270), 80)
resize("book-header-portrait", "book-header-portrait", (800, 311), 80)

total = sum(sizes.values())
for n in sorted(sizes, key=sizes.get, reverse=True)[:6]:
    print(f"{n}.webp {sizes[n] // 1024} KB")
print(f"{len(sizes)} files, {total // 1024} KB in all")
