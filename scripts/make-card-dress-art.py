"""The pieces that dress the Served and the Needed card (developer 2026-12-25, their two mock-ups `Kit Assets/k7-card-mockups/`): the arched ribbon in green and orange, the white
chef's hat, the leaf sprig, the laurel, the till and the shine marks, cut out of the mock-ups themselves -> public/toon/dress-*.webp. The words are painted out of the ribbon: the
game writes its own. Run: py -3 scripts/make-card-dress-art.py"""
import os
import cv2
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
SRC, OUT = os.path.join(ROOT, "Kit Assets", "k7-card-mockups"), os.path.join(ROOT, "public", "toon")
needed = np.array(Image.open(os.path.join(SRC, "needed.png")).convert("RGB"))
served = np.array(Image.open(os.path.join(SRC, "served.png")).convert("RGB"))


def hsv(rgb):
    return cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV).astype(int)  # H 0-179


def biggest(m, n=1):
    lab, k = nd.label(m)
    if not k:
        return m
    size = nd.sum(m, lab, range(1, k + 1))
    keep = np.argsort(size)[::-1][:n] + 1
    return np.isin(lab, keep)


def soft(m):
    a = Image.fromarray((m * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(1.1))
    return a.point(lambda v: max(0, min(255, int((v - 90) * 2.2))))


def save(rgb, m, name, width):
    im = Image.fromarray(rgb).convert("RGBA")
    im.putalpha(soft(m))
    im = im.crop(im.getchannel("A").point(lambda v: 255 if v > 20 else 0).getbbox())
    im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    im.save(os.path.join(OUT, f"dress-{name}.webp"), quality=90, method=6)
    print(name, im.size)
    return im


def crop(a, x0, y0, x1, y1):
    return a[y0:y1, x0:x1].copy()


# ── the leaves: green, and the dark line round them ──
def leaves(rgb, name, width, n=1):
    h = hsv(rgb)
    m = (h[..., 0] > 32) & (h[..., 0] < 75) & (h[..., 1] > 110)
    m = nd.binary_fill_holes(nd.binary_closing(biggest(m, n), iterations=1))
    save(rgb, nd.binary_dilation(m, iterations=1), name, width)


leaves(crop(needed, 145, 62, 345, 185), "sprig", 200)
leaves(crop(served, 222, 715, 325, 868), "laurel", 110)

# ── the till ──
r = crop(needed, 1096, 425, 1376, 648)
h = hsv(r)
dark = h[..., 2] < 150
save(r, nd.binary_fill_holes(biggest(nd.binary_closing(dark, iterations=2))), "till", 256)

# ── the shine marks, beside the ribbon ──
r = crop(needed, 385, 12, 478, 100)
h = hsv(r)
m = (h[..., 0] < 32) & (h[..., 1] > 170) & (h[..., 2] > 150)
save(r, nd.binary_fill_holes(biggest(m, 2)), "shine", 96)

# ── the white hat of the Served card: white cloth and a red band, closed by its dark line ──
r = crop(served, 470, 240, 622, 360)
h = hsv(r)
white = (h[..., 1] < 70) & (h[..., 2] > 150)
red = ((h[..., 0] < 10) | (h[..., 0] > 170)) & (h[..., 1] > 150) & (h[..., 2] > 130)
m = nd.binary_fill_holes(nd.binary_closing(np.pad(biggest(white | red), 14), iterations=12)[14:-14, 14:-14])
save(r, nd.binary_dilation(m, iterations=3), "hat", 192)

# ── the ribbon: the orange one, its words and hat painted out, then the same in green ──
X0, Y0 = 335, 40
r = crop(needed, X0, Y0, 1130, 300)
h, H = hsv(r), r.shape[0]
ink = ((h[..., 0] < 14) | (h[..., 0] > 172)) & (h[..., 1] > 150)  # its reds and oranges
top, bottom = {}, {}
L, R = 186, 616  # the clean columns either side of the words
for x in range(L, R + 1):
    if not 318 < x < 474:  # (the hat stands here)
        ys = np.where(ink[:80, x] & (h[:80, x, 2] < 170))[0]
        top[x] = ys[0]
    ys = np.where(ink[150:225, x] & (h[150:225, x, 2] < 190))[0]
    bottom[x] = 150 + ys[-1]
xs = np.arange(L, R + 1)
arch = np.poly1d(np.polyfit(list(top), list(top.values()), 4))(xs)
foot = np.poly1d(np.polyfit(list(bottom), list(bottom.values()), 4))(xs)
src = r.astype(float)


def profile(x, t0, t1, n=400):
    """The colours of a clean column from its top line to its bottom line (a few columns together: no grain)."""
    ys = np.linspace(t0, t1, n)
    col = src[:, x - 3 : x + 4].mean(axis=1)
    return np.stack([np.interp(ys, np.arange(H), col[:, c]) for c in range(3)], 1)


left, right = profile(L + 3, arch[3], foot[3]), profile(R - 3, arch[-4], foot[-4])
for k, x in enumerate(xs):
    w = k / (len(xs) - 1)
    pro = left * (1 - w) + right * w
    y0, y1 = arch[k], foot[k]
    for y in range(int(np.ceil(y0)), int(np.floor(y1)) + 1):
        src[y, x] = pro[int(round((y - y0) / (y1 - y0) * 399))]
    src[: int(np.ceil(y0)), x] = 235  # (what is left of the hat and the light above it)
r = np.clip(src, 0, 255).astype("uint8")
h = hsv(r)
m = biggest(nd.binary_opening(((h[..., 0] < 32) | (h[..., 0] > 170)) & (h[..., 1] > 165), iterations=2))
for k, x in enumerate(xs):  # the painted part is known exactly: its thin top line is not left to the colour test
    m[: int(np.ceil(arch[k])), x] = False
    m[int(np.ceil(arch[k])) : int(foot[k]) - 1, x] = True
m = nd.binary_fill_holes(nd.binary_closing(m, iterations=2))
save(r, m, "ribbon-orange", 640)
lum = r.astype(float) @ np.array([0.3, 0.55, 0.15])
at = [0, 30, 60, 90, 125, 150, 200, 255]
ramp = [(10, 40, 4), (18, 62, 8), (26, 88, 12), (36, 116, 18), (50, 146, 26), (92, 180, 40), (164, 220, 84), (225, 245, 170)]
green = np.stack([np.interp(lum, at, [c[k] for c in ramp]) for k in range(3)], -1)
save(green.astype("uint8"), m, "ribbon-green", 640)
at = [0, 30, 60, 90, 125, 150, 200, 255]
ramp = [(74, 38, 16), (122, 70, 12), (176, 108, 14), (224, 148, 24), (248, 184, 44), (255, 208, 74), (255, 236, 150), (255, 250, 214)]
gold = np.stack([np.interp(lum, at, [c[k] for c in ramp]) for k in range(3)], -1)
save(gold.astype("uint8"), m, "ribbon-gold", 640)
