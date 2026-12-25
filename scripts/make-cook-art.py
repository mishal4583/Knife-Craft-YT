"""
THE STOVE'S PICTURES, part 1 of 3 (real cooking, developer 2026-12-24; plan docs/planning/REAL-COOKING-PLAN-V2-2026-12-24.md) -> public/cook/

From art the game already owns (Festival competition assets/): the whole steaks in the stages raw, cooking, cooked, burnt; the plate, steam and smoke. Then
make-cook-line-art.py (Codex's first loose vegetables and meat strips) and make-cook-food-art.py (every other food, the bowl, the food waiting on the counter).
The kitchens themselves (walls, stoves, pans, trays, counters: six of them) are make-cook-kitchens.py.

Run: py -3 scripts/make-cook-art.py && py -3 scripts/make-cook-line-art.py && py -3 scripts/make-cook-food-art.py   (needs Pillow, numpy)
"""
import os

from PIL import Image

from cook_art import toon

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FEST = os.path.join(ROOT, "Festival competition assets")
OWN = os.path.join(ROOT, "Cook Assets")
OUT = os.path.join(ROOT, "public", "cook")
STAGES = ("raw", "cooking", "cooked", "burnt")
os.makedirs(OUT, exist_ok=True)


def load(*parts):
    return Image.open(os.path.join(*parts)).convert("RGBA")


def trim(im, pad=2):
    box = im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
    if not box:
        return im
    x0, y0, x1, y1 = box
    return im.crop((max(0, x0 - pad), max(0, y0 - pad), min(im.width, x1 + pad), min(im.height, y1 + pad)))


def fit(im, w, h=None):
    k = w / im.width if h is None else min(w / im.width, h / im.height)
    return im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)


def save(im, name, q=88):
    own = os.path.join(OWN, name + ".png")
    if os.path.exists(own):
        im = fit(trim(Image.open(own).convert("RGBA")), im.width)
    im.save(os.path.join(OUT, name + ".webp"), quality=q, method=6)
    return im


def sheet(rows, name, cell):
    """rows[stage][variant] -> one picture, a row a stage; the canvas draws cells from it."""
    cols = max(len(r) for r in rows)
    S = Image.new("RGBA", (cols * cell[0], len(rows) * cell[1]))
    for j, r in enumerate(rows):
        for i, im in enumerate(r):
            im = fit(im, cell[0] - 4, cell[1] - 4) if (im.width > cell[0] - 4 or im.height > cell[1] - 4) else im
            S.alpha_composite(im, (i * cell[0] + (cell[0] - im.width) // 2, j * cell[1] + (cell[1] - im.height) // 2))
    save(S, name)
    print(f"{name}: {cols} x {len(rows)} cells of {cell[0]} x {cell[1]}")


# ---------------------------------------------------------------- steak
steaks = {s: load(FEST, "gameplay", "bbq", f"meat_steak_{s}.png") for s in STAGES}
sheet([[toon(fit(trim(steaks[s]), 240))] for s in STAGES], "steak", (248, 172))


# ---------------------------------------------------------------- the counter
plate = load(FEST, "00_shared", "trays_containers", "dinner_plate_gold_rim.png")
plate.putalpha(plate.getchannel("A").point(lambda v: max(0, min(255, (v - 170) * 4))))  # (without the pale glow painted round it)
save(fit(trim(plate), 520), "plate", 90)
save(fit(trim(load(FEST, "00_shared", "effects", "steam_wisp.png")), 160), "steam", 80)
save(fit(trim(load(FEST, "00_shared", "effects", "cooking_smoke.png")), 200), "smoke", 80)

total = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
print(f"public/cook: {len(os.listdir(OUT))} files, {total // 1024} KB")
