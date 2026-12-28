"""Build the Car Park's art (developer 2026-12-27: real vehicles, not one car in eight colours).

Run from the repository root with:  py -3 scripts/make-car-park-assets.py

Source: Car Park Assets/*.png (the neighbour) and Car Park Assets/v2/*.png (local, not in git; prompts: docs/planning/CAR-PARK-CODEX-PROMPTS-2026-12-27.md)
Output: public/business/carpark/*.webp, public/landscape-art/true/game-car-park.webp

What it does to the sheets:
  - every vehicle is cut from its cell, its painted glow and the haze round it are taken away (the game draws the shadow itself);
  - four sheets came out stretched tall (round helmets were eggs, a car was four times as long as wide): each sheet is brought back to its true shape;
  - every picture is a whole number of cells: 1, 2, 3 or 4 long, front up;
  - the streets: the kerb round the wide lot is painted over and the corners are made smaller, because cars leave on ALL four sides.
"""

from __future__ import annotations

from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OLD = ROOT / "Car Park Assets"
SOURCE = OLD / "v2"
OUTPUT = ROOT / "public" / "business" / "carpark"
WIDE = ROOT / "public" / "landscape-art" / "true" / "game-car-park.webp"

CELL = 160  # one cell of the lot in the vehicle pictures
LANCZOS = Image.Resampling.LANCZOS

# sheet: names row by row, length in cells, (width, height) in cells its widest and longest piece takes, one scale for the whole sheet (True) or each piece
# brought to the full width by itself (False)
SHEETS: dict[str, tuple[list[str], int, tuple[float, float]]] = {
    "cars": (["taxi", "city", "estate", "convertible", "jeep", "pickup", "saloon", "electric"], 2, (0.84, 1.9)),
    "cars-more": (["police", "classic", "buggy", "sports", "wedding", "vintage", "hatchback", "golf-cart"], 2, (0.88, 1.88)),
    "vans": (["bakery", "ice-cream", "ambulance", "food-truck", "camper", "farm-truck", "flower", "builder"], 3, (0.88, 2.9)),
    "big": (["city-bus", "school-bus", "tour-bus", "fire-engine", "removal", "milk-tanker", "hay-lorry", "limousine"], 4, (0.86, 3.9)),
    "bikes": (["pizza-scooter", "moped", "motorbike", "tourer", "quad", "cargo-bike", "ice-trike"], 1, (0.8, 0.98)),
}
BIKE_CELL = 224  # a bike is one cell long: a little finer, its rider is small
EXTRAS = ["hook", "tow-truck", "honk", "heart-gold", "heart-full", "heart-empty", "puff", "drain", "leaves"]
EXTRA_SIZE = {"hook": 176, "tow-truck": 176, "honk": 128, "heart-gold": 80, "heart-full": 80, "heart-empty": 80, "puff": 128, "drain": 96, "leaves": 128}


def save(image: Image.Image, path: Path, max_kb: int) -> None:
    quality = 88
    while quality >= 48:
        image.save(path, "WEBP", quality=quality, method=6)
        if path.stat().st_size <= max_kb * 1024:
            return
        quality -= 6
    raise RuntimeError(f"Could not fit {path.name} below {max_kb} KB")


def clean(cell: Image.Image) -> Image.Image:
    """The solid piece only: the haze and the glow round it go (and a neighbour's crumb at the cell's edge), its own edge stays soft."""
    a = np.array(cell.convert("RGBA"))
    alpha = a[:, :, 3].astype("float32")
    n, marks, stats, _ = cv2.connectedComponentsWithStats((alpha > 170).astype("uint8"))
    h, w = alpha.shape
    biggest = max(stats[1:, cv2.CC_STAT_AREA])
    inside = [i for i in range(1, n) if stats[i, 0] > 1 and stats[i, 1] > 1 and stats[i, 0] + stats[i, 2] < w - 1 and stats[i, 1] + stats[i, 3] < h - 1]
    keep = np.isin(marks, [i for i in range(1, n) if stats[i, 4] > biggest * 0.3 or (i in inside and stats[i, 4] > 500)]).astype("uint8")
    near = cv2.dilate(keep, np.ones((5, 5), "uint8"))
    a[:, :, 3] = (np.clip((alpha - 120) / 100, 0, 1) * 255 * near).astype("uint8")
    ys, xs = np.where(a[:, :, 3] > 90)
    return Image.fromarray(a, "RGBA").crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))


def cells_of(name: str, cols: int, rows: int, count: int) -> list[Image.Image]:
    sheet = Image.open(SOURCE / f"{name}.png").convert("RGBA")
    w, h = sheet.width // cols, sheet.height // rows
    return [clean(sheet.crop(((i % cols) * w, (i // cols) * h, (i % cols + 1) * w, (i // cols + 1) * h))) for i in range(count)]


def vehicles() -> int:
    for sheet, (names, length, (wide, long)) in SHEETS.items():
        unit = BIKE_CELL if length == 1 else CELL
        pics = cells_of(sheet, 4, 2, len(names))
        tallest = max(p.height for p in pics)
        for name, pic in zip(names, pics):
            if sheet == "cars-more":  # drawn in its true shape already
                scale = min(wide * unit / pic.width, long * unit / pic.height)
                w, h = pic.width * scale, pic.height * scale
            else:
                h = pic.height * long * unit / tallest
                # bikes keep their own widths beside each other (a quad is wide, a moped is narrow); the others all fill their bay
                w = pic.width * wide * unit / (331 if sheet == "bikes" else pic.width)
            fitted = pic.resize((round(w), round(h)), LANCZOS)
            canvas = Image.new("RGBA", (unit, unit * length), (0, 0, 0, 0))
            canvas.alpha_composite(fitted, ((unit - fitted.width) // 2, (unit * length - fitted.height) // 2))
            save(canvas, OUTPUT / f"v-{name}.webp", 46)
    return sum(len(names) for names, _, _ in SHEETS.values())


def extras() -> int:
    for name, pic in zip(EXTRAS, cells_of("extras", 3, 3, 9)):
        size = EXTRA_SIZE[name]
        scale = size * 0.98 / max(pic.size)
        fitted = pic.resize((round(pic.width * scale), round(pic.height * scale)), LANCZOS)
        canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        canvas.alpha_composite(fitted, ((size - fitted.width) // 2, (size - fitted.height) // 2))
        save(canvas, OUTPUT / f"{name}.webp", 24)
    for mood in ("happy", "worried", "annoyed", "angry"):
        pic = Image.open(OLD / f"neighbour-{mood}.png").convert("RGBA")
        pic = pic.crop(pic.getchannel("A").getbbox())
        pic.thumbnail((144, 144), LANCZOS)
        canvas = Image.new("RGBA", (144, 144), (0, 0, 0, 0))
        canvas.alpha_composite(pic, ((144 - pic.width) // 2, 144 - pic.height))
        save(canvas, OUTPUT / f"neighbour-{mood}.webp", 20)
    return len(EXTRAS) + 4


def asphalt_over(img: np.ndarray, hole: np.ndarray, grain_at: tuple[int, int, int, int], other: np.ndarray | None = None) -> np.ndarray:
    """Paints plain asphalt over the hole: the colour flows in from its edges, the grain is the picture's own (a clean patch, mirrored).
    `other` is ground of another tone, whose colour must not flow in."""
    h, w = hole.shape
    k = 4
    # the painted lines are no part of the road's colour (they would smear)
    lines = cv2.dilate((img.min(axis=2) > 125).astype("uint8"), np.ones((17, 17), "uint8"))
    grown = cv2.dilate(hole, np.ones((15, 15), "uint8")) | lines
    if other is not None:
        grown |= other
    small = cv2.resize(img, (w // k, h // k), interpolation=cv2.INTER_AREA)
    small = cv2.inpaint(small, cv2.resize(grown, (w // k, h // k), interpolation=cv2.INTER_NEAREST), 5, cv2.INPAINT_TELEA)
    flow = cv2.GaussianBlur(cv2.resize(small, (w, h), interpolation=cv2.INTER_CUBIC), (0, 0), 9).astype("float32")
    x0, y0, x1, y1 = grain_at
    patch = img[y0:y1, x0:x1].astype("float32")
    patch -= cv2.GaussianBlur(patch, (0, 0), 8)
    tile = np.concatenate([patch, patch[:, ::-1]], 1)
    tile = np.concatenate([tile, tile[::-1]], 0)
    grain = np.tile(tile, (h // tile.shape[0] + 1, w // tile.shape[1] + 1, 1))[:h, :w]
    soft = cv2.GaussianBlur(cv2.dilate(hole, np.ones((5, 5), "uint8")).astype("float32"), (0, 0), 2)[:, :, None]
    return (img * (1 - soft) + np.clip(flow + grain, 0, 255) * soft).astype("uint8")


# The four corners of the upright street at its final size: left?, top?, the block that holds it, and the pavement inside that block (width, height).
CORNERS = [(True, True, 309, 290, 309, 286), (False, True, 309, 290, 309, 286), (True, False, 309, 366, 309, 308), (False, False, 309, 366, 309, 308)]


def corner_pieces(tall: np.ndarray) -> list[tuple[bool, bool, np.ndarray, np.ndarray]]:
    """Each corner's scenery and its shape: the pavement with its rounded corner, and the leaves that stand out over it."""
    H, W = tall.shape[:2]
    out = []
    for left, top, w, h, pw, ph in CORNERS:
        part = tall[(0 if top else H - h) : (h if top else H), (0 if left else W - w) : (w if left else W)]
        # worked out as a top left corner, then turned back
        view = part[:: 1 if top else -1, :: 1 if left else -1]
        yy, xx = np.mgrid[0:h, 0:w]
        r = 81
        m = ((xx < pw) & (yy < ph) & ~((xx > pw - r) & (yy > ph - r) & ((xx - pw + r) ** 2 + (yy - ph + r) ** 2 > r * r))).astype("uint8")
        hsv = cv2.cvtColor(np.ascontiguousarray(view), cv2.COLOR_RGB2HSV)
        green = ((hsv[:, :, 0] > 24) & (hsv[:, :, 0] < 60) & (hsv[:, :, 1] > 120)).astype("uint8")
        green = cv2.morphologyEx(green, cv2.MORPH_CLOSE, np.ones((9, 9), "uint8"))
        n, marks, stats, _ = cv2.connectedComponentsWithStats(green)
        for i in range(1, n):
            if stats[i, cv2.CC_STAT_AREA] > 300:
                m |= (marks == i).astype("uint8")
        out.append((left, top, part.copy(), m[:: 1 if top else -1, :: 1 if left else -1].copy()))
    return out


def street(ground: np.ndarray, pieces: list, shrink: float) -> Image.Image:
    """The corners are set back in, smaller."""
    ground = ground.astype("float32")
    H, W = ground.shape[:2]
    for left, top, pic, m in pieces:
        size = (round(pic.shape[1] * shrink), round(pic.shape[0] * shrink))
        small = cv2.resize(pic, size, interpolation=cv2.INTER_AREA).astype("float32")
        a = cv2.resize(m.astype("float32"), size, interpolation=cv2.INTER_AREA)[:, :, None]
        x, y = (0 if left else W - size[0]), (0 if top else H - size[1])
        shade = np.zeros((H, W), "float32")
        shade[y : y + size[1], x : x + size[0]] = a[:, :, 0]
        ground *= 1 - 0.35 * cv2.GaussianBlur(shade, (0, 0), 6)[:, :, None]
        ground[y : y + size[1], x : x + size[0]] = ground[y : y + size[1], x : x + size[0]] * (1 - a) + small * a
    return Image.fromarray(np.clip(ground, 0, 255).astype("uint8"))


def streets() -> int:
    tall = np.array(Image.open(SOURCE / "street-tall.png").convert("RGB").resize((900, 1600), LANCZOS))
    wide = np.array(Image.open(SOURCE / "street-wide.png").convert("RGB").resize((1600, 900), LANCZOS))
    pieces = corner_pieces(tall)
    hole = np.zeros(tall.shape[:2], "uint8")
    for left, top, pic, m in pieces:
        h, w = m.shape
        hole[(0 if top else 1600 - h) : (h if top else 1600), (0 if left else 900 - w) : (w if left else 900)] |= m
    hole = cv2.dilate(hole, np.ones((29, 29), "uint8"))
    save(street(asphalt_over(tall, hole, (350, 560, 560, 810)), pieces, 0.66), OUTPUT / "car-park-backdrop.webp", 220)

    # the wide lot: its corners were cut by the kerb, so it wears the upright street's; the kerb round it goes (cars leave on every side)
    hole = np.zeros(wide.shape[:2], "uint8")
    for x0, y0, x1, y1 in ((0, 0, 310, 232), (1330, 0, 1600, 232), (0, 535, 310, 900), (1290, 600, 1600, 900)):
        hole[y0:y1, x0:x1] = 1
    for x0, y0, x1, y1 in ((186, 112, 1414, 130), (186, 756, 1414, 774), (186, 112, 204, 774), (1398, 112, 1414, 774)):
        hole[y0:y1, x0:x1] = 1
    # the light ground of the lot and the darker road each go on by themselves, up to one clean, soft edge
    lot = np.zeros(hole.shape, "uint8")
    x0, y0, x1, y1, r = 190, 116, 1410, 770, 70
    cv2.rectangle(lot, (x0 + r, y0), (x1 - r, y1), 1, -1)
    cv2.rectangle(lot, (x0, y0 + r), (x1, y1 - r), 1, -1)
    for cx, cy in ((x0 + r, y0 + r), (x1 - r, y0 + r), (x0 + r, y1 - r), (x1 - r, y1 - r)):
        cv2.circle(lot, (cx, cy), r, 1, -1)
    grain = (560, 310, 870, 560)
    inner = asphalt_over(wide, hole, grain, 1 - lot).astype("float32")
    outer = asphalt_over(wide, hole, grain, lot).astype("float32")
    edge = cv2.GaussianBlur(lot.astype("float32"), (0, 0), 5)[:, :, None]
    save(street(inner * edge + outer * (1 - edge), pieces, 0.66), WIDE, 240)
    return 2


def main() -> int:
    OUTPUT.mkdir(parents=True, exist_ok=True)
    built = vehicles() + extras() + streets()
    print(f"Built {built} Car Park pictures")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
