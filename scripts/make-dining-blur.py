"""Builds src/components/kc/game/diningBlur.ts: a tiny picture of every dining room (developer 2026-12-28, "the customer walks on black floor").
It is part of the code, so the room's colours are on screen from the first frame while the real picture loads.
Run after a dining picture or a restaurant map changes: py -3 scripts/make-dining-blur.py && npx prettier --write src/components/kc/game/diningBlur.ts"""
import base64
import io

from PIL import Image, ImageFilter

STAGES = ["humble", "growing", "established", "neighborhood-cafe", "flourishing-cafe", "grand"]


def tiny(path, size):
    im = Image.open(path).convert("RGB").resize(size, Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.8))
    out = io.BytesIO()
    im.save(out, "WEBP", quality=40, method=6)
    return "data:image/webp;base64," + base64.b64encode(out.getvalue()).decode()


lines = [
    "/** Tiny blurred copies of the dining rooms, shown until the real picture is in. Made by scripts/make-dining-blur.py: do not edit by hand. */",
    'import type { KitchenMapArtStage } from "@/game/kitchen/kitchenMapArt";',
    "",
    "export const DINING_BLUR: Record<KitchenMapArtStage, { wide: string; tall: string }> = {",
]
for i, s in enumerate(STAGES):
    wide = tiny(f"public/landscape-art/true/dining-0{i + 1}.webp", (64, 36))
    tall = tiny(f"public/restaurant-map/kitchen-upgrade-map-{s}.webp", (48, 72))
    lines.append(f'  "{s}": {{ wide: "{wide}", tall: "{tall}" }},')
lines.append("};")
open("src/components/kc/game/diningBlur.ts", "w", encoding="utf-8", newline="\n").write("\n".join(lines) + "\n")
print(sum(len(x) for x in lines), "characters")
