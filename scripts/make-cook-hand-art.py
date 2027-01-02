"""What the chef holds at the stove (developer 2026-12-31: "the pan handle should be on the chef's palms", "dont move the entire bowl just the spoon with spices in it").
Made from the game's own paintings (no new sheet):
  k<n>-pan, k<n>-wok   the painted pan and wok of Cook Assets/painted/cookware-<n>.png with one long handle that comes out at the front, to the chef;
                       the wok keeps its small loop on the far side, as a real one has it. The pot is right as painted: it is lifted by its two ears and stirred.
  spoon, spoon-of-<id> a wooden spoon, its handle to the chef, empty and full of each spice and paste;
  bare-<id>            a bowl while its spoon is in the hand;  basic-<id>  the same bowl with that spoon standing in it (first pictures: Cook Assets/basics-before-spoon).
Run after make-cook-kitchens.py and make-cook-pantry.py: py -3 scripts/make-cook-hand-art.py
"""
import importlib
import math
import os

import cv2
import numpy as np
from PIL import Image

from cook_art import CODEX, OUT, PAINTED, load

kitchens = importlib.import_module("make-cook-kitchens")
FIRST = os.path.join(CODEX, "basics-before-spoon")


def arr(im):
    return np.array(im.convert("RGBA")).astype(np.float32)


def grid(h, w):
    return np.mgrid[0:h, 0:w].astype(np.float32)


def split(q):
    return np.dstack([np.clip(q[..., :3] / np.maximum(q[..., 3:] / 255, 1e-4), 0, 255), q[..., 3:]])


def pre(a):
    return np.dstack([a[..., :3] * a[..., 3:] / 255, a[..., 3:]])


def over(d, s):
    al, da = s[..., 3:] / 255, d[..., 3:] / 255
    oa = al + da * (1 - al)
    return np.dstack([(s[..., :3] * al + d[..., :3] * da * (1 - al)) / np.maximum(oa, 1e-4), oa * 255])


def warp(a, m, size, how=cv2.INTER_AREA):
    return split(np.clip(cv2.warpAffine(pre(a).astype(np.float32), m, size, flags=how), 0, 255))


def mirror(a, c):
    return warp(a, np.float32([[-1, 0, 2 * c], [0, 1, 0]]), (a.shape[1], a.shape[0]), cv2.INTER_LINEAR)


def save(a, name, q=88):
    Image.fromarray(np.clip(a, 0, 255).astype("uint8"), "RGBA").save(os.path.join(OUT, f"{name}.webp"), quality=q, method=5)


def soft(mask, s):
    return cv2.GaussianBlur(mask.astype(np.float32), (0, 0), s)


# ---- the pan and the wok ----
def middle(a, row):
    xs = np.where(a[row, :, 3] > 128)[0]
    return (xs[0] + xs[-1]) / 2


def pan_parts(a):
    """The pan without its handle (that corner is the other side of it, turned over), and the handle by itself."""
    h, w = a.shape[:2]
    yy, xx = grid(h, w)
    c = middle(a, 270)
    turned = mirror(a, c)
    k = np.clip((xx - 318 + (yy - 60) * 0.12) / 26, 0, 1) * np.clip((236 - yy) / 22, 0, 1)
    k[(xx > c + 190) & (yy < 262)] = 1
    k = soft(k, 3)[..., None]
    body = split(pre(a) * (1 - k) + pre(turned) * k)
    out = ((turned[..., 3] < 110) & (a[..., 3] > 20) & (xx > c + 90) & (yy < 250)).astype("uint8")
    n, marks, stats, _ = cv2.connectedComponentsWithStats(cv2.erode(out, np.ones((7, 7), "uint8")))
    mine = cv2.dilate((marks == 1 + np.argmax(stats[1:, 4])).astype("uint8"), np.ones((13, 13), "uint8")) & out
    handle = a.copy()
    handle[..., 3] *= np.clip(soft(mine, 0.8) * 1.3, 0, 1)
    ys, xs = np.where(handle[..., 3] > 100)
    far = (xs - c) ** 2 + ((ys - 200) * 1.8) ** 2
    near = far < np.percentile(far, 6)
    return body, handle, (float(xs[near].mean()), float(ys[near].mean())), c


def to_the_chef(body, handle, root, c, rim, at, turn, drop, size):
    """The handle, riveted to the front wall under the rim (`at` degrees round it) and coming down to the chef's hand."""
    cy, rx, ry = rim
    w, h = size
    base = np.zeros((h, w, 4), np.float32)
    base[: body.shape[0], : body.shape[1]] = body[:, :w]
    t = math.radians(at)
    m = cv2.getRotationMatrix2D(root, -turn, 1.06)
    m[0, 2] += c + rx * math.cos(t) - root[0]
    m[1, 2] += cy + ry * math.sin(t) + drop - root[1]
    held = warp(handle, m, size, cv2.INTER_CUBIC)
    yy, xx = grid(h, w)
    under = np.clip((np.hypot((xx - c) / rx, (yy - cy) / ry) - 1) * rx * 0.6, 0, 1)  # the rim itself is seen whole
    held[..., 3] *= under
    shade = np.zeros_like(base)
    shade[..., 3] = soft(np.roll(held[..., 3], (9, -3), (0, 1)), 6) * 0.6 * base[..., 3] / 255 * under
    return over(over(base, shade), held)


# the rivets of the wok's second loop (x, y, r)
RIVETS = {1: ((516, 92, 13), (545, 148, 9)), 2: ((512, 91, 13), (541, 146, 9)), 3: ((512, 93, 14), (540, 148, 10)), 4: ((517, 91, 14), (545, 142, 10)), 5: ((512, 92, 14), (536, 130, 13)), 6: ((517, 98, 15),)}
ACROSS = 123.5


def one_loop(a, n):
    """The wok without the loop on its right: its round edge closed, the rivets and the loop's foot painted over with what is round them."""
    h, w = a.shape[:2]
    yy, xx = grid(h, w)
    c = middle(a, 250)
    top = np.where(a[:, int(c), 3] > 128)[0][0]
    cy = top + 122.5
    # (between the loop's two feet the wall's own edge is seen)
    rx = int(c) + 150 + np.where(a[104, int(c) + 150 :, 3] < 60)[0][0] - c + 0.5
    edge = lambda y: np.where(a[y, :, 3] > 128)[0][-1]
    low = 214
    d = max(2, c + rx - edge(low))
    p = np.clip((edge(low) - edge(low + 22)) / 22 * (low - cy) / d, 1.2, 6)
    rim = (1 - np.hypot((xx - c) / rx, (yy - cy) / ACROSS)) * rx * 0.7 + 0.5
    wall = np.where(yy >= cy, c + rx - d * (np.clip(yy - cy, 0, None) / (low - cy)) ** p - xx + 0.5, -9)
    a[..., 3] = np.where((xx > c) & (yy < low), a[..., 3] * np.clip(np.maximum(rim, wall), 0, 1), a[..., 3])
    rgb = np.clip(a[..., :3], 0, 255).astype("uint8")
    e = np.hypot((xx - c) / rx, (yy - cy) / ACROSS)
    dots = np.zeros((h, w), "uint8")
    for x, y, r in RIVETS[n]:
        cv2.circle(dots, (x, y), r, 255, -1)
    dots[e > 0.972] = 0
    fill = cv2.inpaint(rgb, dots, 5, cv2.INPAINT_TELEA)
    k = soft(dots > 0, 1)[..., None]
    out = rgb * (1 - k) + fill * k
    # the loop's foot: the wall as it is a little nearer to the front
    t = np.clip(np.arctan2((yy - cy) / ACROSS, (xx - c) / rx) + 0.42, 0, 1.35)
    near = cv2.remap(rgb, (c + rx * e * np.cos(t)).astype(np.float32), (cy + ACROSS * e * np.sin(t)).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    foot = (xx > c + rx * 0.86) & (e > 1.012) & (yy > cy - 6) & (yy < cy + 72) & (a[..., 3] > 0)
    k = soft(foot, 1.5)[..., None] * (e > 1)[..., None]
    a[..., :3] = out * (1 - k) + near * k
    return a, c, (cy, rx, ACROSS)


# (stoveLayout.ts ART has these shapes; the vessel stands on the last row of the painted one, 382 and 340; nothing is painted in the pan's first OFF rows)
PAN, WOK, OFF = (612, 466), (712, 380), 74


def cookware(n):
    sheet = kitchens.pieces(kitchens.clean(load(PAINTED, f"cookware-{n}.png")))
    pan = arr(sheet[4].resize((640, 382), Image.LANCZOS))
    body, handle, root, c = pan_parts(pan)
    top = np.where(body[:, int(c), 3] > 128)[0][0]
    cy = (top + 323) / 2
    save(to_the_chef(body, handle, root, c, (cy, 224, 323 - cy), 48, 62, 17, PAN)[OFF:], f"k{n}-pan", 86)
    wok, c, rim = one_loop(arr(sheet[5].resize((620, 340), Image.LANCZOS)), n)
    save(to_the_chef(wok, handle, root, c, rim, 46, 60, 20, WOK), f"k{n}-wok", 86)


# ---- the spoon ----
# where the heap is in a basic's 220 px picture: its middle, half its width, half its height
HEAP = {
    "salt": (79, 116, 44, 28), "pepper": (99, 134, 46, 20), "spice": (90, 97, 26, 12), "sugar": (78, 106, 38, 16), "sesame": (110, 95, 58, 32), "oregano": (110, 100, 56, 32),
    "paprika": (112, 106, 56, 32), "cumin": (110, 106, 58, 32), "parmesan": (126, 180, 52, 20), "feta": (100, 100, 30, 25), "chilliflakes": (110, 106, 50, 26),
    "mayo": (99, 150, 34, 20), "miso": (89, 100, 32, 22), "mustard": (94, 90, 34, 18), "tahini": (79, 150, 20, 20), "yogurt": (79, 107, 28, 12),
    "peanut": (110, 100, 56, 30), "greencurry": (110, 102, 50, 34), "chillipaste": (112, 100, 50, 32), "sweetsour": (110, 96, 60, 28),
}
# (from make-new-dishes-art.py: open bowls with no spoon in them, so the bowl stays as it is)
BOWLS = ("peanut", "greencurry", "chillipaste", "sweetsour")
PASTE = {"mayo", "miso", "mustard", "tahini", "yogurt", *BOWLS}
SPOON = (352, 280)
BOWL = (86, 92)
RX, RY = 80, 56


def first(i):
    return arr(load(OUT if i in BOWLS else FIRST, f"basic-{i}.webp"))


def spoon():
    m = cv2.getRotationMatrix2D((84, 330), -93, 0.78)
    m[0, 2] += BOWL[0] - 84
    m[1, 2] += BOWL[1] - 330
    return warp(arr(load(OUT, "tool-spoon.webp")), m, SPOON)


def loaded(base, i):
    pic = first(i)
    cx, cy, rx, ry = HEAP[i]
    yy, xx = grid(SPOON[1], SPOON[0])
    x, y, t = xx - BOWL[0], yy - BOWL[1], math.radians(38)
    along, across = x * math.cos(t) + y * math.sin(t), -x * math.sin(t) + y * math.cos(t)
    a, b = RX * 0.86, RY * 0.8
    round_ = np.arctan2(y, x)
    lumps = 0.03 * np.sin(round_ * 3 + 1) if i in PASTE else 0.05 * np.sin(round_ * 7 + 1) + 0.035 * np.sin(round_ * 13 + 2)
    d = np.minimum(np.hypot(along / a, across / b), np.hypot((x + 2) / (a * 0.86), (y + b * 0.3) / (b * 1.12))) + lumps
    heap = np.clip((1 - d) * a * 0.5 + 0.5, 0, 1)
    fold = lambda q: np.abs(((q + 1) % 4) - 2) - 1
    tex = cv2.remap(pic[..., :3], (cx - fold(x / a) * rx).astype(np.float32), (cy - fold((y + b * 0.2) / (b * 1.2)) * ry).astype(np.float32), cv2.INTER_CUBIC)
    tex = np.clip(tex, 0, 255)
    if i in PASTE:
        tex = cv2.GaussianBlur(tex, (0, 0), 3) * 0.6 + tex * 0.4
    light = np.clip(1.12 - 0.42 * np.clip((y + b * 0.55) / (b * 1.7), 0, 1) ** 1.4 - 0.12 * np.clip(x / a, 0, 1), 0.55, 1.2)[..., None]
    shade = np.zeros_like(base)
    shade[..., :3] = (60, 28, 8)
    shade[..., 3] = soft(np.roll(heap, 5, 0), 4) * 150 * (np.hypot(along / (RX * 0.97), across / (RY * 0.95)) < 1)
    return over(over(base, shade), np.dstack([np.clip(tex * light, 0, 255), heap * 255]))


# painted with a spoon or a scoop in it: that side is the other side of the bowl, turned over
WITH = ("salt", "pepper", "spice", "sugar", "mayo", "miso", "mustard", "yogurt")


def bare(i):
    a = first(i)
    if i not in WITH:
        return a
    h, w = a.shape[:2]
    yy, xx = grid(h, w)
    rows = [np.where(a[y, :, 3] > 128)[0] for y in range(150, 205, 6)]
    c = float(np.median([(r[0] + r[-1]) / 2 for r in rows if len(r)]))
    k = (np.clip((xx - c - 10) / 8, 0, 1) * np.clip((150 - yy) / 14, 0, 1))[..., None]
    b = split(pre(a) * (1 - k) + pre(mirror(a, c)) * k)
    if i in ("salt", "pepper"):  # what is left of the scoop's edge
        k = (np.clip(1 - (np.abs(xx - c - 3) - 13) / 4, 0, 1) * np.clip((yy - 74) / 3, 0, 1) * np.clip((118 - yy) / 8, 0, 1))[..., None]
        b = b * (1 - k) + np.roll(b, 34, 1) * k
        x0, x1 = int(c) - 20, int(c) + 24  # (the back rim and the wall under it run level here)
        t = np.linspace(0, 1, x1 - x0)[None, :, None]
        b[:77, x0:x1] = b[:77, x0 - 1 : x0] * (1 - t) + b[:77, x1 : x1 + 1] * t
    return b


# where the spoon stands in each bowl (the others' own wooden spoon stays)
STAND = {
    "salt": (120, 94), "pepper": (118, 96), "spice": (110, 88), "sugar": (112, 94), "mayo": (112, 82), "sesame": (122, 84), "oregano": (120, 84), "paprika": (118, 88),
    "cumin": (120, 88), "chilliflakes": (120, 88), "tahini": (108, 66),
}


def stood(b, i):
    x, y = STAND[i]
    grip = (158, 226)
    m = cv2.getRotationMatrix2D(grip, -6, 0.33)
    m[0, 2] += x - grip[0]
    m[1, 2] += y - grip[1]
    s = warp(arr(load(OUT, "tool-spoon.webp")), m, (220, 220))
    yy, xx = grid(220, 220)
    s[..., 3] *= np.clip(y + 2.5 + 2 * np.sin(xx * 1.1) - yy, 0, 1)
    s[..., :3] *= (1.02 - 0.35 * np.clip(1 - (y - yy) / 14, 0, 1))[..., None]
    shade = np.zeros_like(b)
    shade[..., :3] = (50, 24, 8)
    shade[..., 3] = np.exp(-(((xx - x) / 13) ** 2 + ((yy - y - 2) / 5) ** 2)) * 120 * b[..., 3] / 255
    return over(over(b, shade), s)


if __name__ == "__main__":
    for n in range(1, 7):
        cookware(n)
    empty = spoon()
    save(empty, "spoon")
    for i in HEAP:
        save(loaded(empty, i), f"spoon-of-{i}")
        if i in ("parmesan", "feta"):
            continue
        b = bare(i)
        save(b, f"bare-{i}")
        if i in STAND:
            save(stood(b, i), f"basic-{i}")
    made = [f for f in os.listdir(OUT) if f.startswith(("spoon-of", "spoon.", "bare-")) or f.endswith(("-pan.webp", "-wok.webp"))]
    print(len(made), "pictures,", sum(os.path.getsize(os.path.join(OUT, f)) for f in made) // 1024, "KB")
