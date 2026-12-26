"""The pieces of the "Before You Open" card (developer 2026-12-26, their mock-up `Kit Assets/k11-gate-mockup/before-you-open.png`): the green ribbon with its gold trim (the words
painted out: the game writes its own), the clipboard, the gold laurels, the delivery crate and the gold-rimmed close button -> public/toon/gate-*.webp.
Run: py -3 scripts/make-gate-card-art.py"""
import os
import cv2
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
OUT = os.path.join(ROOT, "public", "toon")
mock = np.array(Image.open(os.path.join(ROOT, "Kit Assets", "k11-gate-mockup", "before-you-open.png")).convert("RGB"))


def hsv(rgb):
    return cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV).astype(int)  # H 0-179


def biggest(m, n=1):
    lab, k = nd.label(m)
    if not k:
        return m
    keep = np.argsort(nd.sum(m, lab, range(1, k + 1)))[::-1][:n] + 1
    return np.isin(lab, keep)


def save(rgb, m, name, width, blur=1.0):
    a = Image.fromarray((m * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(blur)).point(lambda v: max(0, min(255, int((v - 100) * 2.4))))
    im = Image.fromarray(rgb).convert("RGBA")
    im.putalpha(a)
    im = im.crop(a.point(lambda v: 255 if v > 20 else 0).getbbox())
    if width < im.width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    im.save(os.path.join(OUT, f"gate-{name}.webp"), quality=90, method=6)
    print(name, im.size)


def grab(x0, y0, x1, y1, sure, pad=6, rounds=8):
    """The thing inside a box, found by GrabCut: `sure` is what certainly belongs to it, the box's rim certainly does not."""
    r = mock[y0:y1, x0:x1].copy()
    m = np.full(r.shape[:2], cv2.GC_PR_BGD, np.uint8)
    m[sure(r, hsv(r))] = cv2.GC_FGD
    m[:pad], m[-pad:], m[:, :pad], m[:, -pad:] = 0, 0, 0, 0
    cv2.grabCut(r[..., ::-1].copy(), m, None, np.zeros((1, 65)), np.zeros((1, 65)), rounds, cv2.GC_INIT_WITH_MASK)
    return r, (m == 1) | (m == 3)


# ── the ribbon: between its clean columns the green is drawn again from edge to edge ──
X0, Y0, X1, Y1 = 474, 150, 1282, 318
r = mock[Y0:Y1, X0:X1].copy()
h, H = hsv(r), Y1 - Y0
green = biggest((h[..., 0] > 32) & (h[..., 0] < 75) & (h[..., 1] > 120))
L, R = 610 - X0, 1150 - X0
top, bottom = {}, {}
gold = (h[..., 0] > 12) & (h[..., 0] < 30) & (h[..., 1] > 120) & (h[..., 2] > 150)
for x in range(570 - X0, 1190 - X0):
    ys = np.where(green[100:, x])[0]
    if len(ys):
        bottom[x] = 100 + ys[-1]
    if not (655 - X0 < x < 1100 - X0):  # (the laurels and the clipboard stand here)
        ys = np.where(green[:70, x])[0]
        if len(ys):
            top[x] = ys[0]
xs = np.arange(L, R + 1)
arch = np.poly1d(np.polyfit(list(top), list(top.values()), 2))(xs)
foot = np.poly1d(np.polyfit(list(bottom), list(bottom.values()), 2))(xs)
UP, DOWN = 8, 11  # the gold trim and the dark line, above and below the green
src = r.astype(float)


def profile(x, t0, t1, n=400):
    ys = np.linspace(t0, t1, n)
    col = src[:, x - 5 : x + 6].mean(axis=1)
    return np.stack([np.interp(ys, np.arange(H), col[:, c]) for c in range(3)], 1)


left, right = profile(L - 6, arch[0] - UP, foot[0] + DOWN), profile(R + 6, arch[-1] - UP, foot[-1] + DOWN)
for k, x in enumerate(xs):
    w = k / (len(xs) - 1)
    pro = left * (1 - w) + right * w
    y0, y1 = arch[k] - UP, foot[k] + DOWN
    for y in range(max(0, int(np.ceil(y0))), min(H - 1, int(np.floor(y1))) + 1):
        src[y, x] = pro[int(round((y - y0) / (y1 - y0) * 399))]
r = np.clip(src, 0, 255).astype("uint8")
h = hsv(r)
g = (h[..., 0] > 32) & (h[..., 0] < 75) & (h[..., 1] > 120)
m = nd.binary_dilation(nd.binary_closing(biggest(g, 3), iterations=4), iterations=6)
rim = (h[..., 1] > 118) | (h[..., 2] < 120)
m &= rim | g
for k, x in enumerate(xs):
    m[: int(np.ceil(arch[k] - UP)), x] = False
    m[int(np.ceil(arch[k] - UP)) + 1 : int(foot[k] + DOWN) - 2, x] = True
    m[int(foot[k] + DOWN) - 1 :, x] = False
save(r, biggest(nd.binary_fill_holes(nd.binary_opening(m, iterations=1))), "ribbon", 700)

# ── the clipboard, down to the ribbon that covers its foot ──
r, m = grab(784, 10, 972, 186, lambda r, h: (h[..., 1] < 95) & (h[..., 2] > 190) | (h[..., 0] < 28) & (h[..., 1] > 150) & (h[..., 2] > 140))
m[166:] = False
save(r, nd.binary_fill_holes(nd.binary_closing(biggest(m), iterations=3)), "clipboard", 180)

# ── a gold laurel ──
r = mock[108:190, 640:792].copy()
h = hsv(r)
m = (h[..., 0] > 12) & (h[..., 0] < 32) & (h[..., 1] > 130) & (h[..., 2] > 165)
yy, xx = np.mgrid[0 : m.shape[0], 0 : m.shape[1]]
m &= ~((xx < 36) & (yy > 51)) & ~((xx > 97) & (yy > 61))  # (the card's top edge and the ribbon's trim run into its foot)
m = biggest(m)
save(r, nd.binary_dilation(nd.binary_fill_holes(m), iterations=2), "laurel", 150)

# ── the crate, off the cream ──
r = mock[262:488, 318:626].copy()
h = hsv(r)
far = np.abs(r.astype(int) - np.array([253, 238, 208])).sum(axis=2)
m = (far > 130) | (h[..., 1] > 135)
m[:54, 150:] = False  # (the ribbon's end hangs over the corner of the box)
m = nd.binary_fill_holes(biggest(nd.binary_closing(m, iterations=2)))
save(r, nd.binary_opening(m, iterations=2), "crate", 308)

# ── the close button: a red disc in a gold ring ──
cx, cy, rad = 1500, 209, 60
r = mock[cy - 64 : cy + 64, cx - 64 : cx + 64].copy()
yy, xx = np.mgrid[0:128, 0:128]
save(r, np.hypot(xx - 64, yy - 64) < rad, "close", 128, 0.8)
