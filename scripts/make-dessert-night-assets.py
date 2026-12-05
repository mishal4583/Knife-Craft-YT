"""Cut Dessert Run's NIGHT CAFE art into small WebP files (developer 2026-12-05, YouTube build).

Run from the repository root with:  python scripts/make-dessert-night-assets.py

Source: Dessert Night Assets/*.png (the developer's Codex art, local and gitignored; prompts: docs/planning/DESSERT-RUN-CODEX-ASSET-PROMPTS-ONLY-2026-12-05.md)
Output (public/business/dessertrun/ unless noted):
  backdrop.webp        the tall night cafe (810 x 1440)             ../../landscape-art/true/game-dessert-run.webp  the wide one (1600 x 900)
  plate.webp           the plate, re-centred and scaled so its sand well is EXACTLY the circle the game clips the cubes to (WELL = 0.771 of the half-width)
  table.webp, guest-plate.webp (the serving cart is the day cafe's cart.webp, kept)
  spot.webp            two halves side by side: the empty ring, then the lit ring
  counter.webp         the 9:16 lower panel, made to the stage's 528 x 306 box (the gold frame stretched ONLY along its plain edges, so the crest and the curls keep their shape)
  panel-wide.webp      the landscape panel
  waiter-stand.webp, waiter-run.webp, waiter-b-*.webp   the waiter sheets, re-packed to the game's frame grid (192 px frames, feet on one line) with the VEST turned to the magenta key
                       the game recolours (a neutral warm-grey waistcoat; the apron, hair and shirt keep their colours)
  star-pill, lane-gloss, spot-badge, header-pill, header-cupcake, btn-round-brown, btn-round-cream, corner-left, corner-right
Prints the numbers kitchen code needs (the tray's place on the run frames).
"""

from __future__ import annotations

from collections import deque
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "Dessert Night Assets"
OUT = ROOT / "public" / "business" / "dessertrun"
ROOM = ROOT / "public" / "landscape-art" / "true"

FRAME = 192  # dessertRunArt.ts FRAME
FEET = 186  # the line (0.97 of a frame) the game stands a frame's feet on: dessertRunDraw.ts drawFrame
WELL = 175 / 218 * 0.96  # the sand well as a share of the plate picture's half-width (dessertRunDraw.ts: WELL_R 175, PLATE.r 218, picture = r / 0.96)
PANEL_BOX = (528, 306)  # the 9:16 stage's panel box in stage units (dessertRunDraw.ts PANEL_BOX), made at 2x


def load(name: str) -> Image.Image:
    return Image.open(SOURCE / f"{name}.png").convert("RGBA")


def save(img: Image.Image, path: Path, quality: int = 84, lossless: bool = False) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    if lossless:
        img.save(path, "WEBP", lossless=True, method=6)
    else:
        img.save(path, "WEBP", quality=quality, method=6)
    print(f"{path.relative_to(ROOT)}  {img.size[0]}x{img.size[1]}  {path.stat().st_size // 1024} KB")


def alpha_box(img: Image.Image, over: int = 20) -> tuple[int, int, int, int]:
    box = img.getchannel("A").point(lambda v: 255 if v > over else 0).getbbox()
    assert box, "an empty picture"
    return box


def trimmed(img: Image.Image, size: tuple[int, int]) -> Image.Image:
    return img.crop(alpha_box(img)).resize(size, Image.LANCZOS)


# ---- the plate ------------------------------------------------------------------------------------------------------------------

def plate() -> Image.Image:
    src = load("plate-night")
    w, h = src.size
    small = src.resize((w // 4, h // 4), Image.BILINEAR)
    px = small.load()
    sw, sh = small.size
    sand = (243, 217, 181)

    def is_sand(p) -> bool:
        return p[3] > 200 and all(abs(p[i] - sand[i]) < 26 for i in range(3))

    seen = [[False] * sw for _ in range(sh)]
    queue = deque([(sw // 2, sh // 2)])
    assert is_sand(px[sw // 2, sh // 2]), "the middle of the plate is not sand"
    seen[sh // 2][sw // 2] = True
    xs, ys, count = [], [], 0
    while queue:
        x, y = queue.popleft()
        count += 1
        xs.append(x)
        ys.append(y)
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nx, ny = x + dx, y + dy
            if 0 <= nx < sw and 0 <= ny < sh and not seen[ny][nx] and is_sand(px[nx, ny]):
                seen[ny][nx] = True
                queue.append((nx, ny))
    # the well's centre and radius (from its area, so a rough edge does not matter), in source pixels
    cx = (min(xs) + max(xs) + 1) / 2 * 4
    cy = (min(ys) + max(ys) + 1) / 2 * 4
    radius = (count / 3.14159265) ** 0.5 * 4
    scale = WELL * (w / 2) / radius
    print(f"plate: well centre ({cx:.0f}, {cy:.0f}) of {w}, radius {radius:.0f} -> scale {scale:.3f}")
    # put the well's centre in the middle of the picture, scaled so the well is exactly WELL of the half-width
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    scaled = src.resize((round(w * scale), round(h * scale)), Image.LANCZOS)
    out.alpha_composite(scaled, (round(w / 2 - cx * scale), round(h / 2 - cy * scale)))
    box = alpha_box(out)
    print("plate outer box", box, "of", w)
    return out.resize((768, 768), Image.LANCZOS)


# ---- the lower panel ------------------------------------------------------------------------------------------------------------

def stretched_panel(src: Image.Image, target: tuple[int, int]) -> Image.Image:
    """The 9:16 panel: the frame is scaled to the target's height, then the width is made up by stretching ONLY two plain stretches of its top and bottom edge and
    its dark inside (source x 0.115-0.175 and 0.825-0.885: no curl or crest there), so the curls, the crest and the corners keep their shape."""
    tw, th = target
    sw, sh = src.size
    s = th / sh
    fixed = sw * s
    pieces = [(0.0, 0.115), (0.115, 0.175), (0.175, 0.825), (0.825, 0.885), (0.885, 1.0)]
    stretch = (tw - fixed) / (2 * 0.06 * sw * s)  # how many times each plain stretch is widened
    out = Image.new("RGBA", (tw, th), (0, 0, 0, 0))
    x = 0.0
    for i, (a, b) in enumerate(pieces):
        piece = src.crop((round(a * sw), 0, round(b * sw), sh))
        width = (b - a) * sw * s * (stretch if i in (1, 3) else 1.0)
        piece = piece.resize((max(1, round(width)), th), Image.LANCZOS)
        out.alpha_composite(piece, (round(x), 0))
        x += width
    print(f"counter: panel {sw}x{sh} -> {tw}x{th}, plain stretches widened {stretch:.1f}x")
    return out


# ---- the waiters ----------------------------------------------------------------------------------------------------------------

def key_vest(frame: Image.Image) -> Image.Image:
    """Turns the waistcoat (warm grey) into the magenta key dessertRunArt.ts recolorKeyed reads: red and blue well above green, brightness kept (scaled so the
    waistcoat's usual brightness lands on the key's reference 0.27)."""
    out = frame.copy()
    px = out.load()
    w, h = out.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a < 30:
                continue
            mx, mn = max(r, g, b) / 255, min(r, g, b) / 255
            lum = (0.3 * r + 0.59 * g + 0.11 * b) / 255
            sat = (mx - mn) / mx if mx > 0 else 0.0
            if 0.14 <= sat <= 0.31 and 0.315 <= lum <= 0.62:
                target = max(0.0, lum * 0.675 - 0.115)
                key_g = min(1.0, target)
                key_rb = min(1.0, key_g + 0.28)
                px[x, y] = (round(key_rb * 255), round(key_g * 255), round(key_rb * 255), a)
    return out


def settle(frame: Image.Image, centre: bool) -> Image.Image:
    """Feet on the FEET line; a front-facing frame also centred on its body."""
    box = alpha_box(frame, 40)
    dy = FEET - box[3]
    dx = round(FRAME / 2 - (box[0] + box[2]) / 2) if centre else 0
    out = Image.new("RGBA", frame.size, (0, 0, 0, 0))
    out.alpha_composite(frame, (dx, dy))
    return out


def waiters() -> None:
    stand = load("waiter-night-stand")
    run = load("waiter-night-run")
    sf = [stand.crop((i * FRAME, 0, (i + 1) * FRAME, FRAME)) for i in range(4)]
    rf = [[run.crop((i * FRAME, j * FRAME, (i + 1) * FRAME, (j + 1) * FRAME)) for i in range(4)] for j in range(2)]
    # the game's poses: 0 idle, 1 waiting (the tray held out), 2 done (the smile); the blink is the fourth
    order = [sf[0], sf[3], sf[2], sf[1]]
    sheet = Image.new("RGBA", (FRAME * 4, FRAME), (0, 0, 0, 0))
    for i, f in enumerate(order):
        sheet.alpha_composite(key_vest(settle(f, True)), (i * FRAME, 0))
    # the game reads the run sheet as: row 0, columns 2-3 = walking WITHOUT a cube; row 1, columns 0-1 = walking WITH one. The cube is drawn by the game (its colour
    # matters), so BOTH use the EMPTY-tray walk (steps 2 and 4 of the cycle); the cake in the second Codex row is not used.
    walk = [settle(rf[0][i], False) for i in (1, 3)]
    run_sheet = Image.new("RGBA", (FRAME * 4, FRAME * 2), (0, 0, 0, 0))
    for i, f in enumerate(walk):
        keyed = key_vest(f)
        run_sheet.alpha_composite(keyed, ((2 + i) * FRAME, 0))
        run_sheet.alpha_composite(keyed, (i * FRAME, FRAME))
    for name, img in (("waiter-stand", sheet), ("waiter-run", run_sheet), ("waiter-b-stand", sheet), ("waiter-b-run", run_sheet)):
        save(img, OUT / f"{name}.webp", lossless=True)
    # where the tray's top is on the empty-tray run frames (golden pixels in the right half), as a share of the frame from its middle and from the feet line
    xs, ys = [], []
    for i in range(4):
        f = walk[i % 2]
        px = f.load()
        for y in range(FRAME):
            for x in range(FRAME // 2, FRAME):
                r, g, b, a = px[x, y]
                if a > 200 and r > 170 and 110 < g < 200 and b < 90:
                    xs.append(x)
                    ys.append(y)
    xs.sort()
    ys.sort()
    mx, top = xs[len(xs) // 2], ys[len(ys) // 20]
    print(f"TRAY (empty-tray run frames): middle x {mx} of {FRAME} -> dx {(mx - FRAME / 2) / FRAME:.3f}; top y {top} -> {(FEET - top) / FRAME:.3f} of the frame above the feet line")


# ---- the rest -------------------------------------------------------------------------------------------------------------------

def main() -> None:
    tall = Image.open(SOURCE / "night-bg-tall.png").convert("RGB").resize((810, 1440), Image.LANCZOS)
    save(tall, OUT / "backdrop.webp", 80)
    wide = Image.open(SOURCE / "night-bg-wide.png").convert("RGB").resize((1600, 900), Image.LANCZOS)
    save(wide, ROOM / "game-dessert-run.webp", 80)

    save(plate(), OUT / "plate.webp", 86)
    save(trimmed(load("table-night"), (720, 360)), OUT / "table.webp", 84)
    save(trimmed(load("guest-plate-night"), (384, 192)), OUT / "guest-plate.webp", 86)

    empty, lit = trimmed(load("ring-spot"), (384, 288)), trimmed(load("ring-spot-lit"), (384, 288))
    spots = Image.new("RGBA", (768, 288), (0, 0, 0, 0))
    spots.alpha_composite(empty, (0, 0))
    spots.alpha_composite(lit, (384, 0))
    save(spots, OUT / "spot.webp", 86)
    save(trimmed(load("spot-badge"), (96, 96)), OUT / "spot-badge.webp", 86)
    save(trimmed(load("star-pill"), (288, 90)), OUT / "star-pill.webp", 86)
    save(trimmed(load("lane-gloss"), (480, 94)), OUT / "lane-gloss.webp", 86)

    save(stretched_panel(load("panel-tall"), (PANEL_BOX[0] * 2, PANEL_BOX[1] * 2)), OUT / "counter.webp", 86)
    panel_wide = load("panel-wide")
    save(trimmed(panel_wide, (900, 750)), OUT / "panel-wide.webp", 86)

    save(trimmed(load("header-pill"), (1100, 200)), OUT / "header-pill.webp", 86)
    save(trimmed(load("header-cupcake"), (128, 128)), OUT / "header-cupcake.webp", 86)
    save(trimmed(load("btn-round-brown"), (192, 192)), OUT / "btn-round-brown.webp", 86)
    save(trimmed(load("btn-round-cream"), (192, 192)), OUT / "btn-round-cream.webp", 86)
    save(trimmed(load("corner-props-left"), (480, 480)), OUT / "corner-left.webp", 82)
    save(trimmed(load("corner-props-right"), (480, 480)), OUT / "corner-right.webp", 82)
    waiters()


if __name__ == "__main__":
    main()
