"""The free kitchen basics of 2026-12-28 (real recipes at the stove; game/cooking/dishPantry.ts) -> public/cook/basic-<id>.webp.
The painted sheets are Codex's (docs/planning/PANTRY-CODEX-PROMPTS-2026-12-28.md): Cook Assets/painted/pantry-1.png, -2.png, -3.png, nine pieces each. A piece whose
sheet is not there yet is made from art the game already has, so that the script can be run again when the sheets arrive. The first six basics are make-cook-kitchens.py's.
Run: py -3 scripts/make-cook-pantry.py
"""
import importlib
import os

import numpy as np
from PIL import Image, ImageDraw

from cook_art import OUT, PAINTED, ROOT, load, save, trim

SAUCE = os.path.join(ROOT, "public", "business", "sauce", "products")
SHEETS = (
    ("pepper", "butter", "honey", "sugar", "vinegar", "cream", "coconutmilk", "sesameoil", "sesame"),
    ("oyster", "fishsauce", "thyme", "oregano", "mustard", "mayo", "paprika", "cumin", "parmesan"),
    ("feta", "batter", "beans", "mint", "yogurt", "chilliflakes", "tahini", "miso", "lemonjuice"),
)


def framed(im):
    im = trim(im)
    k = min(206 / im.width, 206 / im.height)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    square = Image.new("RGBA", (220, 220))
    square.paste(im, ((220 - im.width) // 2, 214 - im.height))
    return square


def main_part(im):
    """Without the loose specks beside it."""
    a = np.array(im)
    on = a[..., 3] > 40
    cols = np.where(on.any(0))[0]
    rows = np.where(on.any(1))[0]
    seen = np.zeros_like(on)
    best = None
    for y in rows[::8]:
        for x in cols[::8]:
            if not on[y, x] or seen[y, x]:
                continue
            todo, mine = [(y, x)], []
            seen[y, x] = True
            while todo:
                v, u = todo.pop()
                mine.append((v, u))
                for w, z in ((v + 1, u), (v - 1, u), (v, u + 1), (v, u - 1)):
                    if 0 <= w < on.shape[0] and 0 <= z < on.shape[1] and on[w, z] and not seen[w, z]:
                        seen[w, z] = True
                        todo.append((w, z))
            if best is None or len(mine) > len(best):
                best = mine
    keep = np.zeros_like(on)
    for v, u in best:
        keep[v, u] = True
    a[~keep, 3] = 0
    return Image.fromarray(a)


def tinted(im, rgb, where):
    """The part `where` says (a test on r, g, b) painted in another colour, its light and shade kept."""
    a = np.array(im).astype(float)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    on = where(r, g, b)
    light = (r * 0.3 + g * 0.59 + b * 0.11) / 255
    for i, c in enumerate(rgb):
        a[..., i] = np.where(on, np.clip(c * (0.35 + 0.8 * light), 0, 255), a[..., i])
    return Image.fromarray(a.astype("uint8"))


pale = lambda r, g, b: (r - b < 62) & (b > 80)
red = lambda r, g, b: (r > g * 2.6) & (r > 110)
dark = lambda r, g, b: (r < 95) & (g < 70)
green = lambda r, g, b: g > r


def heaped(food, tint=None, size=104):
    """A few of the game's own painted pieces in a pile."""
    sheet = Image.open(os.path.join(OUT, f"{food}.webp")).convert("RGBA")
    out = Image.new("RGBA", (300, 240))
    for n, (x, y) in enumerate(((30, 20), (120, 10), (0, 90), (85, 80), (165, 85))):
        bit = trim(sheet.crop((112 * (n % 6), 0, 112 * (n % 6) + 112, 112)))
        bit.thumbnail((size, size), Image.LANCZOS)
        bit = bit.resize((round(bit.width * size / max(bit.size)), round(bit.height * size / max(bit.size))), Image.LANCZOS)
        out.alpha_composite(bit, (x, y))
    return tinted(out, tint, lambda r, g, b: r > 0) if tint else out


def bowl_of_beans():
    im = load(OUT, "basic-salt.webp")
    im = tinted(im, (238, 214, 168), pale)
    d = ImageDraw.Draw(im)
    rng = np.random.default_rng(4)
    for _ in range(46):
        x, y = rng.normal(100, 24), rng.normal(118, 11)
        d.ellipse((x - 9, y - 6, x + 9, y + 6), fill=(203, 172, 120, 255))
        d.ellipse((x - 8, y - 6, x + 7, y + 3), fill=(246, 230, 196, 255))
    return im


def stand_in(name):
    sauce = lambda f: load(SAUCE, f"{f}.webp")
    own = lambda f: load(OUT, f"basic-{f}.webp")
    return {
        "pepper": lambda: sauce("pepper"),
        "butter": lambda: heaped("butter"),
        "honey": lambda: sauce("honey"),
        "sugar": lambda: main_part(sauce("sugar")),
        "vinegar": lambda: sauce("white-vinegar"),
        "cream": lambda: sauce("cream"),
        "coconutmilk": lambda: sauce("coconut-milk"),
        "sesameoil": lambda: sauce("sesame-oil"),
        "sesame": lambda: tinted(own("salt"), (246, 206, 134), pale),
        "oyster": lambda: tinted(own("soy"), (150, 74, 34), dark),
        "fishsauce": lambda: tinted(own("soy"), (226, 132, 44), dark),
        "thyme": lambda: tinted(sauce("cilantro"), (112, 146, 84), green),
        "oregano": lambda: tinted(sauce("paprika"), (120, 142, 62), red),
        "mustard": lambda: sauce("mustard"),
        "mayo": lambda: sauce("mayo"),
        "paprika": lambda: sauce("paprika"),
        "cumin": lambda: sauce("cumin"),
        "parmesan": lambda: heaped("cheddar", (255, 236, 176)),
        "feta": lambda: heaped("tofu", (255, 253, 246), 92),
        "batter": lambda: tinted(own("salt"), (255, 232, 176), pale),
        "beans": bowl_of_beans,
        "mint": lambda: tinted(sauce("basil"), (96, 190, 128), green),
        "yogurt": lambda: sauce("yogurt"),
        "chilliflakes": lambda: sauce("chilli-flakes"),
        "tahini": lambda: sauce("tahini"),
        "miso": lambda: sauce("peanut-butter"),
        "lemonjuice": lambda: tinted(sauce("white-vinegar"), (255, 226, 84), lambda r, g, b: (b > 90) & (r - b < 90)),
    }[name]()


if __name__ == "__main__":
    waiting = []
    for n, names in enumerate(SHEETS, 1):
        sheet = os.path.join(PAINTED, f"pantry-{n}.png")
        painted = None
        if os.path.exists(sheet):
            kitchens = importlib.import_module("make-cook-kitchens")
            painted = kitchens.pieces(kitchens.clean(load(sheet)))
        for i, name in enumerate(names):
            if not painted:
                waiting.append(name)
            save(framed(painted[i] if painted else stand_in(name)), f"basic-{name}")
    print("stand-ins, waiting for their painting:", ", ".join(waiting) or "none")
