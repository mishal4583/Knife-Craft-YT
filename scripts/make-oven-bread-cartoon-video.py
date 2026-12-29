"""NOT USED SINCE 2026-12-29: the oven is painted now (OvenStep.tsx, scripts/make-bread-art.py); running this makes a film nothing plays.

Builds BOTH oven films (src/assets/video/oven-bread.* for an upright phone, oven-bread-wide.* for a landscape window) from the developer's CARTOON clip
(developer 2026-12-24: "the players said the previous video looked very realistic and not suitable for a game"). It replaces the realistic films of make-oven-bread-video.py and
make-oven-bread-wide-video.py: do not run those two again.
Run: py -3 scripts/make-oven-bread-cartoon-video.py   (ffmpeg on the PATH, numpy, opencv-python)

The clip (1280x720, 10 s) bakes the loaf by itself, raw to golden to burnt, so nothing is graded or painted. What is done here:
  - TIME: PLACE_S (the loaf carried in on the peel), then BAKE_S along `BAKE_MAP`, so the best golden is on screen exactly in the golden window of ovenStep.ts (0.60-0.68) and the
    black crust from 0.88; it stops at 9.2 s of the clip, before the loaf is wider than the upright picture;
  - LOGO: Gemini's sparkle is a still, half see-through white shape, so its strength is measured per pixel over the whole clip and taken off again (no blur, no patch);
  - silent; wide 1280x720, upright the middle 3:2 at 720x480; a poster of each.
Env: OVEN_SRC, OVEN_OUT, OVEN_DEBUG=<folder> (a contact sheet).
"""
import os
import subprocess
import sys

import cv2
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.environ.get("OVEN_SRC", os.path.join(ROOT, "Cooking Video Landscape", "gemini_generated_video_e7130737.mp4"))
OUT = os.environ.get("OVEN_OUT", os.path.join(ROOT, "src", "assets", "video"))
DEBUG = os.environ.get("OVEN_DEBUG")
FPS = 24
PLACE_S, BAKE_S = 1.5, 6.5  # OVEN.PLACE_MS / BAKE_MS
PLACE_FROM, PLACE_TO = 0.85, 2.2
BAKE_MAP = [(0.0, 2.2), (0.6, 5.0), (0.68, 5.5), (0.88, 7.9), (1.0, 9.2)]  # doneness -> clip seconds
LOGO = (1160, 598, 34)  # centre and half size of the sparkle's box


def frames():
    cap = cv2.VideoCapture(SRC)
    out = []
    while True:
        ok, f = cap.read()
        if not ok:
            return out
        out.append(f)


def logo_alpha(clip):
    """How much white the sparkle adds at each pixel (0-1): the picture against what its surroundings say it should be, the median over the clip."""
    x, y, r = LOGO
    yy, xx = np.mgrid[-r : r + 1, -r : r + 1] / 27.0
    star = (np.abs(xx) ** 0.62 + np.abs(yy) ** 0.62 <= 1.12).astype(np.uint8) * 255
    seen = []
    for f in clip[::3]:
        box = f[y - r : y + r + 1, x - r : x + r + 1]
        clean = cv2.inpaint(box, star, 4, cv2.INPAINT_TELEA).astype(np.float32)
        a = (box.astype(np.float32) - clean) / np.maximum(30.0, 255.0 - clean)
        seen.append(a.mean(axis=2))
    alpha = np.clip(np.median(seen, axis=0), 0, 0.8)
    alpha[star == 0] = 0
    return alpha


def without_logo(f, alpha):
    x, y, r = LOGO
    f = f.copy()
    box = f[y - r : y + r + 1, x - r : x + r + 1].astype(np.float32)
    a = alpha[..., None]
    clean = np.clip((box - 255.0 * a) / (1 - a), 0, 255).astype(np.uint8)
    # its hair-thin rim (video compression moves it a little from frame to frame) is filled from both sides
    shape = (alpha > 0.06).astype(np.uint8)
    k = np.ones((3, 3), np.uint8)
    rim = cv2.dilate(shape, k, iterations=2) - cv2.erode(shape, k, iterations=2)
    f[y - r : y + r + 1, x - r : x + r + 1] = cv2.inpaint(clean, rim, 3, cv2.INPAINT_TELEA)
    return f


def encode(name, pics, crf):
    h, w = pics[0].shape[:2]
    raw = b"".join(p.tobytes() for p in pics)
    base = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{w}x{h}", "-r", str(FPS), "-i", "-", "-an"]
    path = os.path.join(OUT, name)
    subprocess.run(
        base + ["-c:v", "libx264", "-preset", "slow", "-crf", str(crf[0]), "-pix_fmt", "yuv420p", "-movflags", "+faststart", path + ".mp4"], input=raw, check=True
    )
    subprocess.run(base + ["-c:v", "libvpx-vp9", "-crf", str(crf[1]), "-b:v", "0", "-row-mt", "1", "-pix_fmt", "yuv420p", path + ".webm"], input=raw, check=True)
    cv2.imwrite(path + "-poster.webp", pics[4], [cv2.IMWRITE_WEBP_QUALITY, 78])
    for e in (".mp4", ".webm", "-poster.webp"):
        print(name + e, os.path.getsize(path + e))


def main():
    clip = frames()
    alpha = logo_alpha(clip)
    print("frames", len(clip), "sparkle strength", round(float(alpha.max()), 3))
    at = []
    for i in range(int((PLACE_S + BAKE_S) * FPS)):
        t = i / FPS
        if t < PLACE_S:
            at.append(PLACE_FROM + (PLACE_TO - PLACE_FROM) * t / PLACE_S)
        else:
            at.append(float(np.interp((t - PLACE_S) / BAKE_S, *zip(*BAKE_MAP))))
    wide = [without_logo(clip[min(len(clip) - 1, round(s * FPS))], alpha) for s in at]
    if DEBUG:
        os.makedirs(DEBUG, exist_ok=True)
        rows = [np.hstack([cv2.resize(wide[k], (320, 180)) for k in range(r, r + 60, 12)]) for r in range(0, 180, 60)]
        cv2.imwrite(os.path.join(DEBUG, "sheet.png"), np.vstack(rows))
        x, y, _ = LOGO
        spots = [cv2.resize(wide[k][y - 65 : y + 65, x - 65 : x + 65], (260, 260)) for k in (5, 60, 90, 115, 135, 150, 165, 190)]
        cv2.imwrite(os.path.join(DEBUG, "logo-after.png"), np.vstack([np.hstack(spots[:4]), np.hstack(spots[4:])]))
        cv2.imwrite(os.path.join(DEBUG, "golden.png"), wide[int((PLACE_S + 0.64 * BAKE_S) * FPS)])
    upright = [cv2.resize(f[:, 100:1180], (720, 480), interpolation=cv2.INTER_AREA) for f in wide]
    encode("oven-bread-wide", wide, (26, 38))
    encode("oven-bread", upright, (30, 42))


if __name__ == "__main__":
    sys.exit(main())
