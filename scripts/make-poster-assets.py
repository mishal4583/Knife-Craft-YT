"""
The posters' art (developer 2026-12-13; plan docs/planning/POSTERS-PLAN-2026-12-13.md; prompt docs/planning/POSTERS-CODEX-PROMPT-2026-12-13.md).

Reads the generated PNGs from `Poster Assets/` (local only, gitignored) and writes the game's WebP files into `public/poster/`, then rewrites the
manifest `src/components/kc/poster/posterManifest.ts` with exactly the files that were built (the game draws a poster piece only when the manifest
lists it, so a missing picture makes no request and a poster is never half painted).

A file that is not there yet is SKIPPED with a note (the set arrives in parts: the shared pieces first, then each hero), so the run never fails for a
missing one; a file that is there but has no real transparency, or cannot be brought under the size limit, stops the run. `--only P,H01` builds only
the sources whose name starts with one of the prefixes.

Names the game reads (posterData.ts, Poster.tsx): plate-<red|purple|green|blue>, hero-medal, button-green, button-gold, close, bar-frame,
seg-green, seg-yellow, seg-off, rays, panel-frame, dot-on, dot-off, arrow-right, arrow-down; heroes fest-<festival id>,
mg-<mini-game id>, ev-<event>.

Gameplay key art (V5): K01-K15 (festivals, in the order of FESTIVAL_IDS) and K16-K23 (mini-games, MINI_IDS) become key-fest-<id>.webp / key-mg-<id>.webp.

Run: python scripts/make-poster-assets.py [--only P01,F01]   (`--only K` builds the key art)
"""
import os
import sys

from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
# (POSTER_SRC / POSTER_OUT / POSTER_MANIFEST only let a test run use a scratch folder)
SRC = os.environ.get("POSTER_SRC", os.path.join(ROOT, "Poster Assets"))
OUT = os.environ.get("POSTER_OUT", os.path.join(ROOT, "public", "poster"))
MANIFEST = os.environ.get(
    "POSTER_MANIFEST", os.path.join(ROOT, "src", "components", "kc", "poster", "posterManifest.ts")
)
LIMIT = 60 * 1024  # the poster-qa limit is 90 KB; 60 KB is the aim (plan section 9)

# (source stem, output name, (max width, max height), quality, "keep" = never crop to content)
SHARED = [
    ("P01-panel-frame", "panel-frame", (512, 768), 84),
    ("P02-plate-red", "plate-red", (512, 160), 84),
    ("P03-plate-purple", "plate-purple", (512, 160), 84),
    ("P04-plate-green", "plate-green", (512, 160), 84),
    ("P05-plate-blue", "plate-blue", (512, 160), 84),
    ("P06-hero-medal", "hero-medal", (512, 512), 84),
    ("P07-button-green", "button-green", (384, 128), 84),
    ("P08-button-gold", "button-gold", (384, 128), 84),
    ("P09-close", "close", (96, 96), 86),
    ("P10-dot-on", "dot-on", (48, 48), 86),
    ("P11-dot-off", "dot-off", (48, 48), 86),
    ("P12-bar-frame", "bar-frame", (384, 32), 86),
    ("P13-seg-green", "seg-green", (24, 32), 88),
    ("P14-seg-yellow", "seg-yellow", (24, 32), 88),
    ("P15-seg-off", "seg-off", (24, 32), 88),
    ("P16-arrow-curve-right", "arrow-right", (256, 256), 84),
    ("P17-arrow-curve-down", "arrow-down", (256, 256), 84),
    ("P18-rays", "rays", (768, 768), 70),
    # the bottom-corner awning with string lights (developer 2026-12-14, V4 prompt); drawn once per side, the right one mirrored in CSS
    ("P20-decor-corner", "decor-corner", (320, 512), 84),
    # P19-sparkles is RETIRED (developer 2026-12-14: its four-point stars read as an AI logo). The file may stay in "Poster Assets/"; it is not built.
]
HEROES = (
    [(f"H0{i + 1}-{stem}", f"mg-{game}") for i, (stem, game) in enumerate([
        ("inspection", "inspection"),
        ("fridge-sort", "fridge-sort"),
        ("sauce-station", "sauce"),
        ("stock-shelves", "stockroom"),
        ("fridge-check", "fridge-check"),
        ("car-park", "car-park"),
        ("dessert-run", "dessert-run"),
        ("van-unload", "kitchen-dispatch"),
    ])]
    + [(f"F{i + 1:02d}-{stem}", f"fest-{fid}") for i, (stem, fid) in enumerate([
        ("burger", "burger"),
        ("pizza", "pizza"),
        ("sandwich", "sandwich"),
        ("breakfast", "breakfast"),
        ("street-food", "street"),
        ("asian", "asian"),
        ("healthy", "healthy"),
        ("bbq", "bbq"),
        ("pasta", "pasta"),
        ("seafood", "seafood"),
        ("bakery", "bakery"),
        ("indian", "indian"),
        ("mexican", "mexican"),
        ("gourmet", "gourmet"),
        ("championship", "championship"),
    ])]
    + [(f"E0{i + 1}-{stem}", f"ev-{stem}") for i, stem in enumerate([
        "daily-cut", "streak", "unlock", "champion", "new-guest",
    ])]
)
# the four panel backgrounds (developer 2026-12-14): OPAQUE full-bleed textures, one per tint, drawn behind everything on the poster panel
TEXTURES = [
    ("T01-panel-red", "panel-red", (640, 960), 74),
    ("T02-panel-green", "panel-green", (640, 960), 74),
    ("T03-panel-purple", "panel-purple", (640, 960), 74),
    ("T04-panel-blue", "panel-blue", (640, 960), 74),
]
# the painted GAMEPLAY KEY ART of the gameplay window (developer 2026-12-14, V5 prompt): one 2:1 picture per festival and mini-game, OPAQUE, 800x400. A poster
# prefers `key-<id>` and falls back to the real screenshot `shot-<id>` until its file is built.
FESTIVAL_IDS = ["burger", "pizza", "sandwich", "breakfast", "street", "asian", "healthy", "bbq", "pasta", "seafood", "bakery", "indian", "mexican", "gourmet", "championship"]
MINI_IDS = ["inspection", "fridge-sort", "sauce", "stockroom", "fridge-check", "car-park", "dessert-run", "kitchen-dispatch"]
KEY_ART = [(f"K{i:02d}-{fid}", f"key-fest-{fid}", (800, 400), 82) for i, fid in enumerate(FESTIVAL_IDS, 1)] + [
    (f"K{i:02d}-{mid}", f"key-mg-{mid}", (800, 400), 82) for i, mid in enumerate(MINI_IDS, len(FESTIVAL_IDS) + 1)
]
OPAQUE = {name for _, name, _, _ in TEXTURES} | {name for _, name, _, _ in KEY_ART}
LIMIT_OPAQUE = 85 * 1024  # a painted texture is larger than a cut-out piece; the poster-qa limit (90 KB) still holds
JOBS = SHARED + TEXTURES + KEY_ART + [(src, name, (512, 512), 82) for src, name in HEROES]
# overlays are full-bleed and soft: they are not trimmed to their content
FULL_BLEED = {"rays"}


def build_opaque(path: str, name: str, box: tuple[int, int], quality: int) -> bytes | None:
    """A background texture: no transparency needed, never cropped; scaled to cover the box, then shrunk until it fits the size limit."""
    im = Image.open(path).convert("RGB")
    scale = min(box[0] / im.width, box[1] / im.height, 1.0)
    for _ in range(8):
        small = im.resize((max(1, round(im.width * scale)), max(1, round(im.height * scale))), Image.LANCZOS)
        q = quality
        while q >= 40:
            target = os.path.join(OUT, name + ".webp")
            small.save(target, "WEBP", quality=q, method=6)
            if os.path.getsize(target) <= LIMIT_OPAQUE:
                return open(target, "rb").read()
            q -= 8
        scale *= 0.85
    print(f"STOP {name}: over {LIMIT_OPAQUE // 1024} KB even after shrinking")
    return None


def build(path: str, name: str, box: tuple[int, int], quality: int) -> bytes | None:
    if name in OPAQUE:
        return build_opaque(path, name, box, quality)
    im = Image.open(path).convert("RGBA")
    if im.getchannel("A").getextrema()[0] > 0:
        print(f"STOP {os.path.basename(path)}: no real transparency (the corner is not clear)")
        return None
    if name not in FULL_BLEED:
        # crop to the solid paint (alpha 40+), so a faint haze at the canvas edge cannot keep the whole canvas
        bbox = im.getchannel("A").point(lambda v: 255 if v >= 40 else 0).getbbox()
        if bbox:
            im = im.crop(bbox)
    scale = min(box[0] / im.width, box[1] / im.height, 1.0)
    for step in range(8):
        w, h = max(1, round(im.width * scale)), max(1, round(im.height * scale))
        small = im.resize((w, h), Image.LANCZOS)
        q = quality
        while q >= 40:
            target = os.path.join(OUT, name + ".webp")
            small.save(target, "WEBP", quality=q, method=6)
            if os.path.getsize(target) <= LIMIT:
                return open(target, "rb").read()
            q -= 8
        scale *= 0.85  # still too big: a smaller picture
    print(f"STOP {name}: over {LIMIT // 1024} KB even after shrinking")
    return None


def main() -> int:
    only = None
    if "--only" in sys.argv:
        only = tuple(sys.argv[sys.argv.index("--only") + 1].split(","))
    os.makedirs(OUT, exist_ok=True)
    built, skipped = [], []
    for src, name, box, quality in JOBS:
        if only and not src.startswith(only):
            continue
        path = os.path.join(SRC, src + ".png")
        if not os.path.exists(path):
            skipped.append(src)
            continue
        if build(path, name, box, quality) is None:
            return 1
        size = os.path.getsize(os.path.join(OUT, name + ".webp"))
        print(f"ok   {name}.webp  {size / 1024:.1f} KB")
        built.append(name)
    # the manifest lists every file in the folder (an earlier run's files stay)
    present = sorted(f[:-5] for f in os.listdir(OUT) if f.endswith(".webp"))
    body = ",\n".join(f'  "{n}"' for n in present)
    with open(MANIFEST, "w", encoding="utf-8", newline="\n") as f:
        f.write(
            "/**\n"
            " * WHICH POSTER PICTURES EXIST (public/poster/<name>.webp). Written by `scripts/make-poster-assets.py` when it builds the Codex set; until then it is empty\n"
            " * and every poster is drawn by plain CSS, with ZERO requests (probing a file that is not there would log a 404 on every poster). `poster-qa` proves the list\n"
            " * and the folder agree. Hand-editing it is wrong: run the script.\n"
            " */\n"
            f"export const POSTER_FILES: readonly string[] = [{chr(10) + body + ',' + chr(10) if present else ''}];\n"
        )
    print(f"built {len(built)}, skipped (not there yet) {len(skipped)}, manifest lists {len(present)}")
    if skipped and not only:
        print("not yet:", ", ".join(skipped))
    return 0


if __name__ == "__main__":
    sys.exit(main())
