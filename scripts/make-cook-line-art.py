"""
THE STOVE'S PICTURES, part 2 of 3: Codex's first loose vegetables and meat strips, raw to burnt (Cook Assets/veg-sheet, strips-sheet, veg2-sheet.png) -> public/cook/
Run after make-cook-art.py and before make-cook-food-art.py:  py -3 scripts/make-cook-line-art.py   (needs Pillow, numpy, opencv)
"""
from cook_art import CODEX, cells, load, save

veg = load(CODEX, "veg-sheet.png")
strips = load(CODEX, "strips-sheet.png")
veg2 = load(CODEX, "veg2-sheet.png")
FOODS = {
    "carrot": (veg, 8, (0, 1), (112, 112), ((0, 0), (0, 1), (-40, 0))),
    "pepper": (veg, 8, (2, 3), (112, 112), ((0, 0), (0, 1), (60, 0))),
    "garlic": (veg, 8, (4, 5), (72, 72), ((0, 0), (0, 1), (50, 0))),
    "ginger": (veg, 8, (6, 7), (80, 80), ((0, 0), (0, 1), (-45, 0))),
    "steak-strip": (strips, 4, (0, 1), (150, 150), ((0, 0), (0, 1), (-32, 0))),
    "chicken-strip": (strips, 4, (2, 3), (150, 150), ((0, 0), (0, 1), (-32, 0))),
    "mushroom": (veg2, 4, (0, 1), (104, 104), ((0, 0), (0, 1), (35, 0))),
    "springonion": (veg2, 4, (2, 3), (72, 72), ((0, 0), (0, 1), (40, 0))),
}
for name, (sheet, cols, picks, cell, turns) in FOODS.items():
    save(cells(sheet, cols, picks, cell, turns), name, 90)
