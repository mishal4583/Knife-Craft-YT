"""Builds the cartoon kit's pictures (developer 2026-12-23; Codex art ordered in docs/planning/CARTOON-KIT-CODEX-PROMPTS-2026-12-23.md).
Reads `Kit Assets/<sheet>.png` (the Codex originals, not committed) and writes:
  public/toon/<slug>.webp          one transparent picture per piece, cut by its SHAPES (like make-icon-assets.py), square canvas, 6 % margin
  public/toon/scenes/<name>.webp   the opaque headers and scenes, resized
The stretchable parts (K1 cards, K2 ribbons, K3 buttons, K4 pills and bars) are NOT cut: the CSS kit (`toon-card`, `toon-btn`, ...) draws them at any size and already
matches the sheets; only the pieces CSS cannot draw (icons, stickers, stars, coins, status tokens, frames, the jar) come from the art.
Run:  py -3 scripts/make-toon-art.py   (needs Pillow, numpy, scipy)"""
import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "Kit Assets")
OUT = os.path.join(ROOT, "public", "toon")
SCN = os.path.join(OUT, "scenes")
os.makedirs(SCN, exist_ok=True)

# sheet -> (piece names in reading order, output size)
SHEETS = {
    "t1-routine-icons": (["ingredients", "staff", "fridge", "tools", "tickets", "checklist", "cleaning", "tableware"], 256),
    "t2-business-icons": (["van", "crate", "cash-drawer", "shop", "utensils", "anvil", "stove", "stairs"], 256),
    "t3-progress-icons": (["trophy", "medal", "recipe-book", "chalkboard", "gift", "chest", "calendar", "gear"], 256),
    "c1-reactions": (["heart", "thumbs-up", "yum", "chefs-kiss", "crown", "flame", "medal-ribbon", "thought"], 256),
    "h1-gestures": (["tap", "swipe", "hold", "drag", "stir", "timer", "honk", "aim"], 256),
    "e1-states": (["oops", "empty-basket", "empty-tray", "come-back"], 256),
    "k5-stars-coins": (
        ["star-empty", "star-gold", "star-glow", "star-sm-empty", "star-sm-gold", "star-sm-glow", "coin", "coin-edge", "coins-3", "coins-6",
         "coins-10", "banknotes", "cash-bundle", "tip-jar", "wallet", "cloche", "chef-hat"], 192),
    "k6-status": (
        ["tick", "cross", "warning", "lock", "unlock", "bell", "dot", "new-badge", "stamp-gold", "stamp-green", "stamp-orange", "stamp-red",
         "frame-bronze", "frame-silver", "frame-gold", "frame-ruby", "frame-rainbow"], 192),
    "k4-chips-bars": (
        ["chip-icon", "pill-number", "pill-coin", "pill-star", "bar-frame", "fill-green", "fill-gold", "fill-orange", "fill-blue", "jar", "jar-fill"], 0),
}
# the jar of K4 has a smudge that reads as a face: cut but never written
SKIP = {"jar", "jar-fill"}
# pieces that keep their shape (not squared): bars and pills are wide
WIDE = {"chip-icon", "pill-number", "pill-coin", "pill-star", "bar-frame", "fill-green", "fill-gold", "fill-orange", "fill-blue"}
SCENES = {
    "s1-trophy-header": ("trophy-wide", (1200, 420), 76), "s1-trophy-header-tall": ("trophy-tall", (900, 533), 76),
    "s2-recipe-header": ("recipe-wide", (1200, 420), 76), "s2-recipe-header-tall": ("recipe-tall", (900, 533), 76),
    "s4-pass-header": ("pass-wide", (1200, 420), 76), "s4-pass-header-tall": ("pass-tall", (900, 533), 76),
    "s6-supply-header": ("supply-wide", (1200, 420), 76), "s6-supply-header-tall": ("supply-tall", (900, 533), 76),
    # the closing scene (s5: a sunset with the lights on) is replaced by a real night picture, one broad band of it for every window: closing_night() (bug document 2026-12-29, issue 8)
    # s7-carpark-lot is not used: the developer kept the earlier street picture (2026-12-26)
}
problems = []


def closing_night():
    """Closing time at night (`Bug Fix Assets/closing-night.png`): the broad band from the moon to the flowers. Only this: py -3 scripts/make-toon-art.py closing"""
    im = Image.open(os.path.join("Bug Fix Assets", "closing-night.png")).convert("RGB").crop((0, 80, 2048, 800))
    for name, w in (("closing-tall", 1000), ("closing-wide", 1600)):
        p = os.path.join(SCN, name + ".webp")
        im.resize((w, round(w * 720 / 2048)), Image.LANCZOS).save(p, "WEBP", quality=82, method=6)
        print(f"scene {name:14s} {w} {os.path.getsize(p)//1024} KB")


closing_night()
if sys.argv[1:] == ["closing"]:
    sys.exit()


def cut(sheet, names, size):
    im = Image.open(os.path.join(SRC, sheet + ".png")).convert("RGBA")
    a = np.array(im)[:, :, 3] > 24
    grown = ndimage.binary_dilation(a, iterations=14)  # joins a glow, a drip or a shadow to its piece
    lab, n = ndimage.label(grown)
    objs = ndimage.find_objects(lab)
    shapes = []
    for k, sl in enumerate(objs, start=1):
        mask = (lab[sl] == k) & a[sl]
        if mask.sum() < 600:  # specks
            continue
        cy = (sl[0].start + sl[0].stop) / 2
        cx = (sl[1].start + sl[1].stop) / 2
        shapes.append((cy, cx, sl, k))
    # reading order: rows by centre height (a row is ~ one cell high), then left to right
    shapes.sort(key=lambda s: s[0])
    rows, cur = [], [shapes[0]] if shapes else []
    for s in shapes[1:]:
        if abs(s[0] - np.mean([c[0] for c in cur])) > im.height / 12:
            rows.append(cur)
            cur = [s]
        else:
            cur.append(s)
    if cur:
        rows.append(cur)
    ordered = [s for r in rows for s in sorted(r, key=lambda s: s[1])]
    if len(ordered) != len(names):
        problems.append(f"{sheet}: found {len(ordered)} shapes, expected {len(names)}")
        print("!!", problems[-1])
        return
    for (cy, cx, sl, k), name in zip(ordered, names):
        if name in SKIP:
            continue
        piece = Image.new("RGBA", im.size, (0, 0, 0, 0))
        m = Image.fromarray(((lab == k) & a).astype(np.uint8) * 255)
        # keep the original pixels (incl. soft edges / glow) that fall inside this piece's grown region
        region = Image.fromarray(((lab == k)).astype(np.uint8) * 255)
        piece.paste(im, mask=region)
        bb = piece.getchannel("A").point(lambda v: 255 if v > 6 else 0).getbbox()
        piece = piece.crop(bb)
        if name in WIDE or size == 0:
            s = min(512 / piece.width, 512 / piece.height, 1)
            out = piece.resize((max(1, round(piece.width * s)), max(1, round(piece.height * s))), Image.LANCZOS)
        else:
            side = max(piece.size)
            canvas = Image.new("RGBA", (round(side * 1.12), round(side * 1.12)), (0, 0, 0, 0))
            canvas.paste(piece, ((canvas.width - piece.width) // 2, (canvas.height - piece.height) // 2))
            out = canvas.resize((size, size), Image.LANCZOS)
        path = os.path.join(OUT, name + ".webp") if sheet not in ("t1-routine-icons",) else os.path.join(OUT, "t-" + name + ".webp")
        out.save(path, "WEBP", quality=86, method=6)
        print(f"{sheet:20s} {name:14s} {out.size} {os.path.getsize(path)//1024} KB")


for sheet, (names, size) in SHEETS.items():
    cut(sheet, names, size)

for src, (name, size, q) in SCENES.items():
    im = Image.open(os.path.join(SRC, src + ".png")).convert("RGB").resize(size, Image.LANCZOS)
    p = os.path.join(SCN, name + ".webp")
    im.save(p, "WEBP", quality=q, method=6)
    print(f"scene {name:14s} {size} {os.path.getsize(p)//1024} KB")
# the chalkboard is a transparent piece, not a scene
cb = Image.open(os.path.join(SRC, "s3-chalkboard.png")).convert("RGBA")
bb = cb.getchannel("A").point(lambda v: 255 if v > 6 else 0).getbbox()
cb = cb.crop(bb)
s = 640 / cb.width
cb = cb.resize((640, round(cb.height * s)), Image.LANCZOS)
cb.save(os.path.join(OUT, "chalkboard-frame.webp"), "WEBP", quality=88, method=6)
print("chalkboard-frame", cb.size)
if problems:
    sys.exit("PROBLEMS: " + "; ".join(problems))
