"""
THE FOOD AT THE STOVE, as Codex painted it (developer 2026-12-26: "do not make the assets too much cartoonish"; it must look like the served dishes) -> public/cook/

Every food is a sheet of loose pieces: 6 looks across (two paintings, each turned three ways), and down raw, half cooked, cooked, burnt; a food that is never cooked has the one raw row.
One food has a picture for each way the player CUTS it (garlic, garlic-minced, garlic-smashed ...: cookRecipes.ts `pictureOf`). FOODS says which sheet and column each comes from: the
sheets of 2026-12-24 (Cook Assets/, their dark outline is thinned) and of 2026-12-27 (Cook Assets/painted/). Look at a new sheet before adding it.
Then the same pieces heaped as they wait in a tray (tray-*), the whole steak and chicken breast, steam and smoke.
Run: py -3 scripts/make-cook-food-art.py            everything
     py -3 scripts/make-cook-food-art.py carrot     only these foods      (needs Pillow, numpy, opencv)
"""
import os
import random
import sys
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache

import cv2
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

from cook_art import CODEX, FEST, OUT, PAINTED, box_of, column, fit, grid, lay, load, save, trim

ONLY = set(sys.argv[1:])
TURNED = ((0, 0), (0, 1), (-38, 0))  # loose pieces lie any way round
LEAN = ((0, 0), (0, 1), (-12, 0))  # pieces in perspective (cubes, slices, heaps) may lean, not stand on end
S, M, B = 80, 112, 150  # the cell


def f(sheet, col, cell=M, turns=LEAN, cols=8, flat=1.0):
    return {"sheet": sheet, "col": col, "cell": cell, "turns": turns, "cols": cols, "flat": flat}


def raw(sheet, row, col, cell=M, turns=LEAN, flat=0.8):
    return {**f(sheet, col, cell, turns, 8, flat), "row": row}


# (`flat`: some sheets were painted too tall; a cube is as wide as it is high)
FOODS = {
    # meat and fish, in the pieces they were cut into
    "steak-strip": f("strips", 0, B, TURNED, 4), "chicken-strip": f("strips", 2, B, TURNED, 4), "salmon": f("fish", 0, B, LEAN, 4),
    "steak-cube": f("meat-cubes", 0, flat=0.74), "chicken-cube": f("meat-cubes", 2, flat=0.74), "salmon-cube": f("meat-cubes", 4, flat=0.74), "salmon-strip": f("meat-cubes", 6, B, TURNED, flat=0.9),
    "tofu": f("extra-veg", 0, flat=0.76),
    # vegetables, by their cut
    "garlic": f("veg", 4, S, TURNED), "garlic-minced": f("cuts1", 0), "garlic-smashed": f("cuts2", 0),
    "ginger": f("veg", 6, S, TURNED), "ginger-minced": f("cuts1", 2),
    "onion": f("grill-veg", 6, M, TURNED), "onion-chopped": f("cuts1", 4), "onion-battered": f("battered", 0, M, LEAN, 2),
    "pepper": f("veg", 2, M, TURNED), "pepper-diced": f("cuts1", 6),
    "tomato": f("pan-veg", 6), "tomato-diced": f("cuts2", 2),
    "cabbage": f("wok-veg", 2), "cabbage-shredded": f("cuts2", 4),
    "spinach": f("cuts2", 6), "carrot": f("veg", 0, M, TURNED), "carrot-sticks": f("cuts3", 0),
    "asparagus": f("cuts3", 2, M, TURNED), "pumpkin": f("cuts3", 4), "sweetpotato": f("cuts3", 6),
    "celery": f("root-veg", 0), "turnip": f("root-veg", 2), "artichoke": f("root-veg", 4), "chilli": f("root-veg", 6),
    "greenbean": f("extra-veg", 2, flat=0.8), "mango": f("extra-veg", 4, flat=0.76), "coconut": f("extra-veg", 6, flat=0.8),
    "mushroom": f("veg2", 0, M, LEAN, 4), "springonion": f("veg2", 2, S, LEAN, 4),
    "broccoli": f("wok-veg", 0), "peapod": f("wok-veg", 4), "cauliflower": f("pot-veg", 2),
    "eggplant": f("grill-veg", 0), "corn": f("grill-veg", 2), "zucchini": f("pan-veg", 2), "potato": f("pan-veg", 4),
    # never on the heat
    "cucumber": raw("fresh1", 0, 0), "cucumber-sticks": raw("fresh1", 0, 2), "lemon": raw("fresh1", 0, 4), "lime": raw("fresh1", 0, 6),
    "orange": raw("fresh1", 1, 0), "avocado": raw("fresh1", 1, 2), "basil": raw("fresh1", 1, 4), "parsley": raw("fresh1", 1, 6),
    "cilantro": raw("fresh1", 2, 0), "lettuce": raw("fresh1", 2, 2, B), "mozzarella": raw("fresh1", 2, 4), "radish-sticks": raw("fresh1", 2, 6),
    "fennel": raw("fresh1", 3, 0), "kiwi": raw("fresh1", 3, 2), "watermelon": raw("fresh1", 3, 4), "pineapple": raw("fresh1", 3, 6),
    "grapes": raw("fresh2", 0, 0), "strawberry": raw("fresh2", 0, 2), "pear": raw("fresh2", 0, 4), "apple": raw("fresh2", 0, 6),
    "pomegranate": raw("fresh2", 1, 0), "peach": raw("fresh2", 1, 2), "cheddar": raw("fresh2", 1, 4), "beetroot": raw("fresh2", 1, 6),
    "butter": raw("fresh2", 2, 0), "bread": raw("fresh2", 2, 2, B), "baguette": raw("fresh2", 2, 4, B), "sashimi": raw("fresh2", 2, 6, B),
    "sashimi-cube": raw("fresh2", 3, 0), "radish": raw("fresh2", 3, 6),
}
OLD = {"veg", "veg2", "strips", "fish", "pan-veg", "wok-veg", "pot-veg", "grill-veg"}  # painted with a dark outline


@lru_cache(None)
def sheet_of(name):
    im = load(CODEX if name in OLD else PAINTED, f"{name}-sheet.png")
    a = np.array(im)
    a[:, :, 3] = np.clip((a[:, :, 3].astype(int) - 50) * 1.5, 0, 255).astype("uint8")  # (a faint haze between the pieces)
    if name in OLD:
        solid = np.where(a[:, :, 3] > 128, 255, 0).astype("uint8")
        k = 11 if name == "veg" else 19  # (its ginger sticks are thin)
        thin = cv2.erode(solid, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k)))
        a[:, :, 3] = np.minimum(a[:, :, 3], cv2.GaussianBlur(thin, (0, 0), 1.4))
    return Image.fromarray(a, "RGBA")


def flat(im, k):
    return im if k == 1 else im.resize((im.width, max(1, round(im.height * k))), Image.LANCZOS)


def together(stages):
    """One crop for all four stages, close round the biggest of them: a piece never moves while it cooks."""
    b = [box_of(im) for im in stages]
    box = (min(x[0] for x in b), min(x[1] for x in b), max(x[2] for x in b), max(x[3] for x in b))
    return [im.crop(box) for im in stages]


def food(name):
    d = FOODS[name]
    sheet = sheet_of(d["sheet"])
    if "row" in d:
        boxes = grid(sheet, 8)[d["row"]][d["col"] : d["col"] + 2]
        looks = [[flat(trim(sheet.crop((x0 - 4, y0 - 4, x1 + 4, y1 + 4))), d["flat"])] for x0, y0, x1, y1 in boxes]
    else:
        looks = [together([flat(im, d["flat"]) for im in column(sheet, d["cols"], d["col"] + i)]) for i in range(2)]
    save(lay(looks, (d["cell"], d["cell"]), d["turns"]), name, 88)


def whole(name, col):
    """A whole steak, a whole breast: Codex's long piece laid level and as broad as the real thing."""
    out = Image.new("RGBA", (248, 172 * 4))
    for r, im in enumerate(column(sheet_of("meat-whole"), 4, col)):
        im = trim(im.rotate(-19, Image.BICUBIC, expand=True))
        im = im.resize((240, 150), Image.LANCZOS)
        out.alpha_composite(im, (4, r * 172 + 11))
    save(out, name, 88)


# ---------------------------------------------------------------- the cut food waiting in its tray
TRAY = (280, 191)
INSIDE = ((0.1, -1), (0.9, -1), (0.945, 0.56), (0.925, 0.665), (0.89, 0.69), (0.11, 0.69), (0.075, 0.665), (0.055, 0.56))  # above the tray's front rim
BIG_PIECES = {"steak": (3, 0.62), "chicken": (3, 0.62), "salmon": (4, 0.86), "bread": (5, 0.72), "baguette": (6, 0.7), "lettuce": (7, 0.74), "sashimi": (9, 0.62)}
SMALL = {"garlic": (26, 0.7), "ginger": (30, 0.74), "springonion": (26, 0.66), "steak-strip": (10, 0.62), "chicken-strip": (10, 0.62), "salmon-strip": (10, 0.6), "carrot": (18, 0.66), "asparagus": (15, 0.72)}


def heap(name, cell, seed):
    n, size = BIG_PIECES.get(name) or SMALL.get(name) or (13, 0.74)
    sheet = load(OUT, name + ".webp")
    cols = sheet.width // cell[0]
    rr = random.Random(seed)
    spots = sorted((((i + 0.5 + rr.uniform(-0.4, 0.4)) / n * 2 - 1, ((i * 0.618) % 1) * 2 - 1) for i in range(n)), key=lambda p: p[1])  # (spread over the whole tray)
    out = Image.new("RGBA", TRAY)
    for i, (u, v) in enumerate(spots):
        p = trim(sheet.crop(((i % cols) * cell[0], 0, (i % cols + 1) * cell[0], cell[1])))
        p = fit(p, max(1, round(p.width * size)))
        cx, cy = TRAY[0] * (0.5 + 0.33 * u), TRAY[1] * (0.42 + 0.17 * v)
        at = (max(0, round(cx - p.width / 2)), max(0, round(cy - p.height / 2)))
        dark = Image.new("RGBA", p.size, (30, 16, 8, 0))
        dark.putalpha(p.getchannel("A").point(lambda q: q // 2))
        out.alpha_composite(dark.filter(ImageFilter.GaussianBlur(2)), (at[0], at[1] + 5))
        out.alpha_composite(p, at)
    big = Image.new("L", (TRAY[0] * 3, TRAY[1] * 3), 0)
    ImageDraw.Draw(big).polygon([(x * big.width, y * big.height) for x, y in INSIDE], fill=255)
    out.putalpha(ImageChops.multiply(out.getchannel("A"), big.resize(TRAY, Image.LANCZOS)))
    out.save(os.path.join(OUT, f"tray-{name}.webp"), quality=84, method=4)


def one(item):
    i, name = item
    if name in ("steak", "chicken"):
        whole(name, 0 if name == "steak" else 2)
        heap(name, (248, 172), i)
    else:
        food(name)
        heap(name, (FOODS[name]["cell"],) * 2, i)


if __name__ == "__main__":
    names = ["steak", "chicken", *FOODS]
    for n in {FOODS[x]["sheet"] for x in FOODS if not ONLY or x in ONLY}:
        sheet_of(n)
    with ThreadPoolExecutor(5) as pool:
        list(pool.map(one, [(i, n) for i, n in enumerate(names) if not ONLY or n in ONLY]))
    if not ONLY:
        for name, w in (("steam_wisp", 160), ("cooking_smoke", 200)):
            save(fit(trim(load(FEST, "00_shared", "effects", name + ".png")), w), "steam" if w == 160 else "smoke", 80)
    files = os.listdir(OUT)
    print(f"public/cook: {len(files)} files, {sum(os.path.getsize(os.path.join(OUT, x)) for x in files if x.endswith('.webp')) // 1024} KB")
