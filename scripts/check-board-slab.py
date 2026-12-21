"""Checks every board picture's slab (developer 2026-12-21): its sides never stick out past the face's own widest rows, and its lower corners round in
(the bottom slab row is narrower than the top slab row). Prints one line per board; exit 1 on any failure. Used by board-art-qa."""
import glob
import os
import sys

import numpy as np
from PIL import Image

JUMP, THICK = 880, 29
bad = 0
for f in sorted(glob.glob(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public", "boards", "board-*.webp"))):
    if f.endswith("-512.webp"):
        continue
    a = np.array(Image.open(f).convert("RGBA"))[:, :, 3]

    def ext(y):
        xs = np.where(a[y] > 40)[0]
        return (int(xs.min()), int(xs.max())) if len(xs) else None

    face = [ext(y) for y in range(100, JUMP)]
    fl = min(e[0] for e in face)
    fr = max(e[1] for e in face)
    slab = [ext(y) for y in range(JUMP, JUMP + THICK - 2)]
    slab = [e for e in slab if e]
    out_l = min(e[0] for e in slab)
    out_r = max(e[1] for e in slab)
    top, bottom = slab[0], slab[-1]
    ok = out_l >= fl - 2 and out_r <= fr + 2 and (bottom[1] - bottom[0]) < (top[1] - top[0]) - 6
    print(("ok   " if ok else "FAIL ") + os.path.basename(f), "face", fl, fr, "slab", out_l, out_r, "top", top, "bottom", bottom)
    bad += 0 if ok else 1
sys.exit(1 if bad else 0)
