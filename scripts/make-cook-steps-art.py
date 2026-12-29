"""
THE COOKING STEPS' MARKS (developer 2026-12-29; prompts docs/planning/COOK-STEPS-CODEX-PROMPTS-2026-12-28.md) -> public/cook/step-*.webp: the red arrows, the small kitchen
signs, and the ribbon, number badge, cookbook and leaves of the strip and the recipe card (StepPicture.tsx, RecipeCard.tsx, cook.css).
Sources (git-ignored or untracked): Cook Steps Assets/{arrows,signs,card}.png, transparent sheets of equal cells.
Run: py -3 scripts/make-cook-steps-art.py   (needs Pillow, numpy)
"""
import os

from cook_art import ROOT, fit, load, save, trim

SRC = os.path.join(ROOT, "Cook Steps Assets")
# sheet: columns, rows, then (name, width in px) cell by cell
SHEETS = {
    "arrows": (3, 2, [("in", 150), ("flip", 170), ("shake", 170), ("stir", 170), ("out", 160), ("bin", 160)]),
    "signs": (3, 2, [("timer", 110), ("boil", 120), ("flame", 180), ("steam", 90), ("ready", 100), ("burnt", 100)]),
    "card": (2, 2, [("ribbon", 640), ("badge", 132), ("book", 150), ("leaves", 150)]),
}
for sheet, (cols, rows, cells) in SHEETS.items():
    im = load(SRC, sheet + ".png")
    w, h = im.width // cols, im.height // rows
    for i, (name, width) in enumerate(cells):
        x, y = i % cols * w, i // cols * h
        save(fit(trim(im.crop((x, y, x + w, y + h))), width), "step-" + name, 90)
