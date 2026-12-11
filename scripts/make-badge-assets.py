"""
The Skill Badges' art (developer 2026-11-29; docs/planning/SKILL-BADGES-CODEX-PROMPT-2026-11-29.md).

Reads the generated PNGs from `Skill Badge Assets/` (local only, gitignored) and writes the game's WebP files into `public/badges/`. A badge is put
together in the game from layers, so the frames and emblems KEEP THEIR WHOLE CANVAS (that is what keeps them aligned); the single pieces (ribbon,
wall, header) are trimmed to what is painted. A missing file stops the run.

Run: python scripts/make-badge-assets.py
"""
import os
import sys

from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SRC = os.path.join(ROOT, "Skill Badge Assets")
OUT = os.path.join(ROOT, "public", "badges")

FRAMES = {
    "F01-frame-apprentice": "frame-1",
    "F02-frame-souschef": "frame-2",
    "F03-frame-master": "frame-3",
    "F04-frame-locked": "frame-locked",
}
EMBLEMS = [
    "E00-mystery", "E01-blade-runner", "E02-speed-slicer", "E03-prep-pro", "E04-spotless", "E05-inspector-favorite",
    "E06-mise-en-place", "E07-inventory-master", "E08-flow-state", "E09-cool-under-pressure", "E10-the-closer",
    "E11-five-second-rule", "E12-oops-all-onions", "E13-dishwasher-nightmare", "E14-prepcook-extraordinaire",
    "E15-busy-owner", "E16-kitchen-optimizer", "E17-profit-booster", "E18-service-streak", "E19-kitchen-mogul",
    # the seven mini-game mastery badges (retention Batch 3, art 2026-12-11)
    "E20-shelf-master", "E21-delivery-master", "E22-fridge-sort-master", "E23-sauce-master", "E24-freshness-master", "E25-parking-master", "E26-game-master",
]
GROUPS = ["G01-cutting", "G02-cleaning", "G03-sorting", "G04-rush", "G05-fun", "G06-owner"]
# (source, output, the widest it is drawn)
TRIMMED = [("R01-ribbon", "ribbon", 360), ("W01-wall-of-fame", "wall", 760), ("H01-header-ribbon", "header", 760)]


def load(name: str) -> Image.Image:
    path = os.path.join(SRC, name + ".png")
    if not os.path.exists(path):
        print(f"MISSING {name}.png")
        sys.exit(1)
    im = Image.open(path)
    if "A" not in im.getbands() or im.getchannel("A").getextrema()[0] > 0:
        print(f"REDO {name}: no real transparency")
        sys.exit(1)
    return im.convert("RGBA")


def save(im: Image.Image, name: str, quality: int) -> int:
    dest = os.path.join(OUT, name + ".webp")
    im.save(dest, "WEBP", quality=quality, method=6)
    print(f"  {name:28s} {im.width} x {im.height}  {os.path.getsize(dest) / 1024:.0f} KB")
    return os.path.getsize(dest)


def main() -> int:
    os.makedirs(OUT, exist_ok=True)
    total = 0
    for src, name in FRAMES.items():
        total += save(load(src).resize((320, 320), Image.LANCZOS), name, 84)
    for src in EMBLEMS:
        total += save(load(src).resize((208, 208), Image.LANCZOS), "emblem-" + src[4:], 84)
    for src in GROUPS:
        total += save(load(src).resize((96, 96), Image.LANCZOS), "group-" + src[4:], 84)
    for src, name, width in TRIMMED:
        im = load(src)
        im = im.crop(im.getchannel("A").point(lambda v: 255 if v > 40 else 0).getbbox())
        if im.width > width:
            im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
        total += save(im, name, 84)
    print(f"total {total / 1024:.0f} KB (loaded only where badges are shown)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
