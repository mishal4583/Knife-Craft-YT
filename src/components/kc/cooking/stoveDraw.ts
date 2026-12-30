/**
 * THE STOVE'S PICTURE (real cooking, developer 2026-12-24): everything that moves is drawn here on one canvas from the painted pieces in public/cook
 * (scripts/make-cook-kitchens.py, make-cook-food-art.py, make-cook-dishes.py; the six painted kitchens of 2026-12-27). Reads the rules' state (game/cooking/cookLine.ts), never changes it.
 */
import { dishArtUrl } from "@/game/dishArt";
import { sliceCount } from "@/game/cooking/ovenStep";
import {
  COOK_FOODS,
  HOT_MS,
  STICK_MS,
  downPhase,
  phaseOf,
  RUBBED,
  pictureOf,
  portionsOf,
  trayPictureOf,
  upHeat,
  type BasicId,
  type CookFoodId,
  type CookRecipe,
  type CookState,
  type HotItem,
  type Liquid,
  type WareId,
} from "@/game/cooking/cookLine";
import {
  finishTool,
  garnishOf,
  garnishPicture,
  sprinkled,
  type FinishMove,
} from "@/game/cooking/finishing";
import { plateSpots, type Spot } from "./plateSpots";
import {
  DISH,
  STATION,
  onTable,
  roomOf,
  dialSize,
  grillSpot,
  type Box,
  type StoveLayout,
  type WareBox,
} from "./stoveLayout";
import {
  afloat,
  bodyOf,
  drawFilm,
  drawRipple,
  drawStream,
  drawSurface,
  drawSwirl,
  filmOf,
  hides,
  mix,
  sink,
  surfaceOf,
} from "./stoveLiquid";

const BASE = import.meta.env.BASE_URL;
export const cookUrl = (name: string) => `${BASE}cook/${name}.webp`;
/** The painted marks of the cooking steps (scripts/make-cook-steps-art.py): arrows, small signs, and the pieces of the strip and the recipe card. */
export const STEP_ART = [
  ...["in", "flip", "shake", "stir", "out", "bin"],
  ...["timer", "boil", "flame", "steam", "ready", "burnt"],
  ...["ribbon", "badge", "book", "leaves"],
] as const;
export type StepArtName = (typeof STEP_ART)[number];
export const stepArt = (name: StepArtName) => cookUrl(`step-${name}`);
export const basicUrl = (id: BasicId) => cookUrl(`basic-${id}`);
/** The finished dish on its plate: the very painting the guest is served, or null for a dish without one (and for meat that is still to be cut). */
export const finishedUrl = (recipe: CookRecipe): string | null =>
  recipe.carve || !dishArtUrl(recipe.id) ? null : cookUrl(`dish/${recipe.id}`);
/** The food that lies under that painting's garnish, and the garnish cut out of it (scripts/make-dish-bare.py): null for a dish that has none. */
const bareUrl = (recipe: CookRecipe): string | null =>
  finishedUrl(recipe) && garnishOf(recipe.id) ? cookUrl(`dish/bare/${recipe.id}`) : null;

type Sheet = { w: number; h: number; cols: number; heap: number; size: number };
/** Each picture's cell (px), how a heap of it lies in a pan (how many, and their size against the pan's width). The cells are FOODS' in scripts/make-cook-food-art.py. */
const HEAPS: Readonly<Record<string, readonly [cell: number, heap: number, size: number]>> = {
  "steak-strip": [150, 9, 0.21],
  "chicken-strip": [150, 9, 0.21],
  "steak-cube": [112, 11, 0.135],
  "chicken-cube": [112, 11, 0.135],
  // (whole fillets: two in the pan)
  salmon: [150, 2, 0.4],
  "salmon-strip": [150, 8, 0.2],
  "salmon-cube": [112, 10, 0.135],
  tofu: [112, 6, 0.18],
  garlic: [80, 9, 0.085],
  "garlic-minced": [112, 5, 0.13],
  "garlic-smashed": [112, 5, 0.115],
  ginger: [80, 10, 0.095],
  "ginger-minced": [112, 5, 0.13],
  onion: [112, 8, 0.14],
  "onion-pink": [112, 8, 0.14],
  "onion-chopped": [112, 7, 0.15],
  "onion-battered": [112, 7, 0.17],
  pepper: [112, 11, 0.145],
  "pepper-diced": [112, 7, 0.145],
  tomato: [112, 5, 0.17],
  "tomato-diced": [112, 6, 0.16],
  cabbage: [112, 9, 0.18],
  "cabbage-shredded": [112, 8, 0.19],
  spinach: [112, 8, 0.18],
  carrot: [112, 11, 0.14],
  "carrot-sticks": [112, 8, 0.19],
  asparagus: [112, 8, 0.17],
  pumpkin: [112, 8, 0.15],
  sweetpotato: [112, 8, 0.15],
  celery: [112, 7, 0.15],
  turnip: [112, 6, 0.17],
  artichoke: [112, 5, 0.17],
  chilli: [112, 4, 0.12],
  greenbean: [112, 7, 0.17],
  mango: [112, 6, 0.17],
  coconut: [112, 5, 0.16],
  mushroom: [112, 8, 0.15],
  springonion: [80, 11, 0.085],
  broccoli: [112, 6, 0.18],
  cauliflower: [112, 6, 0.18],
  peapod: [112, 8, 0.16],
  corn: [112, 5, 0.16],
  eggplant: [112, 5, 0.18],
  zucchini: [112, 6, 0.16],
  potato: [112, 8, 0.15],
  // only ever on the plate
  sashimi: [150, 6, 0.24],
  "sashimi-cube": [112, 5, 0.18],
  lettuce: [150, 4, 0.27],
  cucumber: [112, 4, 0.18],
  "cucumber-sticks": [112, 4, 0.18],
  mozzarella: [112, 3, 0.19],
  kiwi: [112, 3, 0.19],
  lemon: [112, 3, 0.16],
  lime: [112, 3, 0.16],
  orange: [112, 3, 0.17],
  basil: [112, 3, 0.15],
  parsley: [112, 3, 0.14],
  cilantro: [112, 3, 0.14],
  butter: [112, 1, 0.17],
  avocado: [112, 3, 0.19],
  watermelon: [112, 3, 0.19],
  pineapple: [112, 3, 0.19],
  grapes: [112, 5, 0.14],
  strawberry: [112, 5, 0.15],
  pear: [112, 4, 0.17],
  apple: [112, 4, 0.17],
  pomegranate: [112, 2, 0.21],
  peach: [112, 4, 0.17],
  cheddar: [112, 3, 0.17],
  beetroot: [112, 4, 0.18],
  radish: [112, 4, 0.17],
  "radish-sticks": [112, 4, 0.17],
  // one picture for every cut (cookRecipes.ts CUT_LOOKS)
  "onion-sliced": [112, 8, 0.16],
  "onion-two": [112, 8, 0.155],
  "pepper-two": [112, 9, 0.15],
  "tomato-two": [112, 6, 0.165],
  "carrot-rounds": [112, 8, 0.14],
  "carrot-chunks": [112, 8, 0.15],
  "carrot-cubes": [112, 10, 0.12],
  "potato-peeled": [112, 4, 0.24],
  "potato-half": [112, 5, 0.21],
  "turnip-half": [112, 4, 0.2],
  "eggplant-cubes": [112, 8, 0.15],
  "spinach-ribbons": [112, 8, 0.18],
  "spinach-ribbons-raw": [112, 4, 0.19],
  "apple-sticks": [112, 4, 0.18],
  "pear-sticks": [112, 4, 0.18],
  "zucchini-sticks": [112, 4, 0.18],
  "basil-ribbons": [112, 3, 0.15],
  "basil-chopped": [112, 3, 0.15],
  "parsley-ribbons": [112, 3, 0.14],
  "lettuce-chopped": [150, 4, 0.25],
  "avocado-half": [112, 3, 0.22],
  "mango-slice": [112, 4, 0.18],
  fennel: [112, 3, 0.18],
};
/** A whole steak or breast: one look, laid level. */
const WHOLE: Sheet = { w: 248, h: 172, cols: 1, heap: 1, size: 0.295 };
const PIECE = [112, 8, 0.15] as const;
/** One slice off a steak, a breast or a fillet that was cooked whole (make-bugs2-art.py `slices`). */
const CUT_MEAT = /^(steak|chicken|salmon)-slice$/;
const sheetOf = (picture: string): Sheet => {
  if (CUT_MEAT.test(picture)) return { w: 200, h: 200, cols: 1, heap: 5, size: 0.3 };
  if (picture === "steak" || picture === "chicken") return WHOLE;
  const [cell, heap, size] = HEAPS[picture] ?? PIECE;
  return { w: cell, h: cell, cols: 6, heap, size };
};
/** The picture of what lies in the pan or on the plate: as that step's food was cut. */
const lookAt = (recipe: CookRecipe, step: number, food: CookFoodId): string => {
  const s = recipe.steps[step];
  return s && s.kind !== "basic" ? pictureOf(s) : food;
};

export const KITCHENS = 6;
/** "skin-04" (kitchenUpgradeDefinitions.ts) -> 4. */
export const kitchenOf = (skin: string | undefined): number =>
  Math.min(KITCHENS, Math.max(1, Number(/(\d+)$/.exec(skin ?? "")?.[1]) || 1));
export const kitchenUrl = (kitchen: number, part: string) => cookUrl(`k${kitchen}-${part}`);
/** The pictures this dish needs in this kitchen, in a window of this shape, and no others: one restaurant upgrade is one painted kitchen (public/cook/k<1-6>-*.webp). */
export const stovePictures = (
  recipe: CookRecipe,
  kitchen: number,
  wide: boolean,
): readonly { name: string; url: string }[] => [
  { name: "room", url: kitchenUrl(kitchen, roomOf(recipe, wide)) },
  ...(onTable(recipe) && recipe.wares.includes("pan")
    ? [{ name: "solo", url: kitchenUrl(kitchen, "solo") }]
    : []),
  ...["burner", "cloth", ...recipe.wares.filter((w) => w !== "oven")].map((name) => ({
    name,
    url: kitchenUrl(kitchen, name),
  })),
  ...[
    ...new Set([
      "steam",
      "smoke",
      "plate",
      "flame",
      ...(recipe.wares.includes("oven") ? ["oven"] : []),
      ...(recipe.liquid ? [`soup-${recipe.liquid}`] : []),
      ...(recipe.liquid === "oil" ? ["soup-oil-hot"] : []),
      // the light on the oil in a pan, cold and hot, and butter that foams
      ...recipe.steps.flatMap((s) =>
        s.kind !== "basic" || s.on === "pot" || s.on === "plate"
          ? []
          : s.id === "butter"
            ? ["film-butter"]
            : filmOf([{ id: s.id, at: 0 }], 9000)
              ? ["film-oil", "film-oil-hot"]
              : [],
      ),
      // (a cream soup is stock until the cream goes in)
      ...(recipe.liquid === "cream" ? ["soup-broth"] : []),
      ...recipe.steps.flatMap((s) => (s.kind === "basic" ? [] : [pictureOf(s)])),
    ]),
  ].map((name) => ({ name, url: cookUrl(name) })),
  ...recipe.steps.flatMap((s) =>
    s.kind === "basic" ? [{ name: `basic-${s.id}`, url: basicUrl(s.id) }] : [],
  ),
  ...(recipe.wares.includes("oven") ? [{ name: "tray", url: kitchenUrl(kitchen, "tray") }] : []),
  // the last touches: the spoon or the tongs, and the garnish
  ...(recipe.finish ?? []).map((move) => {
    const name = move === "garnish" ? garnishPicture(garnishOf(recipe.id)!) : finishTool(move);
    return { name, url: cookUrl(name) };
  }),
  ...(finishedUrl(recipe) ? [{ name: "dish", url: finishedUrl(recipe)! }] : []),
  ...(bareUrl(recipe) ? [{ name: "bare", url: bareUrl(recipe)! }] : []),
];
export type StoveArt = Partial<Record<string, HTMLImageElement>>;

/** Fetched while the food is still being cut, so the stove opens at once. */
export function warmStoveArt(recipe: CookRecipe, kitchen: number, wide: boolean): void {
  const trays = recipe.steps.flatMap((s) =>
    s.kind === "basic"
      ? []
      : [...new Set([trayPictureOf(s, false), pictureOf(s)])].map((p) => cookUrl(`tray-${p}`)),
  );
  for (const url of [
    ...stovePictures(recipe, kitchen, wide).map((p) => p.url),
    ...trays,
    ...STEP_ART.map(stepArt),
    kitchenUrl(kitchen, "tray"),
    kitchenUrl(kitchen, "bell"),
  ])
    new Image().src = url;
}

/** `done` once every picture is in; `late` for each one that comes after the player has been let in already. */
export function loadStoveArt(
  recipe: CookRecipe,
  kitchen: number,
  wide: boolean,
  done: () => void,
  late: () => void,
): StoveArt {
  const art: StoveArt = {};
  const wanted = stovePictures(recipe, kitchen, wide);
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
  kind: "steam" | "smoke" | "drop" | "spark" | "fleck";
  /** A fleck's colour. */
  tint?: string;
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
  plated: Map<number, { at: number; from: Point; by?: "hand" }>;
  pours: { id: BasicId; ware: WareId | "plate"; at: number }[];
  /** When the water, stock or frying oil went into the pot. */
  filled: number | null;
  /** The basics in each pan and on the plate, and when each went in. */
  added: Map<WareId | "plate", { id: BasicId; at: number }[]>;
  salted: Map<number, number>;
  /** When the plate turns into the finished dish. */
  dish: number | null;
  /** The last touches, and when each began (finishing.ts). */
  finish: { move: FinishMove; at: number }[];
  puffs: Puff[];
  words: Word[];
  nextPuff: number;
  /** What the player's hand is moving on the canvas: a pan (shaken, or carried to the plate) or a piece on the grill. `x`, `y`: how far it is from its place; `to`: where the finger wants it. */
  hand: { ware?: WareId; item?: number; x: number; y: number; to: Point } | null;
  /** The bottle or the jar in the player's hand, while it is held over its pan: the stream comes from there. `w`: how wide it is drawn. */
  pouring: {
    id: BasicId;
    ware: WareId | "plate";
    x: number;
    y: number;
    w: number;
    ground?: number;
  } | null;
  /** How far the player has tossed or arranged the plate, 0-1; null when no hand is doing it. */
  work: number | null;
};

export const newMotion = (): StoveMotion => ({
  t: 0,
  finish: [],
  born: new Map(),
  flips: new Map(),
  tosses: new Map(),
  plated: new Map(),
  pours: [],
  filled: null,
  added: new Map(),
  salted: new Map(),
  dish: null,
  puffs: [],
  words: [],
  nextPuff: 0,
  hand: null,
  pouring: null,
  work: null,
});

/** Every frame: what is held follows the finger, what was let go glides home, and the plate stands where the player's spoon left it. */
export function moveHand(m: StoveMotion, dt: number) {
  const h = m.hand;
  if (h) {
    const k = 1 - Math.exp(-dt / 45);
    h.x += (h.to.x - h.x) * k;
    h.y += (h.to.y - h.y) * k;
    if (!h.to.x && !h.to.y && Math.hypot(h.x, h.y) < 0.5) m.hand = null;
  }
  const work = m.finish[0];
  if (m.work !== null && work) work.at = m.t - m.work * TOSS_PLATE_MS;
}

const FLY_MS = 380;
/** Garlic rubbed on the warm toast. */
const RUB_MS = 1100;
const FLIP_MS = 420;
const TOSS_MS = 620;
const POUR_MS = 950;

/** The spoon goes round the plate, or the tongs lay the pieces out. */
export const TOSS_PLATE_MS = 1300;
/** The garnish falls on the dish. */
export const GARNISH_MS = 520;
/** One of the last touches begins: after the food has landed, and never before the one in front of it is over (a quick tap is kept, not lost). */
export function touch(m: StoveMotion, move: FinishMove, calm: boolean) {
  // (tossed by the player's own hand: it is done already)
  if (m.work !== null) {
    m.work = null;
    m.finish = [{ move, at: m.t - TOSS_PLATE_MS }];
    return;
  }
  const last = m.finish.at(-1);
  const landed = Math.max(0, ...[...m.plated.values()].map((p) => p.at + FLY_MS));
  const free = last ? last.at + (last.move === "garnish" ? GARNISH_MS : TOSS_PLATE_MS) : landed;
  m.finish.push({ move, at: calm ? m.t : Math.max(m.t, free) });
}
/** The spoon or the tongs are still at work: the next touch waits for them (a tap on it is kept). */
export const atWork = (m: StoveMotion): boolean =>
  m.finish.some((f) => f.move !== "garnish" && m.t < f.at + TOSS_PLATE_MS);
/** The last touch is done and the bell lights up: a cooked dish steams. */
export function finishDish(m: StoveMotion, plate: Box, calm: boolean, warm: boolean) {
  if (m.dish !== null) return;
  const last = m.finish.at(-1);
  m.dish = calm
    ? m.t
    : last
      ? last.at + (last.move === "garnish" ? GARNISH_MS * 0.9 : TOSS_PLATE_MS)
      : m.t + FLY_MS + 120;
  // (a salad does not steam)
  if (calm || !warm) return;
  for (let n = 0; n < 16; n++)
    m.puffs.push({
      kind: "steam",
      x: plate.x + plate.w * (0.14 + 0.72 * noise(n, 61)),
      y: plate.y + plate.h * (0.45 + 0.5 * noise(n, 62)),
      vx: (noise(n, 63) - 0.5) * 0.02,
      vy: -0.03 - noise(n, 64) * 0.025,
      born: m.dish - 160 + n * 26,
      life: 900 + noise(n, 65) * 500,
      size: plate.w * 0.3,
    });
}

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
  food: string,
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
  ctx.fillStyle = "#fcf4dd";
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
function heapSpots(i: HotItem, look: string, bed: WareBox["bed"], tosses: number) {
  const s = sheetOf(look);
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

function puff(
  m: StoveMotion,
  kind: Puff["kind"],
  x: number,
  y: number,
  size: number,
  tint?: string,
) {
  const r = Math.random; // looks only: nothing the rules read
  const fast = kind === "drop" || kind === "spark";
  m.puffs.push({
    kind,
    x,
    y,
    vx: (r() - 0.5) * (fast ? 0.16 : 0.018),
    vy: kind === "fleck" ? 0.16 : fast ? -0.1 - r() * 0.13 : -0.035 - r() * 0.025,
    born: m.t,
    life: kind === "fleck" ? 420 : fast ? 480 : 1500 + r() * 700,
    size,
    ...(tint ? { tint } : {}),
  });
}

export function addWord(m: StoveMotion, text: string, x: number, y: number, good: boolean) {
  m.words.push({ text, x, y, born: m.t, good });
}

/** Steam, spitting oil and smoke, made while food is on the heat. */
function breathe(
  m: StoveMotion,
  state: CookState,
  layout: StoveLayout,
  calm: boolean,
  boiling: boolean,
) {
  if (m.t < m.nextPuff) return;
  m.nextPuff = m.t + (calm ? 420 : 120);
  // a pot on the boil steams before any food is in it (frying oil does not)
  const pot = layout.wares.pot;
  if (pot && boiling && (state.warm["pot"] ?? 0) >= HOT_MS && Math.random() < 0.3) {
    const at = afloat(pot.mouth, 1);
    puff(
      m,
      "steam",
      at.cx + (Math.random() - 0.5) * at.rx * 1.7,
      at.cy + (Math.random() - 0.5) * at.ry,
      pot.art.w * 0.13,
    );
  }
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
    if (age < 0) continue;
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
      const y = p.y + p.vy * age + (p.kind === "fleck" ? 0 : 0.00038 * age * age);
      if (p.kind === "fleck") ctx.globalAlpha = 1 - q * 0.5;
      ctx.fillStyle =
        p.kind === "drop"
          ? `rgba(255,214,92,${1 - q})`
          : p.kind === "spark"
            ? `rgba(255,150,40,${1 - q})`
            : (p.tint ?? "#fff");
      ctx.beginPath();
      ctx.arc(x, y, p.size * (1 - q * 0.4), 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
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

/**
 * How each basic goes in and what is seen of it afterwards. `pour`: a stream of this colour from the tipped bottle; without it, it is sprinkled or dropped. `bits`: the flecks that stay
 * on the food, how many and how big (part of the pan's or plate's width); `long`: longer than wide. `tone`: what a sauce colours the pan's food with. `spoon`: a spoonful beside the food.
 */
type BasicLook = {
  pour?: string;
  wide?: true;
  bits?: { n: number; size: number; colours: readonly string[]; long?: number };
  tone?: string;
  spoon?: string;
};
const BASIC_LOOK: Readonly<Record<BasicId, BasicLook>> = {
  oil: { pour: "#ffd046", bits: { n: 16, size: 0.009, colours: ["#ffce40cc"], long: 1.3 } },
  salt: { bits: { n: 16, size: 0.004, colours: ["#ffffffe0"] } },
  pepper: { bits: { n: 30, size: 0.0045, colours: ["#2a1a10", "#4b3020"] } },
  soy: {
    pour: "#46200e",
    bits: { n: 16, size: 0.009, colours: ["#4a220eb3"], long: 1.3 },
    tone: "150,82,40",
  },
  water: { pour: "#cbe9f6", wide: true },
  stock: { pour: "#e2a546", wide: true },
  spice: { bits: { n: 14, size: 0.004, colours: ["#c2620f", "#e08a1c"] }, tone: "255,186,70" },
  // (drawn as pats of its own, drawButter)
  butter: { tone: "255,226,130" },
  honey: {
    pour: "#f2a21c",
    bits: { n: 14, size: 0.011, colours: ["#f5a623b8"], long: 1.5 },
    tone: "240,168,70",
  },
  sugar: { bits: { n: 18, size: 0.004, colours: ["#ffffffd9"] } },
  vinegar: { pour: "#f0e8c4", bits: { n: 10, size: 0.007, colours: ["#fff6d499"], long: 1.3 } },
  cream: { pour: "#fff4dc", wide: true, spoon: "#fff6e2" },
  coconutmilk: { pour: "#fffdf4", wide: true, spoon: "#fffdf4" },
  sesameoil: { pour: "#b4601c", bits: { n: 12, size: 0.008, colours: ["#c26a1eb3"], long: 1.3 } },
  sesame: { bits: { n: 34, size: 0.0055, colours: ["#f6dfa8", "#ecc983"], long: 1.7 } },
  oyster: {
    pour: "#5a2a10",
    bits: { n: 12, size: 0.01, colours: ["#5a2a10b3"], long: 1.4 },
    tone: "140,74,34",
  },
  fishsauce: {
    pour: "#b5651d",
    bits: { n: 12, size: 0.008, colours: ["#b5651d99"], long: 1.3 },
    tone: "214,146,84",
  },
  thyme: { bits: { n: 22, size: 0.006, colours: ["#5c7a34", "#7c9950"], long: 1.9 } },
  oregano: { bits: { n: 26, size: 0.005, colours: ["#6b7a34", "#8a9448"], long: 1.5 } },
  mustard: { pour: "#d9a520", spoon: "#e0ae2c" },
  mayo: { pour: "#fff3cf", spoon: "#fff3cf" },
  paprika: { bits: { n: 26, size: 0.0045, colours: ["#b8321a", "#d4522a"] } },
  cumin: { bits: { n: 20, size: 0.0055, colours: ["#6d4320", "#8f5d30"], long: 2 } },
  parmesan: { bits: { n: 18, size: 0.013, colours: ["#fff0c0", "#f6dd98"], long: 1.9 } },
  feta: { bits: { n: 13, size: 0.019, colours: ["#fffdf6", "#f3ecdc"], long: 1.2 } },
  batter: { pour: "#fbe3ae", wide: true },
  beans: { bits: { n: 11, size: 0.02, colours: ["#f6e6c4", "#ecd6a6"], long: 1.7 } },
  mint: { bits: { n: 9, size: 0.021, colours: ["#4f9a4a", "#6db35c"], long: 1.8 } },
  yogurt: { pour: "#ffffff", spoon: "#fffefa" },
  chilliflakes: { bits: { n: 20, size: 0.0065, colours: ["#c62a18", "#e2571f"], long: 1.5 } },
  tahini: { pour: "#d9b27a", spoon: "#e2bf8a" },
  miso: {
    pour: "#b9792f",
    bits: { n: 10, size: 0.011, colours: ["#b9792fb3"], long: 1.4 },
    tone: "206,148,78",
  },
  lemonjuice: { pour: "#fbe98a", bits: { n: 10, size: 0.007, colours: ["#fdeea099"], long: 1.3 } },
};
export const isPoured = (id: BasicId): boolean => BASIC_LOOK[id].pour !== undefined;
/** Two pats of butter; in a hot pan they melt away. */
function drawButter(
  ctx: CanvasRenderingContext2D,
  at: { cx: number; cy: number; rx: number },
  unit: number,
  melted: number,
) {
  for (const [u, v, turn] of [
    [-0.2, -0.05, -0.25],
    [0.24, 0.12, 0.3],
  ] as const) {
    const w = unit * 0.075 * (1 - melted * 0.55);
    const h = w * 0.62;
    ctx.save();
    ctx.globalAlpha *= 1 - melted * 0.85;
    ctx.translate(at.cx + at.rx * u, at.cy + unit * v * 0.4);
    ctx.fillStyle = "rgba(255,214,92,.5)";
    ctx.beginPath();
    ctx.ellipse(0, h * 0.35, w * (0.75 + melted), h * (0.7 + melted * 0.8), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(turn);
    ctx.fillStyle = "#e3b84c";
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2 + h * 0.24, w, h, h * 0.2);
    ctx.fill();
    ctx.fillStyle = "#ffeca6";
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, h * 0.2);
    ctx.fill();
    ctx.restore();
  }
}
/** Seen through as they pour. */
const CLEAR: ReadonlySet<BasicId> = new Set([
  "water",
  "oil",
  "sesameoil",
  "vinegar",
  "lemonjuice",
  "stock",
  "honey",
  "fishsauce",
]);
const rgbOf = (hex: string) =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as unknown as readonly [
    number,
    number,
    number,
  ];
/** Poured into a sauce, these make it paler. */
const PALE: ReadonlySet<BasicId> = new Set(["cream", "coconutmilk", "yogurt"]);
/** A spoonful of mustard, yogurt or mayonnaise: a soft heap with the turn of the spoon in it. (It was one flat oval, and mustard looked like the yolk of an egg.) */
function drawDollop(
  ctx: CanvasRenderingContext2D,
  colour: string,
  x: number,
  y: number,
  r: number,
  k: number,
) {
  const heap = (grow: number, down: number) => {
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const far = r * grow * (1 + 0.13 * Math.sin(3 * a + k + 0.6) + 0.07 * Math.sin(5 * a + 2));
      ctx.lineTo(x + Math.cos(a) * far * 1.18, y + down + Math.sin(a) * far * 0.72);
    }
    ctx.closePath();
  };
  ctx.fillStyle = "rgba(50,24,8,.28)";
  heap(1.1, r * 0.2);
  ctx.fill();
  ctx.fillStyle = colour;
  heap(1, 0);
  ctx.fill();
  ctx.save();
  ctx.clip();
  const shade = ctx.createLinearGradient(0, y - r * 0.7, 0, y + r * 0.8);
  shade.addColorStop(0, "rgba(255,255,255,.35)");
  shade.addColorStop(0.45, "rgba(255,255,255,0)");
  shade.addColorStop(1, "rgba(110,58,8,.38)");
  ctx.fillStyle = shade;
  ctx.fillRect(x - r * 2, y - r * 2, r * 4, r * 4);
  ctx.restore();
  ctx.lineCap = "round";
  for (const [tone, w, down] of [
    ["rgba(110,58,8,.4)", 0.13, r * 0.06],
    ["rgba(255,255,255,.6)", 0.08, 0],
  ] as const) {
    ctx.strokeStyle = tone;
    ctx.lineWidth = Math.max(0.8, r * w);
    ctx.beginPath();
    for (let i = 0; i <= 34; i++) {
      const a = 0.5 + (i / 34) * Math.PI * 3.1;
      const far = r * 0.72 * (1 - i / 40);
      ctx.lineTo(x + Math.cos(a) * far * 1.1, y - r * 0.06 + down + Math.sin(a) * far * 0.6);
    }
    ctx.stroke();
  }
}
/** A crumb of white cheese: crooked, with a side in the shade. */
function drawCrumb(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, n: number) {
  const face = ctx.fillStyle;
  for (const [tone, down] of [
    ["#c9b795", size * 0.45],
    [face, 0],
  ] as const) {
    ctx.fillStyle = tone;
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + n;
      const far = size * (0.85 + noise(n, i, 45) * 0.6);
      ctx.lineTo(x + Math.cos(a) * far * 1.15, y + down + Math.sin(a) * far * 0.85);
    }
    ctx.closePath();
    ctx.fill();
  }
}
/** A torn mint leaf. */
function drawLeaf(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, turn: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.beginPath();
  ctx.moveTo(-size, 0);
  ctx.quadraticCurveTo(-size * 0.1, -size * 0.85, size, 0);
  ctx.quadraticCurveTo(-size * 0.1, size * 0.85, -size, 0);
  ctx.fill();
  ctx.strokeStyle = "rgba(214,240,190,.75)";
  ctx.lineWidth = Math.max(0.6, size * 0.09);
  ctx.beginPath();
  ctx.moveTo(-size * 0.85, 0);
  ctx.lineTo(size * 0.8, 0);
  ctx.stroke();
  ctx.restore();
}
/** What has been sprinkled or spooned over the food lying round (cx, cy); `unit` is the width of the pan or plate. */
function drawAdded(
  ctx: CanvasRenderingContext2D,
  list: readonly { id: BasicId; at: number }[],
  t: number,
  at: { cx: number; cy: number; rx: number; ry: number },
  unit: number,
  hot = true,
) {
  list.forEach(({ id, at: from }, k) => {
    const look = BASIC_LOOK[id];
    // (they lie there once the hand is over the pan)
    const seen = clamp((t - from - 260) / 380);
    if (seen <= 0) return;
    ctx.save();
    ctx.globalAlpha *= seen;
    const { bits, spoon } = look;
    if (id === "butter") drawButter(ctx, at, unit, hot ? clamp((t - from - 900) / 2600) : 0.12);
    if (bits)
      for (let n = 0; n < bits.n * seen; n++) {
        const a = noise(n, 41, k) * Math.PI * 2;
        const r = Math.sqrt(noise(n, 42, k));
        const size = Math.max(0.9, unit * bits.size * (0.75 + noise(n, 43, k) * 0.5));
        ctx.fillStyle = bits.colours[n % bits.colours.length]!;
        if (id === "feta" || id === "mint") {
          const [u, v] = [at.cx + Math.cos(a) * r * at.rx, at.cy + Math.sin(a) * r * at.ry];
          if (id === "feta") drawCrumb(ctx, u, v, size, n);
          else drawLeaf(ctx, u, v, size * 1.7, noise(n, 44, k) * 6);
          continue;
        }
        ctx.beginPath();
        ctx.ellipse(
          at.cx + Math.cos(a) * r * at.rx,
          at.cy + Math.sin(a) * r * at.ry,
          size * (bits.long ?? 1),
          size,
          (noise(n, 44, k) - 0.5) * (id === "oil" ? 0.4 : 2.6),
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
    if (spoon) {
      const x = at.cx + at.rx * (0.42 - k * 0.5);
      const y = at.cy + at.ry * 0.5;
      drawDollop(ctx, spoon, x, y, unit * 0.058 * (0.4 + 0.6 * seen), k);
    }
    ctx.restore();
  });
}
/** The middle of what is seen of the pool on a pan's bottom: the front rim hides the rest. */
const poolMiddle = ({ floor, mouth }: Pick<WareBox, "floor" | "mouth">) =>
  (floor.cy - floor.ry + Math.min(floor.cy + floor.ry, mouth.cy + mouth.ry)) / 2;
/** Oil, water, soy, stock, salt or spice going in: the bottle tips over the pan (or the plate). */
function drawPours(
  ctx: CanvasRenderingContext2D,
  art: StoveArt,
  m: StoveMotion,
  layout: StoveLayout,
  recipe: CookRecipe,
) {
  m.pours = m.pours.filter((p) => m.t - p.at < POUR_MS);
  for (const p of m.pours) {
    const dish = layout.plate;
    const over = { cx: dish.x + dish.w / 2, cy: dish.y + dish.h * 0.46 };
    // (the batter goes over the food in its tray, not into the hot oil)
    const dip =
      p.id === "batter"
        ? layout.trays[recipe.steps.findIndex((x) => x.kind === "food" && x.on === p.ware)]
        : undefined;
    const inTray = dip && { cx: dip.x + dip.w / 2, cy: dip.y + dip.h * 0.4 };
    const box = inTray
      ? {
          art: dip,
          bed: { ...inTray, rx: dip.w * 0.3, ry: dip.h * 0.15 },
          mouth: { ...inTray, rx: dip.w * 0.4, ry: dip.h * 0.2 },
        }
      : p.ware === "plate"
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
    const look = BASIC_LOOK[p.id];
    const shaken = look.pour === undefined;
    const w = Math.max(76, box.art.w * 0.24);
    const x = box.mouth.cx + box.mouth.rx * 0.5;
    const y = box.bed.cy - box.art.h * 0.42 - (1 - inOut) * 60;
    ctx.save();
    ctx.globalAlpha = inOut;
    ctx.translate(x, y);
    ctx.rotate(-inOut * (shaken ? 0.95 : 2.05) + (shaken ? Math.sin(m.t / 45) * 0.1 : 0));
    ctx.drawImage(im, -w / 2, -w / 2, w, w);
    ctx.restore();
    if (q < 0.22 || q > 0.8) continue;
    if (look.pour === undefined) {
      const tints = look.bits?.colours ?? ["#fff"];
      const size = clamp((look.bits?.size ?? 0.004) * box.art.w * 0.8, 1.8, 7);
      if (Math.random() < 0.8)
        puff(
          m,
          "fleck",
          box.bed.cx + (Math.random() - 0.5) * box.bed.rx * 1.9,
          box.bed.cy - box.art.h * 0.2,
          size,
          tints[Math.floor(Math.random() * tints.length)],
        );
      continue;
    }
    const mx = x - w * 0.42;
    const my = y + w * 0.2;
    // down to the pan's bottom, or to the top of what is in the pot already
    const deep = p.ware === "pot" && m.filled !== null;
    const land = {
      x: mx - w * 0.16,
      y: deep ? afloat(box.mouth, 1).cy : "floor" in box ? poolMiddle(box) : box.bed.cy,
    };
    const run = clamp((q - 0.22) / 0.12);
    const wide = w * (look.wide ? 0.15 : 0.075);
    drawStream(
      ctx,
      { x: mx, y: my },
      { x: land.x, y: my + (land.y - my) * ease(run) },
      wide,
      look.pour,
      CLEAR.has(p.id),
      m.t,
    );
    if (run >= 1 && (deep || !(m.born.size > m.plated.size)))
      for (const lag of [0, 0.5])
        drawRipple(ctx, land.x, land.y, wide * 3.4, (m.t / 420 + lag) % 1, rgbOf(look.pour));
  }
}

/** What runs or falls out of the bottle in the player's own hand. */
function drawHeldPour(ctx: CanvasRenderingContext2D, m: StoveMotion, layout: StoveLayout) {
  const p = m.pouring;
  if (!p) return;
  const look = BASIC_LOOK[p.id];
  const dish = layout.plate;
  const box = p.ware === "plate" ? null : layout.wares[p.ware];
  const ground =
    p.ground !== undefined
      ? p.ground
      : box
        ? p.ware === "pot" && m.filled !== null
          ? afloat(box.mouth, 1).cy
          : p.ware === "grill"
            ? box.bed.cy
            : poolMiddle(box)
        : dish.y + dish.h * 0.5;
  if (look.pour === undefined) {
    const tints = look.bits?.colours ?? ["#fff"];
    const size = clamp((look.bits?.size ?? 0.004) * (box?.art.w ?? dish.w) * 0.8, 1.8, 7);
    if (Math.random() < 0.85)
      puff(
        m,
        "fleck",
        p.x - p.w * 0.4 + (Math.random() - 0.5) * p.w * 0.5,
        p.y + p.w * 0.2,
        size,
        tints[Math.floor(Math.random() * tints.length)],
      );
    return;
  }
  const from = { x: p.x - p.w * 0.42, y: p.y + p.w * 0.2 };
  const to = { x: from.x - p.w * 0.1, y: Math.max(from.y + 14, ground) };
  const wide = p.w * (look.wide ? 0.15 : 0.075);
  drawStream(ctx, from, to, wide, look.pour, CLEAR.has(p.id), m.t);
  drawRipple(ctx, to.x, to.y, wide * 3.4, (m.t / 420) % 1, rgbOf(look.pour));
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
  /** How brown the slices of bread are (0 as cut, 2 golden; ovenStep.ts). */
  toast?: number | undefined;
};

function drawGrill({ ctx, art, state, m, calm, recipe }: StoveScene, box: WareBox) {
  const { art: b } = box;
  // the coals under the bars
  const flicker = calm ? 0.42 : 0.4 + Math.sin(m.t / 190) * 0.06 + Math.sin(m.t / 83) * 0.04;
  glow(ctx, b.x + b.w / 2, b.y + b.h * 0.34, b.w * 0.36, b.h * 0.27, "255,96,20", flicker);
  const items = state.hot.filter((h) => h.on === "grill").sort((x, y) => x.spot - y.spot);
  for (const i of items) {
    const spot = grillSpot(box, i.spot);
    const look = lookAt(recipe, i.step, i.food);
    const s = sheetOf(look);
    const w = b.w * (COOK_FOODS[i.food].turns ? s.size : Math.min(0.15, s.size * 0.85));
    const born = m.born.get(i.id);
    const fly = born && !calm ? clamp((m.t - born.at) / FLY_MS) : 1;
    let x = spot.x;
    let y = spot.y;
    if (born && fly < 1) {
      x = born.from.x + (spot.x - born.from.x) * ease(fly);
      y = born.from.y + (spot.y - born.from.y) * ease(fly) - Math.sin(fly * Math.PI) * 70;
    }
    if (m.hand?.item === i.id) {
      x += m.hand.x;
      y += m.hand.y;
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
    if (fly >= 1 && m.hand?.item !== i.id)
      shadow(ctx, spot.x, spot.y + w * 0.16, w * 0.56, w * 0.27, 0.6);
    if (COOK_FOODS[i.food].turns)
      drawPiece(
        ctx,
        art,
        look,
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
        const far = n === 0 ? 0 : Math.min(1, (b.w * 0.085) / (w * 0.95));
        drawPiece(
          ctx,
          art,
          look,
          n,
          seen,
          x + Math.cos(a) * w * 0.95 * far,
          y - hop + Math.sin(a) * w * 0.55 * far,
          w,
          (noise(i.id, n) - 0.5) * 0.9,
        );
      }
    const salted = m.salted.get(i.id);
    if (salted !== undefined)
      drawAdded(
        ctx,
        (m.added.get("grill") ?? []).filter((a) => a.at >= (born?.at ?? 0)),
        m.t,
        { cx: x, cy: y - hop, rx: w * 0.34, ry: w * 0.17 },
        b.w * 0.8,
      );
  }
  for (const i of items) {
    const spot = grillSpot(box, i.spot);
    const w0 = b.w * 0.29;
    dial(ctx, i, spot.x + w0 * 0.44, spot.y - w0 * 0.24, Math.max(13, b.w * 0.034), m.t);
  }
}

/** Food in water or a sauce goes soft and shiny, not brown. */
const stewed = (recipe: CookRecipe) => !!recipe.liquid && recipe.liquid !== "oil";
const oily = (added: readonly { id: BasicId; at: number }[], t: number) =>
  added.some((a) => a.id !== "butter" && filmOf([a], t));
const boiled = (brown: number) => (brown <= 2 ? brown * 0.55 : 1.1 + (brown - 2) * 1.9);

function drawPan({ ctx, art, state, m, calm, recipe }: StoveScene, ware: WareId, box: WareBox) {
  const { art: b, ring, mouth } = box;
  const wet = ware === "pot" ? recipe.liquid : undefined;
  // the liquid lifts the food from the bottom of the pot to its surface
  const level = wet && m.filled !== null ? ease(clamp((m.t - m.filled - 180) / 700)) : 0;
  const up = afloat(mouth, 1);
  const rise = (from: number, to: number) => from + (to - from) * level;
  const bed = {
    cx: box.bed.cx,
    cy: rise(box.bed.cy, up.cy),
    rx: rise(box.bed.rx, up.rx),
    ry: rise(box.bed.ry, up.ry),
  };
  const soft = ware === "pot" && stewed(recipe);
  if (ring) {
    put(ctx, art["burner"], ring);
    // the flame comes out from under the pan, all round its foot
    const flame = art["flame"];
    const foot = b.y + b.h;
    const cx = b.x + b.w * (ware === "pan" ? 0.355 : 0.5);
    shadow(ctx, cx, foot, b.w * 0.34, ring.h * 0.3, 0.6);
    if (flame) {
      // (it burns on its own burner, inside the grate)
      const w = ring.w * 0.86;
      const h = Math.min(w * 0.42, ring.h * 0.86);
      const frame = calm ? 0 : Math.floor(m.t / 110) % 3;
      ctx.drawImage(flame, frame * 480, 0, 480, 210, cx - w / 2, foot - h * 0.72, w, h);
      glow(ctx, cx, foot, w * 0.62, h * 0.5, "70,140,255", 0.28);
    }
  }
  const toss = m.tosses.get(ware);
  const tp = toss && !calm ? clamp((m.t - toss.at) / TOSS_MS) : 1;
  const lift = Math.sin(tp * Math.PI);
  const stuck = (state.still[ware] ?? 0) >= STICK_MS;
  const shake = stuck && !calm ? Math.sin(m.t / 28) * 1.6 : 0;
  ctx.save();
  // the pan jerks up and back under a toss
  const held = m.hand?.ware === ware ? m.hand : null;
  ctx.translate(shake + lift * b.w * 0.02 + (held?.x ?? 0), -lift * b.h * 0.07 + (held?.y ?? 0));
  put(ctx, art[ware], b);
  const warm = clamp((state.warm[ware] ?? 0) / HOT_MS);
  // what lies in the pan stays inside it
  ctx.save();
  ctx.beginPath();
  if (ware === "oven")
    ctx.rect(mouth.cx - mouth.rx, mouth.cy - mouth.ry, mouth.rx * 2, mouth.ry * 2);
  else ctx.ellipse(mouth.cx, mouth.cy, mouth.rx, mouth.ry, 0, 0, Math.PI * 2);
  if (tp >= 1) ctx.clip();
  const added = m.added.get(ware) ?? [];
  // (stirred: the sauce goes round with the spoon)
  const stir = ware === "pot" ? ((toss?.n ?? 0) + ease(tp) - (toss && !calm ? 1 : 0)) * 0.9 : 0;
  const creamAt = added.find((a) => PALE.has(a.id))?.at;
  /** 0-1: how far the stock has become a cream soup. */
  const creamy =
    wet !== "cream" ? 1 : creamAt === undefined ? 0 : clamp((m.t - creamAt - 300) / 1500);
  const film = level < 1 ? filmOf(added, m.t) : null;
  if (film && ware !== "oven")
    drawFilm(ctx, box.floor, film, m.t, warm, calm, {
      // (what has run out over the pan already)
      ...(oily(added, m.t) ? { cold: art["film-oil"], hot: art["film-oil-hot"] } : {}),
      ...(added.some((a) => a.id === "butter" && filmOf([a], m.t))
        ? { foam: art["film-butter"] }
        : {}),
    });
  if (wet && level > 0) {
    const surface = { mouth, level, t: m.t, heat: warm, stir, calm };
    if (wet === "cream" && creamy < 1)
      drawSurface(ctx, { ...surface, liquid: "broth", picture: art["soup-broth"] });
    if (creamy > 0)
      drawSurface(ctx, {
        ...surface,
        liquid: wet,
        alpha: creamy,
        ...(wet === "oil" || wet === "water"
          ? {
              picture: undefined,
              looks: {
                cold: art[`soup-${wet}`],
                hot: wet === "oil" ? art["soup-oil-hot"] : undefined,
              },
            }
          : { picture: art[`soup-${wet}`] }),
      });
    // (on the sauce, under the food)
    for (const a of added)
      if (PALE.has(a.id) && wet !== "cream")
        drawSwirl(ctx, mouth, level, [255, 243, 216], m.t - a.at - 260, calm);
  }
  if (ware === "oven")
    glow(
      ctx,
      mouth.cx,
      mouth.cy - mouth.ry * 0.5,
      mouth.rx * 1.2,
      mouth.ry * 1.5,
      "255,130,40",
      0.2 + warm * 0.42 + (calm ? 0 : Math.sin(m.t / 210) * 0.03),
    );
  // food lies on the bottom of the pan, in its own shade
  if (ware !== "oven" && level === 0 && state.hot.some((h) => h.on === ware))
    shadow(ctx, bed.cx, bed.cy + bed.ry * 0.7, bed.rx * 1.35, bed.ry * 1.5, 0.42);
  // what bakes, bakes in one of the kitchen's trays
  if (ware === "oven" && state.hot.some((h) => h.on === ware)) {
    const w = mouth.rx * 1.72;
    const h = w * 0.36;
    const y = mouth.cy + mouth.ry * 0.94 - h;
    put(ctx, art["tray"], { x: mouth.cx - w / 2, y, w, h });
    // (the cream of a gratin runs in between the slices)
    if (film)
      drawFilm(
        ctx,
        { cx: mouth.cx, cy: y + h * 0.46, rx: w * 0.39, ry: h * 0.26 },
        film,
        m.t,
        0,
        true,
      );
  }
  // what the food lies in: the pot's liquid, or a sauce that covers the pan
  const inside = wet && level > 0.5 ? (wet === "cream" && creamy < 0.5 ? "broth" : wet) : null;
  const under = inside
    ? {
        // (paler once cream is in it)
        c: mix(
          bodyOf(inside),
          [255, 236, 204],
          creamAt === undefined || inside === "cream" || inside === "broth"
            ? 0
            : 0.42 * clamp((m.t - creamAt - 400) / 1400),
        ),
        hide: hides(inside),
      }
    : film && film.solid > 0.7
      ? { c: film.c, hide: (film.solid - 0.4) * 0.9 }
      : film && ware !== "oven" && oily(added, m.t)
        ? // (it stands in the oil, not on it)
          { c: film.c, hide: 0.34 }
        : null;
  type Bit = { y: number; draw: () => void };
  const bits: Bit[] = [];
  const count = toss?.n ?? 0;
  for (const i of state.hot.filter((h) => h.on === ware)) {
    const look = lookAt(recipe, i.step, i.food);
    const s = sheetOf(look);
    const born = m.born.get(i.id);
    const now = heapSpots(i, look, bed, count);
    const was = tp < 1 ? heapSpots(i, look, bed, count - 1) : now;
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
        draw: () => {
          drawPiece(ctx, art, look, spot.n, brown, x, y, width, turn);
          const there = !born || calm || m.t - born.at - spot.n * 14 >= FLY_MS;
          if (under && there && tp >= 1) sink(ctx, x, y, width * 0.86, under.c, under.hide);
        },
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
    // rings where food falls in and where it is poured
    const at = surfaceOf(mouth, level);
    for (const i of state.hot.filter((h) => h.on === ware)) {
      const born = m.born.get(i.id);
      if (born && !calm)
        drawRipple(
          ctx,
          bed.cx,
          bed.cy,
          at.rx * 0.8,
          (m.t - born.at - FLY_MS * 0.7) / 900,
          bodyOf(wet),
        );
    }
  }
  const tone = added.reduce<string | undefined>((t, a) => BASIC_LOOK[a.id].tone ?? t, undefined);
  if (tone && level < 1 && state.hot.some((h) => h.on === ware)) {
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    // (a pan full of coconut milk is only tinted)
    const deep = film && film.solid > 0.9 ? 0.3 : 1;
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, `rgba(${tone},${0.62 * deep})`);
    g.addColorStop(0.8, `rgba(${tone},${0.42 * deep})`);
    g.addColorStop(1, `rgba(${tone},0)`);
    ctx.translate(bed.cx, bed.cy);
    ctx.scale(bed.rx * 1.25, bed.ry * 1.3);
    ctx.fillStyle = g;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  // (oil lies under the food, water and stock are the liquid itself)
  if (ware !== "oven" || state.hot.some((h) => h.on === ware))
    drawAdded(
      ctx,
      added.filter((a) => !isPoured(a.id) && a.id !== "salt" && a.id !== "sugar"),
      m.t,
      { cx: bed.cx, cy: bed.cy, rx: bed.rx * 0.95, ry: bed.ry * 0.95 },
      b.w * 0.8,
    );
  ctx.restore();
  ctx.restore();
  // one dial a food, in a row over the pan
  const cooking = state.hot.filter((h) => h.on === ware);
  const r = dialSize(b.w);
  const gap = r * 3.9;
  cooking.forEach((i, n) => {
    const look = lookAt(recipe, i.step, i.food);
    const x = mouth.cx + (n - (cooking.length - 1) / 2) * gap;
    const y = b.y - r * 1.15;
    ctx.fillStyle = "rgba(74,38,16,.94)";
    ctx.beginPath();
    ctx.roundRect(x - gap * 0.47, y - r * 1.12, gap * 0.94, r * 2.24, r * 1.12);
    ctx.fill();
    // (a light edge: some kitchens have dark walls)
    ctx.strokeStyle = "#f3dcae";
    ctx.lineWidth = Math.max(1.5, r * 0.12);
    ctx.stroke();
    drawPiece(
      ctx,
      art,
      look,
      1,
      (soft ? boiled : Number)(Math.min(2, browning(i.food, i.heat[0]))),
      x - gap * 0.2,
      y,
      Math.min(r * 1.75, (r * 1.6 * sheetOf(look).w) / sheetOf(look).h),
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
/** The slices of bread on the plate, by how many the dish has (ovenStep.ts `sliceCount`): how broad, and where (parts of its size, from its middle). */
const SLICES: Readonly<Record<number, readonly [w: number, at: readonly [number, number][]]>> = {
  1: [0.78, [[0, 0]]],
  2: [
    0.64,
    [
      [-0.1, -0.15],
      [0.08, 0.13],
    ],
  ],
  3: [
    0.45,
    [
      [-0.19, -0.14],
      [0.2, -0.11],
      [0, 0.18],
    ],
  ],
  4: [
    0.42,
    [
      [-0.12, -0.2],
      [0.18, -0.12],
      [-0.18, 0.1],
      [0.12, 0.17],
    ],
  ],
};
/** On a board the bread lies at the back, and the rest before it, not on it. */
const AT_THE_BACK: typeof SLICES = {
  2: [
    0.44,
    [
      [-0.14, -0.2],
      [0.16, -0.17],
    ],
  ],
  4: [
    0.34,
    [
      [-0.24, -0.13],
      [-0.08, -0.2],
      [0.1, -0.19],
      [0.25, -0.1],
    ],
  ],
};
const BESIDE: ReadonlySet<string> = new Set([
  "camp-family-antipasto-for-two",
  "camp-peach-cheddar-board",
]);
/** One slice, from the oven's own pictures (two looks across, four stages down; `slice-fresh` is never toasted). */
const SLICE = { w: 360, h: 258 };
function drawSlice(
  ctx: CanvasRenderingContext2D,
  im: HTMLImageElement | undefined,
  look: number,
  brown: number,
  x: number,
  y: number,
  w: number,
) {
  if (!im) return;
  const h = (w * SLICE.h) / SLICE.w;
  shadow(ctx, x + w * 0.02, y + h * 0.2, w * 0.52, h * 0.42, 0.4);
  const last = im.height < SLICE.h * 2 ? 0 : 3;
  const low = Math.min(last, Math.floor(brown));
  const cell = (stage: number) =>
    ctx.drawImage(
      im,
      (look % 2) * SLICE.w,
      stage * SLICE.h,
      SLICE.w,
      SLICE.h,
      x - w / 2,
      y - h / 2,
      w,
      h,
    );
  cell(low);
  if (low < last && brown - low > 0.02) {
    ctx.save();
    ctx.globalAlpha *= brown - low;
    cell(low + 1);
    ctx.restore();
  }
}

const spots = new WeakMap<CookRecipe, readonly Spot[]>();
/** How each piece of this dish lies on the plate, before and after it is tossed or arranged (plateSpots.ts); null for toast (it is laid slice by slice), and for a plate that goes to the board first. */
const spotsOf = (recipe: CookRecipe): readonly Spot[] | null => {
  const move = recipe.finish?.[0];
  if (!move || move === "garnish" || recipe.steps.some((s) => s.kind === "fresh" && s.base))
    return null;
  const known = spots.get(recipe);
  if (known) return known;
  const made = plateSpots(recipe, move, (look) => sheetOf(look).size, DISH.ry / DISH.rx);
  spots.set(recipe, made);
  return made;
};
/** Every piece on the plate: as it fell there, on its way while the spoon goes round or the tongs lay it out, and where it stays. */
function drawSpots({ ctx, art, state, m, layout, recipe, calm }: StoveScene, all: readonly Spot[]) {
  const b = layout.plate;
  const cx = b.x + b.w * 0.5;
  const cy = b.y + b.h * 0.48;
  const soft = stewed(recipe);
  const move = recipe.finish![0]!;
  const began = m.finish[0]?.at;
  const q = began === undefined ? 0 : calm ? 1 : clamp((m.t - began) / TOSS_PLATE_MS);
  const round = move === "toss" || move === "stir";
  // the plate's entries of each step: a step of two portions fills its pieces in two goes
  const entries = new Map<number, number[]>();
  state.plate.forEach((p, k) => entries.set(p.step, [...(entries.get(p.step) ?? []), k]));
  if (move === "skewer" && q > 0) {
    const sticks = 1 + Math.max(...all.filter((s) => s.z < 500).map((s) => Math.floor(s.z / 10)));
    ctx.save();
    ctx.globalAlpha *= clamp(q * 4);
    ctx.lineCap = "round";
    for (let s = 0; s < sticks; s++) {
      const v = (s - (sticks - 1) / 2) * (sticks === 3 ? 0.21 : 0.26);
      const end = (u: number) =>
        [cx + b.w * (u * 0.46 + v * 0.08), cy + b.h * (v - u * 0.16)] as const;
      for (const [colour, w] of [
        ["#8a5a2b", 0.017],
        ["#d9a868", 0.01],
      ] as const) {
        ctx.strokeStyle = colour;
        ctx.lineWidth = b.w * w;
        ctx.beginPath();
        ctx.moveTo(...end(-0.72));
        ctx.lineTo(...end(0.72));
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  // (until it is tossed, what fell last lies on top)
  const fell = (s: Spot) => entries.get(s.step)?.[s.portion] ?? 0;
  const drawn = [...all].sort((x, y) => (q > 0.45 ? x.z - y.z : fell(x) - fell(y)));
  drawn.forEach((s) => {
    const k = entries.get(s.step)?.[s.portion];
    if (k === undefined) return;
    const p = state.plate[k]!;
    const fly = m.plated.get(k);
    const f = fly && !calm ? clamp((m.t - fly.at) / FLY_MS) : 1;
    // one after the other under the tongs, all at once round the spoon
    const own = round ? q : clamp(q * 1.7 - 0.7 * (s.z >= 200 ? 1 : (s.n % 7) / 7));
    const e = ease(own);
    let [x0, y0] = [s.x0, s.y0];
    if (p.fresh && fly?.by) {
      // the few pieces of one go lie a little towards the place they were let fall, inside the rim
      const [u, v] = [(fly.from.x - cx) / b.w, (fly.from.y - cy) / b.h];
      const far = Math.max(1, Math.hypot(u, v) / 0.3);
      x0 = x0 * 0.92 + (u / far) * 0.1;
      y0 = y0 * 0.92 + (v / far) * 0.1;
    }
    let x = x0 + (s.x - x0) * e;
    let y = y0 + (s.y - y0) * e;
    if (round) {
      const a = e * Math.PI * 2;
      const [c, d] = [Math.cos(a), Math.sin(a)];
      [x, y] = [x * c - y * d, x * d + y * c];
      y -= Math.abs(Math.sin(own * Math.PI * 3 + s.n * 1.7)) * Math.sin(own * Math.PI) * 0.09;
    } else y -= Math.sin(own * Math.PI) * 0.14;
    let px = cx + b.w * x;
    let py = cy + b.h * y;
    if (f < 1 && fly) {
      px = fly.from.x + (px - fly.from.x) * ease(f);
      py = fly.from.y + (py - fly.from.y) * ease(f) - Math.sin(f * Math.PI) * 46;
    }
    const heat = p.quality >= 1 ? 2 : p.quality > 0.5 ? 2.2 : 2.45;
    const turn = s.turn0 + (s.turn - s.turn0) * e + (round ? Math.sin(own * Math.PI) * 0.9 : 0);
    drawPiece(
      ctx,
      art,
      s.look,
      s.n,
      p.fresh ? 0 : soft ? boiled(heat) : heat,
      px,
      py,
      // (a little smaller while they lie loose, so that they lie side by side)
      b.w * s.size * (0.76 + 0.24 * e),
      turn,
    );
  });
}
/** How far the spoon or the tongs are, 0-1 (1 when nothing is to be tossed or arranged and the garnish is on its way). */
const worked = ({ m, recipe, calm }: StoveScene): number => {
  if (recipe.finish?.[0] === "garnish") return m.finish.length ? 1 : 0;
  const at = m.finish[0]?.at;
  return at === undefined ? 0 : calm ? 1 : clamp((m.t - at) / TOSS_PLATE_MS);
};
/** Where the spoon is on its way round, and how far across the plate the tongs are. */
const SPOON_FROM = 2.4;
const TONGS = { from: -0.36, way: 0.72 } as const;
/** The spoon or the tongs over the plate. */
function drawTool({ ctx, art, m, layout, calm }: StoveScene) {
  const work = m.finish[0];
  // (in the player's own hand it is drawn over the canvas)
  if (calm || !work || work.move === "garnish" || m.work !== null) return;
  const b = layout.plate;
  const cx = b.x + b.w * 0.5;
  const cy = b.y + b.h * 0.48;
  const q = (m.t - work.at) / TOSS_PLATE_MS;
  const tool = finishTool(work.move);
  const im = art[tool];
  if (!im || q <= 0 || q >= 1) return;
  const spoon = tool === "tool-spoon";
  const h = b.w * 0.72;
  const w = (h * im.width) / im.height;
  // (its tip goes round with the food, or from place to place)
  const a = ease(q) * Math.PI * 2 + SPOON_FROM;
  const x = spoon ? cx + Math.cos(a) * b.w * 0.17 : cx + b.w * (TONGS.from + q * TONGS.way);
  const y = spoon
    ? cy + Math.sin(a) * b.h * 0.15
    : cy - Math.abs(Math.sin(q * Math.PI * 4)) * b.h * 0.2 + b.h * 0.05;
  ctx.save();
  ctx.globalAlpha *= clamp(Math.min(q, 1 - q) * 8);
  ctx.shadowColor = "rgba(40,18,4,.45)";
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 6;
  ctx.drawImage(im, x - w * (spoon ? 0.24 : 0.1), y - h * (spoon ? 0.82 : 0.95), w, h);
  ctx.restore();
}

let sheet: CanvasRenderingContext2D | null = null;
/** A spare sheet as big as a painted dish. */
const spare = (): CanvasRenderingContext2D | null => {
  if (!sheet) {
    const c = document.createElement("canvas");
    c.width = DISH.w;
    c.height = DISH.h;
    sheet = c.getContext("2d");
  }
  return sheet;
};
/**
 * THE DISH THE PLAYER MAKES IS THE DISH THAT IS SERVED (developer 2026-12-29: "it goes to this without even garnishing", "needs to match the final dish image"). Where the
 * spoon has been round, or the tongs have passed, the plate is the dish's own painting, still without its garnish; then the garnish falls on it, and nothing else changes.
 */
function drawMade(scene: StoveScene): void {
  const { ctx, art, m, layout, recipe, calm } = scene;
  const dish = art["dish"];
  const done = worked(scene);
  if (!dish || done <= 0) return;
  const b = layout.plate;
  const bare = art["bare"];
  const k = b.w / (DISH.rx * 2);
  const [x, y] = [b.x + b.w / 2 - DISH.cx * k, b.y + b.h / 2 - DISH.cy * k];
  const lay = (im: CanvasImageSource, row = 0, up = 0) =>
    ctx.drawImage(im, 0, row * DISH.h, DISH.w, DISH.h, x, y - up, DISH.w * k, DISH.h * k);
  const garnish = m.finish.find((f) => f.move === "garnish");
  const fall = !garnish ? 0 : calm ? 1 : clamp((m.t - garnish.at) / GARNISH_MS);
  if (done >= 1) {
    lay(dish);
    if (!bare || fall >= 1) return;
    const bits = sprinkled(garnishOf(recipe.id)!);
    // (chopped herbs settle on the food, a sprig drops in one piece)
    ctx.save();
    ctx.globalAlpha *= 1 - clamp(bits ? (fall - 0.55) / 0.45 : (fall - 0.8) / 0.2);
    lay(bare);
    ctx.restore();
    if (fall <= 0) return;
    if (bits) {
      drawSprinkle(scene, fall);
      return;
    }
    ctx.save();
    ctx.globalAlpha *= clamp(fall * 5);
    lay(bare, 1, (1 - fall * fall) * b.h * 0.7);
    ctx.restore();
    return;
  }
  const s = spare();
  if (!s) return;
  s.save();
  s.clearRect(0, 0, DISH.w, DISH.h);
  if (finishTool(recipe.finish![0]!) === "tool-spoon") {
    // behind the spoon, all the way round
    const way = ease(done) * (Math.PI * 2 + 0.5);
    const parts = 60;
    for (let n = 0; n < parts; n++) {
      const from = (n / parts) * Math.PI * 2;
      const seen = clamp((way - from) / 0.5);
      if (seen <= 0) break;
      s.globalAlpha = seen;
      s.beginPath();
      s.moveTo(DISH.cx, DISH.cy);
      s.arc(
        DISH.cx,
        DISH.cy,
        DISH.w,
        from + SPOON_FROM,
        from + SPOON_FROM + (Math.PI * 2) / parts + 0.004,
      );
      s.fill();
    }
  } else {
    const edge = DISH.cx + DISH.rx * 2 * (TONGS.from + done * (TONGS.way + 0.3) - 0.06);
    const g = s.createLinearGradient(edge - 46, 0, edge, 0);
    g.addColorStop(0, "#000");
    g.addColorStop(1, "transparent");
    s.fillStyle = g;
    s.fillRect(0, 0, DISH.w, DISH.h);
  }
  s.globalAlpha = 1;
  s.globalCompositeOperation = "source-in";
  s.drawImage(dish, 0, 0, DISH.w, DISH.h);
  if (bare) {
    s.globalCompositeOperation = "source-atop";
    s.drawImage(bare, 0, 0, DISH.w, DISH.h, 0, 0, DISH.w, DISH.h);
  }
  s.restore();
  lay(s.canvas);
}
/** Chopped herbs on their way down. */
function drawSprinkle({ ctx, art, layout, recipe }: StoveScene, q: number) {
  const g = garnishOf(recipe.id)!;
  const im = art[garnishPicture(g)];
  if (!im) return;
  const b = layout.plate;
  const heap = g === "chives";
  const count = heap ? 7 : 16;
  const w = b.w * (heap ? 0.085 : 0.055);
  const h = (w * im.height) / im.width;
  for (let n = 0; n < count; n++) {
    const own = clamp(q * 1.35 - 0.35 * noise(n, 71));
    const r = Math.sqrt((n + 0.5) / count);
    ctx.save();
    ctx.globalAlpha *= clamp(own * 5) * (1 - clamp((q - 0.7) / 0.3));
    ctx.translate(
      b.x + b.w * (0.5 + Math.cos(n * 2.4) * r * 0.28),
      b.y + b.h * (0.44 + Math.sin(n * 2.4) * r * 0.25) - (1 - own * own) * b.h * 0.7,
    );
    ctx.rotate(noise(n, 72) * 6);
    ctx.drawImage(im, -w / 2, -h / 2, w, h);
    ctx.restore();
  }
}

export function drawPlate(scene: StoveScene) {
  const { ctx, art, state, m, layout, recipe, calm, toast: brownness } = scene;
  const b = layout.plate;
  const bowl = recipe.bowl === true;
  shadow(ctx, b.x + b.w * 0.52, b.y + b.h * 0.86, b.w * 0.56, b.h * 0.26, 0.55);
  if (art["dish"] && worked(scene) >= 1) {
    drawMade(scene);
    return;
  }
  put(ctx, art["plate"], b);
  const cx = b.x + b.w * 0.5;
  const cy = b.y + b.h * 0.48;
  const cold = recipe.wares.length === 0;
  const grilled = recipe.wares.includes("grill");
  const beside = BESIDE.has(recipe.id);
  const bread = recipe.steps.some((s) => s.kind === "fresh" && s.base);
  /** What goes on the plate goes on the slices. */
  const toast = bread && !beside;
  const slices = sliceCount(recipe.id);
  const [sliceW, sliceAt] = (beside ? AT_THE_BACK : SLICES)[slices] ?? SLICES[3]!;
  const soft = stewed(recipe);
  /** What is laid round the plate: everything on a cold dish, the sides of a grilled one, the fresh things beside a cooked one. */
  const round = (step: number) => {
    const s = recipe.steps[step];
    if (!s || s.kind === "basic" || toast || (s.kind === "fresh" && s.base)) return false;
    if (s.kind === "fresh") return !ON_TOP.has(s.food) || (cold && recipe.steps.length <= 3);
    return grilled && !COOK_FOODS[s.food].turns;
  };
  const places = recipe.steps.map((_, i) => i).filter(round);
  if (bowl && state.plate.length && recipe.liquid) {
    const first = m.plated.get(0);
    const q = first && !calm ? clamp((m.t - first.at) / 600) : 1;
    const at = { cx, cy: cy + b.h * 0.02, rx: b.w * 0.35 * q, ry: b.h * 0.34 * q };
    drawSurface(ctx, {
      picture: art[`soup-${recipe.liquid}`],
      liquid: recipe.liquid,
      mouth: at,
      at,
      level: 1,
      t: m.t,
      heat: 0,
      stir: 0,
      calm: true,
    });
  }
  const plain = spotsOf(recipe);
  if (plain) {
    drawSpots(scene, plain);
    drawAdded(
      ctx,
      m.added.get("plate") ?? [],
      m.t,
      { cx, cy, rx: b.w * 0.24, ry: b.h * 0.21 },
      b.w,
      false,
    );
    drawMade(scene);
    drawTool(scene);
    return;
  }
  const meats = recipe.steps.reduce(
    (n, s) => n + (s.kind === "food" && COOK_FOODS[s.food].turns ? s.count : 0),
    0,
  );
  let laidMeat = 0;
  const seen = new Map<number, number>();
  state.plate.forEach((p, k) => {
    const look = lookAt(recipe, p.step, p.food);
    const s = sheetOf(look);
    const move = m.plated.get(k);
    const q = move && !calm ? clamp((m.t - move.at) / FLY_MS) : 1;
    const from = move?.from ?? { x: cx, y: cy };
    const place = (x: number, y: number) => ({
      x: from.x + (x - from.x) * ease(q),
      y: from.y + (y - from.y) * ease(q) - Math.sin(q * Math.PI) * 46,
    });
    const heat = p.quality >= 1 ? 2 : p.quality > 0.5 ? 2.2 : 2.45;
    const brown = p.fresh ? 0 : soft ? boiled(heat) : heat;
    if (COOK_FOODS[p.food].turns) {
      const n = laidMeat++;
      const at = place(
        cx + b.w * ((n - (meats - 1) / 2) * 0.12 - (places.length ? 0.05 : 0)),
        cy + b.h * (-0.1 + n * 0.05),
      );
      drawPiece(ctx, art, look, 0, brown, at.x, at.y, b.w * 0.42, -0.12 + n * 0.1);
      return;
    }
    const again = seen.get(p.step) ?? 0;
    seen.set(p.step, again + 1);
    const base = recipe.steps[p.step];
    if (base?.kind === "fresh" && base.base) {
      // as brown as the player took them out
      sliceAt.forEach(([u, v], n) => {
        const at = place(cx + b.w * u, cy + b.h * v);
        drawSlice(ctx, art[look], n, brownness ?? 2, at.x, at.y, b.w * sliceW);
      });
      return;
    }
    if (toast) {
      // (rubbed garlic goes to and fro on the warm slices and is gone: only its taste stays)
      const rubbed = base?.kind === "fresh" && !!base.warm && base.look === RUBBED;
      const rub = !rubbed ? 0 : move && !calm ? clamp((m.t - move.at - FLY_MS) / RUB_MS) : 1;
      if (rub >= 1) return;
      ctx.save();
      ctx.globalAlpha *= 1 - clamp((rub - 0.7) / 0.3);
      // the topping, a little on every slice
      const little = ON_TOP.has(p.food);
      const goes = base ? portionsOf(base) : 1;
      for (
        let n = 0;
        n < slices * Math.round((little ? 3 : 8) * Math.pow(sliceW / 0.45, 1.6));
        n++
      ) {
        if (n % goes !== again % goes) continue;
        // (every go puts a little on each slice)
        const [u, v] = sliceAt[Math.floor(n / goes) % sliceAt.length]!;
        const at = place(
          cx + b.w * (u + (noise(k, n, 21) - 0.5) * sliceW * 0.62),
          cy + b.h * (v - 0.03 + (noise(k, n, 22) - 0.5) * sliceW * 0.46),
        );
        const w = b.w * Math.min(0.15, s.size * (little ? 0.7 : 0.95));
        const sway = Math.sin(rub * Math.PI * 6) * b.w * sliceW * 0.16;
        drawPiece(ctx, art, look, n, brown, at.x + sway, at.y, w, (noise(k, n, 23) - 0.5) * 1.4);
      }
      ctx.restore();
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
    const wide = laid ? (cold ? (many === 1 ? 0.24 : 0.14) : 0.13) : p.fresh ? 0.14 : 0.25;
    const count = laid && !cold ? Math.min(s.heap, 6) : s.heap;
    // (never smaller than a finger's tip, never bigger than a third of the plate)
    const scale = cold ? (many > 3 ? 1.1 : 1.35) : laid ? 1.2 : 1.5;
    const size = b.w * Math.min(0.34, s.size * scale);
    if (!laid && !p.fresh && s.heap <= 2) {
      // whole fillets: side by side in the middle, a little apart from what lies round them
      for (let n = 0; n < count; n++) {
        const up = places.length ? 0.07 : 0.02;
        const at = place(cx + b.w * (n - (count - 1) / 2) * 0.2, cy + b.h * (n * 0.1 - 0.05 - up));
        drawPiece(ctx, art, look, n, brown, at.x, at.y, b.w * 0.33, -0.06);
      }
      return;
    }
    const goes = p.fresh && base ? portionsOf(base) : 1;
    for (let n = 0; n < count; n++) {
      if (n % goes !== again % goes) continue;
      const r = Math.sqrt(noise(k, n, 21 + again));
      const a = noise(k, n, 22 + again) * Math.PI * 2;
      const at = place(ox + Math.cos(a) * r * b.w * wide, oy + Math.sin(a) * r * b.h * wide * 0.85);
      const turn = (noise(k, n, 23) - 0.5) * (p.fresh ? 0.8 : 1.6);
      drawPiece(ctx, art, look, n, brown, at.x, at.y, size, turn);
    }
  });
  drawAdded(
    ctx,
    m.added.get("plate") ?? [],
    m.t,
    { cx, cy, rx: b.w * 0.24, ry: b.h * 0.21 },
    b.w,
    false,
  );
  drawMade(scene);
  drawTool(scene);
}

/** The painted kitchen: everything that stands still, drawn once for a layout. Its bands (wall, hob, the hob's front, worktop, cabinets) each fill their place between the lines. */
/** The shade of what stands on the worktop: dark at its foot, soft round it, longer on the side away from the window. */
function standsHere(ctx: CanvasRenderingContext2D, b: Box) {
  shadow(ctx, b.x + b.w * 0.54, b.y + b.h * 0.84, b.w * 0.62, b.h * 0.25, 0.4);
  shadow(ctx, b.x + b.w * 0.5, b.y + b.h * 0.965, b.w * 0.54, b.h * 0.07, 0.75);
}

export function drawRoom(
  ctx: CanvasRenderingContext2D,
  art: StoveArt,
  layout: StoveLayout,
  W: number,
  H: number,
  wide: boolean,
) {
  const { back, edge, counter, front, scale, left, spare } = layout.line;
  ctx.fillStyle = "#6b4326";
  ctx.fillRect(0, 0, W, H);
  const room = art["room"];
  if (room) {
    const [far, near, end, lip] = STATION[wide ? "wide" : "tall"].lines;
    const h = room.height;
    const k = room.width / (STATION[wide ? "wide" : "tall"].w * scale);
    const y = [0, back, edge, counter, front, H].map(Math.round);
    // (the wall is never stretched: what does not fit goes off the top)
    // (nor are the cabinets: what does not fit goes off the bottom)
    const cut = Math.min(h, lip * h + (H - front) * k);
    const from = [Math.max(0, far * h - back * k), far * h, near * h, end * h, lip * h, cut];
    for (let i = 0; i < 5; i++)
      ctx.drawImage(
        room,
        -left * k,
        from[i]!,
        W * k,
        from[i + 1]! - from[i]!,
        0,
        y[i]!,
        W,
        y[i + 1]! - y[i]!,
      );
  }
  for (const r of spare) put(ctx, art["burner"], r);
  for (const w of ["grill", "oven"] as const) {
    const box = layout.wares[w];
    if (!box) continue;
    const b = box.art;
    standsHere(ctx, b);
    if (w === "grill") put(ctx, art["grill"], b);
  }
  if (layout.solo) {
    standsHere(ctx, layout.solo);
    put(ctx, art["solo"], layout.solo);
  }
  // upright, the worktop lies in the shade of the hob's front (the wide room has the hob's shadow painted in)
  const g = ctx.createLinearGradient(0, counter, 0, counter + 16);
  g.addColorStop(0, "rgba(24,10,2,.34)");
  g.addColorStop(1, "rgba(24,10,2,0)");
  ctx.fillStyle = g;
  if (!wide && !layout.table) ctx.fillRect(0, counter, W, 16);
  const c = layout.mat;
  shadow(ctx, c.x + c.w / 2, c.y + c.h * 0.9, c.w * 0.54, c.h * 0.16, 0.45);
  put(ctx, art["cloth"], c);
}

export function drawStove(scene: StoveScene, W: number, H: number) {
  const { ctx, layout, recipe, state, m, calm } = scene;
  ctx.clearRect(0, 0, W, H);
  breathe(m, state, layout, calm, m.filled !== null && recipe.liquid !== "oil");
  const carried = m.hand?.ware;
  for (const w of recipe.wares) {
    const box = layout.wares[w];
    if (!box || w === carried) continue;
    if (w === "grill") drawGrill(scene, box);
    else drawPan(scene, w, box);
  }
  drawPlate(scene);
  // (a pan on its way to the plate is over it)
  if (carried && layout.wares[carried]) drawPan(scene, carried, layout.wares[carried]);
  drawPuffs(ctx, scene.art, m);
  drawPours(ctx, scene.art, m, layout, recipe);
  drawHeldPour(ctx, m, layout);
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
