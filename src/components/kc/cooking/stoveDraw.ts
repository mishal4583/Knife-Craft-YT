/**
 * THE STOVE'S PICTURE (real cooking, developer 2026-12-24): everything that moves is drawn here on one canvas from the loose pieces in public/cook
 * (scripts/make-cook-art.py, make-cook-line-art.py, make-cook-food-art.py). Reads the rules' state (game/cooking/cookLine.ts), never changes it.
 */
import { dishArtUrl } from "@/game/dishArt";
import {
  COOK_FOODS,
  HOT_MS,
  STICK_MS,
  downPhase,
  phaseOf,
  upHeat,
  type BasicId,
  type CookFoodId,
  type CookRecipe,
  type CookState,
  type HotItem,
  type Liquid,
  type WareId,
} from "@/game/cooking/cookLine";
import { grillSpot, type Box, type StoveLayout, type WareBox } from "./stoveLayout";

const BASE = import.meta.env.BASE_URL;
export const cookUrl = (name: string) => `${BASE}cook/${name}.webp`;
/** The free basics wear the Sauce Station's painted products. */
const PRODUCT: Partial<Record<BasicId, string>> = { oil: "olive-oil", spice: "curry-powder" };
export const basicUrl = (id: BasicId) => `${BASE}business/sauce/products/${PRODUCT[id] ?? id}.webp`;

type Sheet = { w: number; h: number; cols: number; heap: number; size: number };
const pieces = (cell: number, heap: number, size: number): Sheet => ({
  w: cell,
  h: cell,
  cols: 6,
  heap,
  size,
});
/** A sheet's cell, how many looks a row has, and how a heap of it lies in a pan (pieces, size against the pan's width). A food that is not here: `PIECE`. */
const PIECE = pieces(112, 8, 0.14);
const SHEETS: Partial<Record<CookFoodId, Sheet>> = {
  steak: { w: 248, h: 172, cols: 1, heap: 1, size: 0.29 },
  chicken: { w: 248, h: 172, cols: 1, heap: 1, size: 0.29 },
  "steak-strip": pieces(150, 9, 0.2),
  "chicken-strip": pieces(150, 9, 0.2),
  salmon: pieces(150, 4, 0.29),
  tofu: pieces(112, 8, 0.14),
  mushroom: pieces(104, 8, 0.13),
  carrot: pieces(112, 12, 0.125),
  pepper: pieces(112, 11, 0.135),
  garlic: pieces(72, 9, 0.075),
  ginger: pieces(80, 10, 0.09),
  springonion: pieces(72, 12, 0.085),
  chilli: pieces(112, 9, 0.07),
  onion: pieces(112, 9, 0.12),
  tomato: pieces(112, 5, 0.17),
  cabbage: pieces(112, 11, 0.15),
  celery: pieces(112, 10, 0.11),
  greenbean: pieces(112, 12, 0.14),
  broccoli: pieces(112, 6, 0.17),
  cauliflower: pieces(112, 6, 0.17),
  spinach: pieces(112, 7, 0.17),
  peapod: pieces(112, 8, 0.15),
  asparagus: pieces(150, 4, 0.27),
  artichoke: pieces(112, 5, 0.17),
  corn: pieces(112, 5, 0.16),
  eggplant: pieces(112, 5, 0.17),
  zucchini: pieces(112, 6, 0.15),
  beetroot: pieces(112, 6, 0.15),
  // only ever on the plate
  bread: pieces(150, 3, 0.33),
  baguette: pieces(112, 3, 0.25),
  sashimi: pieces(150, 5, 0.23),
  lettuce: pieces(150, 4, 0.26),
  cucumber: pieces(112, 6, 0.14),
  mozzarella: pieces(112, 5, 0.15),
  kiwi: pieces(112, 5, 0.15),
  lemon: pieces(112, 3, 0.15),
  lime: pieces(112, 3, 0.15),
  orange: pieces(112, 4, 0.16),
  basil: pieces(112, 3, 0.13),
  parsley: pieces(112, 3, 0.14),
  cilantro: pieces(112, 3, 0.14),
  butter: pieces(112, 1, 0.16),
  avocado: pieces(112, 3, 0.17),
  watermelon: pieces(112, 4, 0.18),
  grapes: pieces(112, 3, 0.17),
  strawberry: pieces(112, 4, 0.16),
  pear: pieces(112, 3, 0.17),
  apple: pieces(112, 3, 0.17),
  pomegranate: pieces(112, 3, 0.17),
  peach: pieces(112, 3, 0.17),
  cheddar: pieces(112, 4, 0.15),
  fennel: pieces(112, 3, 0.17),
};
const sheetOf = (food: CookFoodId): Sheet => SHEETS[food] ?? PIECE;

const ROOM = [
  "ring",
  "ring-off",
  "wall-wide",
  "wall-tall",
  "hood",
  "guard",
  "steel-top",
  "front-oven",
  "front-doors",
  "counter",
  "steam",
  "smoke",
];
/** The pictures this dish needs, and no others. */
export const stovePictures = (recipe: CookRecipe): readonly { name: string; url: string }[] => [
  ...new Map(
    [
      ...ROOM,
      recipe.bowl ? "bowl" : "plate",
      ...recipe.wares.flatMap((w) => (w === "grill" ? ["grill-top", "grill-deep"] : [w])),
      ...recipe.steps.flatMap((s) => (s.kind === "basic" ? [] : [s.food])),
    ].map((name) => [name, { name, url: cookUrl(name) }] as const),
  ).values(),
  ...recipe.steps.flatMap((s) =>
    s.kind === "basic" ? [{ name: `basic-${s.id}`, url: basicUrl(s.id) }] : [],
  ),
];
export type StoveArt = Partial<Record<string, HTMLImageElement>>;

/** Fetched while the food is still being cut, so the stove opens at once. */
export function warmStoveArt(recipe: CookRecipe): void {
  const trays = recipe.steps.flatMap((s) =>
    s.kind === "basic" ? [] : [cookUrl(`tray-${s.food}`)],
  );
  for (const url of [
    ...stovePictures(recipe).map((p) => p.url),
    ...trays,
    cookUrl("tray-empty"),
    ...(dishArtUrl(recipe.id) ? [dishArtUrl(recipe.id)!] : []),
  ])
    new Image().src = url;
}

/** `done` once every picture is in; `late` for each one that comes after the player has been let in already. */
export function loadStoveArt(recipe: CookRecipe, done: () => void, late: () => void): StoveArt {
  const art: StoveArt = {};
  const wanted = stovePictures(recipe);
  let left = wanted.length;
  const one = () => {
    left -= 1;
    if (left === 0) done();
  };
  for (const { name, url } of wanted) {
    const im = new Image();
    im.onload = () => {
      art[name] = im;
      one();
      late();
    };
    im.onerror = one;
    im.src = url;
  }
  return art;
}

type Point = { x: number; y: number };
type Puff = {
  kind: "steam" | "smoke" | "drop" | "spark" | "salt" | "spice";
  x: number;
  y: number;
  vx: number;
  vy: number;
  born: number;
  life: number;
  size: number;
};
type Word = { text: string; x: number; y: number; born: number; good: boolean };

/** What the screen remembers of the last taps, so the picture can move. Times are the round's own clock. */
export type StoveMotion = {
  t: number;
  born: Map<number, { at: number; from: Point }>;
  flips: Map<number, number>;
  tosses: Map<WareId, { at: number; n: number }>;
  /** Heaps and pieces on their way to the plate, by their place in `state.plate`. */
  plated: Map<number, { at: number; from: Point }>;
  pours: { id: BasicId; ware: WareId | "plate"; at: number }[];
  /** When the water, stock or frying oil went into the pot. */
  filled: number | null;
  spiced: Set<WareId | "plate">;
  dressed: BasicId | null;
  sauced: Set<WareId>;
  oiled: Set<WareId>;
  salted: Map<number, number>;
  puffs: Puff[];
  words: Word[];
  nextPuff: number;
};

export const newMotion = (): StoveMotion => ({
  t: 0,
  born: new Map(),
  flips: new Map(),
  tosses: new Map(),
  plated: new Map(),
  pours: [],
  filled: null,
  spiced: new Set(),
  dressed: null,
  sauced: new Set(),
  oiled: new Set(),
  salted: new Map(),
  puffs: [],
  words: [],
  nextPuff: 0,
});

const FLY_MS = 380;
const FLIP_MS = 420;
const TOSS_MS = 620;
const POUR_MS = 950;

/** The same "random" number for the same piece every time (0-1). */
function noise(a: number, b: number, c = 0): number {
  const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return s - Math.floor(s);
}
const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const ease = (p: number) => 1 - (1 - p) ** 3;

/** 0 raw, 1 cooking, 2 golden, 3 burnt, and everything between. */
export function browning(food: CookFoodId, heat: number): number {
  const f = COOK_FOODS[food];
  if (heat < f.cookMs) return (heat / f.cookMs) ** 0.8 * 1.45;
  const g = heat - f.cookMs;
  if (g < f.goldenMs) return 1.45 + clamp(g / Math.min(900, f.goldenMs)) * 0.55;
  return 2 + clamp((g - f.goldenMs) / f.overMs);
}

function drawPiece(
  ctx: CanvasRenderingContext2D,
  art: StoveArt,
  food: CookFoodId,
  variant: number,
  brown: number,
  x: number,
  y: number,
  width: number,
  turn = 0,
  squash = 1,
) {
  const s = sheetOf(food);
  const im = art[food];
  if (!im) return;
  const k = width / s.w;
  const col = variant % s.cols;
  // (a food that is never cooked has the raw row only)
  if (im.height < s.h * 2) brown = 0;
  const low = Math.min(3, Math.floor(brown));
  const part = brown - low;
  ctx.save();
  ctx.translate(x, y);
  if (turn) ctx.rotate(turn);
  ctx.scale(k, k * squash);
  const cell = (stage: number, alpha: number) => {
    ctx.globalAlpha *= alpha;
    ctx.drawImage(im, col * s.w, stage * s.h, s.w, s.h, -s.w / 2, -s.h / 2, s.w, s.h);
    ctx.globalAlpha /= alpha;
  };
  cell(low, 1);
  if (part > 0.02 && low < 3) cell(low + 1, part);
  ctx.restore();
}

function shadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  alpha: number,
) {
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, `rgba(30,14,4,${alpha})`);
  g.addColorStop(0.6, `rgba(30,14,4,${alpha * 0.6})`);
  g.addColorStop(1, "rgba(30,14,4,0)");
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rx, ry);
  ctx.fillStyle = g;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

function glow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  rgb: string,
  alpha: number,
) {
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, `rgba(${rgb},${alpha})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.translate(x, y);
  ctx.scale(rx, ry);
  ctx.fillStyle = g;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

const put = (ctx: CanvasRenderingContext2D, im: HTMLImageElement | undefined, b: Box) => {
  if (im) ctx.drawImage(im, b.x, b.y, b.w, b.h);
};

/** The dial over a piece or heap: fills while it cooks, green while golden, orange then red as it goes over. */
function dial(
  ctx: CanvasRenderingContext2D,
  i: HotItem,
  x: number,
  y: number,
  r: number,
  t: number,
) {
  const f = COOK_FOODS[i.food];
  const heat = i.heat[i.side];
  const phase = downPhase(i);
  const p =
    phase === "raw"
      ? heat / f.cookMs
      : phase === "golden"
        ? 1 - (heat - f.cookMs) / f.goldenMs
        : phase === "over"
          ? 1 - (heat - f.cookMs - f.goldenMs) / f.overMs
          : 1;
  const color =
    phase === "raw"
      ? "#ffd45e"
      : phase === "golden"
        ? "#5fd13f"
        : phase === "over"
          ? "#ff8a1f"
          : "#e03a22";
  const beat = phase === "raw" ? 1 : 1 + Math.sin(t / (phase === "golden" ? 130 : 70)) * 0.07;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(beat, beat);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = "#4a2610";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.8, 0, Math.PI * 2);
  ctx.fillStyle = "#f1d9a5";
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, r * 0.8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(p, 0.001, 0.9999));
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  if (phase !== "raw") {
    ctx.strokeStyle = "#fffbe8";
    ctx.lineWidth = r * 0.26;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    if (phase === "golden") {
      ctx.moveTo(-r * 0.34, r * 0.02);
      ctx.lineTo(-r * 0.08, r * 0.3);
      ctx.lineTo(r * 0.38, -r * 0.28);
    } else {
      ctx.moveTo(0, -r * 0.42);
      ctx.lineTo(0, r * 0.08);
      ctx.moveTo(0, r * 0.4);
      ctx.lineTo(0, r * 0.41);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** A heap's pieces: where each lies in the bed, stirred to a new place by every toss. */
function heapSpots(i: HotItem, bed: WareBox["bed"], tosses: number) {
  const s = sheetOf(i.food);
  return Array.from({ length: s.heap }, (_, n) => {
    const r = Math.sqrt(noise(i.id, n, tosses * 3 + 1)) * 0.96;
    const a = noise(i.id, n, tosses * 3 + 2) * Math.PI * 2;
    return {
      n,
      x: bed.cx + Math.cos(a) * r * bed.rx,
      y: bed.cy + Math.sin(a) * r * bed.ry,
      turn: (noise(i.id, n, tosses * 3 + 3) - 0.5) * 1.6,
    };
  });
}

function puff(m: StoveMotion, kind: Puff["kind"], x: number, y: number, size: number) {
  const r = Math.random; // looks only: nothing the rules read
  const fast = kind === "drop" || kind === "spark";
  m.puffs.push({
    kind,
    x,
    y,
    vx: (r() - 0.5) * (fast ? 0.16 : 0.018),
    vy:
      kind === "salt" || kind === "spice" ? 0.16 : fast ? -0.1 - r() * 0.13 : -0.035 - r() * 0.025,
    born: m.t,
    life: kind === "salt" || kind === "spice" ? 420 : fast ? 480 : 1500 + r() * 700,
    size,
  });
}

export function addWord(m: StoveMotion, text: string, x: number, y: number, good: boolean) {
  m.words.push({ text, x, y, born: m.t, good });
}

/** Steam, spitting oil and smoke, made while food is on the heat. */
function breathe(m: StoveMotion, state: CookState, layout: StoveLayout, calm: boolean) {
  if (m.t < m.nextPuff) return;
  m.nextPuff = m.t + (calm ? 420 : 120);
  for (const i of state.hot) {
    const box = layout.wares[i.on];
    if (!box) continue;
    const p =
      i.on === "grill"
        ? grillSpot(box, i.spot)
        : {
            x: box.bed.cx + (Math.random() - 0.5) * box.bed.rx * 1.6,
            y: box.bed.cy + (Math.random() - 0.5) * box.bed.ry,
          };
    const phase = downPhase(i);
    const w = box.art.w;
    if (phase === "over" || phase === "burnt") {
      if (Math.random() < (phase === "burnt" ? 0.7 : 0.35)) puff(m, "smoke", p.x, p.y, w * 0.13);
    } else if (Math.random() < 0.28 / Math.max(1, state.hot.length / 2))
      puff(m, "steam", p.x, p.y - w * 0.02, w * 0.12);
    if (!calm && m.filled === null && i.on !== "oven" && Math.random() < 0.5)
      puff(m, i.on === "grill" ? "spark" : "drop", p.x + (Math.random() - 0.5) * w * 0.2, p.y, 2.4);
  }
}

function drawPuffs(ctx: CanvasRenderingContext2D, art: StoveArt, m: StoveMotion) {
  m.puffs = m.puffs.filter((p) => m.t - p.born < p.life);
  for (const p of m.puffs) {
    const age = m.t - p.born;
    const q = age / p.life;
    const x = p.x + p.vx * age;
    if (p.kind === "steam" || p.kind === "smoke") {
      const im = art[p.kind];
      if (!im) continue;
      const w = p.size * (0.7 + q * 1.1);
      const h = (w * im.height) / im.width;
      ctx.save();
      ctx.globalAlpha =
        Math.sin(Math.min(1, q * 1.15) * Math.PI) * (p.kind === "smoke" ? 0.6 : 0.42);
      if (p.kind === "smoke") ctx.filter = "brightness(0.45)";
      ctx.drawImage(im, x - w / 2, p.y + p.vy * age - h, w, h);
      ctx.restore();
    } else {
      const y =
        p.y + p.vy * age + (p.kind === "salt" || p.kind === "spice" ? 0 : 0.00038 * age * age);
      ctx.fillStyle =
        p.kind === "drop"
          ? `rgba(255,214,92,${1 - q})`
          : p.kind === "spark"
            ? `rgba(255,150,40,${1 - q})`
            : p.kind === "spice"
              ? `rgba(226,128,24,${1 - q * 0.5})`
              : `rgba(255,255,255,${1 - q * 0.6})`;
      ctx.beginPath();
      ctx.arc(x, y, p.size * (1 - q * 0.4), 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawWords(ctx: CanvasRenderingContext2D, m: StoveMotion) {
  m.words = m.words.filter((w) => m.t - w.born < 1100);
  for (const w of m.words) {
    const q = (m.t - w.born) / 1100;
    ctx.save();
    ctx.globalAlpha = q > 0.7 ? (1 - q) / 0.3 : 1;
    ctx.translate(w.x, w.y - ease(q) * 46);
    const pop = q < 0.15 ? 0.6 + (q / 0.15) * 0.4 : 1;
    ctx.scale(pop, pop);
    ctx.font = '400 26px "Lilita One", sans-serif';
    ctx.textAlign = "center";
    ctx.lineJoin = "round";
    ctx.lineWidth = 7;
    ctx.strokeStyle = "#4a2610";
    ctx.strokeText(w.text, 0, 0);
    ctx.fillStyle = w.good ? "#ffe06b" : "#ffb59c";
    ctx.fillText(w.text, 0, 0);
    ctx.restore();
  }
}

const shaken = (id: BasicId) => id === "salt" || id === "spice";
const STREAM: Record<BasicId, [string, string]> = {
  oil: ["rgba(255,214,70,.95)", "rgba(255,196,40,.75)"],
  soy: ["rgba(70,30,14,.95)", "rgba(50,20,8,.8)"],
  water: ["rgba(206,236,250,.9)", "rgba(170,214,236,.75)"],
  stock: ["rgba(232,170,70,.95)", "rgba(214,146,50,.85)"],
  salt: ["", ""],
  spice: ["", ""],
};
/** Oil, water, soy, stock, salt or spice going in: the bottle tips over the pan (or the plate). */
function drawPours(
  ctx: CanvasRenderingContext2D,
  art: StoveArt,
  m: StoveMotion,
  layout: StoveLayout,
) {
  m.pours = m.pours.filter((p) => m.t - p.at < POUR_MS);
  for (const p of m.pours) {
    const dish = layout.plate;
    const over = { cx: dish.x + dish.w / 2, cy: dish.y + dish.h * 0.46 };
    const box =
      p.ware === "plate"
        ? {
            art: dish,
            bed: { ...over, rx: dish.w * 0.26, ry: dish.h * 0.2 },
            mouth: { ...over, rx: dish.w * 0.42, ry: dish.h * 0.4 },
          }
        : layout.wares[p.ware];
    const im = art[`basic-${p.id}`];
    if (!box || !im) continue;
    const q = (m.t - p.at) / POUR_MS;
    const inOut = q < 0.2 ? ease(q / 0.2) : q > 0.8 ? 1 - ease((q - 0.8) / 0.2) : 1;
    const w = Math.max(76, box.art.w * 0.24);
    const x = box.mouth.cx + box.mouth.rx * 0.5;
    const y = box.bed.cy - box.art.h * 0.42 - (1 - inOut) * 60;
    ctx.save();
    ctx.globalAlpha = inOut;
    ctx.translate(x, y);
    ctx.rotate(
      -inOut * (shaken(p.id) ? 0.95 : 2.05) + (shaken(p.id) ? Math.sin(m.t / 45) * 0.1 : 0),
    );
    ctx.drawImage(im, -w / 2, -w / 2, w, w);
    ctx.restore();
    if (q < 0.22 || q > 0.8) continue;
    if (shaken(p.id)) {
      if (Math.random() < 0.8)
        puff(
          m,
          p.id === "salt" ? "salt" : "spice",
          box.bed.cx + (Math.random() - 0.5) * box.bed.rx * 1.9,
          box.bed.cy - box.art.h * 0.2,
          2,
        );
      continue;
    }
    const mx = x - w * 0.42;
    const my = y + w * 0.2;
    const g = ctx.createLinearGradient(0, my, 0, box.bed.cy);
    g.addColorStop(0, STREAM[p.id][0]);
    g.addColorStop(1, STREAM[p.id][1]);
    ctx.strokeStyle = g;
    ctx.lineCap = "round";
    ctx.lineWidth = p.id === "water" || p.id === "stock" ? 11 : 6;
    ctx.beginPath();
    ctx.moveTo(mx, my);
    ctx.quadraticCurveTo(mx - 9, my + (box.bed.cy - my) * 0.35, mx - 11, box.bed.cy);
    ctx.stroke();
  }
}

export type StoveScene = {
  ctx: CanvasRenderingContext2D;
  art: StoveArt;
  layout: StoveLayout;
  recipe: CookRecipe;
  state: CookState;
  m: StoveMotion;
  /** Reduced motion: no hops, sparks or shaking. */
  calm: boolean;
};

function drawGrill({ ctx, art, state, m, calm }: StoveScene, box: WareBox) {
  const { art: b } = box;
  const flicker = calm ? 0.16 : 0.15 + Math.sin(m.t / 190) * 0.045 + Math.sin(m.t / 83) * 0.03;
  glow(ctx, b.x + b.w / 2, b.y + b.h * 0.5, b.w * 0.42, b.h * 0.42, "255,120,30", flicker);
  const items = state.hot.filter((h) => h.on === "grill").sort((x, y) => x.spot - y.spot);
  for (const i of items) {
    const spot = grillSpot(box, i.spot);
    const s = sheetOf(i.food);
    const w =
      b.w *
      (COOK_FOODS[i.food].turns
        ? box.deep
          ? 0.36
          : s.size
        : Math.min(0.19, s.size * (box.deep ? 1.05 : 0.86)));
    const born = m.born.get(i.id);
    const fly = born && !calm ? clamp((m.t - born.at) / FLY_MS) : 1;
    let x = spot.x;
    let y = spot.y;
    if (born && fly < 1) {
      x = born.from.x + (spot.x - born.from.x) * ease(fly);
      y = born.from.y + (spot.y - born.from.y) * ease(fly) - Math.sin(fly * Math.PI) * 70;
    }
    const flip = m.flips.get(i.id);
    const fp = flip === undefined || calm ? 1 : clamp((m.t - flip) / FLIP_MS);
    const hop = Math.sin(fp * Math.PI) * b.w * 0.15;
    // the meat pales a little on top while the underside cooks
    const under = Math.min(0.85, (i.heat[i.side] / COOK_FOODS[i.food].cookMs) * 0.55);
    const below = browning(i.food, i.heat[i.side]);
    // burning underneath shows on top as well: a piece called burnt has to look it
    const scorch = below > 2.5 ? (below - 2.5) * 2 * 3 : 0;
    const seen = Math.max(
      browning(i.food, upHeat(i)),
      COOK_FOODS[i.food].turns ? Math.max(under, scorch) : 0,
    );
    const before = browning(i.food, i.heat[i.side]);
    if (fly >= 1) shadow(ctx, spot.x, spot.y + w * 0.2, w * 0.56, w * 0.27, 0.6);
    if (COOK_FOODS[i.food].turns)
      drawPiece(
        ctx,
        art,
        i.food,
        0,
        fp < 0.5 ? before : seen,
        x,
        y - hop,
        w,
        0,
        fp < 1 ? Math.max(0.08, Math.abs(Math.cos(fp * Math.PI))) : 1,
      );
    else
      for (let n = 0; n < Math.min(6, s.heap); n++) {
        const a = (n / Math.min(6, s.heap)) * Math.PI * 2 + 0.4;
        const far = n === 0 ? 0 : Math.min(1, (b.w * (box.deep ? 0.12 : 0.1)) / (w * 0.95));
        drawPiece(
          ctx,
          art,
          i.food,
          n,
          seen,
          x + Math.cos(a) * w * 0.95 * far,
          y - hop + Math.sin(a) * w * 0.55 * far,
          w,
          (noise(i.id, n) - 0.5) * 0.9,
        );
      }
    const salted = m.salted.get(i.id);
    if (salted !== undefined && m.t - salted > 300 && upHeat(i) < 6000) {
      ctx.fillStyle = "rgba(255,255,255,.85)";
      for (let n = 0; n < 14; n++)
        ctx.fillRect(
          x + (noise(i.id, n, 5) - 0.5) * w * 0.6,
          y - hop + (noise(i.id, n, 6) - 0.5) * w * 0.28,
          2,
          2,
        );
    }
  }
  for (const i of items) {
    const spot = grillSpot(box, i.spot);
    const w0 = b.w * (box.deep ? 0.36 : 0.29);
    dial(ctx, i, spot.x + w0 * 0.44, spot.y - w0 * 0.24, Math.max(13, b.w * 0.034), m.t);
  }
}

const LIQUID: Record<Liquid, [number, number, number, number]> = {
  water: [176, 208, 214, 0.72],
  oil: [240, 180, 48, 0.8],
  tomato: [206, 56, 26, 0.96],
  curry: [230, 152, 36, 0.96],
  cream: [242, 222, 176, 0.96],
};
const rgba = ([r, g, b, a]: readonly number[], k = 1, lift = 0) =>
  `rgba(${Math.min(255, r! + lift)},${Math.min(255, g! + lift)},${Math.min(255, b! + lift)},${a! * k})`;

/** Food in water or a sauce goes soft and shiny, not brown. */
const stewed = (recipe: CookRecipe) => !!recipe.liquid && recipe.liquid !== "oil";
const boiled = (brown: number) => (brown <= 2 ? brown * 0.55 : 1.1 + (brown - 2) * 1.9);

/** The water, stock or oil in the pot, up to its `level` (0-1), with bubbles once it is hot. */
function drawLiquid(
  ctx: CanvasRenderingContext2D,
  colour: Liquid,
  at: { cx: number; cy: number; rx: number; ry: number },
  t: number,
  hot: boolean,
) {
  const c = LIQUID[colour];
  const g = ctx.createRadialGradient(-0.2, -0.3, 0, 0, 0, 1);
  g.addColorStop(0, rgba(c, 1, 34));
  g.addColorStop(0.7, rgba(c));
  g.addColorStop(1, rgba(c, 1, -46));
  ctx.save();
  ctx.translate(at.cx, at.cy);
  ctx.scale(at.rx, at.ry);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgba(c, 0.8, 70);
  ctx.lineWidth = 0.02;
  ctx.stroke();
  ctx.restore();
  if (!hot) return;
  for (let n = 0; n < 16; n++) {
    const life = (t / 900 + noise(n, 31) * 7) % 1;
    const turn = Math.floor(t / 900 + noise(n, 31) * 7);
    const a = noise(n, turn, 32) * Math.PI * 2;
    const r = Math.sqrt(noise(n, turn, 33)) * 0.88;
    const size = at.rx * (0.02 + noise(n, 34) * 0.03) * Math.min(1, life * 2.2);
    ctx.beginPath();
    ctx.ellipse(
      at.cx + Math.cos(a) * r * at.rx,
      at.cy + Math.sin(a) * r * at.ry,
      size,
      size * 0.62,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fillStyle = rgba(c, 0.55 * (1 - life), 60);
    ctx.fill();
    ctx.strokeStyle = `rgba(255,255,246,${0.75 * (1 - life)})`;
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
}

function drawPan({ ctx, art, state, m, calm, recipe }: StoveScene, ware: WareId, box: WareBox) {
  const { art: b, ring, mouth } = box;
  const wet = ware === "pot" ? recipe.liquid : undefined;
  // the liquid lifts the food from the bottom of the pot to its surface
  const level = wet && m.filled !== null ? ease(clamp((m.t - m.filled - 180) / 700)) : 0;
  const bed = {
    cx: box.bed.cx,
    cy: box.bed.cy - b.h * 0.1 * level,
    rx: box.bed.rx * (1 + 0.16 * level),
    ry: box.bed.ry * (1 + 0.6 * level),
  };
  const soft = ware === "pot" && stewed(recipe);
  if (ring) {
    put(ctx, art["ring"], ring);
    shadow(
      ctx,
      b.x + b.w * (ware === "pan" ? 0.41 : 0.5),
      ring.y + ring.h * 0.72,
      ring.w * 0.44,
      ring.h * 0.2,
      0.5,
    );
  }
  const toss = m.tosses.get(ware);
  const tp = toss && !calm ? clamp((m.t - toss.at) / TOSS_MS) : 1;
  const lift = Math.sin(tp * Math.PI);
  const stuck = (state.still[ware] ?? 0) >= STICK_MS;
  const shake = stuck && !calm ? Math.sin(m.t / 28) * 1.6 : 0;
  ctx.save();
  // the pan jerks up and back under a toss
  ctx.translate(shake + lift * b.w * 0.02, -lift * b.h * 0.07);
  if (ring) glow(ctx, ring.x + ring.w / 2, b.y + b.h, b.w * 0.34, b.h * 0.2, "90,150,255", 0.3);
  put(ctx, art[ware], b);
  const warm = clamp((state.warm[ware] ?? 0) / HOT_MS);
  // what lies in the pan stays inside it
  ctx.save();
  ctx.beginPath();
  if (ware === "oven") ctx.rect(b.x, b.y, b.w, b.h);
  else ctx.ellipse(mouth.cx, mouth.cy, mouth.rx, mouth.ry, 0, 0, Math.PI * 2);
  if (tp >= 1) ctx.clip();
  const pool = {
    cx: bed.cx,
    cy: b.y + b.h * (0.53 - 0.1 * level),
    rx: b.w * (0.27 + 0.07 * level),
    ry: b.h * (0.13 + 0.1 * level),
  };
  if (wet && level > 0) drawLiquid(ctx, wet, pool, m.t, warm >= 1 && !calm);
  if (ware === "oven")
    glow(
      ctx,
      b.x + b.w / 2,
      b.y + b.h * 0.2,
      b.w * 0.44,
      b.h * 0.5,
      "255,130,40",
      0.12 + warm * 0.16 + (calm ? 0 : Math.sin(m.t / 210) * 0.03),
    );
  if (m.oiled.has(ware) && level === 0) {
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, "rgba(255,206,72,.62)");
    g.addColorStop(0.75, "rgba(255,190,50,.42)");
    g.addColorStop(1, "rgba(255,190,50,0)");
    ctx.save();
    ctx.translate(bed.cx, bed.cy);
    ctx.scale(bed.rx * 1.12, bed.ry * 1.12);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    if (warm >= 1)
      for (let n = 0; n < 9; n++) {
        const a = noise(n, 3) * 6.28 + (calm ? 0 : m.t / 1700);
        const r = Math.sqrt(noise(n, 4));
        ctx.fillStyle = "rgba(255,250,214,.7)";
        ctx.beginPath();
        ctx.ellipse(
          bed.cx + Math.cos(a) * r * bed.rx * 0.9,
          bed.cy + Math.sin(a) * r * bed.ry * 0.9,
          3.4,
          1.7,
          0,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
  }
  type Bit = { y: number; draw: () => void };
  const bits: Bit[] = [];
  const count = toss?.n ?? 0;
  for (const i of state.hot.filter((h) => h.on === ware)) {
    const s = sheetOf(i.food);
    const born = m.born.get(i.id);
    const now = heapSpots(i, bed, count);
    const was = tp < 1 ? heapSpots(i, bed, count - 1) : now;
    const width = b.w * s.size;
    for (const spot of now) {
      const old = was[spot.n]!;
      const go = ease(tp);
      let x = old.x + (spot.x - old.x) * go;
      let y = old.y + (spot.y - old.y) * go;
      const rest = y;
      let turn = old.turn + (spot.turn - old.turn) * go;
      if (tp < 1) {
        const own = clamp(tp * 1.15 - noise(i.id, spot.n) * 0.15);
        // a pot is stirred round, never thrown
        const high = ware === "pot" ? 0.05 : 0.42 + noise(i.id, spot.n, 9) * 0.5;
        y -= Math.sin(own * Math.PI) * b.h * high;
        turn += own * Math.PI * 2 * (noise(i.id, spot.n, 8) > 0.5 ? 1 : -1);
      }
      if (born && !calm) {
        const fly = clamp((m.t - born.at - spot.n * 14) / FLY_MS);
        if (fly < 1) {
          x = born.from.x + (x - born.from.x) * ease(fly);
          y = born.from.y + (y - born.from.y) * ease(fly) - Math.sin(fly * Math.PI) * 60;
        }
      } else if (warm >= 1 && !calm && tp >= 1) y += Math.sin(m.t / 60 + spot.n * 2.1 + i.id) * 0.5;
      const spread = (noise(i.id, spot.n, 11) - 0.5) * 0.25;
      const seen = clamp(browning(i.food, i.heat[0]) + spread, 0, 3);
      const brown = soft ? boiled(seen) : seen;
      bits.push({
        y: rest,
        draw: () => drawPiece(ctx, art, i.food, spot.n, brown, x, y, width, turn),
      });
    }
  }
  const flying = state.hot.some((h) => {
    const born = m.born.get(h.id);
    return h.on === ware && !!born && m.t - born.at < FLY_MS + 260;
  });
  if (flying && tp >= 1) {
    // food still in the air is outside the pan: draw it over everything
    ctx.restore();
    ctx.save();
  }
  bits.sort((x, y) => x.y - y.y).forEach((x) => x.draw());
  if (wet && level > 0) {
    // the front of the pot's liquid closes over the food a little
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(pool.cx, pool.cy, pool.rx, pool.ry, 0, 0, Math.PI * 2);
    ctx.clip();
    const c = LIQUID[wet];
    const over = ctx.createLinearGradient(0, pool.cy - pool.ry, 0, pool.cy + pool.ry);
    over.addColorStop(0, rgba(c, 0.1));
    over.addColorStop(0.55, rgba(c, 0.3));
    over.addColorStop(1, rgba(c, 0.85));
    ctx.fillStyle = over;
    ctx.fillRect(pool.cx - pool.rx, pool.cy - pool.ry, pool.rx * 2, pool.ry * 2);
    ctx.restore();
  }
  if (m.sauced.has(ware) || (m.spiced.has(ware) && level < 1)) {
    ctx.globalCompositeOperation = "multiply";
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    const tone = m.sauced.has(ware) ? "150,82,40" : "255,186,70";
    g.addColorStop(0, `rgba(${tone},.62)`);
    g.addColorStop(0.8, `rgba(${tone},.42)`);
    g.addColorStop(1, `rgba(${tone},0)`);
    ctx.translate(bed.cx, bed.cy);
    ctx.scale(bed.rx * 1.25, bed.ry * 1.3);
    ctx.fillStyle = g;
    ctx.fillRect(-1, -1, 2, 2);
  }
  ctx.restore();
  ctx.restore();
  // one dial a food, in a row over the pan
  const inside = state.hot.filter((h) => h.on === ware);
  const r = Math.max(14, b.w * 0.036);
  const gap = r * 3.9;
  inside.forEach((i, n) => {
    const x = mouth.cx + (n - (inside.length - 1) / 2) * gap;
    const y = b.y - r * 1.15;
    ctx.fillStyle = "rgba(74,38,16,.86)";
    ctx.beginPath();
    ctx.roundRect(x - gap * 0.47, y - r * 1.12, gap * 0.94, r * 2.24, r * 1.12);
    ctx.fill();
    drawPiece(
      ctx,
      art,
      i.food,
      1,
      (soft ? boiled : Number)(Math.min(2, browning(i.food, i.heat[0]))),
      x - gap * 0.2,
      y,
      Math.min(r * 1.75, (r * 1.6 * sheetOf(i.food).w) / sheetOf(i.food).h),
    );
    dial(ctx, i, x + gap * 0.22, y, r * 0.86, m.t);
  });
}

/** Small things that go on top of the dish, not beside it. */
const ON_TOP: ReadonlySet<CookFoodId> = new Set([
  "springonion",
  "basil",
  "parsley",
  "cilantro",
  "garlic",
  "ginger",
  "chilli",
  "butter",
]);
/** Where the toasts lie, and where up to six things are arranged round a plate (parts of its size, from its middle). */
const TOASTS = [
  [-0.17, -0.09],
  [0.17, -0.07],
  [0, 0.13],
];

function drawPlate({ ctx, art, state, m, layout, recipe, calm }: StoveScene) {
  const b = layout.plate;
  const bowl = recipe.bowl === true;
  shadow(ctx, b.x + b.w / 2, b.y + b.h * 0.92, b.w * 0.55, b.h * 0.14, 0.5);
  put(ctx, art[bowl ? "bowl" : "plate"], b);
  const cx = b.x + b.w * 0.5;
  const cy = b.y + b.h * (bowl ? 0.47 : 0.44);
  const cold = recipe.wares.length === 0;
  const grilled = recipe.wares.includes("grill");
  const toast = recipe.steps.some((s) => s.kind === "fresh" && s.base);
  const soft = stewed(recipe);
  /** What is laid round the plate: everything on a cold dish, the sides of a grilled one, the fresh things beside a cooked one. */
  const round = (step: number) => {
    const s = recipe.steps[step];
    if (!s || s.kind === "basic" || toast) return false;
    if (s.kind === "fresh") return !ON_TOP.has(s.food) || (cold && recipe.steps.length <= 3);
    return grilled && !COOK_FOODS[s.food].turns;
  };
  const places = recipe.steps.map((_, i) => i).filter(round);
  if (bowl && state.plate.length && recipe.liquid) {
    const first = m.plated.get(0);
    const q = first && !calm ? clamp((m.t - first.at) / 600) : 1;
    drawLiquid(
      ctx,
      recipe.liquid,
      { cx, cy: cy + b.h * 0.03, rx: b.w * 0.345 * q, ry: b.h * 0.27 * q },
      m.t,
      false,
    );
  }
  const meats = recipe.steps.reduce(
    (n, s) => n + (s.kind === "food" && COOK_FOODS[s.food].turns ? s.count : 0),
    0,
  );
  let slices = 0;
  const seen = new Map<number, number>();
  state.plate.forEach((p, k) => {
    const s = sheetOf(p.food);
    const move = m.plated.get(k);
    const q = move && !calm ? clamp((m.t - move.at) / FLY_MS) : 1;
    const from = move?.from ?? { x: cx, y: cy };
    const place = (x: number, y: number) => ({
      x: from.x + (x - from.x) * ease(q),
      y: from.y + (y - from.y) * ease(q) - Math.sin(q * Math.PI) * 46,
    });
    const done = p.quality >= 1 ? 2 : p.quality > 0.5 ? 2.2 : 2.45;
    const brown = p.fresh ? 0 : soft ? boiled(done) : done;
    if (COOK_FOODS[p.food].turns) {
      const n = slices++;
      const at = place(
        cx + b.w * ((n - (meats - 1) / 2) * 0.12 - (places.length ? 0.05 : 0)),
        cy + b.h * (-0.1 + n * 0.05),
      );
      drawPiece(ctx, art, p.food, 0, brown, at.x, at.y, b.w * 0.42, -0.12 + n * 0.1);
      return;
    }
    const again = seen.get(p.step) ?? 0;
    seen.set(p.step, again + 1);
    const base = recipe.steps[p.step];
    if (base?.kind === "fresh" && base.base) {
      TOASTS.forEach(([u, v], n) => {
        const at = place(cx + b.w * u!, cy + b.h * v!);
        drawPiece(ctx, art, p.food, n, 0, at.x, at.y, b.w * s.size);
      });
      return;
    }
    if (toast) {
      // the topping, a little on every toast
      for (let n = 0; n < 9; n++) {
        const [u, v] = TOASTS[n % 3]!;
        const at = place(
          cx + b.w * (u! + (noise(k, n, 21) - 0.5) * 0.13),
          cy + b.h * (v! - 0.01 + (noise(k, n, 22) - 0.5) * 0.12),
        );
        const w = b.w * Math.min(0.13, s.size * 0.8);
        drawPiece(ctx, art, p.food, n, brown, at.x, at.y, w, (noise(k, n, 23) - 0.5) * 1.4);
      }
      return;
    }
    // laid round the plate, or one heap in the middle, or a little on top
    const slot = places.indexOf(p.step);
    const laid = slot >= 0;
    const many = Math.max(1, places.length);
    const angle = cold
      ? -Math.PI / 2 + ((slot + 0.5) / many) * Math.PI * 2
      : Math.PI * 0.5 - (slot - (many - 1) / 2) * (many > 1 ? 1.15 : 0) - (many > 1 ? 0 : 0.35);
    const far = !laid ? 0 : cold ? (many === 1 ? 0 : 1) : 1;
    const ox = cx + Math.cos(angle) * b.w * (cold ? 0.18 : 0.24) * far;
    const oy = cy + Math.sin(angle) * b.h * (cold ? 0.17 : 0.24) * far;
    const wide = laid ? (cold ? (many === 1 ? 0.24 : 0.14) : 0.11) : p.fresh ? 0.14 : 0.25;
    const count = laid && !cold ? Math.min(s.heap, 6) : s.heap;
    // (never smaller than a finger's tip, never bigger than a third of the plate)
    const scale = cold ? (many > 3 ? 1.1 : 1.35) : laid ? 1.2 : 1.5;
    const size = b.w * Math.min(0.34, s.size * scale);
    for (let n = 0; n < count; n++) {
      const r = Math.sqrt(noise(k, n, 21 + again));
      const a = noise(k, n, 22 + again) * Math.PI * 2;
      const at = place(ox + Math.cos(a) * r * b.w * wide, oy + Math.sin(a) * r * b.h * wide * 0.85);
      const turn = (noise(k, n, 23) - 0.5) * (p.fresh ? 0.8 : 1.6);
      drawPiece(ctx, art, p.food, n, brown, at.x, at.y, size, turn);
    }
  });
  if (m.dressed) {
    // the shine of the dressing
    ctx.fillStyle = m.dressed === "soy" ? "rgba(74,34,14,.7)" : "rgba(255,206,64,.8)";
    for (let n = 0; n < 16; n++) {
      const a = noise(n, 41) * Math.PI * 2;
      const r = Math.sqrt(noise(n, 42)) * 0.34;
      const x = cx + Math.cos(a) * r * b.w;
      const y = cy + Math.sin(a) * r * b.h * 0.8;
      const d = b.w * (0.006 + noise(n, 43) * 0.008);
      ctx.beginPath();
      ctx.ellipse(x, y, d * 1.3, d, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** The room and the range: everything that stands still, drawn once for a layout. */
export function drawRoom(
  ctx: CanvasRenderingContext2D,
  art: StoveArt,
  layout: StoveLayout,
  W: number,
  H: number,
  wide: boolean,
) {
  const { hood, back, edge, counter, spare, panels } = layout.line;
  const depth = edge - back;
  const guardH = Math.max(12, depth * 0.1);
  ctx.fillStyle = "#6b4326";
  ctx.fillRect(0, 0, W, H);
  // the wall, standing on the back of the range
  const wall = art[wide ? "wall-wide" : "wall-tall"];
  if (wall) {
    const foot = back - guardH * 0.5;
    const k = Math.max(W / wall.width, foot / wall.height);
    ctx.drawImage(
      wall,
      (W - wall.width * k) / 2,
      foot - wall.height * k,
      wall.width * k,
      wall.height * k,
    );
  }
  const fade = (y0: number, y1: number, a0: number, a1: number) => {
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, `rgba(34,16,6,${a0})`);
    g.addColorStop(1, `rgba(34,16,6,${a1})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0));
  };
  // the hood's shade, the hood, and its lamplight on the wall
  const low = hood.y + hood.h;
  const shade = ctx.createLinearGradient(0, low, 0, low + 26);
  shade.addColorStop(0, "rgba(34,16,6,.6)");
  shade.addColorStop(1, "rgba(34,16,6,0)");
  ctx.fillStyle = shade;
  ctx.fillRect(hood.x, low - 2, hood.w, 28);
  put(ctx, art["hood"], hood);
  for (const u of [0.13, 0.38, 0.62, 0.87])
    glow(
      ctx,
      hood.x + hood.w * u,
      low + (back - low) * 0.45,
      hood.w * 0.12,
      back - low,
      "255,190,96",
      0.26,
    );
  // the worktop
  const steel = art["steel-top"];
  if (steel) ctx.drawImage(steel, 0, back, W, depth);
  fade(back, back + depth * 0.16, 0.42, 0);
  const guard = art["guard"];
  if (guard) {
    const gw = (guardH * guard.width) / guard.height;
    for (let x = (W % gw) / 2 - gw; x < W; x += gw)
      ctx.drawImage(guard, x, back - guardH, gw + 1, guardH);
  }
  for (const r of spare) put(ctx, art["ring-off"], r);
  const grill = layout.wares.grill;
  if (grill) {
    const g = grill.art;
    shadow(ctx, g.x + g.w / 2, g.y + g.h * 0.97, g.w * 0.55, g.h * 0.07, 0.5);
    put(ctx, art[grill.deep ? "grill-deep" : "grill-top"], g);
  }
  // the range's front: a door under every panel of knobs, ovens and cupboards in turn
  const pw = W / panels;
  for (let i = 0; i < panels; i++) {
    const im = art[i % 2 ? "front-doors" : "front-oven"];
    if (im) ctx.drawImage(im, i * pw, edge, pw + 0.5, (pw * im.height) / im.width);
  }
  fade(counter - 22, counter, 0, 0.6);
  // the counter
  const wood = art["counter"];
  if (wood) {
    const h = H - counter;
    const k = Math.max(W / wood.width, h / wood.height);
    ctx.drawImage(wood, 0, 0, W / k, h / k, 0, counter, W, h);
  }
  fade(H - (H - counter) * 0.55, H, 0, 0.42);
  ctx.fillStyle = "rgba(255,222,160,.75)";
  ctx.fillRect(0, counter, W, 2.5);
  ctx.fillStyle = "rgba(62,30,12,.9)";
  ctx.fillRect(0, counter - 2.5, W, 2.5);
}

export function drawStove(scene: StoveScene, W: number, H: number) {
  const { ctx, layout, recipe, state, m, calm } = scene;
  ctx.clearRect(0, 0, W, H);
  breathe(m, state, layout, calm);
  for (const w of recipe.wares) {
    const box = layout.wares[w];
    if (!box) continue;
    if (w === "grill") drawGrill(scene, box);
    else drawPan(scene, w, box);
  }
  drawPlate(scene);
  drawPuffs(ctx, scene.art, m);
  drawPours(ctx, scene.art, m, layout);
  drawWords(ctx, m);
}

/** How loud the pan sizzles (0-1). */
export const sizzleOf = (state: CookState): number =>
  state.hot.length === 0
    ? 0
    : Math.min(
        1,
        0.34 + state.hot.filter((h) => phaseOf(h.food, h.heat[h.side]) !== "burnt").length * 0.16,
      );
