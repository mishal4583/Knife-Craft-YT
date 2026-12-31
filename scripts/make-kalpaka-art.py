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
# The pot is cut away under the mound, a round stone bed (`kerb_bed`) lies under it and a row of plants (bottom) hides the join. All in the tree's own 1000-wide frame, so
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


# half the mound's width, the width of the plants before it, and how round the bed looks (its height by its width)
MOUND, ROW, BED_RATIO = 300, 560, 0.42
T = fit(tree, 1000, round(tree.shape[0] * 1000 / tree.shape[1]))
yy, xx = np.mgrid[0 : T.shape[0], 0 : T.shape[1]].astype(np.float32)
u = ((xx - 455) / MOUND).clip(-1, 1)
edge = 664 + 40 * np.sqrt(1 - u * u)  # the mound's front edge, just inside the pot's gold ring
keep = ((edge - yy) / 5).clip(0, 1)
keep[(np.abs(xx - 455) >= MOUND) & (yy > 600)] = 0
T[:, :, 3] = (T[:, :, 3] * keep).astype(np.uint8)
raw = cv2.imread("Bug Fix Assets/tree-bed.png", cv2.IMREAD_UNCHANGED)
plants = crisp(raw[720:940, 90:1452], 60, 200)
row = fit(plants, ROW, round(plants.shape[0] * ROW / plants.shape[1] * 1.05))
over(T, row, 455 - ROW // 2, 722 - row.shape[0] + 12)
out("tree-map", dusk(T), 460, 86)


# ---- the bed (RULE CHANGE, developer 2026-12-31: "optimize the tree's base round"): one round kerb of even stones, seen from above as the courtyard is, with a front of its own so that it stands ON
# the paving. The painted bed's loose cobbles and crooked blocks made a ragged edge that ran under the flower boxes. Its stone, grass and flowers are kept: the stone is the grain of every block.
def kerb_bed():
    W, H, PAD, RX = 1200, 700, 60, 540
    RY, WALL, IN = RX * BED_RATIO, 58, 0.83
    cx, cy = W / 2, PAD + RY
    gy, gx = np.mgrid[0:H, 0:W].astype(np.float32)
    px, py = (gx - cx) / RX, (gy - cy) / RY
    r, th = np.hypot(px, py), np.arctan2(py, px)
    # the stones: 26 round the ring, each a little longer or shorter and lighter or darker than the next
    rng = np.random.default_rng(7)
    ends = np.cumsum(1 + rng.uniform(-0.2, 0.2, 26))
    ends = ends / ends[-1] * 2 * np.pi - np.pi
    tone, warm = rng.uniform(0.88, 1.1, 27), rng.uniform(-0.035, 0.035, 27)

    def stones(angle, across):
        """Colour of the stone at this angle; `across` 0-1 over its other side (for its rounded edges)."""
        n = np.searchsorted(ends, angle).clip(0, 25)
        lo = np.concatenate([[-np.pi], ends])[n]
        hi = ends[n]
        side = np.minimum(angle - lo, hi - angle) * RX  # px to the nearest joint
        grain = raw[462:512, 1036:1096, :3].astype(np.float32).mean(axis=2)
        grain = cv2.GaussianBlur(grain, (0, 0), 0.8) / grain.mean()
        # (each stone its own piece of the grain, never past its end)
        u = 4 + (angle - lo) * RX * 0.36 % 52
        v = 3 + across * 34 + n * 7 % 11
        g = 1 + (cv2.remap(grain, u.astype(np.float32), v.astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT) - 1) * 0.75
        edge = np.minimum(side / 15, np.minimum(across, 1 - across) * 6).clip(0, 1) ** 0.8
        col = np.stack([np.full_like(angle, c) for c in (108.0, 146.0, 192.0)], axis=2)
        col = col * (tone[n] * g * (0.66 + 0.34 * edge))[:, :, None]
        col[:, :, 0] *= 1 - warm[n]
        col[:, :, 2] *= 1 + warm[n]
        joint = (1 - (side - 1.5) / 3).clip(0, 1)[:, :, None]  # the moss in the joints
        return col * (1 - joint) + np.array([28.0, 62.0, 62.0]) * joint

    img = np.zeros((H, W, 4), np.float32)
    # its shade on the paving
    q = np.hypot((gx - cx) / (RX + 52), (gy - cy - WALL * 0.8) / (RY + 40))
    img[:, :, :3] = (8, 18, 38)
    img[:, :, 3] = ((1 - q) / 0.13).clip(0, 1) * 170

    def lay(col, mask):
        m = mask[:, :, None]
        a = img[:, :, 3:] / 255
        o = m + a * (1 - m)
        img[:, :, :3] = (col * m + img[:, :, :3] * a * (1 - m)) / np.maximum(o, 1e-3)
        img[:, :, 3:] = o * 255

    soft = lambda d: (d + 0.5).clip(0, 1)
    # the kerb's front: straight down from the ring's front edge
    rim = cy + RY * np.sqrt((1 - px**2).clip(0, 1))
    down = ((gy - rim) / WALL).clip(0, 1)
    front = np.arctan2(np.sqrt((1 - px**2).clip(0, 1)), px)
    face = stones(front, 0.12 + 0.8 * down) * (0.8 - 0.28 * down)[:, :, None]
    lay(face, soft((1 - np.abs(px)) * RX) * soft(rim + WALL - gy) * (gy >= cy))
    # the kerb's top: lit, brightest in front
    across = ((r - IN) / (1 - IN)).clip(0, 1)
    top = stones(th, across) * (1.08 + 0.1 * py)[:, :, None]
    # (an ellipse's edge is as soft all round: the way out is measured along the picture)
    out_px = (1 - r) * np.where(r > 0, 1 / np.maximum(np.hypot(px / RX, py / RY), 1e-6) * np.maximum(r, 1e-6), RX)
    lay(top, soft(out_px))
    # grass, flowers and earth inside, from the painted bed, a little lower than the kerb (a shade along the near side of the back stones)
    # (less of it in front, where the painted bed's own blocks reach further in)
    k = r / IN * (0.78 - 0.13 * np.sin(th).clip(0, 1) ** 0.5)
    mx, my = 764 + 626 * k * np.cos(th), 330 + 219 * k * np.sin(th)
    ground = cv2.remap(raw[:, :, :3], mx.astype(np.float32), my.astype(np.float32), cv2.INTER_LINEAR).astype(np.float32)
    shade = 1 - 0.55 * ((r / IN - 0.86) / 0.14).clip(0, 1) * (0.55 + 0.45 * -py.clip(-1, 1))
    crown = 1 - 0.3 * (1 - np.hypot(px * 1.1, py * 1.1)).clip(0, 1)
    ground = ground * (shade * crown)[:, :, None]
    in_px = (IN - r) * RX * BED_RATIO
    lay(ground, soft(in_px))
    img = dusk(img.clip(0, 255).astype(np.uint8), light=0.97)
    ys, xs = np.where(img[:, :, 3] > 3)
    # (cut the same on both sides, so its middle is the picture's middle)
    m = int(max(cx - xs.min(), xs.max() + 1 - cx))
    y0, y1 = ys.min(), ys.max() + 1
    print("  bed: kerb = %.3f of its width, middle at %.3f of its height" % (2 * RX / (2 * m), (cy - y0) / (y1 - y0)))
    return img[y0:y1, int(cx) - m : int(cx) + m]


out("tree-bed", kerb_bed(), 480, 86)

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
