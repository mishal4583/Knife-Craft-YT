"""
The pictures of bug list 2 that are not food (developer 2026-12-29; prompts: docs/planning/BUGS-2-CODEX-PROMPTS-2026-12-29.md) -> public/

Sources (git-ignored): "Bug Fix 2 Assets/". The food of that list goes through make-cook-food-art.py, make-dish-assets.py and make-cook-dishes.py.
Run: py -3 scripts/make-bugs2-art.py [pages|shelf|ribbon|finish|slices ...]   (needs Pillow, numpy)
"""
import os
import sys

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "Bug Fix 2 Assets")
PUB = os.path.join(ROOT, "public")
ONLY = sys.argv[1:]


def load(name):
    return Image.open(os.path.join(SRC, name + ".png"))


def save(im, path, size=None, q=80):
    if size:
        im = im.resize(size, Image.LANCZOS)
    out = os.path.join(PUB, *path.split("/"))
    os.makedirs(os.path.dirname(out), exist_ok=True)
    im.save(out, quality=q, method=6)
    print(path, im.size, f"{os.path.getsize(out) / 1024:.0f} kB")


def clean(im, low=24):
    """A cut-out without the faint haze round it, and without specks that belong to nothing."""
    import cv2

    a = np.array(im.convert("RGBA"))
    alpha = np.clip((a[..., 3].astype(int) - low) * 255 / (255 - low), 0, 255).astype("uint8")
    n, marks, stats, _ = cv2.connectedComponentsWithStats((alpha > 60).astype("uint8"), connectivity=8)
    big = stats[1:, cv2.CC_STAT_AREA].max() if n > 1 else 0
    keep = np.isin(marks, [i for i in range(1, n) if stats[i, cv2.CC_STAT_AREA] > max(30, big * 0.0015)]).astype("uint8")
    keep = cv2.dilate(keep, np.ones((5, 5), "uint8"))
    a[..., 3] = alpha * keep
    return Image.fromarray(a, "RGBA")


def trim(im):
    return im.crop(im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox())


def pages():
    """The rooms beside the list pages (issue 1), wide windows only."""
    for n in "market business maintenance inventory equipment menu kitchen restaurant operations".split():
        save(load("page-" + n).convert("RGB"), f"landscape-art/sections/{n}.webp", (1600, 900), 80)
    save(load("banner-inventory").convert("RGB"), "inventory/stockroom-banner.webp", (1440, 480), 82)


def standing_room():
    """The upright room (developer 2026-12-30: "place it properly in the floor"): the painted one has a window and a worktop where the cabinet stands, so its plain wall and ivy (mirrored)
    go over the wide room's green panels and wooden floor. The floor begins at 72 % (SauceShelf.tsx ROOM.tall)."""
    from PIL import ImageOps

    w, h, line = 1080, 1920, 1382
    tall, wide = load("shelf-room-tall").convert("RGB"), load("shelf-room-wide").convert("RGB")
    k = w / 920  # (between the two counters)
    panels = wide.crop((554, 608, 1474, 933)).resize((w, round(325 * k)), Image.LANCZOS)
    floor = wide.crop((554, 933, 1474, 1080)).resize((w, h - line), Image.LANCZOS)
    top = line - panels.height
    wall = tall.crop((540, 0, 1080, 1256)).resize((540, top), Image.LANCZOS)
    room = Image.new("RGB", (w, h))
    room.paste(wall, (540, 0))
    room.paste(ImageOps.mirror(wall), (0, 0))
    room.paste(panels, (0, top))
    room.paste(floor, (0, line))
    return room


def shelf():
    """The Sauce Shelf (issue 5): its room, its cabinet (6 x 4 in a wide window, 4 x 6 upright), the locked jar and the sign."""
    save(load("shelf-room-wide").convert("RGB"), "business/sauce/shelf-backdrop-wide.webp", (1600, 900), 80)
    save(standing_room(), "business/sauce/shelf-backdrop-tall.webp", (810, 1440), 82)
    # cut to these boxes: SauceShelf.tsx reads the cubbies in shares of them
    save(clean(load("shelf-cabinet-wide")).crop((222, 17, 1313, 999)), "business/sauce/shelf-cabinet-wide.webp", q=84)
    save(clean(load("shelf-cabinet-tall")).crop((18, 31, 1006, 1506)), "business/sauce/shelf-cabinet-tall.webp", q=84)
    props = load("shelf-props")
    jar = trim(clean(props.crop((0, 0, 1024, 1024))))
    save(jar, "business/sauce/shelf-locked.webp", (round(jar.width * 200 / jar.height), 200), 86)
    sign = trim(clean(props.crop((1024, 0, 2048, 1024))))
    save(sign, "business/sauce/shelf-sign.webp", (640, round(sign.height * 640 / sign.width)), 86)


def ribbon():
    """The Market's URGENT ribbon (issue 7): only the ribbon itself, without the stray dots above it."""
    import cv2

    im = clean(load("urgent-ribbon"))
    a = np.array(im)
    n, marks, stats, _ = cv2.connectedComponentsWithStats((a[..., 3] > 60).astype("uint8"))
    a[marks != 1 + int(stats[1:, cv2.CC_STAT_AREA].argmax())] = 0
    im = trim(Image.fromarray(a))
    save(im, "toon/urgent-ribbon.webp", (348, round(im.height * 348 / im.width)), 88)


def finish():
    """The last touches at the stove (issue 10): the garnishes, and the spoon and the tongs that toss and arrange."""
    sheet = load("garnish")
    names = ["parsley", "basil", "coriander", "mint", "dill", "thyme", "chives", "lemon"]
    for i, n in enumerate(names):
        x, y = (i % 4) * 512, (i // 4) * 512
        im = trim(clean(sheet.crop((x, y, x + 512, y + 512))))
        k = 200 / max(im.size)
        save(im, f"cook/garnish-{n}.webp", (round(im.width * k), round(im.height * k)), 86)
    tools = load("finish-tools")
    for i, n in enumerate(["spoon", "tongs"]):
        im = trim(clean(tools.crop((i * 768, 0, (i + 1) * 768, 1024))))
        save(im, f"cook/tool-{n}.webp", (round(im.width * 420 / im.height), 420), 86)


# the front slice of each meat's painting, whole and in full view: (sheet, columns, rows, cell, its outline at 630 px a cell)
SLICES = {
    "steak": ("Dish Sheets Assets/DS-02.png", 4, 4, 7, [(87, 345), (103, 306), (120, 301), (150, 318), (200, 352), (222, 362), (243, 374), (272, 396), (288, 422), (286, 452), (264, 490), (240, 503), (214, 496), (170, 458), (130, 418), (100, 378)]),
    "salmon": ("Bug Fix Assets/dishes-2.png", 3, 2, 3, [(80, 372), (88, 346), (110, 330), (150, 338), (200, 362), (245, 384), (268, 410), (263, 440), (246, 470), (226, 487), (205, 484), (160, 452), (110, 412), (85, 394)]),
    "chicken": ("Dish Sheets Assets/DS-13.png", 4, 4, 8, [(106, 440), (115, 420), (140, 390), (180, 372), (230, 361), (280, 365), (305, 380), (315, 405), (300, 430), (260, 455), (210, 480), (165, 490), (135, 485), (112, 462)]),
}


def slices():
    """A cooked, cut slice of each meat, so the plate that is arranged shows the very slices of the finished dish."""
    from PIL import ImageDraw, ImageFilter

    for name, (sheet, cols, rows, cell, line) in SLICES.items():
        im = Image.open(os.path.join(ROOT, *sheet.split("/"))).convert("RGBA")
        w, h = im.width // cols, im.height // rows
        x, y = cell % cols * w, cell // cols * h
        im = im.crop((x, y, x + w, y + h))
        mask = Image.new("L", (w * 4, h * 4), 0)
        ImageDraw.Draw(mask).polygon([(a * w * 4 / 630, b * w * 4 / 630) for a, b in line], fill=255)
        im.putalpha(mask.filter(ImageFilter.GaussianBlur(9)).point(lambda v: max(0, min(255, (v - 90) * 3))).resize((w, h), Image.LANCZOS))
        im = trim(im)
        box = Image.new("RGBA", (200, 200))
        k = 196 / im.width
        im = im.resize((196, round(im.height * k)), Image.LANCZOS)
        box.alpha_composite(im, (2, (200 - im.height) // 2))
        save(box, f"cook/{name}-slice.webp", q=86)
        # and a few of them in the tray, for the step pictures
        tray = Image.new("RGBA", (280, 191))
        small = im.resize((132, round(im.height * 132 / im.width)), Image.LANCZOS)
        for i in range(4):
            tray.alpha_composite(small, (106 - i * 22, 14 + i * 22))
        save(tray, f"cook/tray-{name}-slice.webp", q=84)


JOBS = {"pages": pages, "shelf": shelf, "ribbon": ribbon, "finish": finish, "slices": slices}
if __name__ == "__main__":
    for name, job in JOBS.items():
        if not ONLY or name in ONLY:
            job()
