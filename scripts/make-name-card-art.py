"""The restaurant name card's pictures (developer 2026-12-28), cut out of their mock-up `art-source/name-card/mock-up.png` (900 x 1600) into `public/toon/`:
  name-house.webp  the little restaurant front (roof, awning, window, flowers)
  name-room-tall.webp / name-room-wide.webp   the soft dining room behind the card
  name-sign.webp   the hanging sign on its iron arm, with the painted words taken off (the game writes the name)
Codex's own pictures (`Name Card Assets/house.png`, `sign.png`, `room-tall.png`, `room-wide.png`; docs/planning/NAME-CARD-CODEX-PROMPTS-2026-12-28.md) are used instead as soon as they exist.
Run: py -3 scripts/make-name-card-art.py
"""
import os
import cv2
import numpy as np

SRC = "art-source/name-card/"
NEW = "Name Card Assets/"
OUT = "public/toon/"
im = cv2.imread(SRC + "mock-up.png")


def save(name, bgra, width, q=90):
    a = bgra[:, :, 3]
    ys, xs = np.where(a > 8)
    bgra = bgra[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1]
    k = min(1, width / bgra.shape[1])
    if k < 1:
        bgra = cv2.resize(bgra, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)
    cv2.imwrite(OUT + name + ".webp", bgra, [cv2.IMWRITE_WEBP_QUALITY, q])
    print(name, bgra.shape[1], bgra.shape[0], os.path.getsize(OUT + name + ".webp") // 1024, "KB")


def cut(poly, sure, img, box):
    """GrabCut inside a hand-drawn outline: `poly` = nothing outside it, `sure` = certainly the thing."""
    x0, y0, x1, y1 = box
    part = img[y0:y1, x0:x1]
    m = np.full(part.shape[:2], cv2.GC_BGD, np.uint8)
    off = np.array([x0, y0])
    cv2.fillPoly(m, [np.array(poly) - off], cv2.GC_PR_FGD)
    for s in sure:
        cv2.fillPoly(m, [np.array(s) - off], cv2.GC_FGD)
    cv2.grabCut(part, m, None, np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_MASK)
    a = np.where((m == cv2.GC_FGD) | (m == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)
    # one piece, no specks
    n, lab, st, _ = cv2.connectedComponentsWithStats(a)
    a = np.where(np.isin(lab, [i for i in range(1, n) if st[i, 4] > 120]), 255, 0).astype(np.uint8)
    a = cv2.GaussianBlur(cv2.erode(a, np.ones((2, 2), np.uint8)), (0, 0), 0.8)
    return np.dstack([part, a])


def given(name, width):
    p = NEW + name + ".png"
    if not os.path.exists(p):
        return False
    save("name-" + name, cv2.imread(p, cv2.IMREAD_UNCHANGED), width, 80)
    return True


if not given("house", 520):  # (a kit piece stays under 40 KB: toon-art-qa B1)
    outline = [
        (102, 222), (128, 176), (158, 150), (190, 118), (270, 114), (470, 130), (480, 150), (512, 141),
        (542, 145), (572, 168), (622, 188), (628, 210), (590, 222), (552, 206), (524, 228), (524, 286), (478, 290), (474, 380),
        (478, 440), (478, 462), (122, 464), (122, 446), (112, 436), (108, 424), (104, 408), (98, 390), (96, 368), (106, 346),
        (120, 330), (114, 316), (118, 298), (128, 286), (122, 262), (136, 240), (134, 234), (106, 240),
    ]
    sure = [
        [(200, 124), (460, 140), (510, 180), (515, 270), (250, 260), (150, 230), (150, 170)],
        [(150, 236), (472, 290), (468, 452), (210, 452), (150, 440), (150, 400)],
        [(134, 402), (204, 402), (196, 444), (142, 444)],
    ]
    save("name-house", cut(outline, sure, im, (90, 100, 640, 475)), 760)

if not given("sign", 420):
    wood = im.copy()
    # the painted words: light letters and their dark edge, inside the board only
    words = np.zeros(im.shape[:2], np.uint8)
    for x0, y0, x1, y1 in ((532, 313, 752, 366), (592, 360, 696, 414)):
        words[y0:y1, x0:x1] = 255
    # each row takes the wood from the clean board beside it, and the fine grain of the clean strip under the words
    strip = im[411:423, 540:745].astype(np.float32)
    grain = strip - cv2.GaussianBlur(strip, (0, 0), 6)
    for x0, y0, x1, y1 in ((532, 313, 752, 366), (592, 366, 696, 414)):
        for y in range(y0, y1):
            if y0 == 313:
                left, right = im[y, 518:530].mean(0), im[y, 754:764].mean(0)
            else:
                left, right = im[y, 580:590].mean(0), im[y, 698:706].mean(0)
            t = np.linspace(0, 1, x1 - x0)[:, None]
            g = np.resize(grain[y % 12], (x1 - x0, 3))
            wood[y, x0:x1] = np.clip(left * (1 - t) + right * t + g, 0, 255)
    calm = cv2.GaussianBlur(wood, (0, 0), sigmaX=5, sigmaY=1.1)
    wood[words > 0] = calm[words > 0]
    soft = cv2.GaussianBlur(words, (0, 0), 2)[:, :, None] / 255.0
    base = (im * (1 - soft) + wood * soft).astype(np.uint8)
    outline = [
        (512, 222), (520, 202), (538, 200), (552, 216), (640, 214), (694, 218), (702, 196), (726, 192), (752, 202), (752, 232),
        (738, 248), (728, 250), (732, 280), (756, 285), (768, 298), (781, 312), (778, 340), (782, 398), (776, 418), (752, 430), (738, 446),
        (546, 446), (530, 430), (504, 418), (496, 400), (499, 316), (512, 299), (524, 285), (546, 278), (546, 246), (516, 252),
    ]
    sure = [
        [(540, 290), (580, 274), (640, 264), (700, 274), (740, 290), (768, 306), (774, 320), (774, 410), (734, 434), (546, 434), (508, 410), (507, 320), (516, 304)],
        [(522, 238), (560, 224), (640, 224), (700, 232), (700, 240), (640, 232), (560, 234)],
    ]
    save("name-sign", cut(outline, sure, base, (490, 185, 795, 455)), 560)


def room(name, img, size):
    img = cv2.resize(img, size, interpolation=cv2.INTER_AREA)
    f = f"{OUT}name-{name}.webp"
    cv2.imwrite(f, img, [cv2.IMWRITE_WEBP_QUALITY, 82])
    print(name, size, os.path.getsize(f) // 1024, "KB")


if os.path.exists(NEW + "room-tall.png"):
    room("room-tall", cv2.imread(NEW + "room-tall.png"), (720, 1280))
else:
    # the mock-up's own room: the card's place is filled from the colours round it, softer the farther in
    hole = np.zeros(im.shape[:2], np.uint8)
    cv2.rectangle(hole, (50, 250), (850, 1395), 255, -1)
    cv2.rectangle(hole, (92, 104), (800, 260), 255, -1)
    small = cv2.resize(im, (225, 400), interpolation=cv2.INTER_AREA)
    gap = cv2.dilate(cv2.resize(hole, (225, 400)), np.ones((5, 5), np.uint8))
    filled = cv2.resize(cv2.GaussianBlur(cv2.inpaint(small, gap, 9, cv2.INPAINT_TELEA), (0, 0), 5), (900, 1600))
    soft = cv2.GaussianBlur(hole, (0, 0), 12)[:, :, None] / 255.0
    keep = np.clip(soft * 2, 0, 1)
    room("room-tall", (im * (1 - keep) + filled * keep).astype(np.uint8), (720, 1280))
if os.path.exists(NEW + "room-wide.png"):
    room("room-wide", cv2.imread(NEW + "room-wide.png"), (1600, 900))
else:
    din = cv2.imread("public/landscape-art/true/dining-02.webp")[60:780, 320:1600]
    room("room-wide", (cv2.GaussianBlur(din, (0, 0), 9) * 0.78).astype(np.uint8), (1280, 720))
