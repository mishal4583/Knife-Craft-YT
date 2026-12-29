"""The painted pieces of the Daily Gift card and the Added card (developer 2026-12-29, their two mock-ups: "design these two cards exactly like this"), cut out of the mock-ups
themselves (`art-source/gift-cards/`) -> public/toon/gift-*.webp. The words are painted out of the ribbon: the game writes its own. Run: py -3 scripts/make-gift-card-art.py"""
import os
import cv2
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
SRC, OUT = os.path.join(ROOT, "art-source", "gift-cards"), os.path.join(ROOT, "public", "toon")
gift = np.array(Image.open(os.path.join(SRC, "daily-gift.png")).convert("RGB"))
added = np.array(Image.open(os.path.join(SRC, "added.png")).convert("RGB"))


def crop(a, x0, y0, x1, y1):
    return a[y0:y1, x0:x1].copy()


def hsv(rgb):
    return cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV).astype(int)  # H 0-179


def biggest(m, n=1):
    lab, k = nd.label(m)
    if not k:
        return m
    size = nd.sum(m, lab, range(1, k + 1))
    return np.isin(lab, np.argsort(size)[::-1][:n] + 1)


def solid(m, close=2, n=1):
    m = np.pad(m, 8)
    return nd.binary_fill_holes(biggest(nd.binary_closing(m, iterations=close), n))[8:-8, 8:-8]


def poly(shape, pts, scale):
    m = np.zeros(shape[:2], np.uint8)
    cv2.fillPoly(m, [np.round(np.array(pts, float) / scale).astype(np.int32)], 1)
    return m > 0


def refine(rgb, m, band=4):
    """The traced outline, moved onto the painted edge: only a narrow band either side of it is open."""
    g = np.where(m, cv2.GC_PR_FGD, cv2.GC_PR_BGD).astype(np.uint8)
    g[nd.binary_erosion(m, iterations=band)] = cv2.GC_FGD
    g[~nd.binary_dilation(m, iterations=band)] = cv2.GC_BGD
    b, f = np.zeros((1, 65)), np.zeros((1, 65))
    cv2.grabCut(cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR), g, None, b, f, 4, cv2.GC_INIT_WITH_MASK)
    r = (g == cv2.GC_FGD) | (g == cv2.GC_PR_FGD)
    return nd.binary_fill_holes(biggest(nd.binary_opening(r, iterations=1)))


def save(rgb, m, name, width):
    a = Image.fromarray((m * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(0.9))
    a = a.point(lambda v: max(0, min(255, int((v - 95) * 2.3))))
    # the colours just inside the edge run outward, so no rim of the old background is left in the soft pixels
    core = nd.binary_erosion(m, iterations=1)
    ix = nd.distance_transform_edt(~core, return_distances=False, return_indices=True)
    im = Image.fromarray(rgb[ix[0], ix[1]]).convert("RGBA")
    im.putalpha(a)
    im = im.crop(a.point(lambda v: 255 if v > 20 else 0).getbbox())
    if width < im.width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    path = os.path.join(OUT, f"gift-{name}.webp")
    im.save(path, quality=90, method=6)
    print(f"gift-{name}", im.size, os.path.getsize(path))


def disc(rgb, cx, cy, rx, ry, name, width):
    y, x = np.mgrid[: rgb.shape[0], : rgb.shape[1]]
    save(rgb, ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1, name, width)


# ── the present on its cushion, between two sprigs ──
r = crop(gift, 290, 40, 840, 377)
box = [(378, 215), (395, 180), (440, 140), (468, 85), (500, 60), (540, 52), (590, 65), (630, 100), (660, 150), (675, 212), (700, 206), (722, 212), (730, 160), (755, 105), (800, 65),
       (860, 46), (910, 55), (945, 90), (975, 140), (1010, 175), (1025, 215), (1018, 255), (985, 285), (1060, 308), (1096, 325), (1090, 450), (1054, 472), (1030, 668), (1060, 680),
       (1120, 715), (1170, 760), (1202, 800), (1197, 825), (1170, 845), (200, 845), (172, 820), (172, 785), (200, 770), (250, 715), (310, 675), (350, 665), (325, 472), (290, 440),
       (282, 325), (300, 310), (400, 280), (380, 250)]
left = [(35, 715), (60, 690), (110, 682), (150, 690), (90, 640), (70, 590), (68, 552), (100, 545), (140, 560), (160, 580), (145, 530), (145, 485), (165, 450), (185, 440), (215, 465),
        (238, 510), (238, 560), (247, 543), (275, 530), (282, 555), (275, 585), (300, 583), (313, 610), (308, 650), (292, 690), (245, 720), (200, 770), (170, 795), (175, 842), (110, 842),
        (103, 815), (130, 795), (80, 765), (50, 740)]
right = [(1130, 520), (1140, 480), (1170, 450), (1195, 440), (1220, 470), (1232, 520), (1220, 570), (1250, 552), (1300, 545), (1307, 575), (1290, 620), (1255, 660), (1225, 688), (1290, 685),
         (1337, 710), (1320, 750), (1280, 785), (1235, 795), (1265, 820), (1255, 842), (1195, 842), (1200, 800), (1150, 740), (1130, 715), (1080, 680), (1060, 630), (1065, 590), (1100, 583),
         (1090, 560), (1095, 533), (1130, 545)]
save(r, refine(r, poly(r.shape, box, 2.5)) | refine(r, poly(r.shape, left, 2.5), 2) | refine(r, poly(r.shape, right, 2.5), 2), "hero", 520)

# ── the golden cloche with its paper streamers ──
r = crop(added, 410, 70, 1010, 280)
dome = [(715, 70), (722, 45), (745, 29), (775, 29), (798, 48), (804, 75), (791, 95), (791, 112), (850, 117), (930, 150), (1000, 215), (1045, 280), (1066, 350), (1095, 375), (1103, 405),
        (1085, 440), (1040, 465), (990, 478), (1000, 504), (520, 504), (530, 475), (470, 460), (425, 435), (410, 405), (425, 370), (455, 352), (470, 290), (510, 225), (570, 170), (640, 130),
        (725, 112), (728, 95)]
papers = [
    [(172, 255), (178, 225), (200, 208), (245, 205), (290, 215), (325, 245), (355, 290), (375, 340), (400, 375), (425, 390), (412, 405), (425, 440), (470, 462), (420, 458), (370, 425),
     (340, 380), (325, 330), (300, 295), (285, 285), (260, 310), (215, 318), (190, 305), (172, 280)],
    [(52, 430), (65, 390), (100, 360), (150, 347), (210, 352), (260, 372), (298, 398), (240, 395), (190, 395), (155, 420), (155, 445), (120, 478), (85, 475), (55, 450)],
    [(1085, 385), (1105, 345), (1125, 290), (1150, 250), (1190, 222), (1240, 210), (1285, 220), (1308, 245), (1310, 285), (1290, 318), (1255, 322), (1205, 300), (1175, 310), (1160, 350),
     (1140, 400), (1100, 440), (1080, 445), (1102, 410)],
    [(1155, 385), (1185, 360), (1230, 345), (1290, 345), (1345, 360), (1380, 395), (1382, 435), (1355, 462), (1325, 468), (1285, 445), (1280, 415), (1240, 395), (1190, 398)],
]
m = refine(r, poly(r.shape, dome, 2.4))
for p in papers:
    m |= refine(r, poly(r.shape, p, 2.4), 2)
save(r, m, "cloche", 560)

# ── the ribbon: its words and twigs painted out row by row, from the clean cloth either side of each ──
X0, Y0 = 275, 270
r = crop(added, X0, Y0, 1175, 460)
h = hsv(r)
m = ((h[..., 0] > 32) & (h[..., 0] < 80) & (h[..., 1] > 120)) | ((h[..., 0] < 32) & (h[..., 1] > 150))
yy, xx = np.mgrid[: r.shape[0], : r.shape[1]]
m &= (yy > 12) & ((xx - (1221 - X0)) ** 2 + (yy - (297 - Y0)) ** 2 > 67**2)  # (the card's frame and the close button)
m = solid(m, 2)
src = cv2.GaussianBlur(r, (1, 5), 0).astype(float)
clean = [(442, 453), (557, 577), (872, 890), (999, 1010)]
at = [(a + b) / 2 - X0 for a, b in clean]
strips = [src[:, a - X0 : b - X0].mean(axis=1) for a, b in clean]
out = r.astype(float)
x = np.arange(453, 999) - X0
for y in range(298 - Y0, 398 - Y0):
    for c in range(3):
        out[y, x, c] = np.interp(x, at, [s[y, c] for s in strips])
save(out.clip(0, 255).astype("uint8"), m, "ribbon", 720)

# ── the golden twig of the ribbon (left; the right one is its mirror) ──
r = crop(added, 452, 298, 560, 398)
h = hsv(r)
save(r, nd.binary_dilation(solid((h[..., 0] < 31) & (h[..., 2] > 120), 1), iterations=1), "twig", 100)

# ── the red cloth on the card's shoulders (left; the right one is its mirror) ──
r = crop(gift, 65, 400, 200, 725)
cloth = [(125, 35), (160, 26), (212, 30), (225, 60), (245, 95), (262, 125), (262, 150), (220, 190), (218, 250), (212, 295), (229, 308), (226, 370), (206, 420), (170, 470), (130, 500),
         (90, 520), (60, 555), (50, 590), (60, 640), (64, 700), (62, 728), (40, 700), (18, 650), (10, 600), (15, 560), (25, 500), (45, 420), (70, 320), (50, 290), (45, 240), (60, 205),
         (100, 170), (125, 145)]
m = refine(r, poly(r.shape, [(x + 24, y + 24) for x, y in cloth], 2.4), 3)
h = hsv(r)
save(r, biggest(nd.binary_opening(m & ~((h[..., 0] > 32) & (h[..., 0] < 90) & (h[..., 1] > 90)), iterations=1)), "drape", 110)

# ── the leaves on the Added card's sides ──
r = crop(added, 145, 370, 240, 485)
h = hsv(r)
save(r, nd.binary_dilation(solid((h[..., 0] > 33) & (h[..., 0] < 75) & (h[..., 1] > 120), 1), iterations=1), "leaf", 90)

# ── the gold: a pile, one coin, the flame, the wreath ──
r = crop(added, 280, 455, 530, 645)
pile = [(48, 172), (62, 130), (100, 108), (150, 105), (190, 112), (184, 100), (200, 60), (240, 25), (305, 13), (370, 22), (415, 60), (438, 120), (436, 180), (452, 205), (453, 270),
        (420, 305), (350, 326), (280, 320), (232, 303), (200, 325), (130, 343), (60, 330), (18, 295), (18, 235), (38, 215), (30, 180)]
h = hsv(r)
near = nd.binary_dilation(poly(r.shape, pile, 1.9), iterations=4)
save(r, biggest(nd.binary_opening(solid(near & ((h[..., 1] > 160) | (h[..., 2] < 120)), 2), iterations=4)), "pile", 230)
disc(crop(gift, 320, 985, 435, 1100), 376.5 - 320, 1043 - 985, 47.5, 48, "one", 97)
r = crop(gift, 210, 805, 285, 900)
h = hsv(r)
save(r, solid(((h[..., 0] < 32) | (h[..., 0] > 170)) & (h[..., 1] > 135), 1), "flame", 72)
r = crop(gift, 450, 841, 630, 940)
h = hsv(r)
m = (h[..., 0] > 10) & (h[..., 0] < 32) & (h[..., 1] > 128)
m[:, 68:112] &= np.arange(99)[:, None] > 78  # (the "7" stands in the middle)
save(r, nd.binary_fill_holes(biggest(nd.binary_closing(m, iterations=1), 3)), "wreath", 170)

# ── the round red close button ──
disc(crop(gift, 895, 210, 1040, 355), 967.5 - 895, 283 - 210, 63, 64, "close", 126)


# ── the corner flourishes: gold leaves on the Daily Gift card, a flat tan one on the Added card ──
def corner(a, x0, y0, x1, y1, pts, scale, sat, name, width):
    r = crop(a, x0, y0, x1, y1)
    h = hsv(r)
    inside = poly(r.shape, pts, scale)
    m = nd.binary_fill_holes(nd.binary_closing((h[..., 1] > sat) & inside, iterations=1))
    lab, k = nd.label(m)
    m = np.isin(lab, [i for i in range(1, k + 1) if (lab == i).sum() > 40])
    save(r, m, name, width)


corner(gift, 120, 1180, 220, 1280, [(30, 20), (60, 40), (170, 130), (280, 245), (278, 268), (200, 272), (120, 245), (60, 190), (34, 120)], 3, 92, "corner", 90)
corner(added, 180, 860, 270, 945, [(40, 15), (75, 20), (250, 200), (250, 228), (150, 230), (80, 190), (45, 130)], 3, 88, "corner-soft", 70)
