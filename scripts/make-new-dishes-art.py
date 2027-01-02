"""
THE NEW EQUIPMENT AND THE NEW DISHES (developer 2027-01-01: "add much better real world recipes ... new kind of equipment"; prompts docs/planning/BETTER-DISHES-CODEX-PROMPTS-2027-01-01.md)
New Dishes Assets/*.png -> public/cook/:
  eq-<name>.webp      a piece of equipment: the fryer and its basket, the torch and its flame, the mortar ...
  st-<name>.webp      one dish in its stages, side by side, each in exactly the same place (raw, half, perfect, burnt; or just in, half, done)
  basic-<name>.webp   a kitchen basic in its bowl, like the ones of make-cook-pantry.py
  <look>.webp, tray-<look>.webp   the pieces that go into the fryer, in the same sheets as every other food (make-cook-food-art.py)
  room-pizza-*.webp   the inside of the pizza oven
and src/components/kc/cooking/stationArt.ts: how big each of them is. (The plates are made by make-dish-assets.py and make-cook-dishes.py from scripts/dish-sheets.json.)
Run: py -3 scripts/make-new-dishes-art.py   (needs Pillow, numpy, opencv)
"""
import importlib.util
import os
import random

import cv2
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter

from cook_art import OUT, ROOT, box_of, column, fit, lay, load, save, trim

SRC = os.path.join(ROOT, "New Dishes Assets")
# (five pictures painted later: docs/planning/VISUAL-FIX-CODEX-PROMPTS-2027-01-01.md)
FIX = os.path.join(ROOT, "Visual Fix Assets")
spec = importlib.util.spec_from_file_location("food_art", os.path.join(ROOT, "scripts", "make-cook-food-art.py"))
food_art = importlib.util.module_from_spec(spec)
spec.loader.exec_module(food_art)
spec = importlib.util.spec_from_file_location("pantry", os.path.join(ROOT, "scripts", "make-cook-pantry.py"))
pantry = importlib.util.module_from_spec(spec)
spec.loader.exec_module(pantry)

eq, st = {}, {}


def sheet(name):
    """A sheet without the faint haze Codex left between the pieces (fried-3.png has it everywhere)."""
    a = np.array(load(SRC, name + ".png"))
    low = 120 if name == "fried-3" else 24
    a[..., 3] = np.clip((a[..., 3].astype(int) - low) * 255 / (255 - low - 6), 0, 255).astype("uint8")
    return Image.fromarray(a, "RGBA")


def main_piece(im, least=0.02):
    """Without the specks beside it: every part that is big enough stays."""
    a = np.array(im)
    n, marks, stats, _ = cv2.connectedComponentsWithStats((a[..., 3] > 40).astype("uint8"), connectivity=8)
    big = max(stats[1:, cv2.CC_STAT_AREA])
    keep = np.isin(marks, [i for i in range(1, n) if stats[i, cv2.CC_STAT_AREA] > big * least])
    a[~cv2.dilate(keep.astype("uint8"), np.ones((3, 3), "uint8")).astype(bool), 3] = 0
    return trim(Image.fromarray(a, "RGBA"))


def cell(im, cols, rows, c, r, span=1):
    w, h = im.width / cols, im.height / rows
    return main_piece(im.crop((round(c * w), round(r * h), round((c + span) * w), round((r + 1) * h))))


def whole(im, c, r):
    """A piece of equipment as it was painted: some run a little over the grid's line (the handle of the baking dish, the feet of the fryer), and a cut on the line took that off."""
    a = np.array(im)
    n, marks, stats, mid = cv2.connectedComponentsWithStats((a[..., 3] > 40).astype("uint8"), connectivity=8)
    w, h = im.width / 3, im.height / 3
    mine = [i for i in range(1, n) if stats[i, cv2.CC_STAT_AREA] > 3000 and int(mid[i][0] // w) == c and int(mid[i][1] // h) == r]
    a[~cv2.dilate(np.isin(marks, mine).astype("uint8"), np.ones((3, 3), "uint8")).astype(bool), 3] = 0
    return trim(Image.fromarray(a, "RGBA"))


def equipment(name, im, w):
    im = fit(main_piece(im, 0.2), w)
    save(im, "eq-" + name, 88)
    eq[name] = im.size


def stages(name, ims, w, same=True, foot=False, h=None):
    """`same`: every stage is exactly as wide and as high as the others, so that one can fade into the next; `foot`: it stands (a souffle grows upwards)."""
    ims = [main_piece(i) for i in ims]
    if same:
        W = round(np.median([i.width for i in ims]))
        H = h or round(np.median([i.height for i in ims]))
        ims = [i.resize((W, H), Image.LANCZOS) for i in ims]
    W, H = max(i.width for i in ims), max(i.height for i in ims)
    k = w / W
    size = (w, round(H * k))
    out = Image.new("RGBA", (size[0] * len(ims), size[1]))
    for n, i in enumerate(ims):
        p = i.resize((max(1, round(i.width * k)), max(1, round(i.height * k))), Image.LANCZOS)
        out.alpha_composite(p, (n * size[0] + (size[0] - p.width) // 2, size[1] - p.height if foot else (size[1] - p.height) // 2))
    save(out, "st-" + name, 78)
    st[name] = (len(ims), *size)
    return ims


def tint(im, sat=1.0, light=1.0, rgb=(1, 1, 1)):
    a = im.getchannel("A")
    im = ImageEnhance.Brightness(ImageEnhance.Color(im.convert("RGB")).enhance(sat)).enhance(light)
    px = np.clip(np.array(im).astype(np.float32) * np.array(rgb), 0, 255).astype("uint8")
    out = Image.fromarray(px).convert("RGBA")
    out.putalpha(a)
    return out


# ------------------------------------------------------------------ equipment
e1, e2 = sheet("equipment-1"), sheet("equipment-2")
equipment("fryer", whole(e1, 0, 0), 560)
equipment("basket", whole(e1, 1, 0), 480)
equipment("peel", whole(e1, 2, 0), 520)
torch = np.array(whole(e1, 0, 1).copy())
# the flame ends where the brass nozzle begins: the nozzle is the first warm, dark metal from the left
rgb = torch[..., :3].astype(int)
brass = (torch[..., 3] > 200) & (rgb[..., 0] > rgb[..., 2] + 60) & (rgb.max(2) < 215)
xs = np.flatnonzero(brass.sum(0) > 14)
nx = int(xs[0])
ny = int(np.median(np.flatnonzero(brass[:, nx + 6])))
flame, body = torch.copy(), torch.copy()
# (the nozzle is cut square to its own line, 23 degrees)
y, x = np.mgrid[0 : torch.shape[0], 0 : torch.shape[1]]
side = (x - nx) * np.cos(np.radians(25)) + (y - ny) * np.sin(np.radians(25))
flame[side > -14, 3] = 0
body[side < 0, 3] = 0
equipment("flame", trim(Image.fromarray(flame, "RGBA")), 200)
equipment("torch", main_piece(Image.fromarray(body, "RGBA")), 300)
equipment("coals", cell(e1, 3, 3, 1, 1, 2), 900)
equipment("board", whole(e1, 0, 2), 620)
tart = cell(e1, 3, 3, 1, 2)
equipment("tartpan", tart, 460)
equipment("dish", whole(e1, 2, 2), 520)
equipment("bowl", load(FIX, "mixing-bowl.png"), 620)
for n, (c, r, w) in {"mortar": (0, 0, 560), "pestle": (1, 0, 260), "blender": (2, 0, 330), "blenderlid": (0, 1, 300), "steamer": (1, 1, 540), "steamerlid": (2, 1, 540), "stone": (0, 2, 560),
                     "paella": (1, 2, 620), "glass": (2, 2, 170)}.items():
    equipment(n, whole(e2, c, r) if n == "paella" else cell(e2, 3, 3, c, r), w)

# ------------------------------------------------------------------ dishes in stages
p = sheet("pizza-stages")
dough = [cell(p, 4, 3, c, 0) for c in range(4)]
stages("dough", dough, 440, same=False)
stages("margherita", [cell(p, 4, 3, c, 1) for c in range(4)], 460)
stages("capricciosa", [cell(p, 4, 3, c, 2) for c in range(4)], 460)
b = sheet("baked-stages")
stages("ratatouille", [cell(b, 4, 4, c, 0) for c in range(4)], 440)
stages("parmigiana", [cell(b, 4, 4, c, 2) for c in range(4)], 440)
stages("souffle", [cell(b, 4, 4, c, 3) for c in range(4)], 380, same=False, foot=True)
# Tarte Tatin: the apples in their caramel, without the pastry edge Codex painted round them (it is on top in the real tart, and the tart is turned over at the end)
apples = [cell(b, 4, 4, c, 1) for c in range(4)]
bed = []
for im in apples:
    w, h = im.size
    yy, xx = np.mgrid[0:h, 0:w]
    r = np.hypot((xx - w * 0.5) / (w * 0.408), (yy - h * 0.43) / (h * 0.345))
    a = np.array(im)
    a[..., 3] = np.minimum(a[..., 3], np.clip((1 - r) * 40 + 0.5, 0, 1) * 255).astype("uint8")
    bed.append(trim(Image.fromarray(a, "RGBA")))
stages("apples", bed, 360)
b1 = sheet("basics-1")
pastry = cell(b1, 3, 3, 1, 2)
pastry = pastry.resize((400, 250), Image.LANCZOS)
# (plain: it lines the quiche's tin; the lid of a Tarte Tatin is painted in its four stages)
stages("pastry", [pastry], 400)
lids = load(FIX, "puff-pastry-lid.png")
stages("pastrylid", [cell(lids, 2, 2, c, r) for r in range(2) for c in range(2)], 520)
e = sheet("egg-stages")
for r, n in enumerate(("frittata", "omelette", "okonomiyaki", "egg")):
    stages(n, [cell(e, 4, 4, c, r) for c in range(4)], 440 if r < 3 else 320)
s = sheet("skewers")
for c, n in enumerate(("souvlaki", "tikka", "anticuchos")):
    # (Codex drew them in the middle of the sheet, not in even rows)
    left, right = round(c * s.width / 3), round((c + 1) * s.width / 3)
    rows = [round(y * s.height / 2048) for y in (300, 690, 1085, 1480, 1890)]
    stages(n, [main_piece(s.crop((left, rows[r], right, rows[r + 1])), 0.2) for r in range(4)], 520)
t = sheet("torch-stages")
for r, (n, w) in enumerate((("nigiri", 300), ("brulee", 400), ("pavlova", 400))):
    stages(n, [cell(t, 4, 3, c, r) for c in range(4)], w)
m = sheet("mortar-stages")
for r, n in enumerate(("guacamole", "salsa", "tamtaeng")):
    stages(n, [cell(m, 3, 3, c, r) for c in range(3)], 420)
bl = sheet("blender-stages")
for r, n in enumerate(("batido", "aguafresca")):
    stages(n, [cell(bl, 3, 2, c, r) for c in range(3)], 300)
ri = sheet("rice-stages")
for r, n in enumerate(("paella", "stonerice", "friedrice")):
    stages(n, [cell(ri, 4, 3, c, r) for c in range(4)], 460 if r == 0 else 400)
to = sheet("tortilla-stages")
for r, n in enumerate(("tortilla", "quesadilla")):
    stages(n, [cell(to, 4, 2, c, r) for c in range(4)], 380)

# ------------------------------------------------------------------ basics
b2 = sheet("basics-2")
BASICS = {"egg": (b1, 0, 0), "beatenegg": (b1, 0, 1), "dough": (b1, 1, 1), "olives": (b1, 2, 1), "rice": (b1, 0, 2), "pastry": (b1, 1, 2), "crumbs": (b1, 2, 2),
          "tortilla": (b2, 0, 0), "chips": (b2, 1, 0), "churrodough": (b2, 2, 0), "milk": (b2, 0, 1), "ice": (b2, 1, 1), "chocolate": (b2, 2, 1),
          "custard": (b2, 0, 2), "meringue": (b2, 1, 2), "stickyrice": (b2, 2, 2)}
for n, (sh, c, r) in BASICS.items():
    save(pantry.framed(cell(sh, 3, 3, c, r)), "basic-" + n, 88)
save(fit(cell(b1, 3, 3, 2, 0), 200), "eggshell", 86)

# ------------------------------------------------------------------ the pieces for the fryer
S, M, B = 80, 112, 150
f1, f2, f3 = sheet("fried-1"), sheet("fried-2"), sheet("fried-3")
LEAN, TURNED = food_art.LEAN, food_art.TURNED
FRIED = {
    "zucchini-sticks-battered": (f1, 0, M, TURNED), "salmon-strip-battered": (f1, 2, B, LEAN), "potato-sticks": (f1, 4, M, TURNED), "chicken-crumbed": (f1, 6, B, LEAN),
    "onion-sliced-battered": (f2, 0, B, LEAN), "zucchini-battered": (f2, 2, M, LEAN), "sweetpotato-sticks": (f2, 4, M, TURNED), "churro": (f2, 6, B, TURNED),
    "sweetpotato-slice-battered": (f3, 0, M, LEAN), "broccoli-battered": (f3, 2, M, LEAN), "carrot-sticks-battered": (f3, 4, M, LEAN), "apple-slice-battered": (f3, 6, M, LEAN),
}
for k, (n, (sh, col, size, turns)) in enumerate(FRIED.items()):
    # (the first sweet potato stick and the first churro were painted end on: they look like blocks)
    looks = [food_art.together(column(sh, 8, col + i)) for i in ((1, 1) if n in ("sweetpotato-sticks", "churro") else (0, 1))]
    save(lay(looks, (size, size), turns), n, 88)
    food_art.heap(n, (size, size), 40 + k)

# the souvlaki's plate, painted again with its peppers: a sheet of one cell for make-dish-assets.py and make-cook-dishes.py
plate = trim(load(FIX, "plate-chicken-souvlaki.png"))
plate.thumbnail((480, 480), Image.LANCZOS)
one = Image.new("RGBA", (512, 512))
one.alpha_composite(plate, ((512 - plate.width) // 2, (512 - plate.height) // 2))
one.save(os.path.join(FIX, "sheet-chicken-souvlaki.png"))

# ------------------------------------------------------------------ the pizza oven's inside
for shape, size in (("wide", (1600, 900)), ("tall", (1080, 1920))):
    im = Image.open(os.path.join(FIX if shape == "wide" else SRC, f"pizza-oven-{shape}.png")).convert("RGB")
    im.resize(size, Image.LANCZOS).save(os.path.join(OUT, f"room-pizza-{shape}.webp"), quality=80, method=5)

# ================================================================== the forty-eight further dishes (prompts docs/planning/MORE-DISHES-CODEX-PROMPTS-2027-01-01.md)
def cleaned(name, solid=232):
    """A sheet whose background is not transparent (a pale haze at alpha 50 to 190, grid lines): the food is where the picture is solid, its holes filled, its edge soft."""
    a = np.array(load(SRC, name + ".png"))
    on = cv2.morphologyEx((a[..., 3] >= solid).astype("uint8"), cv2.MORPH_OPEN, np.ones((5, 5), "uint8"))
    lines, _ = cv2.findContours(on, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    full = np.zeros_like(on)
    cv2.drawContours(full, [c for c in lines if cv2.contourArea(c) > 400], -1, 1, -1)
    soft = cv2.GaussianBlur(cv2.erode(full, np.ones((3, 3), "uint8")).astype(np.float32), (0, 0), 1.0)
    a[..., 3] = (np.clip(soft * 1.15, 0, 1) * 255).astype("uint8")
    return Image.fromarray(a, "RGBA")


def without_filling(im, hole, freckles=0):
    """A wrapper with its filling taken out again: one even colour from edge to edge, a fine grain, and the freckles of a corn tortilla. `hole`: middle and half sizes (parts of
    the picture), where the filling lay; the wrapper's own edge stays."""
    a = np.array(im).astype(np.float32)
    h, w = a.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    r = np.hypot((xx - hole[0] * w) / (hole[2] * w), (yy - hole[1] * h) / (hole[3] * h))
    on = (a[..., 3] > 250).astype("uint8")
    inside = cv2.distanceTransform(on, cv2.DIST_L2, 5)
    plain = np.median(a[(r > 1.15) & (inside > w * 0.05)][:, :3], axis=0)
    dice = np.random.default_rng(7)
    soft = lambda s: (lambda n: n / n.std())(cv2.GaussianBlur(dice.normal(size=(h, w)).astype(np.float32), (0, 0), s))
    tone = 1 + 0.018 * soft(w * 0.09) + 0.012 * soft(w * 0.02) + 0.010 * soft(1.1) + 0.03 * (0.5 - yy / h)
    made = plain * tone[..., None]
    for _ in range(freckles):
        x, y, s = dice.uniform(0, w), dice.uniform(0, h), dice.uniform(0.004, 0.011) * w
        spot = np.exp(-(((xx - x) / s) ** 2 + ((yy - y) / (s * 0.8)) ** 2))[..., None]
        made = made * (1 - 0.45 * spot) + np.array([176, 104, 30]) * 0.45 * spot
    k = np.clip((inside - w * 0.035) / (w * 0.035), 0, 1)[..., None]
    a[..., :3] = np.clip(a[..., :3] * (1 - k) + made * k, 0, 255)
    return Image.fromarray(a.astype("uint8"), "RGBA")


def whole_cells(im, cols, rows):
    """The cells of a sheet whose pictures reach over the lines: every solid piece goes, whole, to the cell its middle is in."""
    a = np.array(im)
    count, label, stats, mid = cv2.connectedComponentsWithStats((a[..., 3] > 40).astype("uint8"))
    out = [[np.zeros_like(a) for _ in range(cols)] for _ in range(rows)]
    for n in range(1, count):
        if stats[n, cv2.CC_STAT_AREA] < 60:
            continue
        r, c = min(rows - 1, int(mid[n][1] * rows / a.shape[0])), min(cols - 1, int(mid[n][0] * cols / a.shape[1]))
        here = label == n
        out[r][c][here] = a[here]
    return [[(lambda i: i.crop(i.getbbox()))(Image.fromarray(x, "RGBA")) for x in r] for r in out]


e3 = sheet("equipment-3")
for n, (c, r, w) in {"rollingpin": (0, 0, 420), "mat": (1, 0, 620), "sizzle": (2, 0, 620), "hotpot": (0, 1, 620), "handi": (1, 1, 540), "handilid": (2, 1, 540), "strainer": (0, 2, 360),
                     "paper": (1, 2, 620), "brush": (2, 2, 360)}.items():
    equipment(n, cell(e3, 3, 3, c, r), w)
f1_, f2_, f3_, r1 = sheet("fold-1"), sheet("fold-2"), sheet("fold-3"), sheet("roll-1")
row = lambda sh, r, cols=4, rows=3: [cell(sh, cols, rows, c, r) for c in range(cols)]
for r, n in enumerate(("calzonefold", "wellingtonfold", "croutefold")):
    stages(n, row(f1_, r), 440, same=False)
stages("papillotefold", row(f2_, 0)[:3], 440, same=False)
for r, n in ((1, "samosafold"), (2, "empanadafold")):
    stages(n, row(f2_, r), 380, same=False)
for r, (n, hole) in enumerate((("springrollfold", (0.5, 0.52, 0.4, 0.21)), ("dumplingfold", (0.5, 0.5, 0.36, 0.3)), ("enchiladafold", (0.5, 0.52, 0.5, 0.2)))):
    five = [main_piece(i) for i in row(f3_, r, 5)]
    stages(n, [without_filling(five[0], hole, 70 if n == "enchiladafold" else 0), *five], 380, same=False)
for r, (n, w) in enumerate((("sushiroll", 440), ("kimbaproll", 440), ("onigiri", 340))):
    stages(n, row(r1, r), w, same=False)
b2_, b3_, b4_, ws, ns, sa = sheet("baked-2"), sheet("baked-3"), sheet("baked-4"), cleaned("warm-stages"), sheet("noodle-stages"), cleaned("steamed-and-satay", 236)
stages("calzone", row(b2_, 0), 440)
stages("melanzane", row(b2_, 1), 460)
# (the player's onion is yellow: no purple one in the quiche)
quiche = []
for im in row(b2_, 2):
    a = np.array(im)
    red, green, blue = (a[..., i].astype(np.float32) for i in range(3))
    bright = np.maximum(red, np.maximum(green, blue))[..., None]
    purple = cv2.GaussianBlur(((red > green + 5) & (blue > green - 10) & (bright[..., 0] > 70)).astype(np.float32), (0, 0), 1.6)[..., None]
    purple = np.clip(purple * 1.6, 0, 1)
    pale = np.clip(bright * np.array([1.08, 1.0, 0.72]), 0, 255)
    a[..., :3] = (a[..., :3] * (1 - purple) + pale * purple).astype("uint8")
    quiche.append(Image.fromarray(a, "RGBA"))
stages("quiche", quiche, 440)
for r, (n, w) in enumerate((("wellington", 440), ("croute", 440), ("potpie", 400))):
    stages(n, row(b3_, r), w, same=r < 2, foot=r == 2)
for r, (n, w) in enumerate((("spanakopita", 460), ("enchiladas", 460), ("papillote", 440))):
    stages(n, row(b4_, r), w)
for r, (n, w) in enumerate((("crepe", 420), ("arepa", 280), ("oyakodon", 420), ("naan", 420))):
    stages(n, row(ws, r, 4, 4), w)
for r, n in enumerate(("eggnoodles", "glassnoodles", "ricenoodles", "ricecakes")):
    stages(n, row(ns, r, 4, 4), 420)
p2 = whole_cells(sheet("pounded-2"), 3, 3)
for r, (n, w) in enumerate((("falafelmix", 420), ("fishcakemix", 420), ("crecy", 300))):
    stages(n, p2[r], w)
for c, (n, w) in enumerate((("dumplings", 420), ("satay", 520))):
    stages(n, [cell(sa, 2, 4, c, r) for r in range(4)], w)

b3s, b4s = sheet("basics-3"), sheet("basics-4")
MORE = ("roll", "eggnoodles", "seaweed", "crepebatter", "rounds", "springwrap", "dumplingwrap", "filo", "sweetsour"), (
    "corndough", "chickpeas", "peanut", "ricenoodles", "greencurry", "glassnoodles", "ricecakes", "chillipaste", "curryblock")
for sh, names in zip((b3s, b4s), MORE):
    # (on the first sheet two pictures reach over their cells)
    whole = whole_cells(sh, 3, 3) if sh is b3s else None
    for k, n in enumerate(names):
        save(pantry.framed(whole[k // 3][k % 3] if whole else cell(sh, 3, 3, k % 3, k // 3)), "basic-" + n, 88)

f4, f5 = sheet("fried-4"), sheet("fried-5")
FRIED2 = {
    "croquette": (f4, 0, M, LEAN), "samosa": (f4, 2, B, LEAN), "springroll": (f4, 4, B, TURNED), "falafel": (f4, 6, M, LEAN),
    "empanada": (f5, 0, B, LEAN), "chicken-cube-battered": (f5, 2, M, LEAN), "chicken-cube-crisp": (f5, 4, M, LEAN), "fishcake": (f5, 6, M, LEAN),
}
for k, (n, (sh, col, size, turns)) in enumerate(FRIED2.items()):
    save(lay([food_art.together(column(sh, 8, col + i)) for i in (0, 1)], (size, size), turns), n, 88)
# the twice-fried chicken in its dark red glaze, and the chicken in sweet and sour sauce: the same pieces, glossy
for n, plain, rgb in (("chicken-cube-glazed", "chicken-cube-crisp", (1.02, 0.42, 0.24)), ("chicken-cube-sweetsour", "chicken-cube-battered", (1.06, 0.66, 0.36))):
    im = load(OUT, plain + ".webp")
    a = np.array(im).astype(np.float32)
    light = a[..., :3].mean(-1, keepdims=True)
    shine = np.clip((light - 176) / 60, 0, 1) * 70
    a[..., :3] = np.clip(a[..., :3] * np.array(rgb) * 0.92 + shine, 0, 255)
    save(Image.fromarray(a.astype("uint8"), "RGBA"), n, 88)

# ------------------------------------------------------------------ the roll, cut open like a book
rnd = random.Random(5)


def made_of(patches, size, count):
    """A surface of many soft patches of a painted one, so that nothing repeats."""
    px = np.concatenate([np.asarray(q).reshape(-1, 4) for q in patches])
    out = Image.new("RGBA", size, tuple(int(v) for v in np.median(px[px[:, 3] > 250][:, :3], axis=0)) + (255,))
    for _ in range(count):
        q = rnd.choice(patches).rotate(rnd.uniform(0, 360), Image.BICUBIC)
        soft = Image.new("L", q.size, 0)
        m = q.width * 0.2
        ImageDraw.Draw(soft).ellipse((m, m, q.width - m, q.height - m), fill=255)
        # (never the empty edge of the picture a patch was taken from)
        soft = ImageChops.multiply(soft.filter(ImageFilter.GaussianBlur(q.width * 0.08)), q.getchannel("A").point(lambda v: 255 if v > 250 else 0).filter(ImageFilter.GaussianBlur(1.5)))
        out.paste(q.convert("RGB"), (rnd.randrange(-q.width // 2, size[0] - q.width // 2), rnd.randrange(-q.height // 2, size[1] - q.height // 2)), soft)
    return out


def lit(surface, alpha, deep, much=1.5):
    """Light from above over a shape: pale at its top edge, dark at its foot."""
    a = np.asarray(alpha.filter(ImageFilter.GaussianBlur(deep))).astype(float) / 255
    gy, gx = np.gradient(a)
    k = np.clip(1 + (gy + gx * 0.4) * deep * much, 0.55, 1.22)[..., None]
    rgb = np.clip(np.asarray(surface.convert("RGB")).astype(float) * k, 0, 255)
    return Image.fromarray(np.dstack([rgb, np.asarray(alpha).astype(float)]).astype("uint8"), "RGBA")


stages("rollopen", [load(FIX, "open-roll.png")], 560)
# the sheet of seaweed before the rice is on it: the roll's own seaweed, in the outline of the sheet under the rice
strip = load(OUT, "st-sushiroll.webp")
n, rw, rh = st["sushiroll"]
flat, rolled = strip.crop((0, 0, rw, rh)), strip.crop((2 * rw, 0, 3 * rw, rh))
mid = rolled.crop(rolled.getbbox())
green = [mid.crop((int(mid.width * x), int(mid.height * 0.3), int(mid.width * x) + 60, int(mid.height * 0.3) + 60)) for x in (0.2, 0.4, 0.6)]
nori = lit(made_of(green, (rw, rh), 360), flat.getchannel("A"), 6, 0.7)
save(nori, "st-nori", 90)
st["nori"] = (1, rw, rh)

# ================================================================== everything lies as the camera sees it (developer 2027-01-01: "the pan is not properly kept on the table ... the
# wooden tawa like thing is not properly placed"): the kitchen is seen from the front and above, so what is flat is wider than deep, and a dish stands straight. Some sheets were painted
# from straight above or turned; here they are laid flat, and the food of a turned baking dish goes into the straight dish it was filled in.
def cells(n):
    k, w, h = st[n]
    strip = load(OUT, f"st-{n}.webp")
    return [strip.crop((i * w, 0, i * w + w, h)) for i in range(k)]


def lay_flat(n, squash, swap=None, size=None):
    """`squash`: how deep each stage is now; `swap`: a better picture for a stage; `size`: how big a stage is now. All of them stand in the middle, in a picture as high as the highest."""
    k, w, _ = st[n]
    made = []
    for i, c in enumerate(cells(n)):
        c = (swap or {}).get(i, c)
        c = c.crop(c.getbbox())
        s = (size or {}).get(i, 1)
        made.append(c.resize((min(w, round(c.width * s)), round(c.height * s * squash.get(i, 1))), Image.LANCZOS))
    h = max(c.height for c in made) + 4
    out = Image.new("RGBA", (w * k, h))
    for i, c in enumerate(made):
        out.alpha_composite(c, (i * w + (w - c.width) // 2, (h - c.height) // 2))
    save(out, "st-" + n, 86)
    st[n] = (k, w, h)


def texture(im, outline):
    """`im`'s surface in another outline."""
    a = im.resize(outline.size, Image.LANCZOS)
    a.putalpha(outline.getchannel("A"))
    return a


FLAT = 0.68
disc = cells("empanadafold")[0]
disc = disc.crop(disc.getbbox())
corn = cells("tortilla")[0]
corn = corn.crop(corn.getbbox())
wide = lambda im, w: im.resize((w, w), Image.LANCZOS)
sheet_ = cells("croutefold")[0]
sheet_ = sheet_.crop(sheet_.getbbox())
sheet_ = sheet_.crop((40, 30, sheet_.width - 40, sheet_.height - 30))
square = cells("springrollfold")[0]
square = square.crop(square.getbbox())
lay_flat("enchiladafold", {0: FLAT, 1: FLAT, 2: 0.84, 3: 0.9}, {0: wide(corn, 362)})
lay_flat("dumplingfold", {0: FLAT, 1: FLAT, 2: 0.84}, {0: wide(disc, 362)})
lay_flat("springrollfold", {0: FLAT, 1: FLAT, 2: 0.74, 3: 0.84, 4: 0.9}, {0: texture(tint(sheet_, 0.72, 1.02), square)})
lay_flat("empanadafold", {0: FLAT, 1: FLAT})
for n in ("wellingtonfold", "croutefold"):
    lay_flat(n, {0: 0.72, 1: 0.78, 2: 0.88})
for n in ("sushiroll", "kimbaproll"):
    lay_flat(n, {0: FLAT, 1: FLAT})
lay_flat("nori", {0: FLAT})
st["nori"] = (1, *load(OUT, "st-nori.webp").size)
# (a ball of dough is half as wide as the base it is rolled into)
lay_flat("dough", {}, size={0: 0.66, 1: 0.88})


def into(n, vessel, inside, food_of, reach=1.0):
    """The food of every stage, out of the dish it was painted in and into `vessel`: the oval it fills goes onto the oval `inside` (cx, cy, rx, ry, parts of the picture)."""
    pot = load(OUT, f"eq-{vessel}.webp")
    W, H = pot.size
    tx, ty, rx, ry = inside[0] * W, inside[1] * H, inside[2] * W, inside[3] * H
    ims = cells(n)
    # (one oval for all the stages: they were painted alike, and the burnt one is hard to see)
    found = []
    for c in ims[:3]:
        m = food_of(np.array(c).astype(np.float32)).astype("uint8")
        m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5), "uint8"))
        m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((21, 21), "uint8"))
        k, marks, stats, _ = cv2.connectedComponentsWithStats(m)
        big = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
        pts = np.argwhere(marks == big)[:, ::-1].astype(np.float32)
        found.append(cv2.fitEllipse(cv2.convexHull(pts)))
    (cx, cy), (d1, d2), turn = sorted(found, key=lambda e: e[1][1])[1]
    print(" ", n, "was turned", round(turn - 90, 1), "degrees")
    a = np.radians(turn - 90)
    a = (a + np.pi / 2) % np.pi - np.pi / 2
    R = np.array([[np.cos(a), np.sin(a)], [-np.sin(a), np.cos(a)]])
    M = np.diag([rx / (d2 / 2 * reach), ry / (d1 / 2 * reach)]) @ R
    shift = np.array([tx, ty]) - M @ np.array([cx, cy])
    yy, xx = np.mgrid[0:H, 0:W]
    edge = np.clip((1 - np.hypot((xx - tx) / rx, (yy - ty) / ry)) * rx / 2.2 + 0.5, 0, 1)
    # (a little shade where the food meets the wall)
    deep = 1 - 0.34 * np.clip((np.hypot((xx - tx) / rx, (yy - ty) / ry) - 0.86) / 0.14, 0, 1)
    out = Image.new("RGBA", (W * len(ims), H))
    for i, c in enumerate(ims):
        px = np.array(c).astype(np.float32)
        px[..., :3] *= px[..., 3:] / 255
        # (the turned food comes out finer than the net it is drawn on)
        f = cv2.warpAffine(px, np.hstack([M, shift[:, None]]), (W, H), flags=cv2.INTER_AREA if M[0, 0] < 0.6 else cv2.INTER_CUBIC)
        al = np.clip(f[..., 3], 0, 255)
        f[..., :3] = np.clip(f[..., :3] / np.maximum(al[..., None], 1) * 255, 0, 255) * deep[..., None]
        f[..., 3] = al * edge
        one = pot.copy()
        one.alpha_composite(Image.fromarray(np.clip(f, 0, 255).astype("uint8"), "RGBA"))
        out.alpha_composite(one, (i * W, 0))
    save(out, "st-" + n, 84)
    st[n] = (len(ims), W, H)


colour = lambda a: (a[..., :3].max(-1) - a[..., :3].min(-1)) / np.maximum(a[..., :3].max(-1), 1)
for n in ("ratatouille", "parmigiana", "melanzane", "enchiladas"):
    into(n, "dish", (0.51, 0.422, 0.368, 0.328), lambda a: (a[..., 3] > 200) & (colour(a) > 0.5))
into("quiche", "tartpan", (0.5, 0.45, 0.428, 0.385), lambda a: (a[..., 3] > 200) & (a[..., :3].max(-1) > 165))

# the dumplings in the steamer are the ones that were folded (and that are served): six half moons, two rows; Codex had drawn round buns
moon = cells("dumplingfold")[5]
moon = moon.crop(moon.getbbox())
moon = moon.resize((166, round(166 * moon.height / moon.width)), Image.LANCZOS)
steamed = [tint(moon), tint(moon, 0.72, 1.04, (1.02, 0.99, 0.97)), tint(moon, 0.5, 1.08, (1.04, 0.985, 0.965)), tint(moon, 0.9, 0.84, (1.04, 0.96, 0.84))]
SIX = [(x, y) for y in (0, 56) for x in (8, 127, 246)]
out = Image.new("RGBA", (420 * 4, moon.height + 62))
for i, one in enumerate(steamed):
    for n, (x, y) in enumerate(SIX):
        # (the front row stands before the back one: a little shade between them)
        dark = tint(one, 1, 0.55)
        dark.putalpha(dark.getchannel("A").point(lambda v: v * 0.45))
        out.alpha_composite(dark.filter(ImageFilter.GaussianBlur(3)), (i * 420 + x + 2, y + 4))
        out.alpha_composite(one if n % 2 else one.transpose(Image.FLIP_LEFT_RIGHT), (i * 420 + x, y))
save(out, "st-dumplings", 84)
st["dumplings"] = (4, 420, out.height)

# the peel lies on the worktop: its handle to the right, and as thick as a board
peel = load(OUT, "eq-peel.webp").rotate(90, expand=True, resample=Image.BICUBIC)
peel = peel.resize((760, round(760 * peel.height / peel.width * 0.49)), Image.LANCZOS)
thick = 13
under = tint(peel, 1.0, 0.5)
lies = Image.new("RGBA", (peel.width, peel.height + thick))
for y in range(thick, 0, -1):
    lies.alpha_composite(under, (0, y))
lies.alpha_composite(peel, (0, 0))
save(lies, "eq-peel", 88)
eq["peel"] = lies.size

# the stone bowl without its wooden board: on the flame only the stone stands (the board is for the guest's table)
bowl = load(OUT, "eq-stone.webp")
a = np.array(bowl)
# (its outline, read off the picture: the round rim, and the wall down to its foot)
rim = cv2.ellipse2Poly((278, 110), (247, 110), 0, 0, 360, 4)
wall = np.array([(32, 110), (34, 150), (44, 196), (60, 238), (84, 284), (112, 316), (134, 338), (150, 358), (178, 374), (222, 384), (280, 387), (338, 384), (384, 374), (410, 358), (424, 338), (446, 316), (474, 284), (498, 238), (514, 196), (524, 150), (525, 110)])
mask = np.zeros(a.shape[:2], "uint8")
cv2.fillPoly(mask, [rim.astype(np.int32)], 255)
cv2.fillPoly(mask, [wall.astype(np.int32)], 255)
mask = cv2.GaussianBlur(cv2.erode(mask, np.ones((3, 3), "uint8")), (0, 0), 0.9)
a[..., 3] = np.minimum(a[..., 3], mask)
bowl = trim(Image.fromarray(a, "RGBA"))
save(bowl, "eq-stone", 90)
eq["stone"] = bowl.size
print("peel", lies.size, "stone", bowl.size)
# (two that make-new-dishes-extra.py makes from these: mashed potato, and the pie dish before its lid)
st["mash"] = (1, 420, 289)
eq["ramekin"] = (380, 374)

lines = ["/** How big the pictures of the cooking stations are (public/cook/eq-*.webp, st-*.webp). Written by scripts/make-new-dishes-art.py: do not edit by hand. */",
         "export const EQUIPMENT = {"]
lines += [f"  {n}: [{w}, {h}]," for n, (w, h) in eq.items()]
lines += ["} as const;", "export type EquipmentId = keyof typeof EQUIPMENT;", "/** Stages side by side: how many, and the size of one. */", "export const STAGES = {"]
lines += [f"  {n}: [{k}, {w}, {h}]," for n, (k, w, h) in st.items()]
lines += ["} as const;", "export type StageSet = keyof typeof STAGES;"]
open(os.path.join(ROOT, "src", "components", "kc", "cooking", "stationArt.ts"), "w", encoding="utf8", newline="").write("\n".join(lines) + "\n")
print(len(eq), "pieces of equipment,", len(st), "stage sets,", len(BASICS), "basics,", len(FRIED), "fried pieces")
