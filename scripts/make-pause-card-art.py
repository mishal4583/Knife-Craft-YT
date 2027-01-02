"""The painted pieces of the PAUSE CARD (developer 2027-01-01, their mock-up: "Design the pause card for the whole game, including for all minigames"), cut out of the
mock-up itself (`art-source/pause-card/mockup.png`) -> public/toon/pause-*.webp. The word is painted out of the plaque: the game writes its own.
Run: py -3 scripts/make-pause-card-art.py"""
import os
import cv2
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
OUT = os.path.join(ROOT, "public", "toon")
MOCK = np.array(Image.open(os.path.join(ROOT, "art-source", "pause-card", "mockup.png")).convert("RGB"))


def crop(x0, y0, x1, y1):
    return MOCK[y0:y1, x0:x1].copy()


def poly(shape, pts):
    m = np.zeros(shape[:2], np.uint8)
    cv2.fillPoly(m, [np.round(np.array(pts, float)).astype(np.int32)], 1)
    return m > 0


def biggest(m):
    lab, k = nd.label(m)
    return m if not k else lab == np.argmax(nd.sum(m, lab, range(1, k + 1))) + 1


def refine(rgb, m, band=4):
    """The traced outline, moved onto the painted edge: only a narrow band either side of it is open."""
    g = np.where(m, cv2.GC_PR_FGD, cv2.GC_PR_BGD).astype(np.uint8)
    g[nd.binary_erosion(m, iterations=band)] = cv2.GC_FGD
    g[~nd.binary_dilation(m, iterations=band)] = cv2.GC_BGD
    b, f = np.zeros((1, 65)), np.zeros((1, 65))
    cv2.grabCut(cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR), g, None, b, f, 4, cv2.GC_INIT_WITH_MASK)
    return nd.binary_fill_holes(biggest(nd.binary_opening((g == 1) | (g == 3), iterations=1)))


def smooth(m, r=1.6):
    """The outline without its small steps."""
    return nd.gaussian_filter(m.astype(float), r) > 0.5


def soft(m):
    a = Image.fromarray((m * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(0.9))
    return np.array(a.point(lambda v: max(0, min(255, int((v - 95) * 2.3)))))


def bleed(rgb, m):
    """The colours just inside the edge run outward, so no rim of the old background is left in the soft pixels."""
    ix = nd.distance_transform_edt(~nd.binary_erosion(m, iterations=1), return_distances=False, return_indices=True)
    return rgb[ix[0], ix[1]]


def write(rgb, a, name, trim=True):
    im = Image.fromarray(np.dstack([rgb, a]).astype("uint8"), "RGBA")
    if trim:
        im = im.crop(Image.fromarray(a.astype("uint8")).point(lambda v: 255 if v > 20 else 0).getbbox())
    path = os.path.join(OUT, f"pause-{name}.webp")
    im.save(path, quality=92, method=6)
    print(f"pause-{name}", im.size, os.path.getsize(path))


# ── the red plaque with its tails, gold arms and hat; the word painted out row by row from the clean cloth either side ──
X0, Y0 = 640, 95
r = crop(X0, Y0, 1170, 330)
S = 2.4  # (traced on a picture 2.4 times as large)
edge = [(42, 366), (52, 355), (124, 334), (122, 300), (135, 262), (160, 232), (195, 212), (300, 202), (418, 197), (430, 180), (470, 152), (518, 138), (530, 164), (519, 130), (518, 100), (532, 74),
        (560, 64), (585, 64), (610, 44), (640, 36), (670, 44), (692, 64), (718, 64), (745, 80), (757, 108), (750, 142), (800, 150), (835, 180), (850, 199), (990, 206), (1085, 216), (1130, 242),
        (1152, 272), (1157, 334), (1222, 354), (1233, 368), (1172, 430), (1174, 512), (1162, 518), (1036, 492), (960, 480), (800, 470), (640, 466), (480, 470), (330, 482), (236, 494), (112, 517), (102, 512),
        (104, 434), (44, 378)]
m = smooth(refine(r, poly(r.shape, [(x / S, y / S) for x, y in edge]), 3))
src = cv2.GaussianBlur(r, (1, 3), 0).astype(float)
a0, a1, b0, b1 = 781 - X0, 793 - X0, 1023 - X0, 1035 - X0
left, right = src[:, a0:a1].mean(axis=1), src[:, b0:b1].mean(axis=1)
out = r.astype(float)
xs = np.arange(a1, b0)
rng = np.random.default_rng(1)
for y in range(203 - Y0, 274 - Y0):
    for c in range(3):
        out[y, xs, c] = np.interp(xs, [a1, b0], [left[y, c], right[y, c]])
grain = cv2.GaussianBlur(rng.normal(0, 5, (71, len(xs))), (0, 0), 1.2)
out[203 - Y0 : 274 - Y0, xs] += grain[..., None]
out = out.clip(0, 255).astype("uint8")
write(bleed(out, m), soft(m), "plaque")


# ── the two still lifes with the wall behind them: whole at the card's edge, melting into the cream toward the middle ──
def melt(rgb, inner, at, width):
    """Alpha: 0 at the inner end, whole `width` px further on. `inner` = which side is the card's middle."""
    x = np.arange(rgb.shape[1])
    d = (at - x) if inner == "right" else (x - at)
    ramp = np.clip(d / width, 0, 1)
    a = np.broadcast_to(255 * ramp * ramp * (3 - 2 * ramp), rgb.shape[:2]).copy()
    return a


def patch(rgb, boxes):
    k = np.zeros(rgb.shape[:2], np.uint8)
    for x0, y0, x1, y1 in boxes:
        k[y0:y1, x0:x1] = 255
    return cv2.inpaint(rgb, k, 5, cv2.INPAINT_TELEA)


def under(rgb, a, keep, line):
    """Below the shelf only what hangs over it stays (`keep`): the rest is the card's own cream."""
    h = np.zeros(rgb.shape[:2], bool)
    h[line:] = True
    a[h & ~keep] = 0
    return a


TOP, LINE = 212, 386
UP = 24  # more wall above the pictures, for the upright card, whose plaque hangs lower


def taller(rgb, a):
    top = np.repeat(cv2.GaussianBlur(rgb[:1], (31, 1), 0), UP, axis=0)
    return np.vstack([top, rgb]), np.vstack([np.repeat(a[:1], UP, axis=0), a])


r = crop(368, TOP, 700, 410)
r[:6] = r[6]
r = patch(r, [(0, 0, 40, 44)])  # (the frame's own hook: it belongs to the frame)
for y in range(232 - TOP, 318 - TOP):  # the plaque's tail
    r[y, 282:] = r[y, 280]
cloth = poly(r.shape, [(5, 165), (152, 165), (146, 183), (100, 187), (70, 194), (62, 195), (52, 191), (40, 182), (28, 178)])
cloth = refine(r, cloth, 3)
a = under(r, melt(r, "right", 326, 60), cloth, LINE - TOP)
a = np.minimum(a, 255)
write(*taller(r, a), "pot", trim=False)

r = crop(1118, TOP, 1437, 410)
r[:6] = r[6]
r = patch(r, [(319 - 40, 0, 319, 44)])
for y in range(232 - TOP, 318 - TOP):
    r[y, :44] = r[y, 46]
leaf = np.zeros(r.shape[:2], bool)
h = cv2.cvtColor(r, cv2.COLOR_RGB2HSV).astype(int)
leaf[160:, 275:315] = ((h[..., 0] > 28) & (h[..., 1] > 110))[160:, 275:315]
write(*taller(r, under(r, melt(r, "left", 6, 60), leaf, LINE - TOP)), "books", trim=False)

# ── the gold frame, as nine slices: its corners with their hooks, and one clean column and row between them ──
C, MID = 84, 12  # a corner's side and the stretch between, in the mock-up's px
x0, y0, x1, y1 = 347, 193, 1458, 745  # the card's outer edge
tl, bl = crop(x0, y0, x0 + C, y0 + C), crop(x0, y1 - C, x0 + C, y1)
top, bottom = crop(500, y0, 500 + MID, y0 + C), crop(470, y1 - C, 470 + MID, y1)
side = crop(x0, 480, x0 + C, 480 + MID)
flip = lambda p: p[:, ::-1]
# (the corners melt into the straight stretches, so no seam shows where they meet)
avg = lambda p, ax: np.repeat(p.mean(axis=ax, keepdims=True), p.shape[ax], axis=ax).astype("uint8")
top, bottom, side = avg(top, 1), avg(bottom, 1), avg(side, 0)
for part, at in ((tl, slice(C - 26, C)), (bl, slice(0, 26))):
    w = np.linspace(0, 1, 26) if part is tl else np.linspace(1, 0, 26)
    part[at] = part[at] * (1 - w[:, None, None]) + side[:1] * w[:, None, None]
full = np.vstack([np.hstack([tl, top, flip(tl)]), np.hstack([side, np.zeros((MID, MID, 3), np.uint8), flip(side)]), np.hstack([bl, bottom, flip(bl)])])
n = full.shape[0]


def rounded(inset, rad):
    q = 4
    z = np.zeros((n * q, n * q), np.uint8)
    i, rr = int(inset * q), int(rad * q)
    e = n * q - i
    cv2.rectangle(z, (i + rr, i), (e - rr, e), 255, -1)
    cv2.rectangle(z, (i, i + rr), (e, e - rr), 255, -1)
    for cx in (i + rr, e - rr):
        for cy in (i + rr, e - rr):
            cv2.circle(z, (cx, cy), rr, 255, -1)
    return z


gold = rounded(3, 69)[::4, ::4] > 0
inner = np.array(Image.fromarray(rounded(16, 56)).resize((n, n), Image.LANCZOS)).astype(float) / 255
hook = poly(full.shape, [(40, 44), (49, 32), (55, 39), (59, 40), (58, 49), (48, 57), (28, 60), (23, 57), (38, 51)])
hook = hook | hook[:, ::-1]
ring = soft(gold).astype(float) * (1 - inner * (1 - soft(hook) / 255.0))
write(bleed(full, gold), ring, "frame", trim=False)

# ── the leaves of the bottom corners (left; the right one is its mirror) ──
r = crop(372, 642, 460, 724)
h = cv2.cvtColor(r, cv2.COLOR_RGB2HSV).astype(int)
m = nd.binary_opening((h[..., 1] > 118) & (h[..., 2] < 238))
lab, k = nd.label(m)
edge = np.zeros(m.shape, bool)
edge[:, 0] = edge[-1] = True
m = np.isin(lab, [i for i in range(1, k + 1) if (lab == i).sum() > 60 and not (edge & (lab == i)).any() and nd.center_of_mass(lab == i)[1] - nd.center_of_mass(lab == i)[0] > -40])
yy, xx = np.mgrid[: m.shape[0], : m.shape[1]]
m = nd.binary_fill_holes(m & (yy - xx < 42))
write(bleed(r, m), soft(m), "leaf")
