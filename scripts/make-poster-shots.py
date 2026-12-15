"""
The posters' GAMEPLAY WINDOW pictures (developer 2026-12-14, "add a screenshot of the actual game play"; plan docs/planning/POSTERS-GAMEPLAY-WINDOW-PLAN-2026-12-14.md).

Reads the raw frames that `tools/e2e/posterShots.mjs` took from the REAL game (default D:/Cache/posterShots, `POSTER_SHOTS` overrides it), crops each to the window's
shape (2 : 1), shrinks it and writes `public/poster/shot-<hero name>.webp` (festival-burger.png -> shot-fest-burger.webp, mini-sauce.png -> shot-mg-sauce.webp),
then lets make-poster-assets.py rewrite the manifest (the game draws a window only when the manifest lists its file). A festival frame loses its top bar (the score
bar names the THIRD stage's rival, the poster's own line names the first). Nothing here draws or invents a pixel: a crop and a resize of a real screenshot.

Run: python scripts/make-poster-shots.py
"""
import os
import subprocess
import sys

from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SRC = os.environ.get("POSTER_SHOTS", "D:/Cache/posterShots")
OUT = os.environ.get("POSTER_OUT", os.path.join(ROOT, "public", "poster"))
WIDTH, HEIGHT = 720, 360  # 2 : 1; shown at about 330 px wide, so this is sharp on a 2x phone too
LIMIT = 80 * 1024  # poster-qa allows 90 KB for any piece

# the festival board's score bar is the top 13.5 % of the frame
FESTIVAL_BAR = 0.135


def name_of(stem):
    if stem.startswith("festival-"):
        return "shot-fest-" + stem[len("festival-"):]
    if stem.startswith("mini-"):
        return "shot-mg-" + stem[len("mini-"):]
    return None


def crop_two_to_one(im, stem):
    w, h = im.size
    top = round(h * FESTIVAL_BAR) if stem.startswith("festival-") else 0
    avail = h - top
    want_h = round(w / 2)
    if want_h <= avail:
        # too tall: keep the top (the game's own bar and the scene), trim the floor
        box = (0, top, w, top + want_h)
    else:
        # too wide: keep the middle
        want_w = round(avail * 2)
        left = (w - want_w) // 2
        box = (left, top, left + want_w, top + avail)
    return im.crop(box)


def main():
    if not os.path.isdir(SRC):
        print("no frames folder:", SRC)
        return 1
    os.makedirs(OUT, exist_ok=True)
    built = 0
    for f in sorted(os.listdir(SRC)):
        if not f.endswith(".png"):
            continue
        stem = f[:-4]
        name = name_of(stem)
        if name is None:
            continue
        im = Image.open(os.path.join(SRC, f)).convert("RGB")
        im = crop_two_to_one(im, stem).resize((WIDTH, HEIGHT), Image.LANCZOS)
        path = os.path.join(OUT, name + ".webp")
        for q in (80, 74, 68, 62, 56, 50):
            im.save(path, "WEBP", quality=q, method=6)
            if os.path.getsize(path) <= LIMIT:
                break
        size = os.path.getsize(path)
        if size > LIMIT:
            print(f"TOO BIG {name}.webp {size / 1024:.1f} KB")
            return 1
        print(f"ok   {name}.webp  {size / 1024:.1f} KB")
        built += 1
    # the manifest lists every file in the folder: run the asset script with a prefix nothing matches, which only rewrites it
    subprocess.run(
        [sys.executable, os.path.join(ROOT, "scripts", "make-poster-assets.py"), "--only", "NONE"],
        check=True,
    )
    print(f"built {built} gameplay picture(s)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
