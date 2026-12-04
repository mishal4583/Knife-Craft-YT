"""Cut Unload the Van's NIGHT VAN art into small WebP files (developer 2026-12-05, YouTube build).

Run from the repository root with:  python scripts/make-van-night-assets.py

Source: Van Night Assets/*.png (the developer's Codex art, local and gitignored; prompts: docs/planning/UNLOAD-THE-VAN-NIGHT-VAN-PLAN-AND-CODEX-PROMPTS-2026-12-04.md)
Output (public/business/cratedispatch/ unless noted):
  backdrop.webp          the tall night courtyard (810 x 1440), the 9:16 stage's room and the sides
  van.webp               the van seen from behind, CROPPED to its body and widened to the mock-up's proportions (see VAN_* below)
  gate-capsule-*.webp    the door pills; gate-medallion.webp, gate-check.webp
  skin-<kind>.webp       the six crate skins (320 x 320, painted wood; they are tinted by the game: multiply over the cargo's colour)
  steel.webp             the immovable plate; cell-empty.webp an empty floor cell; booster-shelf.webp the shelf under the boosters
  ../../landscape-art/true/game-unload-the-van.webp   the wide night courtyard (1600 x 900), the landscape room

This supersedes the day-pantry skins that make-van-cargo-assets.py cut (the tags and the slip are still its). It prints the van's INTERIOR as fractions of the
finished van.webp: they are the numbers in kitchenDispatchDraw.ts VAN_INTERIOR (crate-dispatch-qa checks the two agree).
"""

from __future__ import annotations

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "Van Night Assets"
OUT = ROOT / "public" / "business" / "cratedispatch"
ROOM = ROOT / "public" / "landscape-art" / "true"

SKINS = ["produce", "pantry", "cold", "parcel", "tableware", "cleaning"]
SKIN_SIZE = 320  # kitchenDispatchArt.ts SKIN_SIZE
VAN_W, VAN_H = 810, 870  # the van picture's final size: aspect 0.93, the mock-ups' van (0.90 phone, 0.94 landscape)


def load(name: str) -> Image.Image:
    return Image.open(SOURCE / f"{name}.png").convert("RGBA")


def save(img: Image.Image, path: Path, quality: int = 84) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path, "WEBP", quality=quality, method=6)
    print(f"{path.relative_to(ROOT)}  {img.size[0]}x{img.size[1]}  {path.stat().st_size // 1024} KB")


def alpha_box(img: Image.Image, over: int = 20) -> tuple[int, int, int, int]:
    box = img.getchannel("A").point(lambda v: 255 if v > over else 0).getbbox()
    assert box, "an empty picture"
    return box


def interior(img: Image.Image) -> tuple[int, int, int, int]:
    """The van's plain dark walnut floor, found by walking out from the middle of the picture."""
    px = img.load()
    w, h = img.size

    def dark(p) -> bool:
        return p[0] < 120 and p[1] < 75 and p[2] < 55 and p[3] > 200

    cx, cy = w // 2, h // 2
    assert dark(px[cx, cy]), "the middle of the van is not the dark floor"
    left = right = cx
    while dark(px[left - 1, cy]):
        left -= 1
    while dark(px[right + 1, cy]):
        right += 1
    top = bottom = cy
    while dark(px[cx, top - 1]):
        top -= 1
    while dark(px[cx, bottom + 1]):
        bottom += 1
    return left, top, right + 1, bottom + 1


def main() -> None:
    # the van: cropped to its body, then widened to the mock-ups' proportions (the Codex van is narrower: 0.72 against 0.90-0.94)
    van = load("van-rear")
    box = alpha_box(van)
    il, it, ir, ib = interior(van)
    body = van.crop(box)
    bw, bh = body.size
    frac = ((il - box[0]) / bw, (it - box[1]) / bh, (ir - box[0]) / bw, (ib - box[1]) / bh)
    print("VAN_INTERIOR fractions (x0, y0, x1, y1) of van.webp:", ", ".join(f"{f:.4f}" for f in frac))
    save(body.resize((VAN_W, VAN_H), Image.LANCZOS), OUT / "van.webp", 88)

    # the rooms
    tall = Image.open(SOURCE / "van-night-bg-tall.png").convert("RGB").resize((810, 1440), Image.LANCZOS)
    save(tall, OUT / "backdrop.webp", 80)
    wide = Image.open(SOURCE / "van-night-bg-wide.png").convert("RGB").resize((1600, 900), Image.LANCZOS)
    save(wide, ROOM / "game-unload-the-van.webp", 80)

    # the doors
    for name in ("gate-capsule-wood", "gate-capsule-purple"):
        pill = load(name)
        save(pill.crop(alpha_box(pill)).resize((720, 180), Image.LANCZOS), OUT / f"{name}.webp", 86)
    medal = load("gate-medallion")
    save(medal.crop(alpha_box(medal)).resize((256, 256), Image.LANCZOS), OUT / "gate-medallion.webp", 86)
    check = load("gate-check")
    save(check.crop(alpha_box(check)).resize((96, 96), Image.LANCZOS), OUT / "gate-check.webp", 86)

    # the crates, the steel plate: each cut to its own edge and made one square, so every rim sits on the crate's edge
    for kind in SKINS:
        img = load(f"skin-{kind}")
        save(img.crop(alpha_box(img)).resize((SKIN_SIZE, SKIN_SIZE), Image.LANCZOS), OUT / f"skin-{kind}.webp", 80)
    steel = load("steel-block")
    save(steel.crop(alpha_box(steel)).resize((SKIN_SIZE, SKIN_SIZE), Image.LANCZOS), OUT / "steel.webp", 80)
    cell = load("cell-empty")
    save(cell.crop(alpha_box(cell)).resize((160, 160), Image.LANCZOS), OUT / "cell-empty.webp", 84)
    shelf = load("booster-shelf")
    save(shelf.crop(alpha_box(shelf)), OUT / "booster-shelf.webp", 84)


if __name__ == "__main__":
    main()
