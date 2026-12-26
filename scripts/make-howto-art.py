"""The few pictures the how-to guides need that the games only draw in code (developer 2026-12-26, picture guides instead of essays).

Everything is cut or recoloured from the game's OWN art, so a guide shows what the board shows. Output: public/howto/*.webp.
Run: py -3 scripts/make-howto-art.py
"""
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw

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


# Dessert Run's first plate, the Pie: its own waiter colours (dessertGallery.ts: sand4 for the plate's tiles, then the pie's yellow and brown)
COLOURS = {"sand": (185, 138, 86), "yellow": (255, 217, 83), "brown": (198, 85, 2)}

stand = Image.open(ROOT / "business/dessertrun/waiter-b-stand.webp").convert("RGBA")
run = Image.open(ROOT / "business/dessertrun/waiter-run.webp").convert("RGBA")
for name, rgb in COLOURS.items():
    save(recolour(stand.crop((0, 0, 192, 192)), rgb), f"waiter-{name}")
# the first frame of the run sheet that holds a picture
frames = [run.crop((c * 192, r * 192, c * 192 + 192, r * 192 + 192)) for r in range(2) for c in range(4)]
frames = [f for f in frames if f.getbbox()]
save(recolour(frames[0], COLOURS["sand"]), "waiter-run-sand")

# the plate as the board shows it (dessertRunDraw.ts drawMosaic), in two pictures of one size, so the outside can leave: the empty tiles round the pie, and the pie
CUBE, GRID, WELL = 16, 28, 175 / 13.5
pie = Image.open(ROOT / "business/dessertrun/desserts/pie.webp").convert("RGBA")
side = CUBE * GRID
board, lit, blocks = (Image.new("RGBA", (side, side)) for _ in range(3))
bd, ld, pd = ImageDraw.Draw(board), ImageDraw.Draw(lit), ImageDraw.Draw(blocks)
for y in range(GRID):
    for x in range(GRID):
        box = (x * CUBE, y * CUBE, x * CUBE + CUBE - 1, y * CUBE + CUBE - 1)
        cube = pie.crop((box[0], box[1], box[2] + 1, box[3] + 1))
        if cube.getpixel((8, 8))[3] > 128:
            blocks.paste(cube, box[:2])
            pd.line((box[0], box[3], box[2], box[3]), fill=(90, 45, 12, 255))
            pd.line((box[2], box[1], box[2], box[3]), fill=(90, 45, 12, 255))
        else:
            bd.rectangle(box, fill=(243, 217, 181, 255), outline=(205, 167, 124, 255))
            # the same tiles lit in their waiter's colour, as the first plate's help lights them (dessertRunTeach.ts)
            ld.rectangle(box, fill=COLOURS["sand"] + (255,), outline=(255, 248, 216, 255))
well = Image.new("L", (side * 2, side * 2))
r = WELL * CUBE * 2
ImageDraw.Draw(well).ellipse((side - r, side - r, side + r, side + r), fill=255)
well = well.resize((side, side), Image.LANCZOS)
for name, im in {"pie-tiles": board, "pie-lit": lit, "pie-blocks": blocks}.items():
    im.putalpha(ImageChops.multiply(im.getchannel("A"), well))
    im.resize((side * 3 // 4,) * 2, Image.LANCZOS).save(OUT / f"{name}.webp", "WEBP", quality=86, method=6)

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
