"""
THE STOVE'S PICTURES, part 1 of 3 (real cooking, developer 2026-12-24; plan docs/planning/REAL-COOKING-PLAN-V2-2026-12-24.md) -> public/cook/

From art the game already owns (Festival competition assets/): the whole steaks in the stages raw, cooking, cooked, burnt; the wok,
the char-grill (the festival's steel hob with coals under iron bars), the plate, steam and smoke. Then part 2, scripts/make-cook-line-art.py: Codex's first
sheets (Cook Assets/) and the restaurant's cooking line; part 3, scripts/make-cook-food-art.py: every other food, the oven, the bowl and the trays.

Run: py -3 scripts/make-cook-art.py && py -3 scripts/make-cook-line-art.py && py -3 scripts/make-cook-food-art.py   (needs Pillow, numpy)
"""
import os
import random

from PIL import Image, ImageDraw, ImageFilter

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
sheet([[fit(trim(steaks[s]), 240)] for s in STAGES], "steak", (248, 172))


# ---------------------------------------------------------------- cookware
save(fit(trim(load(FEST, "gameplay_fix", "asian", "cookware_wok.png")), 620), "wok", 90)

# the hob's dark plate becomes glowing coals under iron bars, in the hob's own perspective
hob = trim(load(FEST, "01_burger_festival", "equipment", "station_grill_empty.png"))
hob = fit(hob, 760)
W, H = hob.size
quad = [(0.150, 0.092), (0.850, 0.092), (0.905, 0.672), (0.095, 0.672)]  # the plate's corners (tl, tr, br, bl), measured on the picture


def at(u, v):
    tl, tr, br, bl = quad
    x = (1 - v) * ((1 - u) * tl[0] + u * tr[0]) + v * ((1 - u) * bl[0] + u * br[0])
    y = (1 - v) * ((1 - u) * tl[1] + u * tr[1]) + v * ((1 - u) * bl[1] + u * br[1])
    return x * W, y * H


k = 2
bed = Image.new("RGB", (W * k, H * k), (38, 14, 8))
d = ImageDraw.Draw(bed)
rr = random.Random(5)
for _ in range(520):
    x, y = at(rr.random(), rr.random())
    r = rr.uniform(7, 19)
    hot = rr.random()
    col = (255, 178, 58) if hot > 0.86 else (242, 98, 22) if hot > 0.5 else (150, 38, 12) if hot > 0.22 else (64, 24, 16)
    d.ellipse(((x - r) * k, (y - r * 0.6) * k, (x + r) * k, (y + r * 0.6) * k), fill=col)
bed = bed.filter(ImageFilter.GaussianBlur(4 * k))
d = ImageDraw.Draw(bed)
BARS = 13
for i in range(BARS + 1):
    u = i / BARS
    (x0, y0), (x1, y1) = at(u, 0), at(u, 1)
    w0, w1 = 5.0, 7.4
    for grow, col, off in ((2.6, (16, 11, 10), 2.0), (0.0, (70, 62, 60), 0.0), (-3.4, (150, 138, 130), -1.0)):
        a, b = (w0 + grow) * k, (w1 + grow) * k
        d.polygon([((x0 + off) * k - a, y0 * k), ((x0 + off) * k + a, y0 * k), ((x1 + off) * k + b, y1 * k), ((x1 + off) * k - b, y1 * k)], fill=col)
for v in (0.0, 0.5, 1.0):
    (x0, y0), (x1, y1) = at(0, v), at(1, v)
    d.line([(x0 * k, y0 * k), (x1 * k, y1 * k)], fill=(44, 38, 37), width=9 * k)
    d.line([(x0 * k, (y0 - 2) * k), (x1 * k, (y1 - 2) * k)], fill=(112, 102, 97), width=2 * k)
bed = bed.resize((W, H), Image.LANCZOS).convert("RGBA")
mask = Image.new("L", (W * k, H * k), 0)
ImageDraw.Draw(mask).polygon([(x * k, y * k) for x, y in (at(0, 0), at(1, 0), at(1, 1), at(0, 1))], fill=255)
bed.putalpha(mask.resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.2)))
grill = hob.copy()
grill.alpha_composite(bed)
save(grill, "grill", 90)
print("grill", grill.size)

# ---------------------------------------------------------------- the counter
save(fit(trim(load(FEST, "00_shared", "trays_containers", "dinner_plate_gold_rim.png")), 520), "plate", 90)
save(fit(trim(load(FEST, "00_shared", "effects", "steam_wisp.png")), 160), "steam", 80)
save(fit(trim(load(FEST, "00_shared", "effects", "cooking_smoke.png")), 200), "smoke", 80)

total = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
print(f"public/cook: {len(os.listdir(OUT))} files, {total // 1024} KB")
