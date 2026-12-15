import { crateSkinOf, type CrateSkin } from "@/game/business/crateCargo";
import {
  doorColor,
  type Brick,
  type CrateBoard,
  foodOf,
  type Gate,
  type Side,
  type Wall,
} from "@/game/business/crateDispatch";
import { SKIN_SIZE, SKIN_SLICE, itemPicture, type KdArt } from "./kitchenDispatchArt";
import { hexToHsl, tintDoorPixel } from "./doorTint";

/** Kitchen Dispatch is drawn on a 540 x 960 stage, like every other screen. */
export const KD_STAGE = { w: 540, h: 960 } as const;
/**
 * Where the board is on a stage. The cells are `grid.w / cols` wide and `grid.h / rows` tall. `frame` is the VAN picture's box (the board lies on its dark floor).
 * Only the DRAWING depends on the layout: the rules count cells, never pixels, so no board changes.
 */
export type Box = { x: number; y: number; w: number; h: number };
export type KdLayout = {
  wide: boolean;
  stage: { readonly w: number; readonly h: number };
  frame: Box;
  grid: Box;
};
/**
 * THE NIGHT VAN (developer 2026-12-05, the mock-ups): the van seen from behind is a picture (`van.webp`, 810 x 870, widened to the mock-ups' proportions) and the board lies
 * on its dark floor. VAN_INTERIOR is that floor as fractions of the picture, measured by scripts/make-van-night-assets.py (crate-dispatch-qa checks that the two agree).
 * The doors are pills in the wood between the floor and the van's edge, so the board never grows past the picture.
 */
export const VAN_INTERIOR = { x0: 0.1881, y0: 0.1726, x1: 0.81, y1: 0.7193 } as const;
export const VAN_PICTURE = { w: 810, h: 870 } as const;
const onVan = (van: Box): Box => ({
  x: van.x + van.w * VAN_INTERIOR.x0,
  y: van.y + van.h * VAN_INTERIOR.y0,
  w: van.w * (VAN_INTERIOR.x1 - VAN_INTERIOR.x0),
  h: van.h * (VAN_INTERIOR.y1 - VAN_INTERIOR.y0),
});
/** The 9:16 stage's van: edge to edge under the clock row (the mock-up's phone), the boosters on their shelf below it. */
const PORTRAIT_VAN: Box = { x: 0, y: 270, w: 540, h: 580 };
export const KD_PORTRAIT: KdLayout = {
  wide: false,
  stage: KD_STAGE,
  frame: PORTRAIT_VAN,
  grid: onVan(PORTRAIT_VAN),
};
/** The landscape board, measured on the mock-up (1672 x 941, x 0.574): the van in the middle, a little right of centre, the HUD on the two walls (the screen's DOM). */
const WIDE_VAN: Box = { x: 288, y: 6, w: 480, h: 516 };
export const KD_WIDE: KdLayout = {
  wide: true,
  stage: { w: 960, h: 540 },
  frame: WIDE_VAN,
  grid: onVan(WIDE_VAN),
};
/** The plate the boosters stand on, under the van (9:16 stage only; the landscape board has its boosters on the wall beside the van). */
export const SHELF = { x: 30, y: 870, w: 480 } as const;
/** 1 on the 9:16 van: what the gate pills' size and distance are multiplied by on another layout. */
const gateScale = (L: KdLayout) => L.grid.w / onVan(PORTRAIT_VAN).w;
/** How thick a gate's pill is on the 9:16 van, in stage units (the mock-up pills are 51 to 56), and how far its middle sits outside the board's edge. */
const GATE_THICK = 56;
const GATE_OUT = 43;
export const LEAVE_MS = 480;

/** One cell's width and height on a layout. */
export const cellsOf = (board: Pick<CrateBoard, "cols" | "rows">, L: KdLayout) => ({
  cw: L.grid.w / board.cols,
  ch: L.grid.h / board.rows,
});

/** The grid cell under a stage point (it may be outside the board), as whole numbers and as a fraction. */
export function cellAt(
  board: Pick<CrateBoard, "cols" | "rows">,
  x: number,
  y: number,
  L: KdLayout = KD_PORTRAIT,
) {
  const { cw, ch } = cellsOf(board, L);
  const fx = (x - L.grid.x) / cw;
  const fy = (y - L.grid.y) / ch;
  return { cx: Math.floor(fx), cy: Math.floor(fy), fx, fy };
}

export type Leaving = { brick: Brick; gate: Gate; start: number };
export type KdView = {
  now: number;
  art: KdArt | null;
  leaving: Leaving[];
  /** Where each crate is drawn (in cells, easing toward its cell), so a crate glides instead of jumping. */
  vis: Map<string, { x: number; y: number }>;
  /** The crate under the finger. */
  dragId: string | null;
  /** A booster waiting for a tap: the crates (Rocket) or the dark blocks (Hammer) pulse. */
  armed: "rocket" | "hammer" | null;
  /** The idle hint (developer 2026-12-03): a crate that can leave right now pulses, and so does its door. */
  hintId?: string | null;
  /** Where the board is (default: the 9:16 stage). The landscape board paints no room and no counter: the screen puts the room picture behind the canvas. */
  layout?: KdLayout;
};

const ANGLE: Record<Side, number> = {
  right: 0,
  bottom: Math.PI / 2,
  left: Math.PI,
  top: -Math.PI / 2,
};

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}

/** `hex` mixed toward `to` by `t` (0 to 1). */
function mix(hex: string, to: string, t: number): string {
  const a = parseInt(hex.slice(1), 16);
  const b = parseInt(to.slice(1), 16);
  const ch = (s: number) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}

/** The glow round a crate or a dark block that a booster is waiting to be tapped on. */
function glow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  pulse: number,
) {
  if (pulse <= 0) return;
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.strokeStyle = "#fff1a8";
  ctx.shadowColor = "#ffd24a";
  ctx.shadowBlur = 14;
  ctx.lineWidth = 4;
  rr(ctx, x, y, w, h, r);
  ctx.stroke();
  ctx.restore();
}

/** An empty cell of the counter: warm dark wood with a faint chef's hat pressed into it (a faint star on the landscape board, as in the mock-up). */
function drawFloorCell(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  cw: number,
  ch: number,
  star: boolean,
  picture: CanvasImageSource | null,
) {
  const cell = Math.min(cw, ch);
  const inset = cell * 0.035;
  if (picture) {
    // the painted floor cell (a faint crate emblem on dark chocolate wood), a hair smaller than its cell so the van's own floor shows in the seams
    ctx.drawImage(picture, px + inset, py + inset, cw - inset * 2, ch - inset * 2);
    return;
  }
  const x = px + inset;
  const y = py + inset;
  const w = cw - inset * 2;
  const h = ch - inset * 2;
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, "#47332d");
  g.addColorStop(1, "#32231f");
  ctx.fillStyle = g;
  rr(ctx, x, y, w, h, cell * 0.12);
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,.35)";
  ctx.lineWidth = 1.6;
  ctx.stroke();
  const cx = px + cw / 2;
  const cy = py + ch / 2 + cell * 0.02;
  ctx.fillStyle = "rgba(255,225,190,.075)";
  if (star) {
    // a five-point star
    const R = cell * 0.27;
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + (k * Math.PI) / 5;
      const r = k % 2 === 0 ? R : R * 0.45;
      ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    return;
  }
  // the hat: three puffs over a band
  const u = cell * 0.5;
  ctx.beginPath();
  ctx.arc(cx - u * 0.24, cy - u * 0.1, u * 0.21, 0, 7);
  ctx.arc(cx + u * 0.24, cy - u * 0.1, u * 0.21, 0, 7);
  ctx.arc(cx, cy - u * 0.24, u * 0.25, 0, 7);
  ctx.fill();
  rr(ctx, cx - u * 0.32, cy - u * 0.02, u * 0.64, u * 0.3, u * 0.07);
  ctx.fill();
}

/** Until the van picture has loaded: a thick dark-wood frame with a copper rim round a dark panel that holds the cells, painted in code. */
function paintPlainFrame(ctx: CanvasRenderingContext2D, L: KdLayout) {
  const f = L.frame;
  ctx.save();
  ctx.shadowColor = "rgba(20,8,2,.55)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  const wood = ctx.createLinearGradient(0, f.y, 0, f.y + f.h);
  wood.addColorStop(0, "#9a5a26");
  wood.addColorStop(0.5, "#7a4318");
  wood.addColorStop(1, "#5b3012");
  ctx.fillStyle = wood;
  rr(ctx, f.x, f.y, f.w, f.h, 34);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = "#e0924a";
  ctx.lineWidth = 4;
  rr(ctx, f.x, f.y, f.w, f.h, 34);
  ctx.stroke();
  const pad = 15;
  ctx.fillStyle = "#2a1c18";
  rr(ctx, L.grid.x - pad, L.grid.y - pad + 2, L.grid.w + pad * 2, L.grid.h + pad * 2 - 4, 20);
  ctx.fill();
}

/** The room, the van and the floor of the board: the night courtyard (9:16 stage only), the van, then a dark cell with a faint crate on it for every place on the board. */
function paintBack(ctx: CanvasRenderingContext2D, board: CrateBoard, pics: BackPics, L: KdLayout) {
  const { cw, ch } = cellsOf(board, L);
  if (!L.wide) {
    if (pics.backdrop) ctx.drawImage(pics.backdrop, 0, 0, KD_STAGE.w, KD_STAGE.h);
    else {
      const g = ctx.createLinearGradient(0, 0, 0, KD_STAGE.h);
      g.addColorStop(0, "#14224a");
      g.addColorStop(1, "#4b3a52");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, KD_STAGE.w, KD_STAGE.h);
    }
  }
  if (pics.van) ctx.drawImage(pics.van, L.frame.x, L.frame.y, L.frame.w, L.frame.h);
  else paintPlainFrame(ctx, L);
  for (let y = 0; y < board.rows; y++)
    for (let x = 0; x < board.cols; x++)
      drawFloorCell(ctx, L.grid.x + x * cw, L.grid.y + y * ch, cw, ch, L.wide, pics.cell);
}

type BackPics = {
  backdrop: CanvasImageSource | null;
  van: CanvasImageSource | null;
  cell: CanvasImageSource | null;
};

let back: {
  key: string;
  pics: BackPics;
  canvas: HTMLCanvasElement;
} | null = null;
/** The cached room + van + floor layer (null where no canvas can be made, e.g. a test without a DOM: the caller paints it directly). */
function backLayer(
  ctx: CanvasRenderingContext2D,
  board: CrateBoard,
  pics: BackPics,
  L: KdLayout,
): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  const scale = ctx.getTransform().a || 1;
  const key = `${board.cols}x${board.rows}@${scale}${L.wide ? "w" : ""}`;
  if (
    back &&
    back.key === key &&
    back.pics.backdrop === pics.backdrop &&
    back.pics.van === pics.van &&
    back.pics.cell === pics.cell
  )
    return back.canvas;
  const canvas = back?.canvas ?? document.createElement("canvas");
  canvas.width = Math.round(L.stage.w * scale);
  canvas.height = Math.round(L.stage.h * scale);
  const c = canvas.getContext("2d");
  if (!c) return null;
  c.setTransform(scale, 0, 0, scale, 0, 0);
  paintBack(c, board, pics, L);
  back = { key, pics, canvas };
  return canvas;
}

/** A fixed dark block: a riveted metal plate. */
function drawWall(
  ctx: CanvasRenderingContext2D,
  art: KdArt | null,
  board: CrateBoard,
  L: KdLayout,
  w: Wall,
  pulse: number,
) {
  const { cw, ch } = cellsOf(board, L);
  const cell = Math.min(cw, ch);
  const pad = cell * 0.04;
  const x = L.grid.x + w.x * cw + pad;
  const y = L.grid.y + w.y * ch + pad;
  const wd = w.w * cw - pad * 2;
  const ht = w.h * ch - pad * 2;
  const rad = cell * 0.14;
  ctx.fillStyle = "rgba(0,0,0,.4)";
  rr(ctx, x, y + cell * 0.06, wd, ht, rad);
  ctx.fill();
  const steel = art?.images.steel ?? null;
  if (steel) {
    // the painted riveted steel plate (9-sliced like a crate skin: the corners keep their rivets, the middle stretches)
    nineSlice(ctx, steel, x, y, wd, ht, cell * SKIN_CORNER, true);
    glow(ctx, x, y, wd, ht, rad, pulse);
    return;
  }
  const g = ctx.createLinearGradient(0, y, 0, y + ht);
  g.addColorStop(0, "#9b9da6");
  g.addColorStop(0.5, "#6f717b");
  g.addColorStop(1, "#52545d");
  ctx.fillStyle = g;
  rr(ctx, x, y, wd, ht, rad);
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = "#2c2e35";
  ctx.stroke();
  // a lighter inner edge, so the plate looks thick
  ctx.strokeStyle = "rgba(255,255,255,.38)";
  ctx.lineWidth = 2;
  rr(ctx, x + 3, y + 3, wd - 6, ht - 6, rad * 0.8);
  ctx.stroke();
  // a rivet in every corner
  const o = cell * 0.17;
  for (const [rx, ry] of [
    [x + o, y + o],
    [x + wd - o, y + o],
    [x + o, y + ht - o],
    [x + wd - o, y + ht - o],
  ] as const) {
    ctx.fillStyle = "rgba(0,0,0,.35)";
    ctx.beginPath();
    ctx.arc(rx, ry + 1, cell * 0.055, 0, 7);
    ctx.fill();
    ctx.fillStyle = "#c9ccd4";
    ctx.beginPath();
    ctx.arc(rx, ry, cell * 0.05, 0, 7);
    ctx.fill();
  }
  glow(ctx, x, y, wd, ht, rad, pulse);
}

/** A skin's corner square on the board, as a part of one cell: two of them fit across the narrowest crate. */
const SKIN_CORNER = 0.44;

/** The skin cut in nine and put together for a box of `w` x `h`: the corners keep their shape, the edges stretch, the middle stays empty. */
function nineSlice(
  ctx: CanvasRenderingContext2D,
  skin: CanvasImageSource,
  x: number,
  y: number,
  w: number,
  h: number,
  corner: number,
  middle = false,
) {
  const from = [0, SKIN_SLICE, SKIN_SIZE - SKIN_SLICE, SKIN_SIZE];
  const cx = Math.min(corner, Math.floor(w / 2));
  const cy = Math.min(corner, Math.floor(h / 2));
  const toX = [x, x + cx, x + w - cx, x + w];
  const toY = [y, y + cy, y + h - cy, y + h];
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 3; i++) {
      const dw = toX[i + 1]! - toX[i]!;
      const dh = toY[j + 1]! - toY[j]!;
      if ((i === 1 && j === 1 && !middle) || dw <= 0 || dh <= 0) continue;
      ctx.drawImage(
        skin,
        from[i]!,
        from[j]!,
        from[i + 1]! - from[i]!,
        from[j + 1]! - from[j]!,
        toX[i]!,
        toY[j]!,
        dw,
        dh,
      );
    }
}

/** Skins already put together, by kind and size in device pixels (a board has a handful of crate shapes). */
const skinned = new Map<string, HTMLCanvasElement>();
const SKINNED_LIMIT = 48;

/**
 * Lays a crate's painted wood over its colour with "multiply" (developer 2026-12-05, the night van: the skins are painted pale wood, rivets and straps, not grey shading): the
 * colour shows through the planks, the dark parts stay dark, and the colour the player matches to a door stays that colour. It is put together first, in whole device pixels,
 * so no seam shows between its nine pieces.
 */
function drawSkin(
  ctx: CanvasRenderingContext2D,
  kind: CrateSkin,
  skin: CanvasImageSource,
  x: number,
  y: number,
  w: number,
  h: number,
  corner: number,
) {
  ctx.save();
  ctx.globalCompositeOperation = "multiply";
  if (typeof document === "undefined") {
    nineSlice(ctx, skin, x, y, w, h, corner);
    ctx.restore();
    return;
  }
  const scale = ctx.getTransform().a || 1;
  const pw = Math.max(1, Math.round(w * scale));
  const ph = Math.max(1, Math.round(h * scale));
  const pc = Math.max(1, Math.round(corner * scale));
  const key = `${kind}|${pw}x${ph}|${pc}`;
  let made = skinned.get(key);
  if (!made) {
    made = document.createElement("canvas");
    made.width = pw;
    made.height = ph;
    const c = made.getContext("2d");
    if (c) {
      c.imageSmoothingQuality = "high";
      nineSlice(c, skin, 0, 0, pw, ph, pc);
      // a full shelf is emptied: another screen size makes new ones
      if (skinned.size >= SKINNED_LIMIT) skinned.clear();
      skinned.set(key, made);
    }
  }
  ctx.drawImage(made, x, y, w, h);
  ctx.restore();
}

/** A crate: a painted box in its cargo's colour, in the kind of crate the cargo travels in, with the cargo shown on every cell. */
function drawBrick(
  ctx: CanvasRenderingContext2D,
  art: KdArt | null,
  board: CrateBoard,
  L: KdLayout,
  b: Brick,
  gx: number,
  gy: number,
  lifted: boolean,
  pulse: number,
) {
  const { cw, ch } = cellsOf(board, L);
  const cell = Math.min(cw, ch);
  const base = doorColor(board, b.color);
  const pad = cell * 0.04;
  const lift = lifted ? cell * 0.05 : 0;
  const x = L.grid.x + gx * cw + pad;
  const y = L.grid.y + gy * ch + pad - lift;
  const wd = b.w * cw - pad * 2;
  const ht = b.h * ch - pad * 2;
  const rad = cell * 0.17;
  ctx.fillStyle = `rgba(0,0,0,${lifted ? 0.42 : 0.32})`;
  rr(ctx, x, y + cell * (lifted ? 0.13 : 0.07) + lift, wd, ht, rad);
  ctx.fill();
  const item = foodOf(board, b.color);
  const kind = crateSkinOf(item);
  const skin = art?.images[`skin-${kind}`] ?? null;
  // under the painted wood (multiplied over it) the colour is lifted, so the crate keeps its cargo's colour and is not darkened by the wood
  const lightUp = skin ? 0.2 : 0;
  const g = ctx.createLinearGradient(0, y, 0, y + ht);
  g.addColorStop(0, mix(base, "#ffffff", 0.3 + lightUp));
  g.addColorStop(0.45, mix(base, "#ffffff", 0.05 + lightUp));
  g.addColorStop(1, mix(base, "#000000", 0.2 - lightUp * 0.5));
  ctx.fillStyle = g;
  rr(ctx, x, y, wd, ht, rad);
  ctx.fill();
  ctx.save();
  rr(ctx, x, y, wd, ht, rad);
  ctx.clip();
  if (skin) drawSkin(ctx, kind, skin, x, y, wd, ht, cell * SKIN_CORNER);
  else {
    // (until the skin has loaded) the plank edge: a light rim inside the outline and a darker line under it
    const inset = cell * 0.075;
    ctx.strokeStyle = "rgba(255,255,255,.42)";
    ctx.lineWidth = 2.6;
    rr(ctx, x + inset, y + inset, wd - inset * 2, ht - inset * 2, rad * 0.7);
    ctx.stroke();
    ctx.strokeStyle = mix(base, "#000000", 0.28);
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.6;
    rr(
      ctx,
      x + inset + 2.6,
      y + inset + 2.6,
      wd - inset * 2 - 5.2,
      ht - inset * 2 - 5.2,
      rad * 0.55,
    );
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // a soft sheen across the top
  const sheen = ctx.createLinearGradient(0, y, 0, y + ht * 0.5);
  sheen.addColorStop(0, "rgba(255,255,255,.22)");
  sheen.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(x, y, wd, ht * 0.5);
  ctx.restore();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = mix(base, "#000000", 0.52);
  rr(ctx, x, y, wd, ht, rad);
  ctx.stroke();
  // a parcel's tape, across the middle of the crate (its painted skin has its own)
  if (!skin && kind === "parcel") {
    const band = cell * 0.2;
    ctx.fillStyle = "rgba(150,98,45,.62)";
    if (wd >= ht) ctx.fillRect(x + 2, y + ht / 2 - band / 2, wd - 4, band);
    else ctx.fillRect(x + wd / 2 - band / 2, y + 2, band, ht - 4);
  }
  // the cargo on every cell (a little smaller inside a painted rim)
  const pic = itemPicture(art, item);
  if (pic) {
    const s = cell * (skin ? 0.76 : 0.8);
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,.38)";
    ctx.shadowBlur = 5;
    ctx.shadowOffsetY = 2;
    for (let j = 0; j < b.h; j++)
      for (let i = 0; i < b.w; i++) {
        const cx = L.grid.x + (gx + i + 0.5) * cw;
        const cy = L.grid.y + (gy + j + 0.5) * ch - lift;
        ctx.drawImage(pic, cx - s / 2, cy - s / 2, s, s);
      }
    ctx.restore();
  }
  glow(ctx, x, y, wd, ht, rad, pulse);
}

/** The door pill's picture is 720 x 180: two round ends of 90 px and a middle that stretches. */
const PILL = { w: 720, h: 180, cap: 90 } as const;

/** The door pill recoloured to each crate colour, drawn once and kept (a board has at most eight colours). */
const pillTints = new Map<string, HTMLCanvasElement>();
/**
 * The painted violet pill recoloured to the colour of the crates that fit the door (developer 2026-12-15: a green crate beside a violet way-out confused players).
 * Only the violet body changes (doorTint.ts); the gold rim, the gloss and the chevrons are the painted ones. Falls back to the plain picture if a canvas cannot be made.
 */
function tintedPill(img: HTMLImageElement, color: string): CanvasImageSource {
  const key = `${img.src}|${color}`;
  const hit = pillTints.get(key);
  if (hit) return hit;
  const canvas = document.createElement("canvas");
  canvas.width = PILL.w;
  canvas.height = PILL.h;
  const c = canvas.getContext("2d", { willReadFrequently: true });
  if (!c) return img;
  c.drawImage(img, 0, 0, PILL.w, PILL.h);
  try {
    const data = c.getImageData(0, 0, PILL.w, PILL.h);
    const px = data.data;
    const target = hexToHsl(color);
    for (let i = 0; i < px.length; i += 4) {
      if (px[i + 3]! === 0) continue;
      const [r, g, b] = tintDoorPixel(px[i]!, px[i + 1]!, px[i + 2]!, target);
      px[i] = r;
      px[i + 1] = g;
      px[i + 2] = b;
    }
    c.putImageData(data, 0, 0);
  } catch {
    return img; // a blocked pixel read: the plain pill
  }
  pillTints.set(key, canvas);
  return canvas;
}

/** One door pill laid along x, `len` long and `thick` tall, centred on the origin (ends keep their shape, the middle stretches). */
function drawPill(
  ctx: CanvasRenderingContext2D,
  pill: CanvasImageSource,
  len: number,
  thick: number,
) {
  const dc = thick / 2;
  ctx.drawImage(pill, 0, 0, PILL.cap, PILL.h, -len / 2, -thick / 2, dc, thick);
  ctx.drawImage(
    pill,
    PILL.cap,
    0,
    PILL.w - PILL.cap * 2,
    PILL.h,
    -len / 2 + dc,
    -thick / 2,
    len - dc * 2,
    thick,
  );
  ctx.drawImage(pill, PILL.w - PILL.cap, 0, PILL.cap, PILL.h, len / 2 - dc, -thick / 2, dc, thick);
}

/**
 * A door in the van (developer 2026-12-05, the mock-ups): a gold-rimmed PILL in the wood beside the board, a round medallion with the cargo in the middle and double chevrons
 * pointing out of the board either side of it. RULE CHANGE (developer 2026-12-15): the pill is in the COLOUR OF THE CRATES that fit it (it was violet on the left and right and
 * brown on the top and bottom whatever the crates were, and a green crate beside a violet door confused players); the thin ring inside the medallion keeps that colour too.
 */
function drawGate(
  ctx: CanvasRenderingContext2D,
  art: KdArt | null,
  board: CrateBoard,
  L: KdLayout,
  g: Gate,
  glow = 0,
) {
  const { cw, ch } = cellsOf(board, L);
  const k = gateScale(L);
  const horizontalSide = g.side === "left" || g.side === "right";
  // a door on a side runs along the cells of THAT side: tall cells on the left and right, wide ones on the top and bottom
  const run = horizontalSide ? ch : cw;
  const thick = GATE_THICK * k;
  const len = Math.max(thick, g.span * run - run * 0.1);
  const along = (g.at + g.span / 2) * run;
  const out = GATE_OUT * k; // the pill's middle sits this far outside the board's edge
  const pos =
    g.side === "top"
      ? { x: L.grid.x + along, y: L.grid.y - out }
      : g.side === "bottom"
        ? { x: L.grid.x + along, y: L.grid.y + L.grid.h + out }
        : g.side === "left"
          ? { x: L.grid.x - out, y: L.grid.y + along }
          : { x: L.grid.x + L.grid.w + out, y: L.grid.y + along };
  const base = doorColor(board, g.color);
  // every side takes the same violet pill, recoloured to its crates' colour (the wood pill is no longer drawn)
  const pillImg = art?.images["gate-capsule-purple"] ?? null;
  const pill = pillImg ? tintedPill(pillImg, base) : null;
  ctx.save();
  ctx.translate(pos.x, pos.y);
  // the hint: a pulsing white ring round the door the glowing crate goes to
  if (glow > 0) {
    ctx.save();
    ctx.rotate(horizontalSide ? Math.PI / 2 : 0);
    ctx.strokeStyle = `rgba(255,255,255,${0.45 + 0.5 * glow})`;
    ctx.shadowColor = "#fff1a8";
    ctx.shadowBlur = 12;
    ctx.lineWidth = 6;
    rr(ctx, -len / 2 - 8, -thick / 2 - 8, len + 16, thick + 16, thick * 0.7);
    ctx.stroke();
    ctx.restore();
  }
  // the pill, laid along the gate (a left or right door stands upright, its shine facing the board's outside)
  ctx.save();
  ctx.rotate(g.side === "right" ? Math.PI / 2 : g.side === "left" ? -Math.PI / 2 : 0);
  if (pill) drawPill(ctx, pill, len, thick);
  else {
    // (until the picture has loaded) a plain plate in its food's colour
    const pg = ctx.createLinearGradient(0, -thick / 2, 0, thick / 2);
    pg.addColorStop(0, mix(base, "#000000", 0.18));
    pg.addColorStop(0.45, mix(base, "#ffffff", 0.18));
    pg.addColorStop(1, mix(base, "#000000", 0.25));
    ctx.fillStyle = pg;
    rr(ctx, -len / 2, -thick / 2, len, thick, thick / 2);
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = "#e6b34a";
    ctx.stroke();
  }
  ctx.restore();
  // chevrons pointing out of the board (local +x is out), two on each side of the medallion; a one-cell door has no room for them
  ctx.save();
  ctx.rotate(ANGLE[g.side]);
  // the free run of the pill between the medallion and its round end: one double chevron there, two when it is long
  const zone = len / 2 - thick * 0.5 - thick * 0.1;
  if (zone >= thick * 0.42) {
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const n = zone >= thick * 1.2 ? 2 : 1;
    const fit = Math.min(1, zone / n / (thick * 0.62));
    const a = thick * 0.13 * fit;
    const b = thick * 0.2 * fit;
    for (const side of [-1, 1])
      for (let step = 0; step < n; step++) {
        const o = side * (thick * 0.5 + (zone * (step + 0.5)) / n);
        for (const [pass, colour, width] of [
          [0, "#4a2a10", thick * 0.16 * fit],
          [1, "#fff3d0", thick * 0.085 * fit],
        ] as const) {
          void pass;
          ctx.strokeStyle = colour;
          ctx.lineWidth = width;
          for (const dx of [-a, a * 0.9]) {
            ctx.beginPath();
            ctx.moveTo(dx - a, o - b);
            ctx.lineTo(dx + a, o);
            ctx.lineTo(dx - a, o + b);
            ctx.stroke();
          }
        }
      }
  }
  ctx.restore();
  ctx.restore();
  // the cargo in the middle, upright, on its medallion
  const pic = itemPicture(art, foodOf(board, g.color));
  const medal = art?.images["gate-medallion"] ?? null;
  const d = thick * 1.0;
  const r = d / 2;
  if (medal) ctx.drawImage(medal, pos.x - r, pos.y - r, d, d);
  else {
    ctx.fillStyle = "#fffaf0";
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, r * 0.9, 0, 7);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#e6b34a";
    ctx.stroke();
  }
  // the colour of the crate that fits this door: a thin ring just inside the medallion's gold
  ctx.lineWidth = Math.max(2, thick * 0.05);
  ctx.strokeStyle = base;
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, r * 0.74, 0, 7);
  ctx.stroke();
  if (pic) ctx.drawImage(pic, pos.x - r * 0.66, pos.y - r * 0.66, r * 1.32, r * 1.32);
  // a door whose cargo the restaurant is waiting for: a small badge on its ring (a green tick: delivered today; a gold star: needed next)
  const tag = board.cargo?.[g.color]?.tag;
  const badge = tag
    ? (art?.images[tag === "delivered" ? "gate-check" : "tag-needed"] ?? null)
    : null;
  if (tag && badge) {
    const side = r * 0.9;
    ctx.drawImage(badge, pos.x + r * 0.62 - side / 2, pos.y - r * 0.62 - side / 2, side, side);
  } else if (tag) {
    // (until the badge has loaded) the same mark, drawn
    const bx = pos.x + r * 0.62;
    const by = pos.y - r * 0.62;
    const br = r * 0.42;
    ctx.fillStyle = tag === "delivered" ? "#3f9a3a" : "#e9a517";
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, 7);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#fffaf0";
    ctx.stroke();
    ctx.fillStyle = "#fffaf0";
    ctx.font = `900 ${br * 1.35}px Nunito, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(tag === "delivered" ? "✓" : "★", bx, by + br * 0.06);
    ctx.textBaseline = "alphabetic";
  }
}

export function drawKitchenDispatch(
  ctx: CanvasRenderingContext2D,
  board: CrateBoard,
  view: KdView,
) {
  const { art, now } = view;
  const img = art?.images;
  const L = view.layout ?? KD_PORTRAIT;
  const wide = L.wide;
  ctx.clearRect(0, 0, L.stage.w, L.stage.h);
  // the room and the floor of the board never change during a round: painted once into a layer, then copied
  const { cw, ch } = cellsOf(board, L);
  const pics: BackPics = {
    backdrop: wide ? null : (img?.backdrop ?? null),
    van: img?.van ?? null,
    cell: img?.["cell-empty"] ?? null,
  };
  const layer = backLayer(ctx, board, pics, L);
  if (layer) ctx.drawImage(layer, 0, 0, L.stage.w, L.stage.h);
  else {
    ctx.save();
    paintBack(ctx, board, pics, L);
    ctx.restore();
  }
  const pulse = 0.55 + 0.45 * Math.sin(now / 140);
  // the dark blocks
  for (const w of board.walls) drawWall(ctx, art, board, L, w, view.armed === "hammer" ? pulse : 0);
  // the crates; the one under the finger last, so it rides over the others
  const ordered = [...board.bricks].sort(
    (a, b) => Number(a.id === view.dragId) - Number(b.id === view.dragId),
  );
  for (const b of ordered) {
    const v = view.vis.get(b.id) ?? { x: b.x, y: b.y };
    drawBrick(
      ctx,
      art,
      board,
      L,
      b,
      v.x,
      v.y,
      b.id === view.dragId,
      view.armed === "rocket" || b.id === view.hintId ? pulse : 0,
    );
  }
  // crates sliding out of their doors, cut off at the middle of the door pill (the pills are drawn over them, so a crate goes INTO its door)
  const reach = GATE_OUT * gateScale(L);
  ctx.save();
  ctx.beginPath();
  ctx.rect(L.grid.x - reach, L.grid.y - reach, L.grid.w + reach * 2, L.grid.h + reach * 2);
  ctx.clip();
  for (const l of view.leaving) {
    const p = Math.min(1, (now - l.start) / LEAVE_MS);
    const side = l.gate.side;
    const dir = ANGLE[side];
    const alongX = side === "left" || side === "right";
    // how far it travels: its own length along the way out, plus a little
    const dist = ((alongX ? cw * l.brick.w : ch * l.brick.h) + 70) * p * p;
    drawBrick(
      ctx,
      art,
      board,
      L,
      l.brick,
      l.brick.x + (Math.cos(dir) * dist) / cw,
      l.brick.y + (Math.sin(dir) * dist) / ch,
      false,
      0,
    );
  }
  ctx.restore();
  const hinted = view.hintId ? board.bricks.find((b) => b.id === view.hintId) : undefined;
  for (const g of board.gates)
    drawGate(ctx, art, board, L, g, hinted && g.color === hinted.color ? pulse : 0);
  // the dust where a crate left
  if (img?.puff)
    for (const l of view.leaving) {
      const p = (now - l.start) / LEAVE_MS;
      if (p < 0.5 || p > 1.5) continue;
      const q = (p - 0.5) / 1;
      const dir = ANGLE[l.gate.side];
      const horizontal = l.gate.side === "left" || l.gate.side === "right";
      const mid = l.gate.at + l.gate.span / 2;
      const ex = horizontal
        ? L.grid.x + (l.gate.side === "right" ? L.grid.w : 0)
        : L.grid.x + mid * cw;
      const ey = horizontal
        ? L.grid.y + mid * ch
        : L.grid.y + (l.gate.side === "bottom" ? L.grid.h : 0);
      ctx.globalAlpha = Math.max(0, 1 - q);
      const s = 38 + q * 34;
      ctx.drawImage(
        img.puff,
        ex + Math.cos(dir) * 14 - s / 2,
        ey + Math.sin(dir) * 14 - s / 2 - q * 10,
        s,
        s,
      );
      ctx.globalAlpha = 1;
    }
  // the shelf under the boosters (the landscape board has its boosters on the wall beside the van)
  if (!wide && img?.["booster-shelf"])
    ctx.drawImage(img["booster-shelf"], SHELF.x, SHELF.y, SHELF.w, (SHELF.w * 170) / 1058);
}
