/**
 * QUICK CUT, THE SLICING (developer 2026-12-17: "the game would only feel good when the ingredients can be cut multiple times and sliced or diced to
 * different sizes like in Fruit Ninja"). Pure geometry, no Phaser: the pot version's scene (scenes/PrepRushScene.ts) keeps every piece of an ingredient as
 * a polygon in the ingredient's own picture, and a swipe through a piece splits that polygon by the swipe's line. Where the line falls decides the sizes: a
 * cut near the edge is a thin slice, through the middle two halves, and cutting the pieces again dices them smaller.
 *
 * Coordinates are the picture's own, in pixels, with the origin at the picture's centre (the scene scales them to the screen).
 */
export type Pt = { x: number; y: number };

/** A piece is never cut into slivers: each side of a cut must keep this share of the WHOLE ingredient's area. */
export const MIN_PIECE_FRAC = 0.06;

export function polygonArea(poly: readonly Pt[]): number {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!;
    const q = poly[(i + 1) % poly.length]!;
    a += p.x * q.y - q.x * p.y;
  }
  return Math.abs(a) / 2;
}

export function polygonCentroid(poly: readonly Pt[]): Pt {
  let a = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!;
    const q = poly[(i + 1) % poly.length]!;
    const f = p.x * q.y - q.x * p.y;
    a += f;
    cx += (p.x + q.x) * f;
    cy += (p.y + q.y) * f;
  }
  if (Math.abs(a) < 1e-9) {
    const n = Math.max(1, poly.length);
    return {
      x: poly.reduce((s, p) => s + p.x, 0) / n,
      y: poly.reduce((s, p) => s + p.y, 0) / n,
    };
  }
  return { x: cx / (3 * a), y: cy / (3 * a) };
}

export function boundsOf(poly: readonly Pt[]): {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
} {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of poly) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  return { minX, minY, maxX, maxY };
}

/** The whole ingredient's outline: an ellipse (tomato, onion, potato) of half-sizes `rx` x `ry`. */
export function ellipsePolygon(rx: number, ry: number, n = 32): Pt[] {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return { x: Math.cos(a) * rx, y: Math.sin(a) * ry };
  });
}

/** The outline of a long food (the carrot): a rectangle of half-sizes `hw` x `hh`. */
export function rectPolygon(hw: number, hh: number): Pt[] {
  return [
    { x: -hw, y: -hh },
    { x: hw, y: -hh },
    { x: hw, y: hh },
    { x: -hw, y: hh },
  ];
}

/** The side of the line through `at` with direction `dir` that `p` is on: positive, negative or on it. */
const sideOf = (p: Pt, at: Pt, dir: Pt): number => (p.x - at.x) * dir.y - (p.y - at.y) * dir.x;

/** Keeps the part of `poly` on one side of the line (Sutherland-Hodgman against a single half-plane). `sign` +1 or -1. */
function clipSide(poly: readonly Pt[], at: Pt, dir: Pt, sign: 1 | -1): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!;
    const q = poly[(i + 1) % poly.length]!;
    const dp = sideOf(p, at, dir) * sign;
    const dq = sideOf(q, at, dir) * sign;
    if (dp >= 0) out.push(p);
    if ((dp > 0 && dq < 0) || (dp < 0 && dq > 0)) {
      const t = dp / (dp - dq);
      out.push({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t });
    }
  }
  return out;
}

/**
 * Splits `poly` along the line through `at` with direction `dir` (a unit vector): the piece on the side of the vector (dir.y, -dir.x) first, the other second.
 * Returns null when either side would be smaller than MIN_PIECE_FRAC of `wholeArea` (a sliver is not a cut) or the line misses the piece.
 */
export function sliceOf(
  poly: readonly Pt[],
  at: Pt,
  dir: Pt,
  wholeArea: number,
): [Pt[], Pt[]] | null {
  const a = clipSide(poly, at, dir, 1);
  const b = clipSide(poly, at, dir, -1);
  if (a.length < 3 || b.length < 3) return null;
  const min = MIN_PIECE_FRAC * wholeArea;
  if (polygonArea(a) < min || polygonArea(b) < min) return null;
  return [a, b];
}
