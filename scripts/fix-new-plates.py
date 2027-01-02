"""
TWO PLATES PAINTED AGAIN FROM WHAT THE PLAYER MADE (2027-01-01): Codex's sushi had its rice outside, and its onigiri no seaweed, but the mat (roll-1.png) rolls the seaweed outside
and wraps it round the rice. Their plates get the very pieces of the mat's last pictures, so that what is made is what is served.
Writes New Dishes Assets/plates-4b.png and plates-7b.png (scripts/dish-sheets.json); Codex's own sheets stay as they came. Run after make-new-dishes-art.py, before make-dish-assets.py.
"""
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SRC = "New Dishes Assets/"
CELL = 512


def sheet(name):
    return Image.open(f"{SRC}{name}.png").convert("RGBA")


def stage(name, n, of):
    im = Image.open(f"public/cook/st-{name}.webp").convert("RGBA")
    w = im.width // of
    im = im.crop((n * w, 0, n * w + w, im.height))
    return im.crop(im.getbbox())


def put(im, piece, x, y, w):
    """`x`, `y`: the middle of its foot. With the soft shadow it throws on the plate."""
    one = piece.resize((w, round(w * piece.height / piece.width)), Image.LANCZOS)
    dark = Image.new("RGBA", im.size)
    a = one.getchannel("A").point(lambda v: int(v * 0.42))
    dark.paste((70, 40, 24, 255), (x - w // 2 + 3, y - one.height + 6), a)
    im.alpha_composite(dark.filter(ImageFilter.GaussianBlur(5)))
    im.alpha_composite(one, (x - w // 2, y - one.height))


def wiped(im, box):
    """The plate without what lay in this box: its own smooth white goes on."""
    x0, y0, x1, y1 = box
    a = np.array(im.crop((x0 - 60, y0 - 60, x1 + 60, y1 + 60)))
    hole = np.zeros(a.shape[:2], np.uint8)
    hole[60:-60, 60:-60] = 255
    # (only the food and its shade: the plate's own rim stays)
    rgb = a[..., :3].astype(int)
    food = ((rgb.max(2) - rgb.min(2) > 26) | (rgb.max(2) < 196)).astype(np.uint8) * 255
    hole &= cv2.dilate(food, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (19, 19)))
    # (nor what is outside the plate: there is no colour there)
    hole &= cv2.erode((a[..., 3] > 250).astype(np.uint8) * 255, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (37, 37)))
    small = cv2.resize(a[..., :3], None, fx=0.25, fy=0.25, interpolation=cv2.INTER_AREA)
    gone = cv2.resize(hole, (small.shape[1], small.shape[0]), interpolation=cv2.INTER_NEAREST)
    clean = cv2.GaussianBlur(cv2.inpaint(small, gone, 6, cv2.INPAINT_TELEA), (0, 0), 3)
    big = cv2.resize(clean, (a.shape[1], a.shape[0]), interpolation=cv2.INTER_CUBIC)
    k = cv2.GaussianBlur(hole, (0, 0), 3)[..., None] / 255.0
    a[..., :3] = (a[..., :3] * (1 - k) + big * k).astype("uint8")
    im.paste(Image.fromarray(a, "RGBA"), (x0 - 60, y0 - 60))


# three rice triangles, each with its seaweed
im = sheet("plates-4")
tri = stage("onigiri", 3, 4)
X, Y = 3 * CELL, 1 * CELL
k = CELL / 740
for x, foot, w in ((398, 352, 316), (200, 474, 300), (414, 578, 342)):
    put(im, tri, round(X + x * k), round(Y + foot * k), round(w * k))
im.save(SRC + "plates-4b.png")

# two rows of sushi, seaweed outside: the first piece of the cut roll, eight times
im = sheet("plates-7")
roll = Image.open("public/cook/st-sushiroll.webp").convert("RGBA")
w = roll.width // 4
last = roll.crop((3 * w, 0, roll.width, roll.height))
last = last.crop(last.getbbox())
S = last.width / 730
m = Image.new("L", (last.width * 4, last.height * 4), 0)
d = ImageDraw.Draw(m)
for shift in range(0, 46):
    d.ellipse([v * S * 4 for v in (shift + 1, 1, shift + 139, last.height / S - 1)], fill=255)
piece = last.copy()
piece.putalpha(Image.fromarray(np.minimum(np.asarray(m.resize(last.size, Image.LANCZOS)), np.asarray(last.getchannel("A")))))
piece = piece.crop(piece.getbbox())
X, Y = 1 * CELL, 1 * CELL
at = lambda x, y: (round(X + x * k), round(Y + y * k))
wiped(im, (*at(52, 262), *at(676, 590)))
for row, foot in ((0, 424), (1, 590)):
    for n in range(4):
        x, y = at(150 + n * 146 + row * 8, foot)
        put(im, piece, x, y, round(136 * k))
im.save(SRC + "plates-7b.png")
print("plates-4b and plates-7b")
