"""
The cutting boards' front slab (developer 2026-12-21, two close-ups of the slate board's lower corners: "fix these two edges properly").

The painted pictures (`Boards Assets/board-<id>.png`, 1024 x 1000) draw the playing face with ROUNDED lower corners (row 879 is 53 to 970 px wide) and then a slab, the board's thickness, as a
flat rectangle 20 to 1004 wide from row 880: a 33 px ledge sticking out under each rounded corner, with square ends. A real board's wall hangs straight down from its outline, so the slab's
silhouette is the FACE's silhouette swept down by the slab's thickness: its lower corners round in exactly like the face's. This rebuilds the slab's alpha that way (anti-aliased) for every
board, full size and the 512 version, and writes `public/boards/*.webp`. Run: py -3 scripts/make-board-slab-fix.py
"""
import glob
import os

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "Boards Assets")
OUT = os.path.join(ROOT, "public", "boards")
JUMP = 880  # the first slab row in every board picture (the face ends on row 879)
THICK = 29  # the slab's thickness in rows (rows 880 to 908; the soft shadow starts under it)
WEDGE_FROM = 846  # the face's straight sides start to round in about here


def edges(alpha: np.ndarray):
    h, _ = alpha.shape
    left = np.full(h, np.inf)
    right = np.full(h, -np.inf)
    for y in range(40, JUMP):
        xs = np.where(alpha[y] > 40)[0]
        if len(xs):
            left[y], right[y] = xs.min(), xs.max()
    return left, right


def swept_mask(alpha: np.ndarray) -> np.ndarray:
    """Coverage 0..1 of the wall's silhouette (the face outline swept down THICK rows), rows WEDGE_FROM to JUMP+THICK-1."""
    h, w = alpha.shape
    left, right = edges(alpha)
    mask = np.zeros((h, w), dtype=np.float32)
    x = np.arange(w, dtype=np.float32)
    for y in range(WEDGE_FROM, JUMP + THICK):
        lo = max(40, y - THICK)
        hi = min(y, JUMP - 1)
        l = left[lo : hi + 1].min()
        r = right[lo : hi + 1].max()
        mask[y] = np.clip(x - l + 0.5, 0, 1) * np.clip(r + 0.5 - x, 0, 1)
    return mask


def process(path: str) -> None:
    name = os.path.basename(path)[: -len(".png")]
    full = Image.open(path).convert("RGBA")
    arr = np.array(full)
    alpha = arr[:, :, 3].astype(np.float32)
    mask = swept_mask(arr[:, :, 3])
    out = arr.copy()
    # the slab rows: keep only what the swept silhouette covers (this removes the 33 px ledge and the square ends)
    rows = slice(JUMP, JUMP + THICK)
    out[rows, :, 3] = (alpha[rows] * mask[rows]).astype(np.uint8)
    # the wedge beside the face's rounded lower corners: the wall continues straight down from the side, so the gap the old picture left there is filled with the slab's own colour
    left, right = edges(arr[:, :, 3])
    # the wall's own colour at each side, read a little inside the edge (the very edge is shaded darker or holds a soft shadow) from the slab's first rows
    ref = out[JUMP + 5]
    solid = np.where(ref[:, 3] > 230)[0]
    sl, sr = solid.min(), solid.max()

    def mean_colour(x0: int, x1: int) -> np.ndarray:
        px = ref[x0:x1]
        px = px[px[:, 3] > 230][:, :3].astype(np.float32)
        return px.mean(axis=0)

    left_c = mean_colour(sl + 10, sl + 30)
    right_c = mean_colour(sr - 30, sr - 10)
    mid = (sl + sr) / 2
    for y in range(WEDGE_FROM, JUMP):
        cover = mask[y]
        gap = (cover > 0) & (alpha[y] < 230)
        if not gap.any():
            continue
        xs = np.where(gap)[0]
        src = np.where((xs < mid)[:, None], left_c, right_c) * 0.92
        a_new = np.maximum(alpha[y, xs], cover[xs] * 255.0)
        k = np.clip((cover[xs] * 255.0 - alpha[y, xs]) / 255.0, 0, 1)[:, None]
        out[y, xs, :3] = (arr[y, xs, :3] * (1 - k) + src * k).astype(np.uint8)
        out[y, xs, 3] = a_new.astype(np.uint8)
    img = Image.fromarray(out, "RGBA")
    img.save(os.path.join(OUT, f"{name}.webp"), "WEBP", quality=92, method=6)
    img.resize((512, 500), Image.LANCZOS).save(
        os.path.join(OUT, f"{name}-512.webp"), "WEBP", quality=90, method=6
    )
    print(name, "slab rebuilt")


for p in sorted(glob.glob(os.path.join(SRC, "board-*.png"))):
    if not p.endswith("-512.png"):
        process(p)
