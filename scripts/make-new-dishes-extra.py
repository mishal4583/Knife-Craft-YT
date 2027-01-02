"""The small pictures the new dishes need besides the Codex sheets (make-new-dishes-art.py): a tortilla for the grill, plain sweet potato and apple slices for their trays
(before they go into the batter), and the wheel that cuts a pizza. Made from pictures the game has already; run after make-new-dishes-art.py."""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

COOK = "public/cook/"
opened = lambda n: Image.open(f"{COOK}{n}.webp").convert("RGBA")


def save(im, name):
    im.save(f"{COOK}{name}.webp", quality=90, method=6)
    print(name, im.size)


# the tortilla's stages, one under the other, as the grill's pieces are
strip = opened("st-tortilla")
w, h = strip.width // 4, strip.height
tall = Image.new("RGBA", (w, h * 4))
for i in range(4):
    tall.paste(strip.crop((i * w, 0, i * w + w, h)), (0, i * h))
save(tall, "tortilla")
tray = opened("tray-steak")
pic = Image.new("RGBA", tray.size)
one = strip.crop((0, 0, w, h))
k = tray.width * 0.66 / w
one = one.resize((round(w * k), round(h * k)), Image.LANCZOS)
for dy in (0.2, 0.13, 0.06):
    pic.alpha_composite(one, ((tray.width - one.width) // 2, round(tray.height * (dy + 0.14))))
save(pic, "tray-tortilla")


def recolour(name, out, flesh, rim=None):
    """A tray of round slices in another food's colours: the light and shade stay."""
    im = opened(name)
    a = np.asarray(im).astype(float)
    light = a[..., :3].mean(-1) / 255
    top = np.percentile(light[a[..., 3] > 200], 92)
    k = np.clip(light / top, 0, 1.15)[..., None]
    rgb = np.clip(np.array(flesh) * (0.25 + 0.75 * k), 0, 255)
    if rim is not None:
        dark = np.clip((0.62 - light / top) / 0.3, 0, 1)[..., None]
        rgb = rgb * (1 - dark) + np.array(rim) * (0.5 + 0.5 * k) * dark
    out_im = np.dstack([rgb, a[..., 3]]).astype("uint8")
    save(Image.fromarray(out_im, "RGBA"), out)


recolour("tray-carrot-rounds", "tray-sweetpotato-slice", (250, 190, 96), (150, 62, 84))
recolour("carrot-rounds", "sweetpotato-slice", (250, 190, 96), (150, 62, 84))
recolour("tray-potato-half", "tray-apple-slice", (255, 244, 200))
recolour("potato-half", "apple-slice", (255, 244, 200))

# the pizza wheel: a steel disc, its axle and a wooden handle
S = 4
im = Image.new("RGBA", (220 * S, 220 * S))
d = ImageDraw.Draw(im)
c, r = (78 * S, 142 * S), 62 * S
handle = Image.new("RGBA", im.size)
hd = ImageDraw.Draw(handle)
hd.line([(92 * S, 128 * S), (136 * S, 84 * S)], fill=(92, 84, 78, 255), width=12 * S)
for width, col in ((30, (88, 44, 18)), (24, (176, 100, 46)), (9, (224, 156, 88))):
    off = -4 * S if width == 9 else 0
    hd.line([(136 * S + off, 84 * S + off), (196 * S + off, 24 * S + off)], fill=(*col, 255), width=width * S)
    for p in ((136, 84), (196, 24)):
        q = width * S // 2
        hd.ellipse([p[0] * S + off - q, p[1] * S + off - q, p[0] * S + off + q, p[1] * S + off + q], fill=(*col, 255))
yy, xx = np.mgrid[0 : im.height, 0 : im.width]
far = np.hypot(xx - c[0], yy - c[1]) / r
shine = 0.5 + 0.5 * np.cos(2 * (np.arctan2(yy - c[1], xx - c[0]) + 0.8))
tone = 150 + 88 * shine
tone = np.where(far > 0.93, 236, tone)
disc = np.dstack([tone * 0.98, tone, np.minimum(255, tone * 1.02), np.where(far <= 1, 255, 0)]).astype("uint8")
d.ellipse([c[0] - r - 2 * S, c[1] - r - 2 * S, c[0] + r + 2 * S, c[1] + r + 2 * S], fill=(74, 52, 38, 255))
im.alpha_composite(Image.fromarray(disc, "RGBA"))
im.alpha_composite(handle)
d = ImageDraw.Draw(im)
for q, col in ((15, (74, 52, 38)), (11, (214, 170, 84)), (5, (250, 226, 160))):
    d.ellipse([c[0] - q * S, c[1] - q * S, c[0] + q * S, c[1] + q * S], fill=(*col, 255))
save(im.resize((220, 220), Image.LANCZOS), "tool-cutter")

# ------------------------------------------------------------------ two pieces Codex did not draw: a whole breaded breast, and scrambled egg
import random  # noqa: E402


def cover(patches, size, seed, count):
    """A surface made of many soft-edged patches of a painted one, so nothing repeats."""
    rnd = random.Random(seed)
    out = Image.new("RGBA", size, (0, 0, 0, 0))
    for _ in range(count):
        p = rnd.choice(patches).rotate(rnd.uniform(0, 360), Image.BICUBIC)
        soft = Image.new("L", p.size, 0)
        m = p.width * 0.2
        ImageDraw.Draw(soft).ellipse((m, m, p.width - m, p.height - m), fill=255)
        soft = soft.filter(ImageFilter.GaussianBlur(p.width * 0.07))
        out.paste(p.convert("RGB"), (rnd.randrange(-p.width // 2, size[0] - p.width // 2), rnd.randrange(-p.height // 2, size[1] - p.height // 2)), soft)
    return out


def rounded(surface, alpha, deep):
    """Light from above left over a shape: pale at the top edge, dark at the foot."""
    a = np.asarray(alpha.filter(ImageFilter.GaussianBlur(deep))).astype(float) / 255
    gy, gx = np.gradient(a)
    k = np.clip(1 + (gy * 1.0 + gx * 0.5) * deep * 1.5, 0.5, 1.32)[..., None]
    rgb = np.clip(np.asarray(surface.convert("RGB")).astype(float) * k, 0, 255)
    return Image.fromarray(np.dstack([rgb, np.asarray(alpha).astype(float)]).astype("uint8"), "RGBA")


breast, crumbed = opened("chicken"), opened("chicken-crumbed")
cw, ch = breast.width, breast.height // 4
cutlet = Image.new("RGBA", breast.size)
for row in range(4):
    bits = [crumbed.crop((c * 150 + x, row * 150 + y, c * 150 + x + 44, row * 150 + y + 44)) for c, x, y in ((2, 62, 20), (5, 66, 22), (2, 74, 16), (0, 52, 24), (3, 58, 22))]
    alpha = breast.crop((0, 0, cw, ch)).getchannel("A")
    cutlet.alpha_composite(rounded(cover(bits, (cw, ch), 7 + row, 620), alpha, 9), (0, row * ch))
save(cutlet, "cutlet")
# (the small crumbed pieces themselves are not shown: this script always runs after make-new-dishes-art.py, which makes them again)
for name in ("chicken-crumbed", "tray-chicken-crumbed"):
    Path(f"{COOK}{name}.webp").unlink(missing_ok=True)

omelette = opened("st-omelette")
ow = omelette.width // 4
egg = Image.new("RGBA", (112 * 6, 112 * 4))
for row, stage in enumerate((1, 1, 2, 3)):
    bits = [omelette.crop((stage * ow + x, y, stage * ow + x + 46, y + 46)) for x, y in ((70, 90), (100, 130), (120, 80), (90, 170), (130, 160))]
    for col in range(6):
        rnd = random.Random(31 + col)
        shape = Image.new("L", (112, 112), 0)
        d = ImageDraw.Draw(shape)
        for _ in range(7):
            x, y, r = rnd.gauss(56, 15), rnd.gauss(58, 10), rnd.uniform(13, 21)
            d.ellipse((x - r, y - r * 0.8, x + r, y + r * 0.8), fill=255)
        shape = shape.filter(ImageFilter.GaussianBlur(2.2)).point(lambda v: max(0, min(255, (v - 100) * 5)))
        egg.alpha_composite(rounded(cover(bits, (112, 112), 50 + col, 420), shape, 6), (col * 112, row * 112))
save(egg, "egg-scrambled")

# ------------------------------------------------------------------ what comes out of the oven whole and is sliced on the board (a Wellington, a salmon in pastry)
import importlib  # noqa: E402

SHEETS = "New Dishes Assets/"
WELLINGTON = [(250 + x / 2.5, 180 + y / 2.5) for x, y in (
    (46, 500), (52, 440), (66, 380), (95, 290), (140, 200), (195, 140), (260, 90), (335, 64), (430, 75), (505, 112), (556, 190), (589, 290), (578, 385),
    (524, 455), (445, 540), (350, 600), (252, 648), (190, 660), (120, 630), (70, 590), (50, 545))]
CROUTE = [(1536 + (x - 750) / 1.4453, 1024 + y / 1.4453) for x, y in (
    (794, 372), (806, 310), (832, 258), (868, 212), (905, 182), (950, 173), (1000, 180), (1052, 212), (1104, 272), (1150, 350), (1186, 420), (1199, 462),
    (1188, 492), (1150, 520), (1112, 536), (1070, 520), (980, 482), (880, 440), (820, 408), (798, 388))]


def slice_of(sheet, edge, name):
    """One slice cut out of a painted plate along its own edge."""
    im = Image.open(f"{SHEETS}{sheet}.png").convert("RGBA")
    xs, ys = [p[0] for p in edge], [p[1] for p in edge]
    box = (int(min(xs)) - 3, int(min(ys)) - 3, int(max(xs)) + 4, int(max(ys)) + 4)
    k = 4
    m = Image.new("L", ((box[2] - box[0]) * k, (box[3] - box[1]) * k), 0)
    ImageDraw.Draw(m).polygon([((x - box[0]) * k, (y - box[1]) * k) for x, y in edge], fill=255)
    one = im.crop(box)
    one.putalpha(m.resize(one.size, Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.9)))
    k = 196 / max(one.size)
    one = one.resize((round(one.width * k), round(one.height * k)), Image.LANCZOS)
    out = Image.new("RGBA", (200, 200))
    out.alpha_composite(one, ((200 - one.width) // 2, (200 - one.height) // 2))
    save(out, name)
    # and a few of them in the tray, for the step pictures and the recipe card (as make-bugs2-art.py does for a steak)
    tray = Image.new("RGBA", (280, 191))
    k = min(122 / one.width, 118 / one.height)
    small = one.resize((round(one.width * k), round(one.height * k)), Image.LANCZOS)
    for i in range(3):
        tray.alpha_composite(small, (182 - small.width // 2 - i * 42, 8 + i * 30))
    save(tray, "tray-" + name)


slice_of("plates-5", WELLINGTON, "wellington-slice")
slice_of("plates-7", CROUTE, "croute-slice")
# the whole one on the cutting board, in the outline of the meat in it (as make-cooked-meat-art.py does for a steak)
meat = importlib.import_module("make-cooked-meat-art")
for name, inside in (("wellington", "steak"), ("croute", "salmon")):
    strip = opened("st-" + name)
    meat.board(name, strip.crop((strip.width // 2, 0, strip.width * 3 // 4, strip.height)), inside)
# a pot of green curry: the painted curry's own surface, in the colour of its paste
soup = np.asarray(opened("soup-curry")).astype(float)
light = soup[..., :3] @ (0.3, 0.55, 0.15) / 255
pale, deep = np.array((222, 226, 156.0)), np.array((92, 112, 34.0))
k = np.clip((light - 0.2) / 0.62, 0, 1)[..., None]
green = np.dstack([deep + (pale - deep) * k, soup[..., 3:]]).astype("uint8")
save(Image.fromarray(green, "RGBA"), "soup-green")
# the carrot soup, bright as the carrots are
pale, deep = np.array((255, 176, 72.0)), np.array((196, 78, 8.0))
carrot = np.dstack([deep + (pale - deep) * k, soup[..., 3:]]).astype("uint8")
save(Image.fromarray(carrot, "RGBA"), "soup-carrot")
# the pie's own dish, filled: the souffle's ramekin before it rises, its egg in the colour of a cream sauce
ram = opened("st-souffle")
ram = np.asarray(ram.crop((0, 0, ram.width // 4, ram.height))).astype(float)
yy, xx = np.mgrid[0 : ram.shape[0], 0 : ram.shape[1]]
inside = np.clip((1.04 - np.hypot((xx - 190) / 168, (yy - 165) / 75)) / 0.05, 0, 1)[..., None]
light = (ram[..., :3] @ (0.3, 0.59, 0.11))[..., None] / 205
sauce = np.clip(np.array([243, 228, 196.0]) * light, 0, 255)
ram[..., :3] = ram[..., :3] * (1 - inside) + sauce * inside
save(Image.fromarray(ram.astype("uint8")), "eq-ramekin")

# mashed potato: the falafel's smooth paste in the potato's pale yellow
mix = opened("st-falafelmix")
w = mix.width // 3
paste = mix.crop((w * 2, 0, w * 3, mix.height))
a = np.asarray(paste).astype(float)
# (the median takes the herbs out, the shape of the mash stays)
light = np.asarray(Image.fromarray(a[..., :3].max(-1).astype("uint8")).filter(ImageFilter.MedianFilter(7))).astype(float) / 255
k = np.clip((light - 0.42) / 0.42, 0, 1)[..., None]
a[..., :3] = np.array([206, 158, 78.0]) * (1 - k) + np.array([255, 238, 178.0]) * k
save(Image.fromarray(a.astype("uint8")), "st-mash")
