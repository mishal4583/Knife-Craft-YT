/**
 * BOARD_TEXTURE — paints the cutting board face into a raw 2D canvas
 * (a Phaser CanvasTexture's context), ported near-verbatim from
 * knifecraft.html's `boardQuad()` / `boardFacePath()` / `drawBoard()`.
 *
 * This uses the real Canvas 2D API (arcTo, linear/radial gradients, clip)
 * instead of Phaser's Graphics primitives, which have none of those —
 * the earlier from-scratch Graphics board was where the "large upright
 * wall" drift crept in. Painting once into a texture (regenerated only on
 * resize, not per-frame) gets pixel-accurate fidelity to the reference at
 * negligible runtime cost.
 */
import { BOARD_GEOMETRY } from "../definitions";

export type BoardQuad = {
  xt0: number;
  xt1: number;
  yt: number;
  xb0: number;
  xb1: number;
  yb: number;
};

function boardQuad(w: number, h: number): BoardQuad {
  const cx = w / 2;
  const topW = BOARD_GEOMETRY.FACE_TOP_W_FRAC * w;
  const botW = BOARD_GEOMETRY.FACE_BOT_W_FRAC * w;
  return {
    xt0: cx - topW / 2,
    xt1: cx + topW / 2,
    yt: BOARD_GEOMETRY.FACE_TOP_Y_FRAC * h,
    xb0: cx - botW / 2,
    xb1: cx + botW / 2,
    yb: BOARD_GEOMETRY.FACE_BOT_Y_FRAC * h,
  };
}

function facePath(
  ctx: CanvasRenderingContext2D,
  q: BoardQuad,
  corner: number,
  dy: number,
  inflate: number,
): void {
  const p: [number, number][] = [
    [q.xt0 - inflate, q.yt + dy],
    [q.xt1 + inflate, q.yt + dy],
    [q.xb1 + inflate, q.yb + dy],
    [q.xb0 - inflate, q.yb + dy],
  ];
  ctx.beginPath();
  ctx.moveTo((p[0]![0] + p[1]![0]) / 2, p[0]![1]);
  for (let i = 0; i < 4; i++) {
    const a = p[(i + 1) % 4]!;
    const b = p[(i + 2) % 4]!;
    ctx.arcTo(a[0], a[1], b[0], b[1], corner);
  }
  ctx.closePath();
}

// ── The painted board sprites (developer 2026-12-18, "improve the visual looks of cutting boards and make it premium and realistic") ──────────────────────────────
// Each board has one painted picture, `public/boards/board-<id>.webp` (1024 x 1000, a transparent background): the playing face is a trapezoid 848 px wide at y=20 and
// 984 px wide at y=880, and below it come the slab (the board's thickness) and a soft shadow. It is drawn onto the SAME full-screen board texture, so the board's quad (gameplay
// math), its nudge tween and every other user of the board stay exactly as they were. Until the picture has arrived (or if it never does) the painted fallback below is used.
export const BOARD_ART = {
  W: 1024,
  H: 1000,
  FACE_TOP_Y: 20,
  FACE_TOP_W: 848,
  FACE_BOT_W: 984,
  FACE_H: 860,
} as const;

export const boardArtUrl = (id: string, small = false): string =>
  `${import.meta.env.BASE_URL}boards/board-${id}${small ? "-512" : ""}.webp`;

const artCache = new Map<string, HTMLImageElement | "failed">();

/** The board's picture once it has loaded, else null; the first call starts the fetch and `onReady` runs when it arrives (never if it fails: the painted board stays). */
export function boardArtFor(id: string, onReady?: () => void): HTMLImageElement | null {
  const hit = artCache.get(id);
  if (hit === "failed") return null;
  if (hit) return hit.complete && hit.naturalWidth > 0 ? hit : null;
  if (typeof Image === "undefined") return null;
  const img = new Image();
  artCache.set(id, img);
  img.onload = () => onReady?.();
  img.onerror = () => artCache.set(id, "failed");
  img.src = boardArtUrl(id);
  return null;
}

/**
 * Each painted board has its OWN outline (developer 2026-12-18, "the board shape have issues"): the edges curve, and the walnut and maple faces are wider at the far edge than marble, copper,
 * herb, slate, oak and butcher block (up to 60 px of 1024). One scale for every picture left the glow, the tint and the sparkles of the cutting stage (which follow the board's quad) hanging
 * off the wood. So the picture is drawn in thin horizontal strips, each stretched so the picture's own left and right edge land exactly on the quad's edges at that height. The edges are
 * measured once per picture from its transparency (the rounded corners stay rounded: rows above `EDGE_FROM` and below `EDGE_TO` reuse the nearest measured row).
 */
const EDGE_FROM = 48;
const EDGE_TO = 838;
const STRIP = 2;
type EdgeRow = { l: number; r: number };
const edgeCache = new WeakMap<object, EdgeRow[] | null>();

/**
 * The board's front slab (its thickness below the playing face), as the LAST painted picture drew it, in scene px relative to the quad's bottom edge: `dy` how far below `yb` the
 * wood ends, `dl` / `dr` how far the slab's bottom corners sit outside (negative: inside) the quad's bottom corners. The cutting stage's glow reads it so its edge runs round the
 * WHOLE board, slab included (developer 2026-12-19, "the cutting board bottom edge have some issues": the glow ran along the top of the slab and left a dull grey band under it).
 * All zeros until a picture has been painted (the painted fallback board has its own thin slab, which the old glow already covered well enough).
 */
export type BoardSlab = { dy: number; dl: number; dr: number };
let lastSlab: BoardSlab = { dy: 0, dl: 0, dr: 0 };
export const boardSlab = (): BoardSlab => lastSlab;
/** The lowest row of the picture that is solid wood, and its left / right (a thin shadow below it is not part of the board). */
const SLAB_ALPHA = 200;
const slabCache = new WeakMap<object, { row: number; l: number; r: number } | null>();
function measureSlab(img: CanvasImageSource): { row: number; l: number; r: number } | null {
  if (slabCache.has(img)) return slabCache.get(img) ?? null;
  let out: { row: number; l: number; r: number } | null = null;
  try {
    if (typeof document !== "undefined") {
      const c = document.createElement("canvas");
      c.width = BOARD_ART.W;
      c.height = BOARD_ART.H;
      const cx = c.getContext("2d", { willReadFrequently: true });
      if (cx) {
        cx.drawImage(img, 0, 0, BOARD_ART.W, BOARD_ART.H);
        const data = cx.getImageData(0, 0, BOARD_ART.W, BOARD_ART.H).data;
        const span = (y: number) => {
          let l = -1;
          let r = -1;
          for (let x = 0; x < BOARD_ART.W; x++) {
            if (data[(y * BOARD_ART.W + x) * 4 + 3]! > SLAB_ALPHA) {
              if (l < 0) l = x;
              r = x;
            }
          }
          return l < 0 ? null : { l, r: r + 1 };
        };
        // the slab's bottom row is the lowest one that is still nearly as wide as the face (the last rows narrow with the rounded corners, which the glow rounds itself: reading them
        // pulled the glow's bottom corners inwards, a long way on the marble board)
        const ref = span(EDGE_TO);
        if (ref) {
          for (let y = BOARD_ART.H - 1; y > EDGE_TO && !out; y--) {
            const e = span(y);
            if (e && e.r - e.l >= (ref.r - ref.l) * 0.93) out = { row: y + 1, l: e.l, r: e.r };
          }
        }
      }
    }
  } catch {
    out = null;
  }
  slabCache.set(img, out);
  return out;
}

/** The picture's left / right edge for every row from EDGE_FROM to EDGE_TO (index 0 = EDGE_FROM), or null where it cannot be read (the old straight scale is used then). */
function measureEdges(img: CanvasImageSource): EdgeRow[] | null {
  if (edgeCache.has(img)) return edgeCache.get(img) ?? null;
  let rows: EdgeRow[] | null = null;
  try {
    if (typeof document !== "undefined") {
      const c = document.createElement("canvas");
      c.width = BOARD_ART.W;
      c.height = BOARD_ART.H;
      const cx = c.getContext("2d", { willReadFrequently: true });
      if (cx) {
        cx.drawImage(img, 0, 0, BOARD_ART.W, BOARD_ART.H);
        const data = cx.getImageData(0, 0, BOARD_ART.W, BOARD_ART.H).data;
        const raw: EdgeRow[] = [];
        for (let y = EDGE_FROM; y <= EDGE_TO; y++) {
          let l = -1;
          let r = -1;
          for (let x = 0; x < BOARD_ART.W; x++) {
            if (data[(y * BOARD_ART.W + x) * 4 + 3]! > 128) {
              if (l < 0) l = x;
              r = x;
            }
          }
          raw.push(l < 0 ? { l: BOARD_ART.W * 0.1, r: BOARD_ART.W * 0.9 } : { l, r: r + 1 });
        }
        // a small moving average, so a ragged pixel never makes a wobble
        rows = raw.map((_, i) => {
          let l = 0;
          let r = 0;
          let n = 0;
          for (let k = Math.max(0, i - 4); k <= Math.min(raw.length - 1, i + 4); k++) {
            l += raw[k]!.l;
            r += raw[k]!.r;
            n++;
          }
          return { l: l / n, r: r / n };
        });
      }
    }
  } catch {
    rows = null; // a tainted or unreadable picture: the straight scale below
  }
  edgeCache.set(img, rows);
  return rows;
}

/** Draws the board's picture so its face lands exactly on the board's quad (`q`): down, face height / 860; across, strip by strip so the picture's own edges meet the quad's edges (see above). */
export function paintBoardArt(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  img: CanvasImageSource,
): void {
  const q = boardQuad(w, h);
  const ky = (q.yb - q.yt) / BOARD_ART.FACE_H;
  ctx.clearRect(0, 0, w, h);
  const edges = measureEdges(img);
  const yOf = (sy: number) => q.yt + (sy - BOARD_ART.FACE_TOP_Y) * ky;
  if (!edges) {
    lastSlab = { dy: 0, dl: 0, dr: 0 };
    // (the earlier straight scale: the picture's nominal face over the quad)
    const kx = (q.xb1 - q.xb0) / BOARD_ART.FACE_BOT_W;
    const cx = (q.xb0 + q.xb1) / 2;
    ctx.drawImage(img, cx - (BOARD_ART.W / 2) * kx, yOf(0), BOARD_ART.W * kx, BOARD_ART.H * ky);
    return;
  }
  // the quad's edges at the picture's row `sy` (a straight line from the far edge to the near edge, carried on past both ends)
  const t = (sy: number) => (sy - BOARD_ART.FACE_TOP_Y) / BOARD_ART.FACE_H;
  const qL = (sy: number) => q.xt0 + (q.xb0 - q.xt0) * t(sy);
  const qR = (sy: number) => q.xt1 + (q.xb1 - q.xt1) * t(sy);
  for (let sy = 0; sy < BOARD_ART.H; sy += STRIP) {
    const mid = Math.min(BOARD_ART.H - 1, sy + STRIP / 2);
    const e = edges[Math.min(edges.length - 1, Math.max(0, Math.round(mid) - EDGE_FROM))]!;
    const dl = qL(mid);
    const dr = qR(mid);
    const k = (dr - dl) / (e.r - e.l);
    const sh = Math.min(STRIP, BOARD_ART.H - sy);
    // a hair of overlap between strips, so no seam shows
    ctx.drawImage(
      img,
      0,
      sy,
      BOARD_ART.W,
      sh,
      dl - e.l * k,
      yOf(sy),
      BOARD_ART.W * k,
      sh * ky + 0.6,
    );
  }
  // where the slab ends, for the stage's glow (the last strips carry the edges of the last measured row, so the same scale reaches the bottom row)
  const end = measureSlab(img);
  if (end) {
    const last = edges[edges.length - 1]!;
    const mid = Math.min(BOARD_ART.H - 1, end.row);
    const dl = qL(mid);
    const dr = qR(mid);
    const k = (dr - dl) / (last.r - last.l);
    lastSlab = {
      dy: Math.max(0, yOf(end.row) - q.yb),
      dl: dl - last.l * k + end.l * k - qL(BOARD_ART.FACE_TOP_Y + BOARD_ART.FACE_H),
      dr: dl - last.l * k + end.r * k - qR(BOARD_ART.FACE_TOP_Y + BOARD_ART.FACE_H),
    };
  } else lastSlab = { dy: 0, dl: 0, dr: 0 };
}

/** Returns the board's logical quad in pixels — the SAME geometry the texture was painted from, so gameplay math (guides, cut clipping) lines up with what's drawn. */
export function computeBoardQuad(w: number, h: number): BoardQuad {
  return boardQuad(w, h);
}

/** Phase 9 — the face's material treatment. "grain" (default, vertical wood-grain stripes) or a per-board alternative; see paintBoardTexture's own dispatch. */
export type BoardTexturePattern = "grain" | "marble" | "copper" | "herb";

/** Paints the full board (contact shadow, edge slab, gradient face, material pattern, light pool) into `ctx`, sized `w`x`h`. `tone` is [light, mid, dark] hex strings — the player's board skin. `art` (the board's painted picture, when it has loaded) replaces all of it. `pattern`/`accent` (Phase 9) vary the face's material detail per board — everything else (geometry, shadow, light pool) stays identical across every board. */
export function paintBoardTexture(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  tone: readonly [string, string, string],
  pattern: BoardTexturePattern = "grain",
  accent?: string,
  art?: CanvasImageSource | null,
): void {
  if (art) {
    paintBoardArt(ctx, w, h, art);
    return;
  }
  lastSlab = { dy: 0, dl: 0, dr: 0 };
  const q = boardQuad(w, h);
  const corner = BOARD_GEOMETRY.CORNER_FRAC * w;
  const edge = BOARD_GEOMETRY.EDGE_FRAC * h;

  ctx.clearRect(0, 0, w, h);

  // The board sits ON the counter — a soft contact shadow under the front edge.
  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,0.26)";
  ctx.beginPath();
  ctx.ellipse(
    (q.xb0 + q.xb1) / 2,
    q.yb + edge + 6,
    (q.xb1 - q.xb0) * 0.52,
    Math.max(6, edge * 1.5),
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();
  ctx.restore();

  // The slab: the same face, dropped and darkened — gives the board visible thickness.
  ctx.save();
  facePath(ctx, q, corner, edge, 3.5);
  ctx.fillStyle = tone[2];
  ctx.fill();
  ctx.restore();

  // The top (playing) face — a subtly foreshortened trapezoid, not a flat rect.
  ctx.save();
  facePath(ctx, q, corner, 0, 0);
  const face = ctx.createLinearGradient(0, q.yt, 0, q.yb);
  face.addColorStop(0, tone[0]);
  face.addColorStop(0.46, tone[1]);
  face.addColorStop(1, tone[2]);
  ctx.fillStyle = face;
  ctx.fill();

  // Material pattern — Phase 9's per-board face detail. "grain" (the
  // original/default treatment) is vertical wood-grain stripes; the
  // marble/copper/herb boards swap in a different material read while
  // keeping the exact same face gradient/geometry underneath. Copper and
  // herb layer their own accent on TOP of the same grain base rather than
  // replacing it — still visibly wood, just trimmed/inset differently.
  ctx.save();
  facePath(ctx, q, corner, 0, 0);
  ctx.clip();

  if (pattern === "marble") {
    // Sparse, soft curved veins instead of uniform grain stripes.
    const veins = 6;
    for (let i = 0; i < veins; i++) {
      const t = boardJitter(i * 3.1) * 0.5 + 0.5;
      const x0 = q.xt0 + (q.xt1 - q.xt0) * t;
      const x1 = q.xb0 + (q.xb1 - q.xb0) * t + boardJitter(i * 5.7) * (q.xb1 - q.xb0) * 0.18;
      const midX = (x0 + x1) / 2 + boardJitter(i * 7.3) * (q.xb1 - q.xb0) * 0.12;
      const midY = (q.yt + q.yb) / 2;
      ctx.strokeStyle = `rgba(150,140,128,${0.16 + Math.abs(boardJitter(i * 9.1)) * 0.14})`;
      ctx.lineWidth = 1 + Math.abs(boardJitter(i * 4.4)) * 1.6;
      ctx.beginPath();
      ctx.moveTo(x0, q.yt);
      ctx.quadraticCurveTo(midX, midY, x1, q.yb);
      ctx.stroke();
    }
  } else {
    // Vertical wood grain, converging gently with the trapezoid's sides —
    // the default treatment, and the base every wood board (including
    // copper/herb's accented boards) still shows.
    const grain = BOARD_GEOMETRY.GRAIN_STRIPES;
    for (let i = 0; i < grain; i++) {
      const t0 = i / grain;
      const t1 = (i + 1) / grain;
      const a0 = q.xt0 + (q.xt1 - q.xt0) * t0;
      const a1 = q.xt0 + (q.xt1 - q.xt0) * t1;
      const b0 = q.xb0 + (q.xb1 - q.xb0) * t0;
      const b1 = q.xb0 + (q.xb1 - q.xb0) * t1;
      const strong = pattern === "copper" ? 1.4 : 1;
      ctx.fillStyle = i % 2 ? "rgba(255,235,215,0.05)" : `rgba(60,35,18,${0.07 * strong})`;
      ctx.beginPath();
      ctx.moveTo(a0, q.yt);
      ctx.lineTo(a1, q.yt);
      ctx.lineTo(b1, q.yb);
      ctx.lineTo(b0, q.yb);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = `rgba(60,35,18,${0.12 * strong})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(a0, q.yt);
      ctx.lineTo(b0, q.yb);
      ctx.stroke();
    }
  }

  if (pattern === "herb" && accent) {
    // A soft sage inset band along the board's NEAR (front/bottom) edge —
    // not the top edge, which sits almost exactly where the window-light
    // pool below is brightest and was washing the tint out entirely.
    const bandH = (q.yb - q.yt) * 0.16;
    const band = ctx.createLinearGradient(0, q.yb - bandH, 0, q.yb);
    band.addColorStop(0, `${accent}00`);
    band.addColorStop(1, `${accent}99`);
    ctx.fillStyle = band;
    ctx.fillRect(q.xb0 - 10, q.yb - bandH, q.xb1 - q.xb0 + 20, bandH);
  }

  if (pattern === "copper" && accent) {
    // A thin polished-metal trim tracing the face's own outline.
    ctx.strokeStyle = `${accent}bb`;
    ctx.lineWidth = Math.max(2, corner * 0.14);
    facePath(ctx, q, corner, 0, -ctx.lineWidth * 0.5);
    ctx.stroke();
  }

  // A soft warm pool of window light (knifecraft.html's POOL_ORIGIN/POOL_R) —
  // static warm-avg here since this is a one-shot paint, not the reference's
  // live Light.warmth() flicker.
  const px = 0.4037 * w;
  const py = 0.3125 * h;
  const pool = ctx.createRadialGradient(px, py, 60, px, py, 1.2 * w);
  // (lighter since 2026-12-07: the stronger pool turned every board a pale, greyed beige)
  pool.addColorStop(0, "rgba(255,241,213,0.22)");
  pool.addColorStop(0.42, "rgba(255,238,208,0.14)");
  pool.addColorStop(1, "rgba(255,232,200,0.05)");
  ctx.fillStyle = pool;
  ctx.fillRect(q.xb0 - 30, q.yt - 30, q.xb1 - q.xb0 + 60, q.yb - q.yt + 60);

  ctx.fillStyle = "rgba(255,242,216,0.24)"; // the far edge, catching the window
  ctx.fillRect(q.xt0 - 24, q.yt, q.xt1 - q.xt0 + 48, 3);
  ctx.restore(); // closes the grain-clip save
  ctx.restore(); // closes the outer face save
}

/** A tiny deterministic pseudo-random in [-1,1], seeded by index — same convention every ingredient texture file already uses (avoids Math.random() re-painting differently on every relayout for the same geometry). */
function boardJitter(i: number): number {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
}
