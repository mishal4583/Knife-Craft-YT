"""The Kalpaka tree's pictures (developer 2026-12-28; docs/planning/KALPAKA-TREE-CODEX-PROMPTS-2026-12-28.md): `Kalpaka Tree Assets/` -> `public/kalpaka/`.
  tree.webp (the close view), tree-map.webp + tree-bed.webp (the restaurant map: the tree without its pot, planted in a stone bed), lamp-lit / lamp-dark (same frame, so one lies exactly over the other), tassel, flower, terrace-tall / terrace-wide.
Codex left a faint haze in the gaps of the tree: only a nearly solid pixel is kept (`crisp`).
Run: py -3 scripts/make-kalpaka-art.py
"""
import os
import cv2
import numpy as np

SRC, OUT = "Kalpaka Tree Assets/", "public/kalpaka/"
os.makedirs(OUT, exist_ok=True)


def out(name, img, width, q=88):
    k = width / img.shape[1]
    if img.shape[2] == 4:  # shrink with the colour weighted by the alpha, so no dark or pale rim appears
        a = img[:, :, 3:].astype(np.float32) / 255
        size = (width, round(img.shape[0] * k))
        c = cv2.resize(img[:, :, :3] * a, size, interpolation=cv2.INTER_AREA)
        b = cv2.resize(a, size, interpolation=cv2.INTER_AREA)
        img = np.dstack([c / np.maximum(b, 1e-3)[:, :, None], b * 255]).clip(0, 255).astype(np.uint8)
    else:
        img = cv2.resize(img, (width, round(img.shape[0] * k)), interpolation=cv2.INTER_AREA)
    cv2.imwrite(OUT + name + ".webp", img, [cv2.IMWRITE_WEBP_QUALITY, q])
    print(name, img.shape[1], img.shape[0], os.path.getsize(OUT + name + ".webp") // 1024, "KB")


def crisp(img, lo, hi):
    a = img[:, :, 3].astype(np.float32)
    a = ((a - lo) / (hi - lo)).clip(0, 1) * 255
    n, lab, st, _ = cv2.connectedComponentsWithStats((a > 40).astype(np.uint8))
    a[~np.isin(lab, [i for i in range(1, n) if st[i, 4] > 300])] = 0
    img = img.copy()
    img[:, :, 3] = a.astype(np.uint8)
    return img


def box(img):
    ys, xs = np.where(img[:, :, 3] > 20)
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


tree = crisp(cv2.imread(SRC + "tree.png", cv2.IMREAD_UNCHANGED), 170, 250)
x0, y0, x1, y1 = box(tree)
tree = tree[y0:y1, x0:x1]
out("tree", tree, 1000)


# ---- the map: the tree grows out of the courtyard, it does not stand there in a pot (developer 2026-12-29, bug 6: "place the kalapaka tree properly on the ground") ----
# The pot is cut away under the mound, a stone bed (`Bug Fix Assets/tree-bed.png`, top) lies under it and a row of plants (bottom) hides the join. All in the tree's own 1000-wide frame, so
# the lamps' places (% of the frame, game/restaurant/kalpaka.ts) stay right; the bed is a picture of its own, a little larger than the frame (`BED` = left, top, width, height in %).
def over(dst, src, x, y):
    """`src` laid on `dst` at (x, y); both BGRA."""
    h, w = src.shape[:2]
    H, W = dst.shape[:2]
    X0, Y0, X1, Y1 = max(x, 0), max(y, 0), min(x + w, W), min(y + h, H)
    q = src[Y0 - y : Y1 - y, X0 - x : X1 - x].astype(np.float32)
    d = dst[Y0:Y1, X0:X1].astype(np.float32)
    a, b = q[:, :, 3:] / 255, d[:, :, 3:] / 255
    o = a + b * (1 - a)
    c = (q[:, :, :3] * a + d[:, :, :3] * b * (1 - a)) / np.maximum(o, 1e-3)
    dst[Y0:Y1, X0:X1] = np.dstack([c, o * 255]).clip(0, 255).astype(np.uint8)


def dusk(img, by=(0.8, 0.9, 1.0), light=0.93):
    """The courtyard's evening light: warmer and a little darker (BGR factors)."""
    img = img.copy()
    img[:, :, :3] = (img[:, :, :3].astype(np.float32) * np.array(by) * light).clip(0, 255).astype(np.uint8)
    return img


def fit(img, w, h):
    a = img[:, :, 3:].astype(np.float32) / 255
    c = cv2.resize(img[:, :, :3] * a, (w, h), interpolation=cv2.INTER_AREA)
    b = cv2.resize(a, (w, h), interpolation=cv2.INTER_AREA)
    return np.dstack([c / np.maximum(b, 1e-3)[:, :, None], b * 255]).clip(0, 255).astype(np.uint8)


T = fit(tree, 1000, round(tree.shape[0] * 1000 / tree.shape[1]))
yy, xx = np.mgrid[0 : T.shape[0], 0 : T.shape[1]].astype(np.float32)
u = ((xx - 455) / 322).clip(-1, 1)
edge = 664 + 40 * np.sqrt(1 - u * u)  # the mound's front edge, just inside the pot's gold ring
keep = ((edge - yy) / 5).clip(0, 1)
keep[(np.abs(xx - 455) >= 322) & (yy > 600)] = 0
T[:, :, 3] = (T[:, :, 3] * keep).astype(np.uint8)
raw = cv2.imread("Bug Fix Assets/tree-bed.png", cv2.IMREAD_UNCHANGED)
bed = raw[100:580, 36:1502]
plants = crisp(raw[720:940, 90:1452], 60, 200)
row = fit(plants, 640, round(plants.shape[0] * 640 / plants.shape[1] * 1.05))
over(T, row, 455 - 320, 722 - row.shape[0] + 12)
out("tree-map", dusk(T), 460, 86)
# the bed, with the shade of the crown on it and its own soft shadow on the paving
W, H, PAD = 1040, 400, 40
base = np.zeros((H + 2 * PAD, W + 2 * PAD, 4), np.uint8)
gy, gx = np.mgrid[0 : base.shape[0], 0 : base.shape[1]].astype(np.float32)
r = np.sqrt(((gx - base.shape[1] / 2) / (W / 2 + 34)) ** 2 + ((gy - base.shape[0] / 2 - 14) / (H / 2 + 22)) ** 2)
base[:, :, :3] = (8, 18, 38)
base[:, :, 3] = (((1 - r) / 0.16).clip(0, 1) * 165).astype(np.uint8)
over(base, dusk(crisp(fit(bed, W, H), 60, 200)), PAD, PAD)
r = np.sqrt(((gx - base.shape[1] / 2 - 10) / 400) ** 2 + ((gy - base.shape[0] / 2) / 140) ** 2)
base[:, :, :3] = (base[:, :, :3] * (1 - 0.42 * ((1 - r) / 0.5).clip(0, 1))[:, :, None]).astype(np.uint8)
out("tree-bed", base, 560, 84)

sheet = cv2.imread(SRC + "hanging.png", cv2.IMREAD_UNCHANGED)
lit, dark = sheet[:512, :512], sheet[:512, 512:]
b1, b2 = box(lit), box(dark)
# the two lamps share one frame, laid on each other by the middle and the top of the ball
w, h = max(b1[2] - b1[0], b2[2] - b2[0]), max(b1[3] - b1[1], b2[3] - b2[1])
for name, q, b in (("lamp-lit", lit, b1), ("lamp-dark", dark, b2)):
    c = (b[0] + b[2]) // 2
    out(name, q[b[3] - h : b[3], c - w // 2 : c - w // 2 + w], 120)
for name, q, width in (("tassel", sheet[512:, :512], 60), ("flower", sheet[512:, 512:], 90)):
    b = box(q)
    out(name, q[b[1] : b[3], b[0] : b[2]], width)
out("terrace-tall", cv2.imread(SRC + "terrace-tall.png")[:, :, :3], 900, 82)
out("terrace-wide", cv2.imread(SRC + "terrace-wide.png")[:, :, :3], 1600, 82)
