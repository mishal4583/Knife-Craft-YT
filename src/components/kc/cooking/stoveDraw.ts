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
  dippedStep,
  downPhase,
  phaseOf,
  RUBBED,
  pictureOf,
  portionsOf,
  trayPictureOf,
  upHeat,
  type BasicId,
  type CookFoodId,
  type CookPhase,
  type CookRecipe,
  type CookState,
  type HotItem,
  type Liquid,
  type WareId,
} from "@/game/cooking/cookLine";
import { finishTool, garnishOf, garnishPicture, type FinishMove } from "@/game/cooking/finishing";
import { isSpooned } from "@/game/cooking/hands";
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

const BASE = import.meta.env?.BASE_URL ?? "/"; // (no env in the QA scripts)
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
/** What the hand takes of a basic: a spoonful, a sprig, or the bottle itself. */
export const inHand = (id: BasicId): string =>
  isSpooned(id) ? `spoon-of-${id}` : id === "thyme" ? "garnish-thyme" : `basic-${id}`;
/** The bowl while its spoon is in the hand (cheese has none). */
export const bareUrl = (id: BasicId): string =>
  cookUrl(isSpooned(id) && id !== "parmesan" && id !== "feta" ? `bare-${id}` : `basic-${id}`);
/** The spoon's picture (scripts/make-cook-hand-art.py): where its bowl is and where the hand holds it, how far it tips; and so where the bowl is, from the hand, in widths. */
export const SPOON = {
  ratio: 280 / 352,
  bowl: [0.244, 0.329],
  grip: [0.75, 0.72],
  tip: -22,
} as const;
const SPOON_BOWL = (() => {
  const a = (SPOON.tip * Math.PI) / 180;
  const x = SPOON.bowl[0] - SPOON.grip[0];
  const y = (SPOON.bowl[1] - SPOON.grip[1]) * SPOON.ratio;
  return { x: x * Math.cos(a) - y * Math.sin(a), y: x * Math.sin(a) + y * Math.cos(a) };
})();
/** The bowl of a tipped spoon `size` wide that is held at (x, y). */
export const spoonBowl = (x: number, y: number, size: number) => ({
  x: x + SPOON_BOWL.x * size,
  y: y + SPOON_BOWL.y * size,
});
export const spoonSize = (pan: number): number => Math.min(180, Math.max(92, pan * 0.34));
/** The finished dish on its plate: the very painting the guest is served, or null for a dish without one (and for meat that is still to be cut). */
export const finishedUrl = (recipe: CookRecipe): string | null =>
  recipe.carve || !dishArtUrl(recipe.id) ? null : cookUrl(`dish/${recipe.id}`);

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
  // in the fryer
  "onion-sliced-battered": [150, 6, 0.24],
  "zucchini-battered": [112, 8, 0.17],
  "zucchini-sticks-battered": [112, 9, 0.18],
  "salmon-strip-battered": [150, 4, 0.27],
  "sweetpotato-slice-battered": [112, 5, 0.18],
  "broccoli-battered": [112, 5, 0.18],
  "carrot-sticks-battered": [112, 6, 0.18],
  "apple-slice-battered": [112, 7, 0.19],
  "potato-sticks": [112, 13, 0.17],
  "sweetpotato-sticks": [112, 13, 0.17],
  churro: [150, 5, 0.29],
  croquette: [112, 7, 0.19],
  samosa: [150, 4, 0.27],
  springroll: [150, 5, 0.28],
  empanada: [150, 4, 0.28],
  falafel: [112, 8, 0.17],
  fishcake: [112, 5, 0.2],
  "chicken-cube-battered": [112, 8, 0.17],
  "chicken-cube-crisp": [112, 8, 0.17],
  "chicken-cube-glazed": [112, 8, 0.17],
  "chicken-cube-sweetsour": [112, 8, 0.17],
  fennel: [112, 3, 0.18],
};
/** A whole steak or breast: one look, laid level. */
const WHOLE: Sheet = { w: 248, h: 172, cols: 1, heap: 1, size: 0.295 };
/** A tortilla (stages one under the other). */
const TORTILLA: Sheet = { w: 380, h: 228, cols: 1, heap: 1, size: 0.3 };
const PIECE = [112, 8, 0.15] as const;
/** One slice off a steak, a breast or a fillet that was cooked whole (make-bugs2-art.py `slices`). */
const CUT_MEAT = /^(steak|chicken|salmon)-slice$/;
/** ... and off what was baked in pastry (make-new-dishes-extra.py `slice_of`). */
const CUT_PASTRY = /^(wellington|croute)-slice$/;
export const sheetOf = (picture: string): Sheet => {
  if (CUT_MEAT.test(picture)) return { w: 200, h: 200, cols: 1, heap: 5, size: 0.3 };
  if (CUT_PASTRY.test(picture)) return { w: 200, h: 200, cols: 1, heap: 3, size: 0.4 };
  if (picture === "steak" || picture === "chicken" || picture === "cutlet") return WHOLE;
  if (picture === "tortilla") return TORTILLA;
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
  ...["burner", "cloth", ...recipe.wares.filter((w) => w !== "oven" && w !== "fryer")].map(
    (name) => ({ name, url: kitchenUrl(kitchen, name) }),
  ),
  ...[
    ...new Set([
      "steam",
      "smoke",
      "plate",
      "flame",
      ...(recipe.wares.includes("oven") ? ["oven"] : []),
      ...(recipe.wares.includes("fryer") ? ["eq-fryer", "eq-basket"] : []),
      ...(recipe.liquid && !recipe.wares.includes("fryer") ? [`soup-${recipe.liquid}`] : []),
      ...(recipe.liquid === "oil" && !recipe.wares.includes("fryer") ? ["soup-oil-hot"] : []),
      // the light on the oil in a pan, cold and hot, and butter that foams
      ...recipe.steps.flatMap((s) =>
        s.kind !== "basic" || s.on === "pot" || s.on === "plate" || s.on === "fryer"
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
    s.kind === "basic" ? [{ name: inHand(s.id), url: cookUrl(inHand(s.id)) }] : [],
  ),
  ...(recipe.steps.some((s) => s.kind === "basic" && isSpooned(s.id))
    ? [{ name: "spoon", url: cookUrl("spoon") }]
    : []),
  ...(recipe.wares.includes("oven") ? [{ name: "tray", url: kitchenUrl(kitchen, "tray") }] : []),
  // the button that finishes the plate: the spoon or the tongs, and the garnish
  ...(recipe.finish ?? []).map((move) => ({
    name: finishTool(move),
    url: cookUrl(finishTool(move)),
  })),
  ...(recipe.finish && garnishOf(recipe.id)
    ? [{ name: "garnish", url: cookUrl(garnishPicture(garnishOf(recipe.id)!)) }]
    : []),
  ...(finishedUrl(recipe) ? [{ name: "dish", url: finishedUrl(recipe)! }] : []),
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
    ...recipe.steps.flatMap((s) => (s.kind === "basic" ? [basicUrl(s.id), bareUrl(s.id)] : [])),
    ...STEP_ART.map(stepArt),
    kitchenUrl(kitchen, "tray"),
    kitchenUrl(kitchen, "bell"),
  ])
    new Image().src = url;
}

/** The dish's own list of pictures. */
export const loadStoveArt = (
  recipe: CookRecipe,
  kitchen: number,
  wide: boolean,
  done: () => void,
  late: () => void,
): StoveArt => loadPictures(stovePictures(recipe, kitchen, wide), done, late);
/** A picture that does not come is asked for this many times more. */
const PICTURE_TRIES = 3;
/** `done` once every picture is in; `late` for each one that comes after the player has been let in already. */
export function loadPictures(
  wanted: readonly { name: string; url: string }[],
  done: () => void,
  late: () => void,
): StoveArt {
  const art: StoveArt = {};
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
    // (a picture lost on a weak connection is asked for again: without this the dish was cooked with no kitchen behind it)
    let tries = 0;
    im.onerror = () => {
      tries += 1;
      if (tries > PICTURE_TRIES) return one();
      window.setTimeout(() => (im.src = url), 700 * tries);
    };
    im.src = url;
  }
  return art;
}

type Point = { x: number; y: number };
type Puff = {
  kind: "steam" | "smoke" | "drop" | "spark" | "fleck";
  /** A fleck's colour, and where it lands. */
  tint?: string;
  to?: Point;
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
  /** When "Toss & garnish" was tapped (finishing.ts). */
  finish: number | null;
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
    /** It is a spoon: (x, y) is its bowl. */
    spoon?: true;
  } | null;
};

export const newMotion = (): StoveMotion => ({
  t: 0,
  finish: null,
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
});

/** Every frame: what is held follows the finger, what was let go glides home. */
export function moveHand(m: StoveMotion, dt: number) {
  const h = m.hand;
  if (h) {
    const k = 1 - Math.exp(-dt / 45);
    h.x += (h.to.x - h.x) * k;
    h.y += (h.to.y - h.y) * k;
    if (!h.to.x && !h.to.y && Math.hypot(h.x, h.y) < 0.5) m.hand = null;
  }
}

export const FLY_MS = 380;
/** Garlic rubbed on the warm toast. */
const RUB_MS = 1100;
export const FLIP_MS = 420;
export const TOSS_MS = 620;
const POUR_MS = 950;
/** A spoonful is slower: it comes over the pan, is shaken out there, and goes back (developer 2026-12-31: "it goes too fast and not even visible properly"). */
const SPOON_MS = 2100;
export const pourMs = (id: BasicId): number =>
  isSpooned(id) || id === "thyme" ? SPOON_MS : POUR_MS;
/** How long a grain is in the air. */
const FALL_MS = 620;

/** The pieces of one tray do not leave it at the same moment. */
const SPILL_MS = 170;
/** The plate turns into the finished dish. */
export const FINISH_MS = 420;
/** The one tap that finishes the plate: at once, or when the last food has landed. */
export function touch(m: StoveMotion, calm: boolean) {
  const landed = Math.max(0, ...[...m.plated.values()].map((p) => p.at + FLY_MS + SPILL_MS));
  m.finish = calm ? m.t : Math.max(m.t, landed);
}
/** The last touch is done and the bell lights up: a cooked dish steams. */
export function finishDish(m: StoveMotion, plate: Box, calm: boolean, warm: boolean) {
  if (m.dish !== null) return;
  m.dish = calm ? m.t : m.finish !== null ? m.finish + FINISH_MS : m.t + FLY_MS + 120;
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
export function noise(a: number, b: number, c = 0): number {
  const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return s - Math.floor(s);
}
export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const ease = (p: number) => 1 - (1 - p) ** 3;

/** 0 raw, 1 cooking, 2 golden, 3 burnt, and everything between. */
export function browning(food: CookFoodId, heat: number): number {
  const f = COOK_FOODS[food];
  if (heat < f.cookMs) return (heat / f.cookMs) ** 0.8 * 1.45;
  const g = heat - f.cookMs;
  if (g < f.goldenMs) return 1.45 + clamp(g / Math.min(900, f.goldenMs)) * 0.55;
  return 2 + clamp((g - f.goldenMs) / f.overMs);
}

export function drawPiece(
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

export function shadow(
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

export function glow(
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

export const put = (ctx: CanvasRenderingContext2D, im: HTMLImageElement | undefined, b: Box) => {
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
  drawDial(ctx, phase, p, x, y, r, t);
}
/** `p`: how much of it is filled, 0-1. */
export function drawDial(
  ctx: CanvasRenderingContext2D,
  phase: CookPhase,
  p: number,
  x: number,
  y: number,
  r: number,
  t: number,
) {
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
export function heapSpots(
  i: Pick<HotItem, "id">,
  look: string,
  bed: WareBox["bed"],
  tosses: number,
) {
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

export function puff(
  m: StoveMotion,
  kind: Puff["kind"],
  x: number,
  y: number,
  size: number,
  tint?: string,
  to?: Point,
) {
  const r = Math.random; // looks only: nothing the rules read
  const fast = kind === "drop" || kind === "spark";
  m.puffs.push({
    kind,
    x,
    y,
    vx: (r() - 0.5) * (fast ? 0.16 : 0.018),
    vy: fast ? -0.1 - r() * 0.13 : -0.035 - r() * 0.025,
    born: m.t,
    life: kind === "fleck" ? FALL_MS + r() * 180 : fast ? 480 : 1500 + r() * 700,
    size,
    ...(tint ? { tint } : {}),
    ...(to ? { to } : {}),
  });
}

/** Opens a dish whose pictures are late: after 6 s without the small ones, after 20 s without its room. Returns its stop. */
export function openLate(hasRoom: () => boolean, go: () => void): () => void {
  let left = 20_000 - 6000;
  let timer = 0;
  const look = () => {
    if (hasRoom() || left <= 0) return go();
    left -= 300;
    timer = window.setTimeout(look, 300);
  };
  timer = window.setTimeout(look, 6000);
  return () => window.clearTimeout(timer);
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

export function drawPuffs(ctx: CanvasRenderingContext2D, art: StoveArt, m: StoveMotion) {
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
    } else if (p.kind === "fleck" && p.to) {
      // a grain falls faster and faster, and lies where it lands; a dark edge shows white salt on pale food
      const gx = p.x + (p.to.x - p.x) * q;
      const gy = p.y + (p.to.y - p.y) * q * q;
      ctx.beginPath();
      ctx.arc(gx, gy + p.size * 0.35, p.size * 1.12, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(48,22,6,.5)";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(gx, gy, p.size, 0, Math.PI * 2);
      ctx.fillStyle = p.tint ?? "#fff";
      ctx.fill();
    } else {
      const y = p.y + p.vy * age + 0.00038 * age * age;
      ctx.fillStyle =
        p.kind === "drop"
          ? `rgba(255,214,92,${1 - q})`
          : p.kind === "spark"
            ? `rgba(255,150,40,${1 - q})`
            : "#fff";
      ctx.beginPath();
      ctx.arc(x, y, p.size * (1 - q * 0.4), 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawWords(ctx: CanvasRenderingContext2D, m: StoveMotion) {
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
  salt: { bits: { n: 34, size: 0.0068, colours: ["#ffffff", "#f1f4f6"] } },
  pepper: { bits: { n: 34, size: 0.0066, colours: ["#2a1a10", "#4b3020"] } },
  soy: {
    pour: "#46200e",
    bits: { n: 16, size: 0.009, colours: ["#4a220eb3"], long: 1.3 },
    tone: "150,82,40",
  },
  water: { pour: "#cbe9f6", wide: true },
  stock: { pour: "#e2a546", wide: true },
  spice: { bits: { n: 34, size: 0.006, colours: ["#d9730f", "#f0a01f"] }, tone: "255,186,70" },
  // (drawn as pats of its own, drawButter)
  butter: { tone: "255,226,130" },
  honey: {
    pour: "#f2a21c",
    bits: { n: 14, size: 0.011, colours: ["#f5a623b8"], long: 1.5 },
    tone: "240,168,70",
  },
  sugar: { bits: { n: 34, size: 0.0062, colours: ["#ffffff", "#fbf3e4"] } },
  vinegar: { pour: "#f0e8c4", bits: { n: 10, size: 0.007, colours: ["#fff6d499"], long: 1.3 } },
  cream: { pour: "#fff4dc", wide: true, spoon: "#fff6e2" },
  coconutmilk: { pour: "#fffdf4", wide: true, spoon: "#fffdf4" },
  sesameoil: { pour: "#b4601c", bits: { n: 12, size: 0.008, colours: ["#c26a1eb3"], long: 1.3 } },
  sesame: { bits: { n: 34, size: 0.0072, colours: ["#f6dfa8", "#ecc983"], long: 1.7 } },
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
  thyme: { bits: { n: 24, size: 0.0076, colours: ["#5c7a34", "#7c9950"], long: 1.9 } },
  oregano: { bits: { n: 30, size: 0.0072, colours: ["#6b7a34", "#8a9448"], long: 1.5 } },
  mustard: { pour: "#d9a520", spoon: "#e0ae2c" },
  mayo: { pour: "#fff3cf", spoon: "#fff3cf" },
  paprika: { bits: { n: 34, size: 0.006, colours: ["#b8321a", "#d4522a"] } },
  cumin: { bits: { n: 24, size: 0.0066, colours: ["#6d4320", "#8f5d30"], long: 2 } },
  parmesan: { bits: { n: 18, size: 0.013, colours: ["#fff0c0", "#f6dd98"], long: 1.9 } },
  feta: { bits: { n: 13, size: 0.019, colours: ["#fffdf6", "#f3ecdc"], long: 1.2 } },
  batter: { pour: "#fbe3ae", wide: true },
  beans: { bits: { n: 11, size: 0.02, colours: ["#f6e6c4", "#ecd6a6"], long: 1.7 } },
  mint: { bits: { n: 9, size: 0.021, colours: ["#4f9a4a", "#6db35c"], long: 1.8 } },
  yogurt: { pour: "#ffffff", spoon: "#fffefa" },
  chilliflakes: { bits: { n: 24, size: 0.0082, colours: ["#c62a18", "#e2571f"], long: 1.5 } },
  tahini: { pour: "#d9b27a", spoon: "#e2bf8a" },
  miso: {
    pour: "#b9792f",
    bits: { n: 10, size: 0.011, colours: ["#b9792fb3"], long: 1.4 },
    tone: "206,148,78",
  },
  lemonjuice: { pour: "#fbe98a", bits: { n: 10, size: 0.007, colours: ["#fdeea099"], long: 1.3 } },
  egg: { pour: "#f5b62c", wide: true },
  beatenegg: { pour: "#f7c542", wide: true },
  olives: { bits: { n: 7, size: 0.024, colours: ["#2c1f2e", "#43304a"], long: 1.25 } },
  rice: { bits: { n: 70, size: 0.011, colours: ["#fffaf0", "#f3ead8"], long: 2.1 } },
  crumbs: { bits: { n: 50, size: 0.008, colours: ["#e9b766", "#d99b45"], long: 1.3 } },
  chips: { bits: { n: 9, size: 0.03, colours: ["#eeb54a", "#dd9a2e"], long: 1.3 } },
  milk: { pour: "#fffdf6", wide: true },
  chocolate: { pour: "#4a2312", spoon: "#4f2614" },
  custard: { pour: "#f7dd8a", wide: true },
  meringue: { spoon: "#fffdf8" },
  dough: {},
  pastry: {},
  tortilla: {},
  ice: {},
  stickyrice: {},
  roll: {},
  eggnoodles: {},
  seaweed: {},
  crepebatter: { pour: "#f6e3b2", wide: true },
  rounds: {},
  springwrap: {},
  dumplingwrap: {},
  filo: {},
  sweetsour: { pour: "#d8481c", spoon: "#d8481c", tone: "232,110,52" },
  corndough: {},
  chickpeas: { bits: { n: 26, size: 0.042, colours: ["#e8bd72", "#d9a552"], long: 1.1 } },
  peanut: { pour: "#b9783a", spoon: "#bf7e3e", tone: "206,148,88" },
  ricenoodles: {},
  greencurry: { pour: "#6f8f2c", spoon: "#6f8f2c", tone: "168,182,84" },
  glassnoodles: {},
  ricecakes: {},
  chillipaste: { pour: "#a31c10", spoon: "#a31c10", tone: "222,92,56" },
  curryblock: { bits: { n: 5, size: 0.03, colours: ["#8a5a22", "#a06c2c"], long: 1.3 } },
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
/** Salt and sugar are seen where they fell, and melt away in a hot pan. */
const MELTS: ReadonlySet<BasicId> = new Set(["salt", "sugar"]);
const MELT_MS = 3200;
/** What has been sprinkled or spooned over the food lying round (cx, cy); `unit` is the width of the pan or plate. */
export function drawAdded(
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
    const strewn = pourMs(id) === SPOON_MS;
    const seen = clamp((t - from - 260) / (strewn ? 1000 : 380));
    if (seen <= 0) return;
    const gone = hot && MELTS.has(id) ? clamp((t - from - MELT_MS) / 1800) : 0;
    if (gone >= 1) return;
    ctx.save();
    ctx.globalAlpha *= (strewn ? 1 : seen) * (1 - gone);
    const { bits, spoon } = look;
    if (id === "butter") drawButter(ctx, at, unit, hot ? clamp((t - from - 900) / 2600) : 0.12);
    if (bits)
      for (let n = 0; n < bits.n * seen; n++) {
        const a = noise(n, 41, k) * Math.PI * 2;
        const r = Math.sqrt(noise(n, 42, k));
        const size = Math.max(
          strewn ? 1.1 : 0.9,
          unit * bits.size * (0.75 + noise(n, 43, k) * 0.5),
        );
        if (strewn && id !== "feta") {
          ctx.fillStyle = "rgba(48,22,6,.42)";
          ctx.beginPath();
          ctx.ellipse(
            at.cx + Math.cos(a) * r * at.rx + size * 0.2,
            at.cy + Math.sin(a) * r * at.ry + size * 0.55,
            size * (bits.long ?? 1) * 1.05,
            size * 1.05,
            (noise(n, 44, k) - 0.5) * 2.6,
            0,
            Math.PI * 2,
          );
          ctx.fill();
        }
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
      drawDollop(
        ctx,
        spoon,
        x,
        y,
        unit * (id === "meringue" ? 0.15 : 0.058) * (0.4 + 0.6 * seen),
        k,
      );
    }
    ctx.restore();
  });
}
/** The middle of what is seen of the pool on a pan's bottom: the front rim hides the rest. */
const poolMiddle = ({ floor, mouth }: Pick<WareBox, "floor" | "mouth">) =>
  (floor.cy - floor.ry + Math.min(floor.cy + floor.ry, mouth.cy + mouth.ry)) / 2;
/** Grains on their way from the spoon (or the sprig) into the food. */
function strew(
  m: StoveMotion,
  id: BasicId,
  from: Point,
  spread: number,
  bed: WareBox["bed"],
  unit: number,
) {
  const bits = BASIC_LOOK[id].bits;
  const tints = bits?.colours ?? ["#fff"];
  const size = clamp((bits?.size ?? 0.005) * unit * 0.9, 1.6, 7);
  if (m.puffs.length > 260 || Math.random() > 0.8) return;
  const a = Math.random() * Math.PI * 2;
  const r = Math.sqrt(Math.random());
  puff(
    m,
    "fleck",
    from.x + (Math.random() - 0.5) * spread,
    from.y,
    size * (0.8 + Math.random() * 0.4),
    tints[Math.floor(Math.random() * tints.length)],
    { x: bed.cx + Math.cos(a) * r * bed.rx * 0.95, y: bed.cy + Math.sin(a) * r * bed.ry * 0.95 },
  );
}
/** The spoon, held at (x, y) and tipped by `tip` degrees: full, or as much of it as is left. */
function drawSpoon(
  ctx: CanvasRenderingContext2D,
  art: StoveArt,
  id: BasicId,
  x: number,
  y: number,
  size: number,
  tip: number,
  left: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((tip * Math.PI) / 180);
  const box = {
    x: -size * SPOON.grip[0],
    y: -size * SPOON.ratio * SPOON.grip[1],
    w: size,
    h: size * SPOON.ratio,
  };
  put(ctx, art["spoon"], box);
  ctx.globalAlpha *= left;
  put(ctx, art[inHand(id)], box);
  ctx.restore();
}
/** Oil, water, soy, stock, salt or spice going in: the bottle tips over the pan (or the plate). */
export function drawPours(
  ctx: CanvasRenderingContext2D,
  art: StoveArt,
  m: StoveMotion,
  layout: StoveLayout,
  recipe: CookRecipe,
) {
  m.pours = m.pours.filter((p) => m.t - p.at < pourMs(p.id));
  for (const p of m.pours) {
    const dish = layout.plate;
    const over = { cx: dish.x + dish.w / 2, cy: dish.y + dish.h * 0.46 };
    // (the batter goes over the food in its tray, not into the hot oil)
    const dip = p.id === "batter" ? layout.trays[dippedStep(recipe, p.ware)] : undefined;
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
    const im = art[inHand(p.id)];
    if (!box || !im) continue;
    const q = (m.t - p.at) / pourMs(p.id);
    const inOut = q < 0.2 ? ease(q / 0.2) : q > 0.8 ? 1 - ease((q - 0.8) / 0.2) : 1;
    const look = BASIC_LOOK[p.id];
    const shaken = look.pour === undefined;
    const tall = "foot" in box ? box.foot - box.art.y : box.art.h;
    if (isSpooned(p.id)) {
      // only the spoon comes: it goes to and fro over the food and is empty at the end
      const size = spoonSize(box.art.w);
      const work = clamp((q - 0.2) / 0.55);
      const sway = shaken ? Math.sin(m.t / 150) * box.bed.rx * 0.3 : 0;
      const at = {
        x: box.bed.cx + box.bed.rx * 0.1 + sway,
        y: box.bed.cy - tall * 0.5 - 16 - (1 - inOut) * 50,
      };
      const hand = { x: at.x - SPOON_BOWL.x * size, y: at.y - SPOON_BOWL.y * size };
      ctx.save();
      ctx.globalAlpha = inOut;
      const jog = shaken && work > 0 && work < 1 ? Math.sin(m.t / 38) * 4 : 0;
      drawSpoon(ctx, art, p.id, hand.x, hand.y, size, SPOON.tip * inOut + jog, 1 - work ** 1.5);
      ctx.restore();
      if (work <= 0 || work >= 1) continue;
      const from = { x: at.x - size * 0.05, y: at.y + size * 0.1 };
      if (shaken) strew(m, p.id, from, size * 0.24, box.bed, box.art.w);
      else if (look.pour) {
        const to = { x: from.x - 4, y: from.y + (box.bed.cy - from.y) * ease(clamp(work / 0.2)) };
        drawStream(ctx, from, to, size * 0.075, look.pour, false, m.t);
      }
      continue;
    }
    const w = Math.max(76, box.art.w * 0.24);
    const x = box.mouth.cx + box.mouth.rx * 0.5;
    const y = box.bed.cy - tall * 0.42 - (1 - inOut) * 60;
    ctx.save();
    ctx.globalAlpha = inOut;
    ctx.translate(x, y);
    ctx.rotate(-inOut * (shaken ? 0.95 : 2.05) + (shaken ? Math.sin(m.t / 45) * 0.1 : 0));
    ctx.drawImage(im, -w / 2, -w / 2, w, w);
    ctx.restore();
    if (q < 0.22 || q > 0.8) continue;
    if (look.pour === undefined) {
      strew(m, p.id, { x, y: y + w * 0.2 }, w * 0.5, box.bed, box.art.w);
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
export function drawHeldPour(ctx: CanvasRenderingContext2D, m: StoveMotion, layout: StoveLayout) {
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
    const bed = box?.bed ?? {
      cx: dish.x + dish.w / 2,
      cy: dish.y + dish.h * 0.46,
      rx: dish.w * 0.26,
      ry: dish.h * 0.2,
    };
    const from = p.spoon
      ? { x: p.x - p.w * 0.05, y: p.y + p.w * 0.1 }
      : { x: p.x - p.w * 0.2, y: p.y + p.w * 0.2 };
    // (never from under the food: they fall)
    if (from.y < bed.cy) strew(m, p.id, from, p.w * 0.24, bed, box?.art.w ?? dish.w);
    return;
  }
  const from = p.spoon
    ? { x: p.x - p.w * 0.05, y: p.y + p.w * 0.1 }
    : { x: p.x - p.w * 0.42, y: p.y + p.w * 0.2 };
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
  const { art: b, ring, mouth, foot, grip } = box;
  /** How high it stands over its foot (a long handle reaches lower). */
  const tall = foot - b.y;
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
    const cx = mouth.cx;
    shadow(ctx, cx, foot, b.w * 0.34, ring.h * 0.3, 0.6);
    if (ware !== "pot")
      shadow(ctx, grip.x - b.w * 0.1, grip.y + b.w * 0.05, b.w * 0.17, b.w * 0.045, 0.4);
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
  // a toss: the hand on the handle pushes the pan away, lifts its far side and pulls it back
  const push = Math.sin(tp * Math.PI * 2);
  const held = m.hand?.ware === ware ? m.hand : null;
  ctx.translate(shake + (held?.x ?? 0), -lift * tall * 0.06 + (held?.y ?? 0));
  if (lift > 0 && ware !== "pot" && ware !== "oven") {
    ctx.translate(grip.x - push * b.w * 0.022, grip.y);
    ctx.rotate(lift * 0.075);
    ctx.translate(-grip.x, -grip.y);
  }
  put(ctx, art[ware], b);
  const warm = clamp((state.warm[ware] ?? 0) / HOT_MS);
  // what lies in the pan stays inside it: always, for the oil and the sauce (developer 2026-12-31: under a toss the oil stuck out over the front rim)
  ctx.save();
  ctx.beginPath();
  if (ware === "oven")
    ctx.rect(mouth.cx - mouth.rx, mouth.cy - mouth.ry, mouth.rx * 2, mouth.ry * 2);
  else ctx.ellipse(mouth.cx, mouth.cy, mouth.rx, mouth.ry, 0, 0, Math.PI * 2);
  ctx.clip();
  // (it runs to the far side and back)
  const pool =
    tp < 1
      ? {
          ...box.floor,
          cx: box.floor.cx - push * box.floor.rx * 0.13,
          cy: box.floor.cy - lift * box.floor.ry * 0.1,
        }
      : box.floor;
  const added = m.added.get(ware) ?? [];
  // (stirred: the sauce goes round with the spoon)
  const stir = ware === "pot" ? ((toss?.n ?? 0) + ease(tp) - (toss && !calm ? 1 : 0)) * 0.9 : 0;
  const creamAt = added.find((a) => PALE.has(a.id))?.at;
  /** 0-1: how far the stock has become a cream soup. */
  const creamy =
    wet !== "cream" ? 1 : creamAt === undefined ? 0 : clamp((m.t - creamAt - 300) / 1500);
  const film = level < 1 ? filmOf(added, m.t) : null;
  if (film && ware !== "oven")
    drawFilm(ctx, pool, film, m.t, warm, calm, {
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
        const high = ware === "pot" ? 0.05 : 0.34 + noise(i.id, spot.n, 9) * 0.36;
        y -= Math.sin(own * Math.PI) * tall * high;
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
  if (flying) {
    // food still in the air is outside the pan: draw it over everything
    ctx.restore();
    ctx.save();
  } else if (tp < 1) {
    // tossed food is seen over the pan, and never through its front
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    ctx.rect(b.x - b.w, mouth.cy - b.w * 2, b.w * 3, b.w * 2);
    ctx.ellipse(mouth.cx, mouth.cy, mouth.rx, mouth.ry, 0, 0, Math.PI * 2);
    ctx.clip();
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
      added.filter((a) => !isPoured(a.id)),
      m.t,
      { cx: bed.cx, cy: bed.cy, rx: bed.rx * 0.95, ry: bed.ry * 0.95 },
      b.w * 0.8,
    );
  ctx.restore();
  ctx.restore();
  drawDials({ ctx, art, state, m, recipe }, ware, box, soft);
}

/** One dial a food, in a row over the pan. */
function drawDials(
  { ctx, art, state, m, recipe }: Pick<StoveScene, "ctx" | "art" | "state" | "m" | "recipe">,
  ware: WareId,
  { art: b, mouth }: WareBox,
  soft: boolean,
) {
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

/** The basket's picture: its rim's middle, and where its opening and the foot of its front are (parts of it). */
const BASKET = { ratio: 1.153, w: 0.72, top: 0.041, rim: 0.42, mesh: 0.642 } as const;
/**
 * THE DEEP FRYER (2027-01-01): the food lies in its basket in the hot oil, which bubbles while it is raw and grows quiet when it is golden. The basket is lifted out to the plate.
 */
/**
 * The fryer with its basket: what is under the food and what is before it. `held`: how far the basket was taken up; it is seen whole then, with the food in it. For the stove and
 * for the stations (stationDraw.ts), each of which draws its own food in between.
 */
export function fryerAround(
  ctx: CanvasRenderingContext2D,
  art: StoveArt,
  { art: b, bed, mouth }: Pick<WareBox, "art" | "bed" | "mouth">,
  held: Point | null,
  t: number,
  calm: boolean,
) {
  const inOil = (draw: () => void) => {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(
      mouth.cx - mouth.rx,
      mouth.cy - mouth.ry,
      mouth.rx * 2,
      mouth.ry * 2,
      mouth.ry * 0.5,
    );
    ctx.clip();
    draw();
    ctx.restore();
  };
  const lifted = held !== null && Math.hypot(held.x, held.y) > 0;
  const w = b.w * BASKET.w;
  const basket = {
    x: mouth.cx - w / 2 + (held?.x ?? 0),
    y: mouth.cy - mouth.ry * 0.92 + (held?.y ?? 0),
    w,
    h: w * BASKET.ratio,
  };
  const wire = art["eq-basket"];
  // what is seen of the basket in the oil: its far side and its rim; its front is under the oil, its handle over the fryer's front
  const sunk = () => {
    if (!wire) return;
    inOil(() => put(ctx, wire, basket));
    const from = 0.3457;
    const handle = [0.37, 0.63] as const;
    ctx.drawImage(
      wire,
      wire.width * handle[0],
      wire.height * from,
      wire.width * (handle[1] - handle[0]),
      wire.height * (1 - from),
      basket.x + basket.w * handle[0],
      basket.y + basket.h * from,
      basket.w * (handle[1] - handle[0]),
      basket.h * (1 - from),
    );
  };
  // the oil shimmers when it is hot, and boils up round what is raw
  const bubbles = (many: number, round: number) => {
    if (calm) return;
    for (let n = 0; n < many; n++) {
      const life = (t / (520 + 260 * noise(n, 5)) + noise(n, 6)) % 1;
      const turn = Math.floor(t / (520 + 260 * noise(n, 5)) + noise(n, 6));
      const a = noise(n, 7, turn) * Math.PI * 2;
      const r = Math.sqrt(noise(n, 8, turn)) * round;
      ctx.beginPath();
      ctx.ellipse(
        mouth.cx + Math.cos(a) * mouth.rx * 0.86 * r,
        mouth.cy + mouth.ry * 0.18 + Math.sin(a) * mouth.ry * 0.66 * r,
        b.w * 0.011 * (0.5 + life),
        b.w * 0.008 * (0.5 + life),
        0,
        0,
        Math.PI * 2,
      );
      ctx.fillStyle = `rgba(255,236,166,${0.5 * (1 - life)})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(255,250,220,${0.75 * (1 - life)})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  };
  return {
    lifted,
    inOil,
    bubbles,
    // (carried to the plate: the whole basket is seen, and the food in it)
    bed: lifted
      ? {
          cx: basket.x + basket.w * 0.5,
          cy: basket.y + basket.h * 0.28,
          rx: basket.w * 0.3,
          ry: basket.h * 0.0823,
        }
      : bed,
    /** `warm` 0-1: the oil. */
    under: (warm: number) => {
      put(ctx, art["eq-fryer"], b);
      inOil(() => {
        if (warm > 0) glow(ctx, mouth.cx, mouth.cy, mouth.rx, mouth.ry, "255,190,60", 0.16 * warm);
        bubbles(Math.round(10 * warm), 1);
      });
      if (lifted) put(ctx, wire, basket);
      else sunk();
    },
    /** The front of a basket that was lifted is before the food. */
    front: () => {
      if (!lifted || !wire) return;
      const cut = BASKET.rim - 0.02;
      ctx.drawImage(
        wire,
        0,
        wire.height * cut,
        wire.width,
        wire.height * (1 - cut),
        basket.x,
        basket.y + basket.h * cut,
        basket.w,
        basket.h * (1 - cut),
      );
    },
  };
}
/** The oil round the foot of what floats in it. */
export const inFryer = (ctx: CanvasRenderingContext2D, x: number, y: number, width: number) =>
  sink(ctx, x, y, width * 0.8, [214, 140, 22], 0.55);
function drawFryer(scene: StoveScene, box: WareBox) {
  const { ctx, art, state, m, calm, recipe } = scene;
  const { art: b } = box;
  const warm = clamp((state.warm["fryer"] ?? 0) / HOT_MS);
  const inside = state.hot.filter((h) => h.on === "fryer");
  const held = m.hand?.ware === "fryer" ? m.hand : null;
  const raw = inside.filter((h) => downPhase(h) === "raw").length;
  const busy = inside.length ? 0.35 + 0.65 * (raw / inside.length) : 0;
  const fryer = fryerAround(ctx, art, box, held, m.t, calm);
  const { lifted, bed: bedAt } = fryer;
  fryer.under(warm);
  type Bit = { y: number; draw: () => void };
  const bits: Bit[] = [];
  let flying = false;
  for (const i of inside) {
    const look = lookAt(recipe, i.step, i.food);
    const width = b.w * sheetOf(look).size;
    const born = m.born.get(i.id);
    for (const spot of heapSpots(i, look, bedAt, 0)) {
      let { x, y } = spot;
      const rest = y;
      const fly = born && !calm ? clamp((m.t - born.at - spot.n * 14) / FLY_MS) : 1;
      if (born && fly < 1) {
        flying = true;
        x = born.from.x + (x - born.from.x) * ease(fly);
        y = born.from.y + (y - born.from.y) * ease(fly) - Math.sin(fly * Math.PI) * 60;
      } else if (!calm && !lifted) y += Math.sin(m.t / 170 + spot.n * 2.1 + i.id) * 1.3 * busy;
      const brown = clamp(
        browning(i.food, i.heat[0]) + (noise(i.id, spot.n, 11) - 0.5) * 0.25,
        0,
        3,
      );
      bits.push({
        y: rest,
        draw: () => {
          drawPiece(ctx, art, look, spot.n, brown, x, y, width, spot.turn);
          // (it floats: its foot is in the oil)
          if (fly >= 1 && !lifted) inFryer(ctx, x, y, width);
        },
      });
    }
  }
  const food = () => bits.sort((x, y) => x.y - y.y).forEach((x) => x.draw());
  if (flying || lifted) food();
  else
    fryer.inOil(() => {
      food();
      fryer.bubbles(Math.round(46 * busy), 1);
    });
  const added = (m.added.get("fryer") ?? []).filter((a) => !isPoured(a.id));
  drawAdded(
    ctx,
    added,
    m.t,
    { ...bedAt, rx: bedAt.rx * 0.95, ry: bedAt.ry * 0.95 },
    b.w * 0.8,
    false,
  );
  fryer.front();
  drawDials(scene, "fryer", box, false);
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
/** How each piece of this dish lies on the plate (plateSpots.ts); null for toast (it is laid slice by slice), and for a plate that goes to the board first. */
const spotsOf = (recipe: CookRecipe): readonly Spot[] | null => {
  const move = recipe.finish?.[0];
  if (!move || recipe.steps.some((s) => s.kind === "fresh" && s.base)) return null;
  const known = spots.get(recipe);
  if (known) return known;
  const made = plateSpots(recipe, move, (look) => sheetOf(look).size, DISH.ry / DISH.rx);
  spots.set(recipe, made);
  return made;
};
/** How far a piece is on its way to its place, 0-1; `late` (0-1): when it leaves the tray, against the others of its tray. */
const falling = (m: StoveMotion, k: number, late: number, calm: boolean): number => {
  const move = m.plated.get(k);
  return move && !calm ? clamp((m.t - move.at - late * SPILL_MS) / FLY_MS) : 1;
};
/** A piece that has just landed gives a little. */
const settle = (f: number): number => Math.max(0, Math.sin(clamp((f - 0.72) / 0.28) * Math.PI));
/** Every piece on the plate, as it fell there. */
function drawSpots({ ctx, art, state, m, layout, recipe, calm }: StoveScene, all: readonly Spot[]) {
  const b = layout.plate;
  const cx = b.x + b.w * 0.5;
  const cy = b.y + b.h * 0.48;
  const soft = stewed(recipe);
  // the plate's entries of each step: a step of two portions fills its pieces in two goes
  const entries = new Map<number, number[]>();
  state.plate.forEach((p, k) => entries.set(p.step, [...(entries.get(p.step) ?? []), k]));
  // (what fell last lies on top; of one tray, what is in front)
  const fell = (s: Spot) => entries.get(s.step)?.[s.portion] ?? -1;
  for (const s of [...all].sort((x, y) => fell(x) - fell(y) || x.y - y.y)) {
    const k = fell(s);
    if (k < 0) continue;
    const p = state.plate[k]!;
    const from = m.plated.get(k)?.from;
    const f = falling(m, k, s.late, calm);
    let px = cx + b.w * s.x;
    let py = cy + b.h * s.y;
    if (f < 1 && from) {
      // (out of the tray they start a little apart, and fall)
      const e = 1 - (1 - f) ** 2;
      const spread = b.w * 0.16;
      px = from.x + s.x * spread + (px - from.x - s.x * spread) * e;
      py = from.y + (py - from.y) * e * e - Math.sin(f * Math.PI) * 30;
    }
    const heat = p.quality >= 1 ? 2 : p.quality > 0.5 ? 2.2 : 2.45;
    drawPiece(
      ctx,
      art,
      s.look,
      s.n,
      p.fresh ? 0 : soft ? boiled(heat) : heat,
      px,
      py,
      b.w * s.size * (1 + 0.07 * settle(f)),
      s.turn + (1 - f) * (s.n % 2 ? 1.3 : -1.3),
      1 - 0.1 * settle(f),
    );
  }
}
/** How far the plate has turned into the finished dish, 0-1. */
export const worked = ({ m, calm }: Pick<StoveScene, "m" | "calm">): number =>
  m.finish === null ? 0 : calm ? 1 : clamp((m.t - m.finish) / FINISH_MS);
/**
 * STRAIGHT INTO THE FINISHED DISH (RULE CHANGE, developer 2026-12-31: "make it directly convert to final dish"): one soft change with a little bounce, from the plate the
 * player filled to the very painting the guest is served, its garnish on it. No spoon goes round and no garnish falls by itself any more.
 */
export function drawMade(scene: Pick<StoveScene, "ctx" | "art" | "layout" | "m" | "calm">): void {
  const { ctx, art, layout } = scene;
  const dish = art["dish"];
  const done = worked(scene);
  if (!dish || done <= 0) return;
  const b = layout.plate;
  const k = b.w / (DISH.rx * 2);
  const grow = 1 + 0.07 * Math.sin(done * Math.PI);
  ctx.save();
  ctx.globalAlpha *= clamp(done / 0.6);
  ctx.translate(b.x + b.w / 2, b.y + b.h / 2);
  ctx.scale(grow, grow);
  ctx.drawImage(dish, 0, 0, DISH.w, DISH.h, -DISH.cx * k, -DISH.cy * k, DISH.w * k, DISH.h * k);
  ctx.restore();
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
    return;
  }
  const meats = recipe.steps.reduce(
    (n, s) => n + (s.kind === "food" && COOK_FOODS[s.food].turns ? s.count : 0),
    0,
  );
  let laidMeat = 0;
  const seen = new Map<number, number>();
  // (a whole fillet lies ON the spinach it was cooked with, not lost under it; what is laid round it stays in front)
  const onTop = (p: (typeof state.plate)[number]) =>
    !p.fresh && !COOK_FOODS[p.food].turns && sheetOf(lookAt(recipe, p.step, p.food)).heap <= 2;
  const under = (p: (typeof state.plate)[number]) => !p.fresh && places.indexOf(p.step) < 0;
  const entries = state.plate.map((p, k) => ({ p, k }));
  const last = entries.reduce((n, e, i) => (under(e.p) && !onTop(e.p) ? i : n), -1);
  const order = [
    ...entries.filter((e, i) => i <= last && !onTop(e.p)),
    ...entries.filter((e, i) => i <= last && onTop(e.p)),
    ...entries.slice(last + 1),
  ];
  order.forEach(({ p, k }) => {
    const look = lookAt(recipe, p.step, p.food);
    const s = sheetOf(look);
    const move = m.plated.get(k);
    const from = move?.from ?? { x: cx, y: cy };
    const place = (x: number, y: number, late = 0) => {
      const q = falling(m, k, late, calm);
      return {
        x: from.x + (x - from.x) * ease(q),
        y: from.y + (y - from.y) * ease(q) - Math.sin(q * Math.PI) * 46,
      };
    };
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
          noise(k, n, 24),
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
      const at = place(
        ox + Math.cos(a) * r * b.w * wide,
        oy + Math.sin(a) * r * b.h * wide * 0.85,
        noise(k, n, 24),
      );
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
}

/** The painted kitchen: everything that stands still, drawn once for a layout. Its bands (wall, hob, the hob's front, worktop, cabinets) each fill their place between the lines. */
/** The shade of what stands on the worktop: dark at its foot, soft round it, longer on the side away from the window. */
/**
 * The shadow a thing throws on what it stands on, in its own shape and close round its foot (developer 2027-01-01: "the pan is not properly kept on the table"): a soft oval under
 * it left the pan hanging over the worktop. Kept small, so that it is soft when it is drawn big; made once for each picture. `cell`: one picture of a row.
 */
const SHADES = new WeakMap<object, Map<string, HTMLCanvasElement>>();
export function castShadow(
  ctx: CanvasRenderingContext2D,
  im: HTMLImageElement | HTMLCanvasElement | undefined,
  b: Box,
  cell: Box | null = null,
  alpha = 1,
) {
  if (!im) return;
  const from = cell ?? { x: 0, y: 0, w: im.width, h: im.height };
  const key = `${from.x}:${from.w}`;
  const mine = SHADES.get(im) ?? new Map<string, HTMLCanvasElement>();
  SHADES.set(im, mine);
  let shade = mine.get(key);
  if (!shade) {
    shade = document.createElement("canvas");
    const w = 56;
    const h = Math.max(8, Math.round((w * from.h) / from.w));
    const edge = 6;
    shade.width = w + edge * 2;
    shade.height = h + edge * 2;
    const c = shade.getContext("2d");
    if (!c) return;
    // (drawn a few times, a little beside itself: soft at the edge)
    c.globalAlpha = 0.16;
    for (let n = 0; n < 12; n++) {
      const a = (n / 12) * Math.PI * 2;
      const r = n % 2 ? 1.2 : 2.6;
      c.drawImage(
        im,
        from.x,
        from.y,
        from.w,
        from.h,
        edge + Math.cos(a) * r,
        edge + Math.sin(a) * r,
        w,
        h,
      );
    }
    c.globalAlpha = 1;
    c.globalCompositeOperation = "source-in";
    c.fillStyle = "#2a1204";
    c.fillRect(0, 0, shade.width, shade.height);
    mine.set(key, shade);
  }
  // (as flat as the thing itself is drawn: a pizza on the oven's floor lies flatter than its picture)
  const k = b.w / 56;
  const l = b.h / (shade.height - 12);
  const [w, h] = [shade.width * k, shade.height * l];
  const x = b.x - 6 * k;
  const y = b.y - 6 * l;
  ctx.save();
  // the light comes from the window at the left: a wide soft shade to the right of it, and a dark line at its foot
  ctx.globalAlpha *= 0.34 * alpha;
  ctx.drawImage(shade, x + b.w * 0.025, y + b.h * 0.1, w, h);
  ctx.globalAlpha *= 1.9;
  ctx.drawImage(shade, x + b.w * 0.004, y + Math.max(2, b.w * 0.014), w, h);
  ctx.restore();
}

export function standsHere(ctx: CanvasRenderingContext2D, b: Box) {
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
  for (const w of ["grill", "oven", "fryer"] as const) {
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
    else if (w === "fryer") drawFryer(scene, box);
    else drawPan(scene, w, box);
  }
  drawPlate(scene);
  // (a pan on its way to the plate is over it)
  if (carried === "fryer" && layout.wares.fryer) drawFryer(scene, layout.wares.fryer);
  else if (carried && layout.wares[carried]) drawPan(scene, carried, layout.wares[carried]);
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
