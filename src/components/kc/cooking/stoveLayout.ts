import { GRILL_SPOTS, type CookRecipe, type WareId } from "@/game/cooking/cookLine";

export type Box = { x: number; y: number; w: number; h: number };
type Oval = { cx: number; cy: number; rx: number; ry: number };
export type WareBox = {
  /** The grill, pan or wok picture. */
  art: Box;
  /** The gas ring it stands on (the grill is built into the range and has its own fire). */
  ring: Box | null;
  /** Where a heap of food lies. */
  bed: Oval;
  /** The inside of the pan: food is clipped to it. */
  mouth: Oval;
  /** The grill's deeper picture, for a narrow place. */
  deep: boolean;
};
/** The cooking line, back to front: the wall, the range's worktop, its front with the knobs, the counter. */
export type Line = {
  /** The worktop's far edge and near edge; then the range's front down to the counter. */
  back: number;
  edge: number;
  counter: number;
  /** The unlit rings beside the one in use: one or two a side, never a row of them (developer 2026-12-24, "reduce the count of stoves"). */
  spare: Box[];
  knobs: Box[];
};
export type StoveLayout = {
  guide: Box;
  wares: Partial<Record<WareId, WareBox>>;
  plate: Box;
  bell: Box;
  trays: Box[];
  /** The cloth under the plate. */
  mat: Box;
  line: Line;
};

/** Each picture's shape and where its inside is (parts of the picture, measured on public/cook). */
const ART: Record<WareId, { ratio: number; bed: number[]; mouth: number[] }> = {
  grill: { ratio: 434 / 760, bed: [0.5, 0.5, 0.32, 0.3], mouth: [0.5, 0.5, 0.5, 0.5] },
  pan: { ratio: 385 / 640, bed: [0.405, 0.565, 0.25, 0.2], mouth: [0.403, 0.475, 0.375, 0.39] },
  wok: { ratio: 358 / 620, bed: [0.5, 0.63, 0.225, 0.17], mouth: [0.497, 0.44, 0.375, 0.42] },
  pot: { ratio: 472 / 620, bed: [0.5, 0.53, 0.24, 0.1], mouth: [0.5, 0.34, 0.375, 0.325] },
  oven: { ratio: 452 / 640, bed: [0.5, 0.6, 0.28, 0.19], mouth: [0.5, 0.59, 0.5, 0.4] },
};
const DEEP_RATIO = 631 / 760;
const RING_RATIO = 334 / 578;
/** Room over a pan for its dials: part of the pan's width, and never less than the smallest dial is high. */
const DIALS = 0.13;
const DIALS_MIN = 34;
/** A dial's radius over a pan `w` wide; its pill reaches 2.27 of them over the pan (stoveDraw). */
export const dialSize = (w: number) => Math.max(14, w * 0.036);

const inside = (art: Box, p: number[]): Oval => ({
  cx: art.x + art.w * p[0]!,
  cy: art.y + art.h * p[1]!,
  rx: art.w * p[2]!,
  ry: art.h * p[3]!,
});
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** One station, `x` to `x + w` on the worktop between `back` and `edge`; a pan may stand up over the back, as far as `top`. */
function station(
  ware: WareId,
  x: number,
  w: number,
  top: number,
  back: number,
  edge: number,
): WareBox {
  const { ratio, bed, mouth } = ART[ware];
  const depth = edge - back;
  if (ware === "grill") {
    const deep = depth / w > 0.68;
    const r = deep ? DEEP_RATIO : ratio;
    const gw = Math.min(w, (depth * 0.94) / r);
    const art = { x: x + (w - gw) / 2, y: back + (depth - gw * r) / 2, w: gw, h: gw * r };
    return { art, ring: null, bed: inside(art, bed), mouth: inside(art, mouth), deep };
  }
  const base = edge - depth * (ware === "wok" ? 0.33 : ware === "oven" ? 0.05 : 0.28);
  const pw = Math.min(w, (base - top) / (ratio + DIALS), (base - top - DIALS_MIN) / ratio);
  const art = { x: x + (w - pw) / 2, y: base - pw * ratio, w: pw, h: pw * ratio };
  if (ware === "oven")
    return { art, ring: null, bed: inside(art, bed), mouth: inside(art, mouth), deep: false };
  const rw = pw * (ware === "wok" ? 0.6 : 0.74);
  const rh = rw * RING_RATIO;
  const cx = art.x + art.w * mouth[0]!;
  const ring = { x: cx - rw / 2, y: Math.min(base - rh * 0.48, edge - rh - 5), w: rw, h: rh };
  return { art, ring, bed: inside(art, bed), mouth: inside(art, mouth), deep: false };
}

/** The unlit rings, `each` a side, spread evenly over the worktop left and right of the pans; none where there is no room for a whole one. */
function spareRings(W: number, taken: Box[], back: number, edge: number, each: number): Box[] {
  const left = Math.min(...taken.map((b) => b.x));
  const right = Math.max(...taken.map((b) => b.x + b.w));
  const depth = edge - back;
  const out: Box[] = [];
  for (const [from, to] of [
    [0, left],
    [right, W],
  ] as const) {
    const room = to - from;
    const n = Math.min(each, Math.floor(room / 130));
    if (n < 1) continue;
    const w = Math.min((room / n) * 0.8, (depth * 0.74) / RING_RATIO);
    const h = w * RING_RATIO;
    for (let i = 0; i < n; i++)
      out.push({ x: from + (room * (i + 0.5)) / n - w / 2, y: edge - h - depth * 0.1, w, h });
  }
  return out;
}

/** Rings on each side of the pan, by kitchen: the first three stoves are small. */
export const ringsASide = (kitchen: number) => (kitchen > 3 ? 2 : 1);

export function stoveLayout(
  W: number,
  H: number,
  wide: boolean,
  recipe: CookRecipe,
  kitchen = 1,
): StoveLayout {
  const n = recipe.steps.length;
  const small = H < 680;
  /** Nothing to cook: the plate is the whole job, so it is big and in the middle. */
  const cold = recipe.wares.length === 0;
  const guide = wide
    ? { x: 84, y: 8, w: W - 168, h: 62 }
    : { x: 10, y: small ? 58 : 66, w: W - 20, h: small ? 64 : 78 };
  const top = guide.y + guide.h + 6;

  // the wooden counter in front: the plate, the bell and the trays
  let trays: Box[];
  let plate: Box;
  let bell: Box;
  let counter: number;
  if (wide) {
    const deep = cold ? clamp(H * 0.52, 170, 420) : clamp(H * 0.31, 118, 250);
    counter = H - deep;
    const plateW = Math.min(W * (cold ? 0.38 : 0.22), (deep - 14) / 0.73);
    plate = {
      x: W - plateW - 18,
      y: counter + (deep - plateW * 0.73) / 2,
      w: plateW,
      h: plateW * 0.73,
    };
    const bw = clamp(deep * (cold ? 0.3 : 0.5), 60, 96);
    bell = { x: plate.x - bw - 10, y: counter + (deep - bw) / 2, w: bw, h: bw };
    const room = bell.x - 28;
    const trayW = Math.min(176, room / n);
    const trayH = Math.min(deep - 12, trayW * 0.95);
    const x0 = 14 + (room - trayW * n) / 2;
    trays = recipe.steps.map((_, i) => ({
      x: x0 + i * trayW,
      y: counter + (deep - trayH) / 2 + 2,
      w: trayW,
      h: trayH,
    }));
  } else {
    const cols = n <= 5 ? n : 4;
    const rows = Math.ceil(n / cols);
    const trayH = clamp(H * 0.1, 68, 100);
    const trayW = (W - 16) / cols;
    const y0 = H - rows * trayH - 10;
    trays = recipe.steps.map((_, i) => ({
      x: 8 + (i % cols) * trayW,
      y: y0 + Math.floor(i / cols) * trayH,
      w: trayW,
      h: trayH,
    }));
    const plateW = cold ? Math.min(W * 0.7, H * 0.4) : Math.min(W * 0.5, H * 0.22);
    const plateH = plateW * 0.73;
    const px = cold ? Math.max(6, W * 0.42 - plateW / 2) : W * 0.44 - plateW / 2;
    plate = { x: px, y: y0 - plateH - (cold ? 26 : 8), w: plateW, h: plateH };
    const bw = clamp(plateH * 0.72, 64, 88);
    bell = {
      x: W - bw - (cold ? 8 : 18),
      y: plate.y + plateH * (cold ? 0.72 : 0.5) - bw * 0.45,
      w: bw,
      h: bw,
    };
    counter = plate.y - (cold ? 26 : 8);
  }

  // the range behind it
  const room = counter - top;
  const edge = counter - clamp(room * 0.2, 40, 120);
  const back =
    edge -
    Math.min(
      // (a built-in grill needs a deep worktop; a pan stands up over the back, and leaves the wall to be seen)
      room * (wide ? (recipe.wares.includes("grill") ? 0.6 : 0.46) : 0.6),
      W * (wide ? 0.27 : 0.6),
    );
  const wares: StoveLayout["wares"] = {};
  const [one, two] = recipe.wares;
  if (one && !two) {
    const w = wide ? W * 0.5 : one === "grill" ? W - 20 : W * (one === "pot" ? 0.78 : 0.86);
    wares[one] = station(one, (W - w) / 2, w, top, back, edge);
  } else if (one && two) {
    if (wide) {
      const a = station(one, 0, W * 0.4, top, back, edge);
      const b = station(two, 0, W * 0.4, top, back, edge);
      const gap = W * 0.03;
      const x = (W - a.art.w - gap - b.art.w) / 2;
      wares[one] = station(one, x, a.art.w, top, back, edge);
      wares[two] = station(two, x + a.art.w + gap, b.art.w, top, back, edge);
    } else {
      // the pan's handle may reach over the edge of the screen's last few pixels, never its food
      const a = W * 0.5;
      wares[one] = station(one, 4, a, top, back, edge);
      wares[two] = station(two, a + 1, W - a - 5, top, back, edge);
    }
  }
  const pans = Object.values(wares).map((b) => b.art);
  const spare = pans.length
    ? spareRings(W, pans, back, edge, wide ? ringsASide(kitchen) : 1)
    : spareRings(W, [{ x: W / 2, y: 0, w: 0, h: 0 }], back, edge, wide ? ringsASide(kitchen) : 1);
  const front = counter - edge;
  const kw = front * 0.6;
  const knobAt = (x: number): Box => ({ x: x - kw / 2, y: edge + front * 0.2, w: kw, h: kw });
  const knobs = spare.length
    ? spare.map((r) => knobAt(r.x + r.w / 2))
    : [0.11, 0.89].map((u) => knobAt(W * u));
  const mat = {
    x: plate.x - plate.w * 0.09,
    y: plate.y - plate.h * 0.02,
    w: plate.w * 1.18,
    h: plate.h * 1.08,
  };
  return { guide, wares, plate, bell, trays, mat, line: { back, edge, counter, spare, knobs } };
}

/** The middle of a grill spot (two rows of two). */
export function grillSpot(box: WareBox, spot: number): { x: number; y: number } {
  const i = spot % GRILL_SPOTS;
  const row = Math.floor(i / 2);
  return {
    x: box.art.x + box.art.w * (0.5 + (i % 2 ? 1 : -1) * (row ? 0.19 : 0.17)),
    y: box.art.y + box.art.h * (row ? 0.68 : 0.34),
  };
}
