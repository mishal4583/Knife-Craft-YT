"""
THE SIX COOKING KITCHENS -> public/cook/k<1-6>-*.webp. The drawing itself is tools/e2e/draw-cook-kitchens.mjs (puppeteer lives there); this trims the painted props for it, lets Codex's own
pictures win (Cook Assets/kitchens/k<n>-<part>.png, the same shape as the drawn part) and writes the webp files.
Run: py -3 scripts/make-cook-kitchens.py            all
     py -3 scripts/make-cook-kitchens.py ring k6    one part of every kitchen, and all of the sixth        (needs Pillow, node, Chrome)
"""
import json
import os
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor

import cv2
import numpy as np
from PIL import Image, ImageChops

from cook_art import CODEX, FEST, OUT, ROOT, fit, load, trim

SHARED = os.path.join(FEST, "00_shared")
PRODUCTS = os.path.join(ROOT, "public", "business", "sauce", "products")
FROM = {
    os.path.join(SHARED, "cooking_equipment"): "citrus_juicer countertop_blender microwave rice_cooker soup_stockpot two_slot_toaster".split(),
    os.path.join(SHARED, "environment_props"): "leafy_flower_planter prop_flower_planter decorative_barrel_leaves produce_crate".split(),
    PRODUCTS: "olive-oil wine-vinegar sesame-oil honey passata mustard salt cumin paprika turmeric curry-powder garlic basil".split(),
    os.path.join(ROOT, "public", "toon"): "cloche trophy".split(),
}


def solid(im):
    """Without the soft shadow painted under a prop: the wall draws its own."""
    a = im.getchannel("A")
    n, marks, stats, _ = cv2.connectedComponentsWithStats((np.array(a) > 150).astype("uint8"))
    big = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))  # (scraps of a neighbour on its sheet are left out)
    x, y, w, h = stats[big][:4]
    keep = cv2.dilate((marks == big).astype("uint8") * 255, np.ones((5, 5), "uint8"))
    im = im.copy()
    im.putalpha(ImageChops.multiply(a, Image.fromarray(keep)))
    return im.crop((x, y, x + w, y + h))


with tempfile.TemporaryDirectory(dir=os.environ.get("TEMP")) as tmp:
    sizes = {}
    for folder, names in FROM.items():
        for name in names:
            file = os.path.join(folder, name + ".png")
            im = fit(solid(load(file if os.path.exists(file) else file[:-4] + ".webp")), 340, 340)
            im.save(os.path.join(tmp, name + ".png"))
            sizes[name] = im.size
    with open(os.path.join(tmp, "sizes.json"), "w") as f:
        json.dump(sizes, f)
    drawn = os.path.join(tmp, "out")
    os.makedirs(drawn)
    subprocess.run(["node", os.path.join(ROOT, "tools", "e2e", "draw-cook-kitchens.mjs"), tmp, drawn, *sys.argv[1:]], check=True, cwd=ROOT)

    def write(file):
        im = load(drawn, file)
        own = os.path.join(CODEX, "kitchens", file)
        if os.path.exists(own):
            im = trim(load(own)).resize(im.size, Image.LANCZOS)
        im.save(os.path.join(OUT, file[:-4] + ".webp"), quality=86, method=4)

    with ThreadPoolExecutor(4) as pool:
        list(pool.map(write, os.listdir(drawn)))
files = [f for f in os.listdir(OUT) if f[0] == "k" and f[1].isdigit()]
print(len(files), "kitchen pictures,", sum(os.path.getsize(os.path.join(OUT, f)) for f in files) // 1024, "KB")
