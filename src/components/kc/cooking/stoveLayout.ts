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
/** The restaurant's cooking line, back to front: the wall and hood, the steel worktop, the range's front, the wooden counter. */
export type Line = {
  hood: Box;
  /** The worktop's far edge and near edge; then the range's front down to the counter. */
  back: number;
  edge: number;
  counter: number;
  /** Unlit rings filling the rest of the range. */
  spare: Box[];
  /** How many knob-and-door panels the front has. */
  panels: number;
};
export type StoveLayout = {
  guide: Box;
  wares: Partial<Record<WareId, WareBox>>;
  plate: Box;
  bell: Box;
  trays: Box[];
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
const RING_RATIO = 167 / 289;
/** Room over a pan for its dials (part of the pan's width). */
const DIALS = 0.13;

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
  const base = edge - depth * (ware === "wok" ? 0.24 : ware === "oven" ? 0.05 : 0.19);
  const pw = Math.min(w, (base - top) / (ratio + DIALS));
  const art = { x: x + (w - pw) / 2, y: base - pw * ratio, w: pw, h: pw * ratio };
  if (ware === "oven")
    return { art, ring: null, bed: inside(art, bed), mouth: inside(art, mouth), deep: false };
  const rw = pw * (ware === "wok" ? 0.6 : 0.74);
  const rh = rw * RING_RATIO;
  const cx = art.x + art.w * mouth[0]!;
  const ring = { x: cx - rw / 2, y: Math.min(base - rh * 0.6, edge - rh - 5), w: rw, h: rh };
  return { art, ring, bed: inside(art, bed), mouth: inside(art, mouth), deep: false };
}

/** Unlit rings, two deep, from the stations out to both ends of the range (the last ones run off the screen, as the line does). */
function spareRings(W: number, taken: Box[], back: number, edge: number): Box[] {
  const depth = edge - back;
  const h = depth * 0.42;
  const w = h / RING_RATIO;
  const gap = w * 0.07;
  const left = Math.min(W, ...taken.map((b) => b.x)) - gap * 1.6;
  const right = taken.length ? Math.max(...taken.map((b) => b.x + b.w)) + gap * 1.6 : W;
  const out: Box[] = [];
  const column = (x: number) => {
    out.push({ x, y: back + depth * 0.06, w, h }, { x, y: back + depth * 0.53, w, h });
  };
  for (let x = right; x < W; x += w + gap) column(x);
  for (let x = left - w; x + w > 0; x -= w + gap) column(x);
  return out;
}

export function stoveLayout(W: number, H: number, wide: boolean, recipe: CookRecipe): StoveLayout {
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
  const back = edge - Math.min(room * (wide ? 0.56 : 0.6), W * (wide ? 0.27 : 0.6));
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
  const taken = Object.values(wares).map((b) => b.ring ?? b.art);
  const under = top + (back - top) * 0.34;
  const hoodW = wide ? Math.min(W * 0.8, 1300) : W * 1.12;
  const hoodH = wide ? Math.min(hoodW * 0.2, under + 10) : under + 6;
  return {
    guide,
    wares,
    plate,
    bell,
    trays,
    line: {
      hood: { x: (W - hoodW) / 2, y: under - hoodH, w: hoodW, h: hoodH },
      back,
      edge,
      counter,
      spare: spareRings(W, taken, back, edge),
      panels: Math.max(1, Math.round(W / ((counter - edge) * 3.1))),
    },
  };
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
