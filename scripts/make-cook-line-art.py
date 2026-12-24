"""
THE STOVE'S PICTURES, part 2 of 3: THE RESTAURANT'S COOKING LINE (developer 2026-12-24: "matching to a real restaurant and our restaurant kitchen in the map as
well as our kitchen cutting area") -> public/cook/

  - the wall and the counter are the cutting kitchen's own painting (Landscape Backdrops Assets/true-landscape/TL-kitchen-04), under a steel hood like the map's;
  - the range is the map's: a full-width stainless line with a back guard, a built-in char-grill, black star grates, red knobs and oven doors;
  - Codex's sheets (Cook Assets/pans-sheet, veg-sheet, strips-sheet.png) give the frying pan and the loose vegetables and meat strips, raw to burnt;
Run after scripts/make-cook-art.py and before make-cook-food-art.py:  py -3 scripts/make-cook-line-art.py   (needs Pillow, numpy)
"""
import os
import random

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter

from cook_art import CODEX, FEST as KIT, INK, OUT, ROOT, cells, fit, load, save, trim

FEST = os.path.join(KIT, "00_shared")

# ---------------------------------------------------------------- Codex's sheets
pans = load(CODEX, "pans-sheet.png")
save(fit(trim(pans.crop((0, 0, 1024, 1024))), 640), "pan", 90)


save(fit(trim(pans.crop((1024, 0, 2048, 1024))), 620), "pot", 90)
veg = load(CODEX, "veg-sheet.png")
strips = load(CODEX, "strips-sheet.png")
veg2 = load(CODEX, "veg2-sheet.png")
FOODS = {
    "carrot": (veg, 8, (0, 1), (112, 112), ((0, 0), (0, 1), (-40, 0))),
    "pepper": (veg, 8, (2, 3), (112, 112), ((0, 0), (0, 1), (60, 0))),
    "garlic": (veg, 8, (4, 5), (72, 72), ((0, 0), (0, 1), (50, 0))),
    "ginger": (veg, 8, (6, 7), (80, 80), ((0, 0), (0, 1), (-45, 0))),
    "steak-strip": (strips, 4, (0, 1), (150, 150), ((0, 0), (0, 1), (-32, 0))),
    "chicken-strip": (strips, 4, (2, 3), (150, 150), ((0, 0), (0, 1), (-32, 0))),
    "mushroom": (veg2, 4, (0, 1), (104, 104), ((0, 0), (0, 1), (35, 0))),
    "springonion": (veg2, 4, (2, 3), (72, 72), ((0, 0), (0, 1), (40, 0))),
}
for name, (sheet, cols, picks, cell, turns) in FOODS.items():
    save(cells(sheet, cols, picks, cell, turns), name, 90)


def warm(im, amount=0.55):
    """The festival metal is a little lilac; the restaurant's steel is lit by warm lamps. Greys only: flames, coals and the red knobs keep their colour."""
    a = np.array(im).astype(float)
    grey = a[:, :, :3].mean(2, keepdims=True)
    spread = a[:, :, :3].max(2, keepdims=True) - a[:, :, :3].min(2, keepdims=True)
    k = np.clip(1 - (spread - 34) / 40, 0, 1) * amount
    a[:, :, :3] = a[:, :, :3] * (1 - k) + grey * np.array([1.06, 0.985, 0.91]) * k
    return Image.fromarray(np.clip(a, 0, 255).astype("uint8"), "RGBA")


# ---------------------------------------------------------------- stainless steel
rng = np.random.default_rng(4)


def steel(w, h, back, front, pools=(), brush=5.0, long=70):
    """Brushed stainless: from `back` (far) to `front` (near), fine streaks along the line, and warm pools of lamplight."""
    y = np.linspace(0, 1, h)[:, None, None]
    im = (1 - y) * np.array(back, float) + y * np.array(front, float)
    im = np.repeat(im, w, 1)
    n = rng.normal(0, 1, (h, w + long * 2))
    kern = np.ones(long) / long
    n = np.apply_along_axis(lambda r: np.convolve(r, kern, "same"), 1, n)[:, long:long + w]
    n = n / n.std()
    im += (n * brush)[:, :, None]
    x = np.linspace(0, 1, w)[None, :, None]
    for cx, width, power, colour in pools:
        g = np.exp(-(((x - cx) / width) ** 2)) * power * (0.55 + 0.45 * y)
        im += (np.array(colour, float) - im) * np.clip(g, 0, 1)
    return Image.fromarray(np.clip(im, 0, 255).astype("uint8")).convert("RGBA")


WARM, COOL = (255, 218, 184), (236, 228, 224)
top = steel(1200, 360, (142, 128, 116), (196, 180, 164), ((0.1, 0.07, 0.5, WARM), (0.36, 0.09, 0.35, COOL), (0.62, 0.07, 0.55, WARM), (0.9, 0.08, 0.35, COOL)))
save(top, "steel-top", 86)

# ---------------------------------------------------------------- the front of the range: a rolled lip, the control panel with red knobs, an oven door or two cupboards
stove = load(FEST, "cooking_equipment", "gas_stove_double.png")
stove = stove.crop(stove.getbbox())
KX, KY, KR = 262, 475, 55  # the painted knob
knob = stove.crop((KX - KR, KY - KR, KX + KR, KY + KR))
ring = Image.new("L", (KR * 8, KR * 8), 0)
ImageDraw.Draw(ring).ellipse((8, 8, KR * 8 - 8, KR * 8 - 8), fill=255)
knob.putalpha(ImageChops.multiply(knob.getchannel("A"), ring.resize(knob.size, Image.LANCZOS)))


def bevel(base, box, r, light=70, dark=90, ink=3, lift=1):
    """A panel pressed into (lift=-1) or standing out of (lift=1) the steel."""
    k = 3
    x0, y0, x1, y1 = [v * k for v in box]
    size = (base.width * k, base.height * k)
    for off, colour, alpha in ((2.2 * lift, (20, 12, 8), dark), (-2.2 * lift, (255, 244, 222), light)):
        L = Image.new("L", size, 0)
        ImageDraw.Draw(L).rounded_rectangle((x0 + off * k, y0 + off * k, x1 + off * k, y1 + off * k), r * k, outline=alpha * 2 if alpha < 128 else 255, width=4 * k)
        L = L.resize(base.size, Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.6))
        lay = Image.new("RGBA", base.size, colour + (0,))
        lay.putalpha(L)
        base.alpha_composite(lay)
    line = Image.new("RGBA", size)
    ImageDraw.Draw(line).rounded_rectangle((x0, y0, x1, y1), r * k, outline=INK + (255,), width=ink * k)
    base.alpha_composite(line.resize(base.size, Image.LANCZOS))


def bar(base, x0, x1, y, t):
    """A round steel handle on two posts."""
    k = 3
    im = Image.new("RGBA", (base.width * k, base.height * k))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((x0 * k, (y + t * 0.9) * k, x1 * k, (y + t * 2.1) * k), t * k / 2, fill=(20, 12, 8, 90))
    for px in (x0 + t, x1 - t * 2):
        d.rectangle((px * k, (y - t * 0.2) * k, (px + t) * k, (y + t * 1.2) * k), fill=(120, 106, 96, 255), outline=INK + (255,), width=2 * k)
    d.rounded_rectangle((x0 * k, y * k, x1 * k, (y + t) * k), t * k / 2, fill=(196, 182, 168, 255), outline=INK + (255,), width=3 * k)
    d.rounded_rectangle(((x0 + 5) * k, (y + t * 0.2) * k, (x1 - 5) * k, (y + t * 0.45) * k), t * k / 6, fill=(255, 246, 228, 235))
    base.alpha_composite(im.resize(base.size, Image.LANCZOS))


def front(kind, W=600, H=330):
    LIP, PANEL = 34, 104
    im = steel(W, H, (178, 160, 144), (128, 112, 100), ((0.16, 0.1, 0.42, WARM), (0.8, 0.12, 0.3, COOL)), brush=4)
    # the rolled front edge of the worktop
    lip = steel(W, LIP, (240, 226, 206), (140, 122, 108), ((0.2, 0.12, 0.7, WARM), (0.75, 0.1, 0.6, (255, 250, 240))), brush=3)
    im.paste(lip, (0, 0))
    shade = Image.new("L", (W, H), 0)
    ImageDraw.Draw(shade).rectangle((0, LIP, W, LIP + 16), fill=150)
    ImageDraw.Draw(shade).rectangle((0, LIP + PANEL, W, LIP + PANEL + 12), fill=150)
    dark = Image.new("RGBA", (W, H), (26, 14, 8, 0))
    dark.putalpha(shade.filter(ImageFilter.GaussianBlur(6)))
    im.alpha_composite(dark)
    d = ImageDraw.Draw(im)
    for y in (LIP, LIP + PANEL):
        d.line([(0, y), (W, y)], fill=INK + (255,), width=4)
        d.line([(0, y + 4), (W, y + 4)], fill=(255, 240, 214, 90), width=2)
    one = fit(knob, 74)
    for i in range(4):
        im.alpha_composite(one, (round(W * (i + 0.5) / 4 - 37), LIP + 16))
    y0 = LIP + PANEL + 20
    if kind == "oven":
        bevel(im, (26, y0, W - 26, H + 40), 16)
        glass = (110, y0 + 66, W - 110, H - 22)
        g = Image.new("RGBA", im.size)
        ImageDraw.Draw(g).rounded_rectangle(glass, 12, fill=(44, 24, 14, 255))
        warm = Image.new("RGBA", im.size)
        wd = ImageDraw.Draw(warm)
        wd.ellipse((W * 0.26, y0 + 70, W * 0.74, H + 60), fill=(255, 150, 40, 190))
        warm = warm.filter(ImageFilter.GaussianBlur(24))
        warm.putalpha(ImageChops.multiply(warm.getchannel("A"), g.getchannel("A")))
        im.alpha_composite(g)
        im.alpha_composite(warm)
        shine = Image.new("RGBA", im.size)
        ImageDraw.Draw(shine).polygon([(170, y0 + 66), (240, y0 + 66), (196, H - 22), (126, H - 22)], fill=(255, 236, 196, 60))
        im.alpha_composite(shine)
        bevel(im, glass, 12, lift=-1)
        bar(im, 70, W - 70, y0 + 20, 22)
    else:
        for a, b in ((22, W / 2 - 8), (W / 2 + 8, W - 22)):
            bevel(im, (a, y0, b, H + 40), 12)
            bar(im, a + 60, b - 60, y0 + 24, 18)
    d.line([(1, 0), (1, H)], fill=INK + (255,), width=4)
    d.line([(W - 2, 0), (W - 2, H)], fill=INK + (255,), width=4)
    return im


save(front("oven"), "front-oven", 88)
save(front("doors"), "front-doors", 88)

# the guard along the back of the worktop
guard = steel(1200, 70, (206, 190, 172), (150, 134, 120), ((0.12, 0.07, 0.6, WARM), (0.5, 0.08, 0.35, COOL), (0.84, 0.07, 0.6, WARM)), brush=4)
d = ImageDraw.Draw(guard)
for i in range(60):
    x = i * 20 + 5
    if i % 15 in (0, 14):
        continue
    d.rounded_rectangle((x, 20, x + 9, 48), 4, fill=(58, 42, 34, 255))
    d.line([(x + 9, 24), (x + 9, 46)], fill=(255, 240, 214, 150), width=2)
d.line([(0, 1), (1200, 1)], fill=INK + (255,), width=4)
d.line([(0, 5), (1200, 5)], fill=(255, 246, 226, 220), width=3)
d.line([(0, 68), (1200, 68)], fill=INK + (255,), width=4)
save(guard, "guard", 88)

# ---------------------------------------------------------------- one gas ring, taken out of the hob: its black tray and star grate only
MID = 265
half = stove.crop((0, 0, MID, stove.height))
one = Image.new("RGBA", (MID * 2, stove.height))
one.alpha_composite(half)
one.alpha_composite(half.transpose(Image.FLIP_LEFT_RIGHT), (MID, 0))
mask = Image.new("L", one.size, 0)
d = ImageDraw.Draw(mask)
d.rectangle((150, 200, MID * 2 - 150, 262), fill=255)
d.polygon([(146, 250), (MID * 2 - 146, 250), (MID * 2 - 124, 368), (MID * 2 - 134, 384), (134, 384), (124, 368)], fill=255)
rgb = np.array(one.convert("RGB")).astype(int)
# above the tray only the black iron and the flame stay, never the hob's own steel
light = (rgb.min(2) > 118) & (np.arange(one.height)[:, None] < 262)
m = np.array(mask)
m[light] = 0
mask = Image.fromarray(m.astype("uint8")).filter(ImageFilter.GaussianBlur(0.8))
one.putalpha(ImageChops.multiply(one.getchannel("A"), mask))
ring_on = warm(trim(one), 0.85)
save(ring_on, "ring", 92)
off = np.array(ring_on).astype(int)
yy, xx = np.mgrid[0:off.shape[0], 0:off.shape[1]]
cap = ((xx / off.shape[1] - 0.5) / 0.27) ** 2 + ((yy / off.shape[0] - 0.5) / 0.42) ** 2 < 1
grey = off[:, :, :3].mean(2)
for c, tone in enumerate((26, 22, 22)):
    ch = off[:, :, c]
    ch[cap] = (np.minimum(grey[cap], 190) * 0.36 + tone).astype(int)
save(Image.fromarray(np.clip(off, 0, 255).astype("uint8"), "RGBA"), "ring-off", 92)

# ---------------------------------------------------------------- the char-grill as it is built into the worktop: the hob's steel frame, without its front and feet
grill = warm(load(OUT, "grill.webp"), 0.75)
G = round(grill.height * 0.752)
bed = grill.crop((0, 0, grill.width, G))
save(bed, "grill-top", 90)
# the same, deeper, for an upright phone: only the middle is drawn longer, so its corners and frame keep their shape
a, b = round(G * 0.22), round(G * 0.76)
deep = Image.new("RGBA", (bed.width, bed.height + (b - a) * 8 // 10))
deep.paste(bed.crop((0, 0, bed.width, a)), (0, 0))
mid = bed.crop((0, a, bed.width, b)).resize((bed.width, (b - a) * 18 // 10), Image.LANCZOS)
deep.paste(mid, (0, a))
deep.paste(bed.crop((0, b, bed.width, G)), (0, a + mid.height))
save(deep, "grill-deep", 90)
os.remove(os.path.join(OUT, "grill.webp"))

# ---------------------------------------------------------------- the room: the cutting kitchen's wall under a steel hood, and its counter
room = Image.open(os.path.join(ROOT, "Landscape Backdrops Assets", "true-landscape", "TL-kitchen-04-neighborhood-cafe.png")).convert("RGB")


def hood(w, h, lamps):
    """The map's hood: a sloping steel canopy with a slatted filter under its edge and lamplight on it."""
    slat = round(h * 0.22)
    lean = round(h * 0.3)
    face = steel(w, h - slat, (150, 136, 122), (214, 198, 178), [(l, 0.045, 0.85, (255, 216, 172)) for l in lamps] + [(l + 0.09, 0.05, 0.25, COOL) for l in lamps], brush=5)
    fil = steel(w, slat, (120, 104, 92), (168, 150, 134), [(l, 0.06, 0.6, (255, 206, 156)) for l in lamps], brush=3)
    d = ImageDraw.Draw(fil)
    step = max(10, slat // 4)
    for x in range(step, w - step, step):
        d.rounded_rectangle((x, slat * 0.16, x + step * 0.52, slat * 0.86), 2, fill=(40, 27, 20, 255))
    both = Image.new("RGBA", (w, h))
    both.paste(face, (0, 0))
    both.paste(fil, (0, h - slat))
    d = ImageDraw.Draw(both)
    d.rectangle((0, h - slat - 9, w, h - slat), fill=(238, 224, 204, 255))
    for y in (h - slat - 10, h - slat, h - 3):
        d.line([(0, y), (w, y)], fill=INK + (255,), width=3)
    k = 2
    m = Image.new("L", (w * k, h * k), 0)
    ImageDraw.Draw(m).polygon([(lean * k, 0), ((w - lean) * k, 0), (w * k, (h - slat) * k), (w * k, h * k), (0, h * k), (0, (h - slat) * k)], fill=255)
    both.putalpha(m.resize((w, h), Image.LANCZOS))
    return both


save(hood(1400, 300, (0.13, 0.38, 0.62, 0.87)), "hood", 86)
# (the bottom of each wall is the painting's own worktop line, y 566)
for name, box, size in (("wall-wide", (0, 60, 1920, 566), (1600, 422)), ("wall-tall", (860, 20, 1620, 566), (900, 647))):
    save(room.crop(box).resize(size, Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.0)).convert("RGBA"), name, 84)

# the counter: the planks between the props of the painting, with their front edge
wood = room.crop((500, 806, 1296, 988)).resize((1400, 480), Image.LANCZOS)
wood = ImageEnhance.Brightness(wood.filter(ImageFilter.UnsharpMask(2, 60, 2))).enhance(0.86)
save(wood.convert("RGBA"), "counter", 84)
