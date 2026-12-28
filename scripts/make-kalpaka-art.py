"""The Kalpaka tree's pictures (developer 2026-12-28; docs/planning/KALPAKA-TREE-CODEX-PROMPTS-2026-12-28.md): `Kalpaka Tree Assets/` -> `public/kalpaka/`.
  tree.webp (the close view), tree-map.webp (the restaurant map), lamp-lit / lamp-dark (same frame, so one lies exactly over the other), tassel, flower, terrace-tall / terrace-wide.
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
out("tree-map", tree, 340, 86)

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
