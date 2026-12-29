"""How even is a slow zoom? Reads the frames f00.png, f01.png … of a folder (equal steps in time), follows up to 400 sharp corners of the picture through them to a hundredth of a pixel,
and takes away the zoom that fits each frame best together with a smooth path through time; what is left is the shiver. Prints JSON: points, step95 (95 % of the steps are off by
less than this, px), worst (px), back (share of steps against the zoom). Used by tools/e2e/firefoxzoom.mjs. Run: py -3 scripts/measure-zoom.py <folder>"""
import glob
import json
import os
import sys
import cv2
import numpy as np

ims = [cv2.imread(f, 0) for f in sorted(glob.glob(os.path.join(sys.argv[1], "f*.png")))]
first = ims[0]
p = cv2.goodFeaturesToTrack(first, 400, 0.03, 12, blockSize=5)
ok, path = np.ones(len(p), bool), [p[:, 0]]
for im in ims[1:]:
    q, st, _ = cv2.calcOpticalFlowPyrLK(first, im, p, p.copy(), winSize=(21, 21), maxLevel=2, criteria=(3, 60, 0.001))
    ok &= st[:, 0] > 0
    path.append(q[:, 0])
P = np.array(path)[:, ok].astype(float)  # frame, point, xy
t = np.linspace(-1, 1, len(P))
flat = P.reshape(len(P), -1)
smooth = np.polynomial.polynomial.polyval(t, np.polynomial.polynomial.polyfit(t, flat, 2)).T.reshape(P.shape)  # each point's own smooth path
rest = P - smooth
good = np.abs(rest).max((0, 2)) < 4
rest, P = rest[:, good], P[:, good]
step = np.abs(np.diff(rest, axis=0))
way = np.sign(P[-1] - P[0])
back = float(((np.diff(P, axis=0) * way) < -0.05).mean())
print(json.dumps({"points": int(good.sum()), "step95": round(float(np.percentile(step, 95)), 3), "worst": round(float(step.max()), 2), "back": round(back, 3)}))
