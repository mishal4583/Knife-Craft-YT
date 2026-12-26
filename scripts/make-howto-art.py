"""The few pictures the how-to guides need that the games only draw in code (developer 2026-12-26, picture guides instead of essays).

Everything is cut or recoloured from the game's OWN art, so a guide shows what the board shows. Output: public/howto/*.webp.
Run: py -3 scripts/make-howto-art.py
"""
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent / "public"
OUT = ROOT / "howto"
OUT.mkdir(exist_ok=True)


def save(im, name, size=None):
    im = im.crop(im.getbbox())
    if size:
        im.thumbnail((size, size), Image.LANCZOS)
    im.save(OUT / f"{name}.webp", "WEBP", quality=86, method=6)
    print(name, im.size)


def recolour(im, rgb):
    """The same rule as dessertRunArt.ts `recolorKeyed`: only the magenta key (the vest) takes the colour, by its own light."""
    im = im.convert("RGBA")
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if not a:
                continue
            r1, g1, b1 = r / 255, g / 255, b / 255
            m = min(1, max(0, (min(r1, b1) - g1 - 0.1) / 0.15))
            if m <= 0:
                continue
            f = min(1.7, max(0.45, (0.3 * r1 + 0.59 * g1 + 0.11 * b1) / 0.27))
            lift = max(0, f - 1) * 0.8
            k = min(1, f)
            new = [min(255, c * k + (255 - c * k) * lift) for c in rgb]
            px[x, y] = tuple(int(o + (n - o) * m) for o, n in zip((r, g, b), new)) + (a,)
    return im


COLOURS = {"gold": (240, 168, 40), "red": (214, 48, 48), "cream": (238, 214, 176)}

stand = Image.open(ROOT / "business/dessertrun/waiter-b-stand.webp").convert("RGBA")
run = Image.open(ROOT / "business/dessertrun/waiter-run.webp").convert("RGBA")
for name, rgb in COLOURS.items():
    save(recolour(stand.crop((0, 0, 192, 192)), rgb), f"waiter-{name}")
# the first frame of the run sheet that holds a picture
frames = [run.crop((c * 192, r * 192, c * 192 + 192, r * 192 + 192)) for r in range(2) for c in range(4)]
frames = [f for f in frames if f.getbbox()]
save(recolour(frames[0], COLOURS["gold"]), "waiter-run-gold")

# a tart made of cubes, as the dessert is on the plate: a gold crust outside, berries, cream in the middle. The crust is its own picture, so it can leave
N, C = 15, 20
layers = {"tart-crust": [], "tart-inside": []}
for y in range(N):
    for x in range(N):
        d = ((x - 7) ** 2 + (y - 7) ** 2) ** 0.5
        if d > 7.4:
            continue
        key = "gold" if d > 5.3 else "red" if d > 2.6 else "cream"
        layers["tart-crust" if key == "gold" else "tart-inside"].append((x, y, COLOURS[key]))
for name, cells in layers.items():
    im = Image.new("RGBA", (N * C, N * C))
    dr = ImageDraw.Draw(im)
    for x, y, c in cells:
        t = 0.94 + 0.06 * ((x * 7 + y * 5) % 3)
        base = tuple(int(v * t) for v in c)
        dr.rounded_rectangle((x * C, y * C, x * C + C - 2, y * C + C - 2), 3, fill=base)
        dr.rectangle((x * C + 3, y * C + 2, x * C + C - 6, y * C + 4), fill=tuple(min(255, v + 45) for v in base))
        dr.rectangle((x * C + 2, y * C + C - 5, x * C + C - 4, y * C + C - 3), fill=tuple(int(v * 0.72) for v in base))
    im.save(OUT / f"{name}.webp", "WEBP", quality=90, method=6)

defects = Image.open(ROOT / "business/inspection/defects.webp").convert("RGBA")
save(defects.crop((128, 0, 256, 128)), "mold")
tools = Image.open(ROOT / "dishwashing/tools.webp").convert("RGBA")
save(tools.crop((192, 0, 384, 192)), "sponge")
bottles = Image.open(ROOT / "business/sauce/bottles.webp").convert("RGBA")
# one bottle, its glass and the mask of its inside, on the same crop
cell = (0, 0, 128, 256)
box = bottles.crop(cell).getbbox()
bottles.crop(cell).crop(box).save(OUT / "bottle-glass.webp", "WEBP", quality=88)
bottles.crop((0, 512, 128, 768)).crop(box).save(OUT / "bottle-mask.webp", "WEBP", quality=88)
pantry = Image.open(ROOT / "business/sauce/pantry-bottles.webp").convert("RGBA")
save(pantry.crop((0, 0, 128, 256)), "oil")
jars = Image.open(ROOT / "business/sauce/pantry-jars.webp").convert("RGBA")
save(jars.crop((128, 0, 256, 128)), "mustard")
