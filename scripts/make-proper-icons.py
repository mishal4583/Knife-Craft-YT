"""The Codex sheets of 2026-12-26 (developer: "instead of stupid cartoonish emojis use proper assets"; prompts and cell names: docs/planning/PROPER-ASSETS-CODEX-PROMPTS-2026-12-26.md).

  Kit Assets/k10-icons/i1..i8  ->  public/icons/<name>.webp              128 x 128 (the six machines 224 x 224: they are 92 px on the Market's cards)
  Kit Assets/k9-supplies/c1..c6 -> public/business/supplies/<id>.webp    160 x 160
  c6 cells 3 and 4, c7           -> public/toon/psc-{cart,box,plank}.webp

A picture is cut by its SHAPES, not by the grid line: every shape goes to the cell its centre is in, so a plate that spills over its line is cut whole and never carries a piece of its
neighbour. This script runs AFTER make-icon-assets.py and make-market-assets.py: it replaces the older pictures of the same names. Run: py -3 scripts/make-proper-icons.py"""
import os
import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
KIT = os.path.join(ROOT, "Kit Assets")
CELL = 512
ICONS = {
    "i1-machines": "machine-coffee machine-drinks machine-pizza machine-burger machine-icecream machine-fries coffee cup-straw pizza burger ice-cream fries",
    "i2-achievements": "lightning heart stew-pot sparkles sponge bubbles magnet infinity recycle toolbox dagger feather",
    "i3-papers-money-day": "receipt scroll ledger file-cabinet credit-card money-flying sunrise bulb info pushpin soon wine",
    "i4-people": "two-people one-person waiter mechanic grandma wave handshake hand-up happy frown worried grimace",
    "i5-kitchen-goods": "bowl-spoon bottle jar milk salt spoon pouring paper-roll gloves droplet bucket test-tube",
    "i6-meals-rooms": "toast egg bento teapot plate-cutlery croissant service-bell door car construction toilet restroom",
    "i7-signs": "arrow-up arrow-down undo repeat play pause no-entry question-white magnifier-right magnifier-left tv clapper",
    "i8-extras": "robot knobs globe camera party-popper walker shallow-pan olive thermometer eyes pin-round drumstick",
}
SUPPLIES = {
    "c1-tableware": "dinner-plates side-plates soup-bowls dessert-plates water-glasses highball-glasses coffee-tea-set water-jugs salt-pepper napkin-holders menu-stands microwave-containers",
    "c2-cutlery-prep": "mixing-bowls storage-containers measuring-cups kitchen-scales thermometers oven-mitts dinner-forks dessert-forks dinner-knives steak-knives teaspoons soup-spoons",
    "c3-cooking-tools": "stock-pot saucepans frying-pans saute-pans tongs spatulas ladles whisks peelers graters skimmers sheet-pans",
    "c4-takeaway": "foil-containers thali-containers kraft-boxes burger-boxes deli-sheets food-wrap paper-bags carry-bags tissues paper-napkins wet-wipes cutlery-packs",
    "c5-cleaning": "toothpicks tamper-labels dish-soap cleaning-liquid floor-cleaner disinfectant hand-soap toilet-paper paper-towels sponges-cloths bin-liners mop-bucket",
    "c6-last-pieces": "brooms toilet-brushes",
}


def cells(path):
    """The sheet's pictures by cell number, each trimmed to its own shapes."""
    im = np.array(Image.open(path).convert("RGBA"))
    solid = im[..., 3] > 24
    lab, n = nd.label(nd.binary_dilation(solid, np.ones((3, 3)), iterations=2))
    owner = np.full(n + 1, -1)
    for k, box in enumerate(nd.find_objects(lab), 1):
        h, w = box[0].stop - box[0].start, box[1].stop - box[1].start
        if ((lab[box] == k) & solid[box]).sum() < 40:
            continue  # a stray speck
        assert max(h, w) < 1.2 * CELL, f"{path}: two pictures touch at {box}"
        owner[k] = min(2, (box[0].start + h // 2) // CELL) * 4 + min(3, (box[1].start + w // 2) // CELL)
    who = owner[lab]
    out = {}
    for c in range(12):
        m = (who == c) & (lab > 0)
        if not m.any():
            continue
        ys, xs = np.nonzero(m)
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        piece = im[y0:y1, x0:x1].copy()
        piece[~m[y0:y1, x0:x1]] = 0
        pic = Image.fromarray(piece, "RGBA")
        out[c] = pic.crop(pic.getchannel("A").point(lambda v: 255 if v > 12 else 0).getbbox())
    return out


def shrink(im, size):
    """Resized with the colour weighed by the alpha, so no dark or pale fringe grows at the edge."""
    a = np.array(im).astype(np.float32)
    a[..., :3] *= a[..., 3:] / 255
    ch = [np.array(Image.fromarray(a[..., k]).resize(size, Image.LANCZOS)) for k in range(4)]
    al = np.clip(ch[3], 0, 255)
    rgb = [np.clip(c / np.maximum(al, 1) * 255, 0, 255) for c in ch[:3]]
    return Image.fromarray(np.dstack([*rgb, al]).round().astype("uint8"), "RGBA")


def square(im, size, inner):
    k = inner / max(im.size)
    im = shrink(im, (max(1, round(im.width * k)), max(1, round(im.height * k))))
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.paste(im, ((size - im.width) // 2, (size - im.height) // 2))
    return out


def portrait(im):
    """A guest's mood is drawn at 15 to 40 px, where a whole figure at a table has no readable face: the head in a round cream frame."""
    n, r = 480, 220
    k = r / 150
    big = shrink(im, (round(im.width * k), round(im.height * k)))
    yy, xx = np.mgrid[0:n, 0:n]
    d = np.hypot(xx - n / 2 + 0.5, yy - n / 2 + 0.5)
    disc = np.clip(r + 0.5 - d, 0, 1)
    base = np.zeros((n, n, 4), np.float32)
    base[..., :3], base[..., 3] = (255, 236, 200), 255
    out = Image.fromarray(base.astype("uint8"), "RGBA")
    out.alpha_composite(big, (round(n / 2 - big.width * 0.47), 34))
    a = np.array(out).astype(np.float32)
    ring = np.clip(d - (r - 16) + 0.5, 0, 1)[..., None]
    a[..., :3] = a[..., :3] * (1 - ring) + np.array((90, 42, 14)) * ring
    a[..., 3] = disc * 255
    return Image.fromarray(a.round().astype("uint8"), "RGBA").crop((n // 2 - r, n // 2 - r, n // 2 + r, n // 2 + r))


def save(im, *path):
    p = os.path.join(ROOT, "public", *path)
    im.save(p, "WEBP", quality=86, method=6, alpha_quality=92)
    return os.path.getsize(p)


total = 0
for sheet, names in ICONS.items():
    got = cells(os.path.join(KIT, "k10-icons", sheet + ".png"))
    for c, name in enumerate(names.split()):
        pic = got[c]
        if name == "pause":
            pic = pic.rotate(90, expand=True)  # painted lying down, like an "equals"
        if name in ("happy", "frown", "worried", "grimace"):
            pic = portrait(pic)
        size = 224 if name.startswith("machine-") else 128
        total += save(square(pic, size, round(size * 0.94)), "icons", name + ".webp")
print("icons", total // 1024, "KB")

total = 0
for sheet, names in SUPPLIES.items():
    got = cells(os.path.join(KIT, "k9-supplies", sheet + ".png"))
    for c, name in enumerate(names.split()):
        total += save(square(got[c], 160, 150), "business", "supplies", name + ".webp")
    if sheet.startswith("c6"):
        for c, name, w in ((2, "cart", 160), (3, "box", 96)):
            save(shrink(got[c], (w, round(got[c].height * w / got[c].width))), "toon", f"psc-{name}.webp")
print("supplies", total // 1024, "KB")

plank = Image.open(os.path.join(KIT, "k9-supplies", "c7-title-plank.png")).convert("RGBA")
plank = plank.crop(plank.getchannel("A").point(lambda v: 255 if v > 12 else 0).getbbox())
plank = shrink(plank, (900, round(plank.height * 900 / plank.width)))
print("plank", plank.size, save(plank, "toon", "psc-plank.webp") // 1024, "KB")
