"""Builds the Settings page's pictures (developer 2026-12-21; Codex art ordered in docs/planning/SETTINGS-PAGE-CODEX-PROMPT-2026-12-20.md).
Reads `Settings Assets/<name>.png` (the Codex originals, not committed), trims each to its painted pixels and writes
`src/components/kc/settings/art/<name>.webp`, which settingsPage.css and SettingsParts.tsx import (Vite hashes and bundles them).
Run: py -3 scripts/make-settings-art.py"""
import os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "Settings Assets")
OUT = os.path.join(ROOT, "src", "components", "kc", "settings", "art")
os.makedirs(OUT, exist_ok=True)

# name: (max width, max height, quality, trim?)  Size is the biggest the page draws it at 2x; strips keep their ratio.
SPEC = {
    "ribbon-title": (1200, 110),
    "ribbon-green": (1400, 90),
    "ribbon-brown": (1400, 120),
    "card": (520, 520),
    "icon-disc": (160, 160),
    "icon-sound": (128, 128),
    "icon-music": (128, 128),
    "icon-volume": (128, 128),
    "icon-vibration": (128, 128),
    "icon-calm": (128, 128),
    "icon-motion": (128, 128),
    "icon-store": (128, 128),
    "icon-scale": (128, 128),
    "switch-on": (264, 140),
    "switch-off": (264, 140),
    "switch-knob": (112, 112),
    "slider-track": (800, 40),
    "slider-fill": (800, 40),
    "slider-thumb": (120, 120),
    "badge-chef": (192, 192),
    "badge-gamepad": (128, 128),
    "badge-note": (128, 128),
    "deco-wave": (240, 60),
    "deco-chef-sparkle": (200, 140),
    "pill-name": (1200, 120),
    "pill-choice": (1000, 140),
    "pill-chosen": (1000, 120),
    "check": (96, 96),
    "back": (160, 160),
}
for name, (mw, mh) in SPEC.items():
    im = Image.open(os.path.join(SRC, name + ".png")).convert("RGBA")
    bb = im.getchannel("A").point(lambda a: 255 if a > 8 else 0).getbbox()
    im = im.crop(bb)
    s = min(mw / im.width, mh / im.height, 1)
    im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
    im.save(os.path.join(OUT, name + ".webp"), "WEBP", quality=86, method=6)
    print(name, im.size, os.path.getsize(os.path.join(OUT, name + ".webp")))
# the two opaque backdrops
for name, size, q in (("bg-wide", (1600, 900), 74), ("bg-portrait", (720, 1280), 72)):
    im = Image.open(os.path.join(SRC, name + ".png")).convert("RGB").resize(size, Image.LANCZOS)
    im.save(os.path.join(OUT, name + ".webp"), "WEBP", quality=q, method=6)
    print(name, im.size, os.path.getsize(os.path.join(OUT, name + ".webp")))
