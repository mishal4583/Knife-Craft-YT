"""Cut the Festival Competition's art into small WebP files for the game.

Run from the repository root with:  py scripts/make-festival-assets.py

Source: Festival competition assets/ (the developer's Codex art, local and gitignored)
Output: public/festival/{burger,people,ui,stall,food,places}/*.webp  (rebuilt from nothing each run; festivalArt.ts names them,
festival-save-qa checks them) and src/components/kc/festival/paintedArt.ts (which foods are painted)

The Burger Festival's kit (docs/planning/FESTIVAL-CODEX-PROMPT-2026-11-27.md): stations, filled trays, food states, stackable burger layers,
the upright backdrop, two more customers and a few icons. Pictures that sit on one another keep one crop, so they line up. Rivals use the
game's own portraits (public/portraits/rivals).
"""

from __future__ import annotations

import hashlib
import re
import shutil
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "Festival competition assets"
OUTPUT = ROOT / "public" / "festival"

SHARED = "00_shared"
SUPPLIES = ROOT / "public" / "business" / "supplies"  # the game's own supply pictures, reused as stall props
BURGER = "01_burger_festival"
EQUIPMENT = f"{BURGER}/equipment"

# output (under public/festival) -> (source, box size): trimmed to the drawing and fitted in a square of that size
SINGLES: dict[str, tuple[str, int]] = {
    # the stations (kitchenArt in festivalArt.ts; the grill and the board are the same shape and sit side by side)
    "burger/station-grill": (f"{EQUIPMENT}/station_grill_empty.png", 560),
    "burger/station-board": (f"{EQUIPMENT}/station_assembly_board.png", 560),
    "burger/station-plate": (f"{EQUIPMENT}/station_serving_plate.png", 220),
    "burger/station-fryer": (f"{EQUIPMENT}/station_fryer_empty.png", 220),
    "burger/station-bin": (f"{EQUIPMENT}/station_trash_bin.png", 180),
    "burger/station-blender": (f"{SHARED}/cooking_equipment/countertop_blender.png", 200),
    # what the player taps
    "burger/tray-bun": (f"{BURGER}/trays/tray_buns.png", 200),
    "burger/tray-patty": (f"{BURGER}/trays/tray_patty_raw.png", 200),
    "burger/tray-chicken": (f"{BURGER}/trays/tray_chicken_raw.png", 200),
    "burger/tray-veggie": (f"{BURGER}/trays/tray_veggie_patty_raw.png", 200),
    "burger/tray-cheese": (f"{BURGER}/trays/tray_cheese.png", 200),
    "burger/tray-lettuce": (f"{BURGER}/trays/tray_lettuce.png", 200),
    "burger/tray-tomato": (f"{BURGER}/trays/tray_tomato.png", 200),
    "burger/tray-onion": (f"{BURGER}/trays/tray_onion.png", 200),
    "burger/tray-pickles": (f"{BURGER}/trays/tray_pickles.png", 200),
    "burger/tray-ketchup": (f"{BURGER}/trays/bottle_ketchup.png", 160),
    "burger/tray-mustard": (f"{BURGER}/trays/bottle_mustard.png", 160),
    "burger/tray-fries": (f"{BURGER}/trays/tray_fries_raw.png", 200),
    # the order bubble's little pictures and the sides
    "burger/chip-cheese": (f"{SHARED}/ingredients/ingredient_cheddar_slice.png", 72),
    "burger/chip-lettuce": (f"{SHARED}/ingredients/ingredient_lettuce_leaf.png", 72),
    "burger/chip-tomato": (f"{SHARED}/ingredients/ingredient_tomato_slice.png", 72),
    "burger/chip-onion": (f"{SHARED}/ingredients/ingredient_onion_rings.png", 72),
    "burger/chip-pickles": (f"{SHARED}/ingredients/ingredient_pickle_slices.png", 72),
    "burger/chip-patty": (f"{BURGER}/food/patty_cooked.png", 72),
    "burger/chip-chicken": (f"{BURGER}/food/chicken_cooked.png", 72),
    "burger/chip-veggie": (f"{BURGER}/food/veggie_patty_cooked.png", 72),
    "burger/chip-ketchup": (f"{BURGER}/trays/bottle_ketchup.png", 72),
    "burger/chip-mustard": (f"{BURGER}/trays/bottle_mustard.png", 72),
    "burger/fries": (f"{BURGER}/food/fries_box_full.png", 180),
    "burger/milkshake": (f"{BURGER}/food/food_strawberry_milkshake.png", 180),
    # icons
    "ui/trophy": (f"{SHARED}/ui_icons/ui_competition_trophy_gold.png", 128),
    "ui/star": (f"{SHARED}/ui_icons/ui_star_gold.png", 96),
    "ui/hand": (f"{SHARED}/pointers_tutorial/tutorial_pointer_hand.png", 128),
    "ui/heart-full": (f"{SHARED}/ui_icons/ui_heart_full.png", 56),
    "ui/heart-empty": (f"{SHARED}/ui_icons/ui_heart_empty.png", 56),
    "ui/ready": (f"{SHARED}/ui_icons/ui_ready_bell.png", 80),
    "ui/warning": (f"{SHARED}/ui_icons/ui_burnt_warning.png", 80),
    "ui/lock": (f"{SHARED}/ui_icons/ui_lock.png", 72),
    "ui/trash": (f"{SHARED}/ui_icons/ui_trash.png", 80),
    "ui/power-patience": (f"{SHARED}/powerups/customer_patience.png", 128),
    "ui/power-instant": (f"{SHARED}/powerups/instant_cooking.png", 128),
    "ui/power-freeze": (f"{SHARED}/powerups/order_freeze.png", 128),
    "ui/smoke": (f"{SHARED}/effects/cooking_smoke.png", 128),
    "ui/first-trophy": (f"{SHARED}/celebration/first_place_trophy.png", 200),
    "ui/confetti": (f"{SHARED}/effects/effect_victory_confetti.png", 320),
    # the stall around the kitchen (the concept image of 2026-11-27): things that stand on the counter and hang from the roof
    "stall/ketchup": (f"{BURGER}/trays/bottle_ketchup.png", 130),
    "stall/mustard": (f"{BURGER}/trays/bottle_mustard.png", 130),
    "stall/napkins": ("supplies:napkin-holders", 130),
    "stall/salt-pepper": ("supplies:salt-pepper", 120),
    "stall/spatula": ("supplies:spatulas", 130),
    "stall/tongs": ("supplies:tongs", 130),
    "stall/box": (f"{SHARED}/trays_containers/burger_clamshell_box.png", 200),
    "stall/cup": (f"{SHARED}/trays_containers/clear_drink_cup.png", 150),
    "stall/planter": (f"{SHARED}/environment_props/leafy_flower_planter.png", 220),
    "stall/garland": (f"{SHARED}/environment_props/flower_garland.png", 340),
    "stall/lights": (f"{SHARED}/environment_props/string_lights.png", 340),
}

# groups drawn on top of one another: one shared crop (the union of their drawings), so a change of state never moves or resizes them
MEATS = ["patty", "chicken", "veggie_patty"]
STATES = ["raw", "cooking", "cooked", "burnt"]
GROUPS: list[tuple[dict[str, str], int]] = [
    (
        {
            f"burger/meat-{'veggie' if meat == 'veggie_patty' else meat}-{state}": f"{BURGER}/food/{meat}_{state}.png"
            for meat in MEATS
            for state in STATES
        },
        200,
    ),
    (
        {
            "burger/cup-empty": f"{BURGER}/food/cup_empty.png",
            "burger/cup-cola": f"{BURGER}/food/cup_cola.png",
            "burger/cup-lemonade": f"{BURGER}/food/cup_lemonade.png",
        },
        180,
    ),
]

# the burger layers: Codex drew each centred on a 512 canvas, 400 wide; the middle 400 x 400 is kept so they stack by their centres
LAYERS = ["bun_bottom", "patty", "chicken", "veggie_patty", "cheese", "lettuce", "tomato", "onion", "pickles", "ketchup", "mustard", "bun_top"]
LAYER_NAMES = {"bun_bottom": "bun", "veggie_patty": "veggie", "bun_top": "lid"}
LAYER_SIZE = 200

# the drink machines (developer 2026-11-28: whole machines, not just the taps): the kit has one TWIN dispenser, so each single machine is its own
# half, from the outer edge to the middle of its tap, mirrored. Per picture: (the tap's middle, which side is kept), in pixels of the 1024 canvas.
TAPS = {"burger/tap-cola": (374, "left"), "burger/tap-lemonade": (651, "right")}
MACHINE_HALF, MACHINE_TOP, MACHINE_BOTTOM = 238, 52, 968
MACHINE_WIDEN = 1.15  # a lone half is narrow; a little wider reads as one sturdy machine

# the customers drawn in four moods, each one person. The last two were drawn to the waist: cropped to head and chest, so every face is as big
PEOPLE: dict[str, tuple[str, tuple[float, float, float, float] | None, str]] = {
    "elderly-woman": ("elderly_woman", None, "neutral"),
    "office-man": ("office_man", None, "neutral"),
    "student-woman": ("student_woman", None, "neutral"),
    "tourist-man": ("tourist_man", None, "neutral"),
    "teen-girl": ("teen_girl", (0.15, 0.015, 0.85, 0.715), "waiting"),
    "family-dad": ("family_dad", (0.195, 0.005, 0.805, 0.615), "waiting"),
}
MOODS = ["happy", "neutral", "impatient", "excited"]
PERSON_BOX = 300
BACKDROPS = {
    "burger/backdrop-wide": (f"{BURGER}/background/background_burger_festival_full.png", (1280, 720)),
    "burger/backdrop-tall": (f"{BURGER}/background/background_burger_festival_portrait.png", (720, 1280)),
}


def load(rel: str) -> Image.Image:
    if rel.startswith("supplies:"):
        return Image.open(SUPPLIES / f"{rel.split(':', 1)[1]}.webp").convert("RGBA")
    return Image.open(SOURCE / rel).convert("RGBA")


def clean(image: Image.Image) -> Image.Image:
    """Clear the faint haze, and drop small loose pieces of a neighbouring picture that touch an edge."""
    rgba = np.array(image)
    alpha = rgba[..., 3]
    alpha[alpha < 14] = 0
    labels, count = ndimage.label(alpha > 40)
    if count > 1:
        sizes = ndimage.sum(np.ones_like(alpha), labels, range(1, count + 1))
        biggest = float(sizes.max())
        height, width = alpha.shape
        for index, box in enumerate(ndimage.find_objects(labels), start=1):
            ys, xs = box
            at_edge = xs.start <= 1 or ys.start <= 1 or xs.stop >= width - 1 or ys.stop >= height - 1
            if at_edge and sizes[index - 1] < 0.2 * biggest:
                alpha[ndimage.binary_dilation(labels == index, iterations=3)] = 0
    rgba[..., 3] = alpha
    return Image.fromarray(rgba, "RGBA")


def drawn_box(image: Image.Image) -> tuple[int, int, int, int]:
    box = image.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox()
    assert box, "an empty picture"
    return box


def shrink(image: Image.Image, box: int) -> Image.Image:
    image.thumbnail((box, box), Image.LANCZOS)
    return image


def save(image: Image.Image, name: str, quality: int = 86) -> int:
    target = OUTPUT / f"{name}.webp"
    target.parent.mkdir(parents=True, exist_ok=True)
    image.save(target, "WEBP", quality=quality, method=6)
    return target.stat().st_size


BOTTLES = ("burger/tray-ketchup", "burger/tray-mustard")
PAN_SHAPE = 1.5  # width over height: the pans came from 0.93 (cheese) to 2.35 (buns)
PAN_STRETCH = 1.35  # no pan is stretched more than this


def one_shape(pan: Image.Image) -> Image.Image:
    """Bring an ingredient pan toward the one shape they all stand in on the shelf, stretching it no more than PAN_STRETCH."""
    shape = pan.width / pan.height
    target = min(max(PAN_SHAPE, shape / PAN_STRETCH), shape * PAN_STRETCH)
    if target < shape:  # too flat: taller
        return pan.resize((pan.width, round(pan.width / target)), Image.LANCZOS)
    return pan.resize((round(pan.height * target), pan.height), Image.LANCZOS)  # too tall: wider


def golden_from_raw(raw: Image.Image) -> Image.Image:
    """The golden basket: the raw basket with its pale fries turned golden, so the basket itself never changes between the two.
    (The delivered golden picture is a differently drawn basket without the handle, so it would jump when the fries are done.)"""
    rgba = np.array(raw).astype(np.float32)
    r, g, b = rgba[..., 0], rgba[..., 1], rgba[..., 2]
    high = np.maximum(np.maximum(r, g), b)
    low = np.minimum(np.minimum(r, g), b)
    saturation = (high - low) / np.maximum(high, 1)
    # the pale yellow of a raw fry: red over green over blue, clearly coloured (the steel is nearly grey), and not the red handle
    fry = (r >= g) & (g > b) & (saturation > 0.2) & (high > 120) & (g > 0.62 * r)
    soft = ndimage.gaussian_filter(fry.astype(np.float32), 1.0)[..., None]
    golden = np.stack([np.minimum(r * 1.0, 255), g * 0.80, b * 0.34], axis=-1)
    rgba[..., :3] = rgba[..., :3] * (1 - soft) + golden * soft
    return Image.fromarray(rgba.clip(0, 255).astype(np.uint8), "RGBA")


def single_machine(dispenser: Image.Image, middle: int, side: str) -> Image.Image:
    assert dispenser.size == (1024, 1024), "station_drink_dispenser: expected 1024 x 1024"
    x0 = middle - MACHINE_HALF if side == "left" else middle
    half = dispenser.crop((x0, MACHINE_TOP, x0 + MACHINE_HALF, MACHINE_BOTTOM))
    other = half.transpose(Image.FLIP_LEFT_RIGHT)
    whole = Image.new("RGBA", (2 * MACHINE_HALF, half.height), (0, 0, 0, 0))
    whole.paste(half if side == "left" else other, (0, 0))
    whole.paste(other if side == "left" else half, (MACHINE_HALF, 0))
    whole = whole.crop(drawn_box(whole))
    return whole.resize((round(whole.width * MACHINE_WIDEN), whole.height), Image.LANCZOS)


# ---------------------------------------------------------------------------------------------------------------------------------------
# THE OTHER FESTIVALS (developer 2026-11-29: "start integrating the generated assets for festival competition"). The list of every picture, with
# its size, is docs/planning/FESTIVAL-ALL-ART-CODEX-PROMPTS-2026-11-28.md. A FOOD is cut once all of ITS pictures are there (so the art can
# come a few foods at a time), from gameplay/<festival>/, with gameplay_fix/<festival>/ (the repainted ones) winning. A food two festivals sell is painted once, so the game finds
# it by its own name. What was cut is written to src/components/kc/festival/paintedArt.ts; anything not listed there keeps its drawn picture.

FULL_LIST = ROOT / "docs" / "planning" / "FESTIVAL-ALL-ART-CODEX-PROMPTS-2026-11-28.md"
PAINTED_TS = ROOT / "src" / "components" / "kc" / "festival" / "paintedArt.ts"

# Pictures saved under each other's names (found by eye, 2026-11-29). The source folder is left as it is: (festival, name the game wants) ->
# (the file that really shows it, the first 12 characters of that file's SHA-1). A different file there stops the build: look at it again.
# A repainted picture in gameplay_fix/ under the wanted name is used instead.
SWAPS: dict[tuple[str, str], tuple[str, str]] = {
    ("street", "tray_kofta.png"): ("gameplay/street/tray_flatbread.png", "e7a617e4d197"),
    ("street", "tray_flatbread.png"): ("gameplay/street/tray_halloumi.png", "07b66a1d1ccb"),
    ("street", "tray_halloumi.png"): ("gameplay/street/tray_kofta.png", "7a4491551166"),
    ("street", "layer_shawarma.png"): ("gameplay/street/layer_flatbread.png", "fe1f098696ba"),
    ("street", "layer_kofta.png"): ("gameplay/street/layer_shawarma.png", "e6e0eba430b9"),
    ("asian", "layer_soy.png"): ("gameplay/asian/layer_kimchi.png", "d0732e86a468"),
    ("asian", "layer_kimchi.png"): ("gameplay/asian/layer_soy.png", "cba1086bd585"),
}
# Pictures that cannot be used yet, each with a stand-in made from good art: (festival, name) -> (the SHA-1 of the unusable file, the stand-in).
# Any other file under that name is taken as the repaint and used as it is.
#   street's flatbread layer shows shawarma: the real flatbread is cut out of its own tray picture (an ellipse: middle x, y, half width, height).
#   seafood's garlic butter is an opaque photograph: the healthy festival's yellow dressing bottle stands in.
#   asian's lychee cup has a "Lychee Drink" sticker (no text on art): the plain milk cup, tinted pink.
#   bbq's board has "BBQ" burnt into the tab at its top: the tab is cut off and the rim under it patched from the rim beside it.
STAND_INS: dict[tuple[str, str], tuple[str, tuple[str, ...]]] = {
    ("street", "layer_flatbread.png"): ("fe1f098696ba", ("disc", "gameplay/street/tray_halloumi.png", "198,140,102,79")),
    ("seafood", "tray_garlic-butter.png"): ("ad96907efb32", ("file", "gameplay/healthy/tray_lemon-dressing.png")),
    ("asian", "cup_lychee.png"): ("eb05b0df421d", ("tint", "gameplay_fix/breakfast/cup_milk.png", "255,196,210")),
    ("bbq", "layer_bbq-board.png"): ("08719df84849", ("untab",)),
}
# a layer's biggest size in the plate's 400-wide square, by its part on the plate (toppings smaller than mains, so the main still shows)
LAYER_FIT = {"base": (392, 300), "main": (300, 230), "top": (262, 200), "sauce": (236, 160)}
# a pizza's toppings and sauces are spread over the whole dough instead
FLAT_FIT = {"pizza": {"top": (310, 210), "sauce": (300, 200)}}
# the backgrounds: each festival's own wide painting, and for upright phones its scenery (down to this part of the picture's height, where its
# own counter begins) above the Burger painting's counter, so the stall's counter line is the same everywhere
PLACES: dict[str, tuple[str, float]] = {
    "pizza": ("02_pizza_festival", 0.62),
    "sandwich": ("03_sandwich_festival", 0.61),
    "breakfast": ("04_breakfast_festival", 0.58),
    "street": ("05_street_food_festival", 0.60),
    "asian": ("06_asian_food_festival", 0.66),
    "healthy": ("07_healthy_food_festival", 0.62),
    "bbq": ("08_bbq_festival", 0.66),
    "pasta": ("09_pasta_festival", 0.66),
    "seafood": ("10_seafood_festival", 0.65),
    "bakery": ("11_bakery_festival", 0.65),
    "indian": ("12_indian_street_food_festival", 0.64),
    "mexican": ("13_mexican_festival", 0.65),
    "gourmet": ("14_gourmet_food_festival", 0.65),
    "championship": ("15_grand_world_food_championship", 0.65),
}
TALL_EDGE = 0.445  # TALL_COUNTER_EDGE in festivalArt.ts
OVEN_CUT = "oven"


def food_jobs() -> dict[str, list[tuple[str, int, int]]]:
    jobs: dict[str, list[tuple[str, int, int]]] = {}
    current = ""
    for line in FULL_LIST.read_text(encoding="utf-8").splitlines():
        folder = re.match(r"^Save into: .*[^_]gameplay.(\w+).\s*$", line)
        if folder:
            current = folder.group(1)
            jobs[current] = []
        job = re.match(r"^\s*\d+\.\s+(\S+\.png)\s+\((\d+) x (\d+)\)", line)
        if job and current:
            jobs[current].append((job.group(1), int(job.group(2)), int(job.group(3))))
    assert len(jobs) == 14, f"expected the fourteen festivals in {FULL_LIST.name}, found {len(jobs)}"
    return jobs


def delivered(festival: str, name: str) -> Path | None:
    for folder in ("gameplay_fix", "gameplay"):
        path = SOURCE / folder / festival / name
        if path.is_file():
            return path
    return None


def short_sha(path: Path) -> str:
    return hashlib.sha1(path.read_bytes()).hexdigest()[:12]


def untabbed(board: Image.Image) -> Image.Image:
    """The BBQ board without the lettered tab (measured on the delivered 400 x 400 picture: the rim's top edge is at row 112, the burn mark
    between columns 152 and 250 and down to row 124): the rim there is copied from the clean rim to its right, and all above it is cleared."""
    out = board.copy()
    # one clean slice of the straight rim, drawn out across where the tab joined it
    out.paste(board.crop((277, 106, 285, 126)).resize((140, 20), Image.LANCZOS), (136, 106))
    out.paste(Image.new("RGBA", (200, 112), (0, 0, 0, 0)), (100, 0))
    return out


def food_picture(festival: str, name: str) -> Image.Image:
    """The picture the game wants under this name: the delivered one, or the right one for a mix-up or an unusable file (SWAPS, STAND_INS)."""
    path = delivered(festival, name)
    assert path, f"{festival}/{name} is missing"
    repainted = path.parent.parent.name == "gameplay_fix"
    if (festival, name) in STAND_INS:
        broken, how = STAND_INS[(festival, name)]
        if short_sha(path) == broken:
            if how[0] == "file":
                return Image.open(SOURCE / how[1]).convert("RGBA")
            if how[0] == "tint":
                cup = Image.open(SOURCE / how[1]).convert("RGBA")
                colour = Image.new("RGB", cup.size, tuple(int(v) for v in how[2].split(",")))
                out = ImageChops.multiply(cup.convert("RGB"), colour).convert("RGBA")
                out.putalpha(cup.getchannel("A"))
                return out
            if how[0] == "untab":
                return untabbed(Image.open(path).convert("RGBA"))
            cx, cy, rx, ry = (int(v) for v in how[2].split(","))
            tray = Image.open(SOURCE / how[1]).convert("RGBA")
            scale = 4  # drawn large and shrunk, for a smooth edge
            mask = Image.new("L", (tray.width * scale, tray.height * scale), 0)
            ImageDraw.Draw(mask).ellipse(
                [(cx - rx) * scale, (cy - ry) * scale, (cx + rx) * scale, (cy + ry) * scale], fill=255
            )
            tray.putalpha(ImageChops.multiply(tray.getchannel("A"), mask.resize(tray.size, Image.LANCZOS)))
            return tray.crop((cx - rx - 2, cy - ry - 2, cx + rx + 2, cy + ry + 2))
    elif (festival, name) in SWAPS and not repainted:
        source, expected = SWAPS[(festival, name)]
        actual = short_sha(SOURCE / source)
        assert actual == expected, f"{source} has changed ({actual}, was {expected}): look at it again and update SWAPS for {festival}/{name}"
        return Image.open(SOURCE / source).convert("RGBA")
    return Image.open(path).convert("RGBA")


def dehaze(image: Image.Image) -> Image.Image:
    """Some pictures came on a faint grey cloud (up to about 110 of 255). Only what lies within a few pixels of the solid drawing is kept."""
    rgba = np.array(clean(image))
    alpha = rgba[..., 3]
    reach = max(3, round(min(alpha.shape) * 0.012))
    near = ndimage.binary_dilation(alpha >= 150, iterations=reach)
    alpha[~near] = 0
    rgba[..., 3] = alpha
    return Image.fromarray(rgba, "RGBA")


def trimmed(image: Image.Image) -> Image.Image:
    return image.crop(drawn_box(image))


def ts_list(name: str, values: list[str]) -> str:
    quoted = ", ".join(f'"{v}"' for v in values)
    one = f"export const {name}: readonly string[] = [{quoted}];"
    if len(one) <= 100:
        return one
    rows = "".join(f'  "{v}",\n' for v in values)
    return f"export const {name}: readonly string[] = [\n{rows}];"


def ts_key(key: str) -> str:
    return key if re.fullmatch(r"[A-Za-z_$][\w$]*", key) else f'"{key}"'


def food_of(name: str) -> str:
    """"meat_dosa_raw.png" -> "dosa": the food (or station) a file is a picture of."""
    return name[:-4].split("_")[1]


def cut_food(put) -> None:
    """Cut every food whose pictures are all in, and write paintedArt.ts."""
    jobs = food_jobs()
    trays: list[str] = []
    layers: dict[str, int] = {}
    chips: list[str] = []
    meats: list[str] = []
    baskets: list[str] = []
    servings: list[str] = []
    cookware: list[str] = []
    oven: tuple[int, int] | None = None
    complete: list[str] = []
    for festival, wanted in jobs.items():
        lacking = {food_of(name) for name, _, _ in wanted if not delivered(festival, name)}
        if not lacking:
            complete.append(festival)
        base = wanted[0][0][len("tray_") : -len(".png")]
        sauces = {name[len("tray_") : -4] for name, w, h in wanted if name.startswith("tray_") and (w, h) == (130, 320)}
        mains = {name.split("_")[1] for name, _, _ in wanted if name.startswith("meat_")}
        states: dict[str, dict[str, Image.Image]] = {}
        frying: dict[str, dict[str, Image.Image]] = {}
        for name, _, _ in wanted:
            if food_of(name) in lacking:
                continue
            kind, *rest = name[:-4].split("_")
            if kind == "meat":
                states.setdefault(rest[0], {})[rest[1]] = dehaze(food_picture(festival, name))
                continue
            if kind == "basket":
                frying.setdefault(rest[0], {})[rest[1]] = dehaze(food_picture(festival, name))
                continue
            item = rest[0]
            picture = trimmed(dehaze(food_picture(festival, name)))
            if kind == "tray":
                bottle = item in sauces
                put(shrink(picture if bottle else one_shape(picture), 160 if bottle else 200), f"food/tray-{item}", 84)
                trays.append(item)
            elif kind == "layer":
                part = "base" if item == base else "main" if item in mains else "sauce" if item in sauces else "top"
                wide, high = FLAT_FIT.get(festival, {}).get(part, LAYER_FIT[part])
                # the square of 200 stands for the plate's 400, so everything here is halved
                scale = min(wide / 2 / picture.width, high / 2 / picture.height)
                size = (max(1, round(picture.width * scale)), max(1, round(picture.height * scale)))
                square = Image.new("RGBA", (LAYER_SIZE, LAYER_SIZE), (0, 0, 0, 0))
                square.paste(picture.resize(size, Image.LANCZOS), ((LAYER_SIZE - size[0]) // 2, (LAYER_SIZE - size[1]) // 2))
                put(square, f"food/layer-{item}", 86)
                layers[item] = size[1] * 2
            elif kind == "chip":
                put(shrink(picture, 72), f"food/chip-{item}", 86)
                chips.append(item)
            elif kind in ("side", "cup"):
                put(shrink(picture, 180), f"food/serving-{item}", 86)
                servings.append(item)
            elif kind == "cookware":
                put(shrink(picture, 260), f"food/cookware-{item}", 84)
                cookware.append(item)
            elif kind == "station":
                assert item == OVEN_CUT, f"unknown station {name}"
                cut = shrink(picture, 480)
                oven = cut.size
                put(cut, "food/oven", 84)
            else:
                raise AssertionError(f"unknown kind of picture: {festival}/{name}")
        # a food's four states keep one crop, so a change of state never moves or resizes it
        for item, pictures in states.items():
            boxes = [drawn_box(p) for p in pictures.values()]
            union = (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))
            for state, picture in pictures.items():
                put(shrink(picture.crop(union), 200), f"food/meat-{item}-{state}", 84)
            meats.append(item)
        # the three baskets were not always drawn the same size: each is brought to one width and stood on one floor
        for item, pictures in frying.items():
            cuts = {state: trimmed(p) for state, p in pictures.items()}
            cuts = {s: p.resize((220, round(p.height * 220 / p.width)), Image.LANCZOS) for s, p in cuts.items()}
            tallest = max(p.height for p in cuts.values())
            for state, picture in cuts.items():
                canvas = Image.new("RGBA", (220, tallest), (0, 0, 0, 0))
                canvas.paste(picture, (0, tallest - picture.height))
                put(canvas, f"food/basket-{item}-{state}", 82)
            baskets.append(item)

    # the backgrounds
    counter = Image.open(SOURCE / f"{BURGER}/background/background_burger_festival_portrait.png").convert("RGB").resize((720, 1280), Image.LANCZOS)
    edge = round(1280 * TALL_EDGE)
    for festival, (folder, scenery_end) in PLACES.items():
        found = sorted((SOURCE / folder / "background").glob("*_full.png"))
        assert len(found) == 1, f"{folder}: expected one wide background"
        wide = Image.open(found[0]).convert("RGB")
        put(wide.resize((1280, 720), Image.LANCZOS), f"places/{festival}-wide", 74)
        scenery = wide.crop((0, 0, wide.width, round(wide.height * scenery_end)))
        grown = scenery.resize((round(scenery.width * edge / scenery.height), edge), Image.LANCZOS)
        left = (grown.width - 720) // 2
        tall = counter.copy()
        tall.paste(grown.crop((left, 0, left + 720, edge)), (0, 0))
        put(tall, f"places/{festival}-tall", 76)

    assert oven, "the painted oven is missing"
    rows = "".join(f"  {ts_key(k)}: {v},\n" for k, v in sorted(layers.items()))
    text = "\n".join(
        [
            "/**",
            " * WHICH FOODS HAVE A PAINTED PICTURE, besides the Burger kit's. Written by scripts/make-festival-assets.py from the pictures it cut",
            " * (public/festival/food and places): do not edit by hand. A food missing from a list keeps its drawn picture there (foodLooks.ts).",
            f" * Festivals whose food is all painted: {', '.join(complete)}.",
            " */",
            ts_list("PAINTED_TRAYS", sorted(set(trays))),
            "/** Each painted layer, with how tall it is in the plate's 400-wide square. */",
            "export const PAINTED_LAYERS: Readonly<Record<string, number>> = {\n" + rows + "};",
            ts_list("PAINTED_CHIPS", sorted(set(chips))),
            "/** Mains with all four cooking pictures. */",
            ts_list("PAINTED_MEATS", sorted(set(meats))),
            "/** Fried sides with their raw, golden and burnt baskets. */",
            ts_list("PAINTED_BASKETS", sorted(set(baskets))),
            "/** Finished sides and drinks, as they are handed over. */",
            ts_list("PAINTED_SERVINGS", sorted(set(servings))),
            ts_list("PAINTED_COOKWARE", sorted(set(cookware))),
            "/** The painted brick oven's size. */",
            f"export const OVEN_SIZE = {{ w: {oven[0]}, h: {oven[1]} }} as const;",
            "/** Festivals with their own background, wide and upright. */",
            ts_list("PAINTED_PLACES", sorted(PLACES)),
            "/** Festivals whose every food picture is in. */",
            ts_list("PAINTED_FESTIVALS", complete),
        ]
    )
    PAINTED_TS.write_text(text + "\n", encoding="utf-8", newline="\n")
    print(f"painted food: {len(complete)} festivals ({', '.join(complete)})")


def main() -> int:
    if not SOURCE.is_dir():
        print(f"Missing source folder: {SOURCE}", file=sys.stderr)
        return 1
    if OUTPUT.exists():
        shutil.rmtree(OUTPUT)  # everything in it is made here
    total = count = 0

    def put(image: Image.Image, name: str, quality: int = 86) -> None:
        nonlocal total, count
        total += save(image, name, quality)
        count += 1

    for name, (src, size) in SINGLES.items():
        picture = clean(load(src))
        picture = picture.crop(drawn_box(picture))
        if name.startswith("burger/tray-") and name not in BOTTLES:
            picture = one_shape(picture)
        put(shrink(picture, size), name)

    for group, size in GROUPS:
        pictures = {name: clean(load(src)) for name, src in group.items()}
        boxes = [drawn_box(p) for p in pictures.values()]
        union = (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))
        for name, picture in pictures.items():
            put(shrink(picture.crop(union), size), name)

    # the fry baskets, on one crop; the golden one is made from the raw one
    raw = clean(load(f"{EQUIPMENT}/station_fry_basket_raw.png"))
    baskets = {
        "burger/basket-raw": raw,
        "burger/basket-golden": golden_from_raw(raw),
        "burger/basket-burnt": clean(load(f"{EQUIPMENT}/station_fry_basket_burnt.png")),
    }
    boxes = [drawn_box(p) for p in baskets.values()]
    union = (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))
    for name, picture in baskets.items():
        put(shrink(picture.crop(union), 220), name)

    for layer in LAYERS:
        picture = load(f"{BURGER}/ingredients/layer_{layer}.png")
        assert picture.size == (512, 512), f"layer_{layer}: expected 512 x 512"
        put(shrink(picture.crop((56, 56, 456, 456)), LAYER_SIZE), f"burger/layer-{LAYER_NAMES.get(layer, layer)}", 88)

    dispenser = clean(load(f"{EQUIPMENT}/station_drink_dispenser.png"))
    for name, (middle, side) in TAPS.items():
        put(shrink(single_machine(dispenser, middle, side), 260), name)

    for person, (source, crop, neutral) in PEOPLE.items():
        for mood in MOODS:
            file = neutral if mood == "neutral" else mood
            picture = clean(load(f"{SHARED}/customers/customer_{source}_{file}.png"))
            if crop:
                w, h = picture.size
                picture = picture.crop((int(crop[0] * w), int(crop[1] * h), int(crop[2] * w), int(crop[3] * h)))
                picture = picture.resize((PERSON_BOX, PERSON_BOX), Image.LANCZOS)
            # the four moods keep one canvas and one scale, so the face never jumps when the mood changes
            put(shrink(picture, PERSON_BOX), f"people/{person}-{mood}", 84)

    # a bottle of mayonnaise for the counter: the mustard bottle in cream
    mustard = np.array(clean(load(f"{BURGER}/trays/bottle_mustard.png"))).astype(np.float32)
    light = mustard[..., :3] @ np.array([0.35, 0.55, 0.10], dtype=np.float32)
    cream = np.array([252, 241, 210], dtype=np.float32)
    mustard[..., :3] = np.clip(cream[None, None, :] * (0.45 + 0.62 * light[..., None] / 190.0), 0, 255)
    mayo = Image.fromarray(mustard.astype(np.uint8), "RGBA")
    put(shrink(mayo.crop(drawn_box(mayo)), 130), "stall/mayo")

    # the wood of the counter: the planks of the upright painting, below its counter's edge
    painting = Image.open(SOURCE / f"{BURGER}/background/background_burger_festival_portrait.png").convert("RGB")
    w, h = painting.size
    put(painting.crop((0, int(h * 0.5), w, int(h * 0.97))).resize((540, 452), Image.LANCZOS), "stall/wood", 80)

    for name, (src, size) in BACKDROPS.items():
        put(Image.open(SOURCE / src).convert("RGB").resize(size, Image.LANCZOS), name, 78)

    cut_food(put)

    print(f"{count} pictures, {total / 1024:.0f} KB in {OUTPUT.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
