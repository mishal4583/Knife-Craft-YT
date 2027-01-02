/**
 * THE OTHER STATIONS' PICTURE (2027-01-01): the pizza oven, the coals, the mortar, the blender ... drawn on one canvas from the painted pieces of
 * scripts/make-new-dishes-art.py, with the stove's own helpers (stoveDraw.ts). What is made there is one picture in stages, so one stage fades into the next. Reads the
 * rules' state (game/cooking/stationLine.ts), never changes it.
 */
import type { BasicId, CookRecipe, Liquid } from "@/game/cooking/cookLine";
import {
  FLAME,
  ZONES,
  currentMove,
  sidePart,
  sidePhase,
  stationLook,
  type Film,
  type Piece,
  type StandId,
  type StationDish,
  type StationId,
  type StationLook,
  type StationState,
} from "@/game/cooking/stationLine";
import { finishTool, garnishOf, garnishPicture } from "@/game/cooking/finishing";
import { STAGES, type EquipmentId, type StageSet } from "./stationArt";
import { STATION, stoveLayout, type Box, type StoveLayout } from "./stoveLayout";
import {
  bodyOf,
  drawFilm,
  drawSurface,
  filmOf,
  hides,
  mix,
  sink,
  type Film as Pool,
  type Oval,
} from "./stoveLiquid";
import {
  FLIP_MS,
  FLY_MS,
  TOSS_MS,
  basicUrl,
  bareUrl,
  clamp,
  cookUrl,
  drawAdded,
  drawDial,
  drawHeldPour,
  drawMade,
  drawPiece,
  drawPours,
  drawPuffs,
  drawWords,
  ease,
  finishedUrl,
  fryerAround,
  glow,
  heapSpots,
  inFryer,
  inHand,
  isPoured,
  kitchenUrl,
  newMotion,
  noise,
  puff,
  put,
  shadow,
  sheetOf,
  castShadow,
  stepArt,
  STEP_ART,
  worked,
  type StoveArt,
  type StoveMotion,
} from "./stoveDraw";

type Ctx = CanvasRenderingContext2D;
type Point = { x: number; y: number };

/** The hob is lit under these; the others stand on the worktop, or are an oven one looks into. */
const ON_HOB: ReadonlySet<StationId> = new Set([
  ...(["pan", "wok", "paella", "steamer", "pot", "hotpot", "handi", "stone"] as const),
]);
/** The stove's own pans, pot and fryer (stoveLayout.ts knows where their insides are). */
type OfTheStove = "pan" | "wok" | "pot" | "fryer";
const ofTheStove = (s: StationId): s is OfTheStove =>
  s === "pan" || s === "wok" || s === "pot" || s === "fryer";
/** These have a lid that waits beside them. */
export const hasLid = (s: StationId): boolean => s === "steamer" || s === "handi";
export const isOven = (s: StationId): s is "oven" | "pizzaoven" =>
  s === "oven" || s === "pizzaoven";
/** A dish whose picture has its own baking dish: nothing stands under it. */
const OWN_DISH: ReadonlySet<StageSet> = new Set([
  ...(["souffle", "brulee"] as const),
  ...(["potpie", "spanakopita"] as const),
]);
/** These are painted in the dish or the tin they were filled in, in the same place: it never changes under the food. */
const HOME: Partial<Record<StageSet, StandId>> = {
  ratatouille: "dish",
  parmigiana: "dish",
  melanzane: "dish",
  enchiladas: "dish",
  quiche: "tartpan",
};
export const inOwnDish = (set: StageSet | null): boolean =>
  set !== null && (OWN_DISH.has(set) || HOME[set] !== undefined);
/** In the blender's jug: cut to its walls. */
export const isDrink = (set: StageSet | null): boolean =>
  set === "batido" || set === "aguafresca" || set === "crecy";
/** ... and served in glasses (a soup goes into its bowl). */
const inGlasses = (set: StageSet | null): boolean => isDrink(set) && set !== "crecy";

/** Each piece of equipment: its shape (height over width), where its inside is and where food lies (middle and half sizes, parts of the picture). */
type Shape = {
  ratio: number;
  mouth: readonly number[];
  bed: readonly number[];
  /** Its flat bottom: what is thin (oil, butter) runs over it, and no further. */
  floor?: readonly number[];
  w: number;
};
const SHAPE: Readonly<
  Record<
    | StandId
    | "mortar"
    | "stone"
    | "steamer"
    | "paella"
    | "blender"
    | "coals"
    | "hotpot"
    | "handi"
    | "sizzle",
    Shape
  >
> = {
  board: {
    ratio: 0.4324,
    mouth: [0.49, 0.31, 0.411, 0.26],
    bed: [0.49, 0.3, 0.215, 0.16],
    w: 0.98,
  },
  // (the blade, and its handle to the right)
  peel: {
    ratio: 359 / 760,
    mouth: [0.322, 0.482, 0.318, 0.462],
    bed: [0.322, 0.482, 0.2, 0.27],
    w: 0.98,
  },
  tartpan: {
    ratio: 315 / 460,
    mouth: [0.5, 0.42, 0.43, 0.38],
    bed: [0.5, 0.49, 0.3, 0.25],
    floor: [0.5, 0.5, 0.385, 0.335],
    w: 0.82,
  },
  // (a tarte tatin is made in one heavy iron pan, from the caramel to the oven)
  ironpan: {
    ratio: 329 / 620,
    mouth: [0.5, 0.385, 0.385, 0.345],
    bed: [0.5, 0.49, 0.27, 0.16],
    floor: [0.5, 0.5, 0.33, 0.24],
    w: 0.92,
  },
  ramekin: {
    ratio: 374 / 380,
    mouth: [0.5, 0.44, 0.43, 0.19],
    bed: [0.5, 0.46, 0.29, 0.1],
    w: 0.56,
  },
  dish: {
    ratio: 0.5132,
    mouth: [0.511, 0.39, 0.38, 0.35],
    bed: [0.508, 0.5, 0.23, 0.17],
    floor: [0.508, 0.51, 0.3, 0.25],
    w: 0.96,
  },
  // (what is marinated or mixed)
  bowl: {
    ratio: 363 / 620,
    mouth: [0.5, 0.35, 0.475, 0.31],
    bed: [0.5, 0.44, 0.25, 0.13],
    floor: [0.5, 0.48, 0.34, 0.17],
    w: 0.9,
  },
  mortar: {
    ratio: 447 / 560,
    mouth: [0.495, 0.255, 0.4, 0.215],
    bed: [0.495, 0.35, 0.18, 0.055],
    floor: [0.495, 0.34, 0.24, 0.09],
    w: 0.8,
  },
  stone: {
    ratio: 387 / 494,
    mouth: [0.502, 0.291, 0.433, 0.256],
    bed: [0.502, 0.396, 0.215, 0.07],
    floor: [0.502, 0.39, 0.283, 0.122],
    w: 0.64,
  },
  steamer: {
    // (as flat as the wok it sits in: it was painted from higher up)
    ratio: 0.64,
    mouth: [0.5, 0.33, 0.465, 0.31],
    bed: [0.5, 0.43, 0.26, 0.12],
    floor: [0.5, 0.43, 0.37, 0.2],
    w: 0.62,
  },
  paella: {
    ratio: 0.5139,
    mouth: [0.4945, 0.46, 0.38, 0.42],
    bed: [0.497, 0.54, 0.25, 0.2],
    floor: [0.497, 0.55, 0.315, 0.3],
    w: 0.98,
  },
  blender: {
    ratio: 487 / 330,
    mouth: [0.42, 0.3, 0.3, 0.27],
    bed: [0.42, 0.42, 0.2, 0.08],
    w: 0.5,
  },
  // (the kitchen's own charcoal grill: its bars go from front to back, and a skewer lies across them)
  coals: { ratio: 460 / 720, mouth: [0.5, 0.3, 0.36, 0.27], bed: [0.5, 0.3, 0.3, 0.19], w: 0.9 },
  mat: { ratio: 288 / 620, mouth: [0.5, 0.49, 0.44, 0.44], bed: [0.5, 0.49, 0.2, 0.2], w: 0.96 },
  paper: { ratio: 362 / 620, mouth: [0.5, 0.5, 0.42, 0.4], bed: [0.5, 0.5, 0.24, 0.2], w: 0.9 },
  hotpot: {
    ratio: 329 / 620,
    mouth: [0.5, 0.385, 0.385, 0.345],
    bed: [0.5, 0.49, 0.27, 0.16],
    floor: [0.5, 0.5, 0.33, 0.24],
    w: 0.92,
  },
  handi: {
    ratio: 378 / 540,
    mouth: [0.5, 0.185, 0.31, 0.12],
    bed: [0.5, 0.2, 0.22, 0.06],
    w: 0.78,
  },
  sizzle: {
    ratio: 308 / 620,
    mouth: [0.5, 0.41, 0.39, 0.34],
    bed: [0.5, 0.46, 0.28, 0.2],
    floor: [0.5, 0.46, 0.35, 0.28],
    w: 0.92,
  },
};
/** The jug's inside, top to bottom: its left and right wall (parts of the blender's picture). */
const JUG = { top: 0.075, foot: 0.545, left: [0.11, 0.255], right: [0.805, 0.675] } as const;
/** ... and a glass's. */
const GLASS = { top: 0.06, foot: 0.86, left: [0.05, 0.14], right: [0.95, 0.86] } as const;

/** How wide a picture lies in what it is made in (parts of the inside's width) ... */
const IN: Partial<Record<StageSet, number>> = {
  dough: 0.9,
  margherita: 0.9,
  capricciosa: 0.9,
  souvlaki: 0.66,
  tikka: 0.66,
  anticuchos: 0.66,
  nigiri: 0.265,
  pavlova: 0.52,
  guacamole: 0.94,
  salsa: 0.94,
  tamtaeng: 0.96,
  stonerice: 0.84,
  friedrice: 0.84,
  quesadilla: 0.74,
  tortilla: 0.8,
  pastry: 0.9,
  pastrylid: 0.9,
  apples: 0.82,
  paella: 0.93,
  calzonefold: 0.72,
  calzone: 0.84,
  wellingtonfold: 0.72,
  wellington: 0.7,
  croutefold: 0.72,
  croute: 0.7,
  papillotefold: 1.16,
  papillote: 0.66,
  samosafold: 0.44,
  empanadafold: 0.46,
  springrollfold: 0.54,
  dumplingfold: 0.48,
  enchiladafold: 0.5,
  // (a sheet of seaweed covers most of its mat)
  nori: 0.84,
  sushiroll: 0.84,
  kimbaproll: 0.84,
  onigiri: 0.33,
  crepe: 0.94,
  arepa: 0.42,
  oyakodon: 0.96,
  naan: 0.8,
  eggnoodles: 0.84,
  glassnoodles: 0.84,
  ricenoodles: 0.84,
  ricecakes: 0.84,
  falafelmix: 0.94,
  mash: 0.52,
  fishcakemix: 0.94,
  dumplings: 0.74,
  satay: 0.62,
};
/** ... and on the plate. */
const ON_PLATE: Partial<Record<StageSet, number>> = {
  margherita: 0.9,
  capricciosa: 0.9,
  ratatouille: 0.86,
  parmigiana: 0.86,
  souffle: 0.62,
  brulee: 0.64,
  pavlova: 0.72,
  souvlaki: 0.6,
  tikka: 0.6,
  anticuchos: 0.6,
  nigiri: 0.27,
  guacamole: 0.42,
  salsa: 0.42,
  tamtaeng: 0.66,
  stonerice: 0.5,
  friedrice: 0.76,
  paella: 0.82,
  quesadilla: 0.72,
  calzone: 0.72,
  melanzane: 0.84,
  quiche: 0.78,
  potpie: 0.66,
  spanakopita: 0.84,
  enchiladas: 0.84,
  papillote: 0.72,
  onigiri: 0.28,
  crepe: 0.66,
  arepa: 0.36,
  oyakodon: 0.58,
  naan: 0.76,
  eggnoodles: 0.76,
  glassnoodles: 0.76,
  ricenoodles: 0.76,
  ricecakes: 0.74,
  dumplings: 0.68,
  satay: 0.6,
  sushiroll: 0.7,
  kimbaproll: 0.7,
  rollopen: 0.9,
  tortilla: 0.5,
};
/** Several of one picture: where each lies (parts of the inside or the plate). */
type Many = readonly (readonly [x: number, y: number, turn: number])[];
const SKEWERS: Many = [
  [-0.02, -0.5, -0.04],
  [0.02, 0.02, 0.03],
  [-0.01, 0.56, -0.03],
];
/** On the grill: one behind the other, each across the bars. */
const OVER_COALS: Many = [
  [-0.03, -0.64, 0.01],
  [0.03, -0.04, -0.01],
  [-0.02, 0.58, 0.01],
];
const IN_A_ROW: Many = [
  [-0.77, 0, 0],
  [-0.255, 0.03, 0],
  [0.255, 0, 0],
  [0.77, 0.03, 0],
];
const PAIR: Many = [
  [-0.42, 0, 0],
  [0.42, 0.06, 0],
];
const THREE: Many = [
  [-0.64, 0, 0],
  [0, 0.04, 0],
  [0.64, 0, 0],
];
/** Three rolled tortillas in their dish, three flat ones on the plate. */
const ROLLS: Many = [
  [-0.04, -0.44, 0],
  [0, -0.04, 0],
  [0.04, 0.36, 0],
];
const TORTILLAS: Many = [
  [-0.17, -0.06, 0],
  [0.17, -0.06, 0],
  [0, 0.17, 0],
];
const manyOf = (set: StageSet, coals: boolean, station: StationId | null = null): Many =>
  set === "arepa"
    ? PAIR
    : set === "onigiri"
      ? THREE
      : set === "souvlaki" || set === "tikka" || set === "anticuchos" || set === "satay"
        ? coals
          ? OVER_COALS
          : SKEWERS
        : set === "nigiri"
          ? IN_A_ROW
          : [[0, 0, 0]];
/** Two eggs in a shakshuka, one on a bibimbap. */
const eggsOf = (dish: StationDish): Many =>
  dish.id.endsWith("shakshuka")
    ? [
        [-0.4, -0.12, 0],
        [0.4, 0.16, 0.5],
      ]
    : [[0, 0, 0]];

/** Where one station stands, and where things lie in it. */
export type Place = {
  station: StationId;
  stand: StandId | null;
  /** The equipment's picture, or null: an oven fills the window. */
  art: Box | null;
  /** What can be taken hold of. */
  hit: Box;
  mouth: Oval;
  bed: Oval;
  /** The flat bottom of it. */
  floor: Oval;
  foot: number;
  ring: Box | null;
  /** The wok a steamer stands in. */
  wok: Box | null;
  /** What was made before and waits beside it. */
  side: Box;
  room: Box | null;
  dial: { x: number; y: number; r: number };
  layout: StoveLayout;
};

/** An oval between the flat bottom (0) and the rim (1) of what it is in: how far up something reaches. */
const levelOf = ({ floor, mouth }: Pick<Place, "floor" | "mouth">, up: number): Oval => {
  const at = (a: number, b: number) => a + (b - a) * up;
  return {
    cx: at(floor.cx, mouth.cx),
    cy: at(floor.cy, mouth.cy),
    rx: at(floor.rx, mouth.rx),
    ry: at(floor.ry, mouth.ry),
  };
};

const layoutFor = (
  W: number,
  H: number,
  wide: boolean,
  trays: number,
  ware: OfTheStove | "oven",
  kitchen: number,
) =>
  stoveLayout(
    W,
    H,
    wide,
    { steps: Array.from({ length: Math.max(1, trays) }), wares: [ware] } as unknown as CookRecipe,
    kitchen,
  );

/** The ovens' painted rooms: how big they are, the line on their floor where a dish stands (its front edge), and how wide it is there (parts of the picture). */
const ROOM = {
  oven: {
    wide: { w: 1600, h: 900, x: 0.5, foot: 0.77, size: 0.34 },
    tall: { w: 1080, h: 1920, x: 0.5, foot: 0.682, size: 0.6 },
  },
  pizzaoven: {
    wide: { w: 1600, h: 900, x: 0.52, foot: 0.745, size: 0.35 },
    tall: { w: 1080, h: 1920, x: 0.49, foot: 0.748, size: 0.64 },
  },
} as const;
/** The floor of the pizza oven is seen from lower down than the worktop: what lies flat on it is flatter there. */
const ON_ITS_FLOOR: Partial<Record<StageSet, { wide: number; tall: number }>> = {
  margherita: { wide: 0.6, tall: 0.62 },
  capricciosa: { wide: 0.6, tall: 0.62 },
  calzone: { wide: 0.86, tall: 0.86 },
};

export function placeOf(
  station: StationId,
  on: StandId | null,
  body: StageSet | null,
  W: number,
  H: number,
  wide: boolean,
  trays: number,
  kitchen: number,
): Place {
  const stand = on ?? (station === "counter" && body ? (HOME[body] ?? null) : null);
  const hob = ON_HOB.has(station);
  const ware = ofTheStove(station) ? station : station === "steamer" ? "wok" : hob ? "pan" : "oven";
  const layout = layoutFor(W, H, wide, trays, ware, kitchen);
  const top = layout.guide.y + layout.guide.h + 6;
  const base = { station, stand, layout, ring: null, wok: null, room: null };
  if (isOven(station)) {
    const r = ROOM[station][wide ? "wide" : "tall"];
    // the picture covers the window, with the dish's place always in view
    const w = Math.max(W, (H * r.w) / r.h);
    const h = (w * r.h) / r.w;
    const y = Math.min(0, Math.max(H - h, H * (wide ? 0.72 : 0.68) - h * r.foot));
    const room = { x: (W - w) / 2, y, w, h };
    const size = Math.min(w * r.size, W * 0.86);
    const foot = y + h * r.foot;
    const mouth = { cx: room.x + w * r.x, cy: foot - size * 0.25, rx: size / 2, ry: size * 0.25 };
    const art = { x: mouth.cx - size / 2, y: foot - size * 0.56, w: size, h: size * 0.6 };
    const dial = { x: mouth.cx, y: Math.max(top + 34, art.y - 34), r: 26 };
    return {
      ...base,
      art: null,
      hit: art,
      mouth,
      bed: mouth,
      floor: mouth,
      foot,
      side: art,
      room,
      dial,
    };
  }
  const own = body !== null && OWN_DISH.has(body) && station === "counter" && stand !== "ramekin";
  const box = layout.wares[ware]!;
  // (never bigger than the pan it waits beside, in a low window; upright it stands on the worktop, on the corner of the cloth beside the plate: over the hob it hung in the flame)
  const { plate } = layout;
  const sideW = wide ? Math.min(W * 0.27, 190, H * 0.24) : Math.min(150, plate.x - 6);
  // (in a wide window it stands on the worktop to the left of the hob, never on a burner)
  const { left, scale } = layout.line;
  const hobAt = 0.205 * STATION.wide.w * scale + left;
  const byHob = Math.min(sideW, hobAt - 16);
  const beside = (it: Box): Box =>
    wide && hob
      ? {
          x: hobAt - byHob - 8,
          y: box.foot + sideW * 0.15 - byHob * 0.62,
          w: byHob,
          h: byHob * 0.62,
        }
      : wide
        ? {
            x: Math.max(6, it.x - sideW - 12),
            y: box.foot - sideW * 0.62,
            w: sideW,
            h: sideW * 0.62,
          }
        : { x: 3, y: plate.y + plate.h * 0.34, w: sideW, h: sideW * 0.62 };
  if (ofTheStove(station)) {
    const { art, mouth, bed, floor, foot, ring } = box;
    return {
      ...base,
      art,
      hit: art,
      mouth,
      bed,
      floor,
      foot,
      ring,
      side: beside(art),
      dial: { x: mouth.cx, y: Math.max(top + 21, art.y - 26), r: 21 },
    };
  }
  const s = SHAPE[station === "counter" ? (stand ?? "board") : station];
  // a steamer as wide as its wok: in a low window the two get smaller together, so that it is never lost in a big wok
  const nests = station === "steamer";
  const mouthFoot = box.mouth.cy + box.mouth.ry * 1.02;
  // (smaller than the wok, so that it sits down in it on the sloping sides)
  const snug = box.mouth.rx * 2 * 0.86;
  const wokBy = (head: number) =>
    Math.min(1, (box.foot - top - head) / (snug * s.ratio + box.foot - mouthFoot));
  const k = !nests ? 1 : wokBy(52) === 1 ? 1 : wokBy(16);
  const foot = nests ? box.foot - (box.foot - mouthFoot) * k : box.foot;
  // (a peel is a round blade and a handle: the blade is as wide as another piece)
  const most = nests
    ? snug * k
    : (wide ? Math.min(W * 0.4, 640) : W * s.w) * (wide && stand === "peel" ? 1.3 : 1);
  // (the dial stands over it, or beside it where there is no room over it: see `dial`)
  const room = foot - top - (wide || nests ? 8 : 52);
  // (skewers, a nest or a souffle stand over their board)
  const over = station === "counter" && (stand === "board" || own) ? 0.16 : 0;
  const ratio = own ? 0.92 : s.ratio;
  const fits = own ? Math.min(most * 0.62, room / ratio) : Math.min(most, room / (ratio + over));
  // (the copper pot leaves its lid the room over it, as long as its opening stays big enough for a finger)
  const w = station === "handi" ? Math.min(fits, Math.max(143, room / (ratio + 0.27))) : fits;
  // over its flame; where it is too wide for that (an upright phone), the flame goes with it
  const ring = hob ? box.ring : null;
  const flameX = ring ? ring.x + ring.w / 2 : W / 2;
  const middle = Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, flameX));
  const art = { x: middle - w / 2, y: foot - w * ratio, w, h: w * ratio };
  const oval = ([x, y, rx, ry]: readonly number[]): Oval => ({
    cx: art.x + art.w * x!,
    cy: art.y + art.h * y!,
    rx: art.w * rx!,
    ry: art.h * ry!,
  });
  const mouth = own
    ? { cx: W / 2, cy: art.y + art.h / 2, rx: w / 2, ry: art.h / 2 }
    : oval(s.mouth);
  const above = art.y - over * w * 0.6 - 28;
  return {
    ...base,
    art,
    hit: { ...art, w: Math.min(art.w, W - art.x) },
    mouth,
    bed: own ? mouth : oval(s.bed),
    floor: own ? mouth : oval(s.floor ?? s.bed),
    foot,
    side: beside(art),
    ...(ring ? { ring: { ...ring, x: ring.x + mouth.cx - flameX } } : {}),
    ...(nests
      ? {
          wok: {
            x: middle - (box.mouth.cx - box.art.x) * k,
            y: box.foot - (box.foot - box.art.y) * k,
            w: box.art.w * k,
            h: box.art.h * k,
          },
        }
      : {}),
    dial:
      above - 21 >= top
        ? { x: mouth.cx, y: above, r: 21 }
        : { x: Math.min(W - 28, art.x + w + 30), y: art.y + 26, r: 21 },
  };
}

export type StationMotion = StoveMotion & {
  /** When the picture of what is made changed. */
  bodyAt: number;
  /** The last turn, flip or toss. */
  turn: { how: string; at: number } | null;
  /** When the food left for the plate, and from where. */
  outAt: number;
  outFrom: Point | null;
  /** The tool in the hand, or the flame of the torch: where the finger is. */
  tool: { x: number; y: number; on: boolean } | null;
  /** The pestle comes down at this moment; the blender runs until this one. */
  poundAt: number;
  runUntil: number;
  /** A tap with the torch: it burns by itself at this place until then. */
  burst: { x: number; y: number; until: number } | null;
};
export const newStationMotion = (): StationMotion => ({
  ...newMotion(),
  bodyAt: -1e4,
  turn: null,
  outAt: -1e4,
  outFrom: null,
  tool: null,
  poundAt: -1e4,
  runUntil: 0,
  burst: null,
});

/** The iron pan is the one the sukiyaki is cooked in. */
const equipmentOf = (stand: StandId | null): EquipmentId | null =>
  stand === "ironpan" ? "hotpot" : stand;
const eqOf = (s: StationId, stand: StandId | null): EquipmentId | null =>
  s === "counter"
    ? equipmentOf(stand)
    : ofTheStove(s) || isOven(s) || s === "coals"
      ? null
      : (s as EquipmentId);

/** Every picture this dish needs. */
export function stationPictures(
  dish: StationDish,
  kitchen: number,
  wide: boolean,
): { name: string; url: string }[] {
  const names = new Set<string>(["steam", "smoke", "plate"]);
  const view = wide ? "wide" : "tall";
  const out: { name: string; url: string }[] = [
    { name: "hob", url: kitchenUrl(kitchen, view) },
    { name: "bare", url: kitchenUrl(kitchen, `bare-${view}`) },
    ...["cloth", "burner", "tray"].map((n) => ({ name: n, url: kitchenUrl(kitchen, n) })),
  ];
  let stand: StandId | null = null;
  const sets = new Set<StageSet>();
  for (const m of dish.moves) {
    if (m.at) stand = m.stand ?? null;
    else if (m.stand) stand = m.stand;
    const at = m.at ?? null;
    if (at === "pan" || at === "pot" || at === "wok" || at === "steamer") {
      const ware = at === "steamer" ? "wok" : at;
      out.push({ name: ware, url: kitchenUrl(kitchen, ware) });
    }
    if (at === "fryer") ["eq-fryer", "eq-basket"].forEach((n) => names.add(n));
    if (at === "handi") names.add("eq-handilid");
    if (at && ON_HOB.has(at)) names.add("flame");
    if (at === "oven") out.push({ name: "room-oven", url: cookUrl(`room-oven-${view}`) });
    if (at === "pizzaoven")
      out.push({ name: "room-pizzaoven", url: cookUrl(`room-pizza-${view}`) });
    const eq = (at ? eqOf(at, stand) : null) ?? equipmentOf(stand);
    if (at === "coals") out.push({ name: "grill", url: kitchenUrl(kitchen, "grill") });
    if (eq) names.add(`eq-${eq}`);
    if (at === "steamer") names.add("eq-steamerlid");
    if (at === "blender") ["eq-blenderlid", "eq-glass"].forEach((n) => names.add(n));
    if (m.do === "flame") ["eq-torch", "eq-flame"].forEach((n) => names.add(n));
    if (m.do === "work") {
      if (m.tool) names.add(m.tool);
      if (m.body) sets.add(m.body);
    }
    if (m.do === "add") {
      if ("food" in m.thing) names.add(m.thing.look);
      else {
        names.add(inHand(m.thing.basic));
        if (["salt", "sugar"].includes(m.thing.basic) || inHand(m.thing.basic).startsWith("spoon"))
          names.add("spoon");
      }
    }
    if (m.show?.body) sets.add(m.show.body);
    if (m.show?.top) sets.add(m.show.top);
    for (const h of m.show?.heaps ?? []) names.add(h);
    if (m.show?.film === "oil") ["film-oil", "film-oil-hot"].forEach((n) => names.add(n));
    if (m.show?.film === "butter") names.add("film-butter");
    if (m.at === "steamer") names.add("soup-water");
    const wet = m.show?.film && LIQUID[m.show.film];
    if (wet) names.add(`soup-${wet}`);
  }
  for (const s of sets) names.add(`st-${s}`);
  for (const n of names) out.push({ name: n, url: cookUrl(n) });
  const herb = garnishOf(dish.id);
  if (herb) out.push({ name: "garnish", url: cookUrl(garnishPicture(herb)) });
  const done = finishedUrl({ id: dish.id } as CookRecipe);
  if (done) out.push({ name: "dish", url: done });
  return [...new Map(out.map((p) => [p.name, p])).values()];
}
/** Fetched while the food is still being cut. */
export function warmStationArt(dish: StationDish, kitchen: number, wide: boolean): void {
  const more = dish.moves.flatMap((m) =>
    m.do !== "add"
      ? []
      : "food" in m.thing
        ? [cookUrl(`tray-${m.thing.look}`)]
        : [basicUrl(m.thing.basic), bareUrl(m.thing.basic)],
  );
  for (const url of [
    ...stationPictures(dish, kitchen, wide).map((p) => p.url),
    ...more,
    ...STEP_ART.map(stepArt),
    ...dish.finish.map((f) => cookUrl(finishTool(f))),
    kitchenUrl(kitchen, "bell"),
  ])
    new Image().src = url;
}

const CHANGES_SHAPE: ReadonlySet<StageSet> = new Set([
  ...([
    "dough",
    "souffle",
    "calzonefold",
    "wellingtonfold",
    "croutefold",
    "papillotefold",
  ] as const),
  ...(["samosafold", "empanadafold", "springrollfold", "dumplingfold", "enchiladafold"] as const),
  ...(["sushiroll", "kimbaproll", "onigiri"] as const),
]);
/** What a pot of it looks like (public/cook/soup-*.webp). */
const LIQUID: Partial<Record<Film, Liquid>> = {
  water: "water",
  stock: "broth",
  red: "tomato",
  tomato: "tomato",
  cream: "cream",
  sauce: "cream",
  orange: "curry",
  carrot: "carrot",
};
/** One stage fading into the next. */
function drawStage(
  ctx: Ctx,
  art: StoveArt,
  set: StageSet,
  stage: number,
  x: number,
  y: number,
  w: number,
  { turn = 0, squash = 1, alpha = 1 }: { turn?: number; squash?: number; alpha?: number } = {},
) {
  const im = art[`st-${set}`];
  if (!im || alpha <= 0) return;
  const [n, sw, sh] = STAGES[set];
  const at = clamp(stage, 0, n - 1);
  const low = Math.min(n - 1, Math.floor(at));
  const part = at - low;
  const h = (w * sh) / sw;
  ctx.save();
  ctx.translate(x, y);
  if (turn) ctx.rotate(turn);
  ctx.scale(1, squash);
  const a = ctx.globalAlpha * alpha;
  const cell = (i: number, k: number) => {
    ctx.globalAlpha = a * k;
    ctx.drawImage(im, i * sw, 0, sw, sh, -w / 2, -h / 2, w, h);
  };
  // (two pictures of different shapes: the old one goes as the new one comes)
  cell(low, CHANGES_SHAPE.has(set) ? Math.min(1, (1 - part) * 2) : 1);
  if (part > 0.01 && low < n - 1)
    cell(low + 1, CHANGES_SHAPE.has(set) ? Math.min(1, part * 2) : part);
  ctx.restore();
}
export const heightOf = (set: StageSet, w: number) => (w * STAGES[set][2]) / STAGES[set][1];

/** The liquid in the jug or a glass: the painted drink, cut to the walls of what it is in, up to `fill`. */
function drawDrink(
  ctx: Ctx,
  art: StoveArt,
  set: StageSet,
  stage: number,
  fill: number,
  b: Box,
  inside: typeof JUG | typeof GLASS,
  sway = 0,
) {
  if (fill <= 0) return;
  const top = b.y + b.h * inside.top;
  const foot = b.y + b.h * inside.foot;
  const level = foot - (foot - top) * clamp(fill) * 0.94;
  const wall = (y: number, [a, z]: readonly [number, number]) =>
    b.x + b.w * (a + (z - a) * ((y - top) / (foot - top)));
  const left = inside.left as readonly [number, number];
  const right = inside.right as readonly [number, number];
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(wall(level, left), level + sway);
  ctx.quadraticCurveTo(
    b.x + b.w * ((left[0] + right[0]) / 2),
    level - b.w * 0.05,
    wall(level, right),
    level - sway,
  );
  ctx.lineTo(wall(foot, right), foot - b.w * 0.03);
  ctx.quadraticCurveTo(
    (wall(foot, left) + wall(foot, right)) / 2,
    foot + b.w * 0.05,
    wall(foot, left),
    foot - b.w * 0.03,
  );
  ctx.closePath();
  ctx.clip();
  const w = wall(level, right) - wall(level, left);
  const im = art[`st-${set}`];
  if (im) {
    const [n, sw, sh] = STAGES[set];
    const low = Math.min(n - 1, Math.floor(stage));
    const draw = (i: number, a: number) => {
      ctx.globalAlpha = a;
      // (a little wider than the walls: no gap at the sides)
      ctx.drawImage(
        im,
        i * sw,
        0,
        sw,
        sh,
        wall(level, left) - w * 0.12,
        level - w * 0.06,
        w * 1.24,
        foot - level + w * 0.16,
      );
    };
    draw(low, 1);
    if (stage > low && low < n - 1) draw(low + 1, stage - low);
  }
  ctx.restore();
}

export type StationScene = {
  ctx: Ctx;
  art: StoveArt;
  dish: StationDish;
  state: StationState;
  place: Place;
  m: StationMotion;
  calm: boolean;
  W: number;
  H: number;
};

/** The basics that lie on it, and when each fell. */
const strewn = (m: StationMotion, list: readonly { id: BasicId; move: number }[]) =>
  list.map(({ id, move }) => ({ id, at: m.born.get(move)?.at ?? -1e5 }));

/** Evenly over a round dish, as a cook lays cheese on a pizza: never two in one place. */
const sunflower = (
  id: number,
  look: string,
  { cx, cy, rx, ry }: Oval,
): ReturnType<typeof heapSpots> => {
  const n = Math.max(7, sheetOf(look).heap);
  return Array.from({ length: n }, (_, i) => {
    const a = i * 2.399963 + id * 1.3;
    const r = Math.sqrt((i + 0.35) / n);
    return {
      n: i,
      x: cx + Math.cos(a) * r * rx,
      y: cy + Math.sin(a) * r * ry,
      turn: (noise(id, i, 3) - 0.5) * 1.6,
    };
  });
};
/** The loose pieces, heap by heap; `hop` 0-1: they are being tossed. */
function drawHeaps(
  scene: StationScene,
  heaps: readonly Piece[],
  bed: Oval,
  unit: number,
  hop: number,
  tosses: number,
  alpha = 1,
  /** `plate`: only a few beside the dish. `spread`: a topping, evenly all over what it lies on. */
  {
    plate = false,
    spread = false,
    line = false,
    foot,
  }: {
    plate?: boolean;
    spread?: boolean;
    /** In one line from side to side, as a filling lies on a roll (a number: of so many pieces). */
    line?: boolean | number;
    /** What their feet stand in: the pot's soup, the fryer's oil. */
    foot?: (x: number, y: number, width: number) => void;
  } = {},
) {
  const { ctx, art, m, calm } = scene;
  type Bit = { y: number; draw: () => void };
  const bits: Bit[] = [];
  heaps.forEach((h, k) => {
    const size = sheetOf(h.look).size;
    const whole = sheetOf(h.look).heap === 1;
    const born = m.born.get(h.move);
    const id = h.move * 7 + k;
    const now = spread ? sunflower(id, h.look, bed) : heapSpots({ id }, h.look, bed, tosses);
    // (a topping that falls while the pan is still tossing lies where it lies: it has another number of pieces than a heap)
    const was = hop < 1 && !spread ? heapSpots({ id }, h.look, bed, tosses - 1) : now;
    const many = line
      ? Math.min(now.length, line === true ? 5 : line)
      : plate
        ? Math.min(now.length, 9)
        : now.length;
    // (a chicken breast that was halved is two pieces)
    const halves = (h.look === "chicken" || h.look === "cutlet") && whole ? [-0.5, 0.5] : [0];
    for (const [spot, half] of now
      .slice(0, many)
      .flatMap((s) => halves.map((u) => [s, u] as const))) {
      const old = was[spot.n]!;
      let x = old.x + (spot.x - old.x) * ease(hop);
      let y = old.y + (spot.y - old.y) * ease(hop);
      if (whole)
        [x, y] = [
          bed.cx + (half || k - (heaps.length - 1) / 2) * unit * (half ? 0.3 : 0.12),
          bed.cy + half * unit * 0.06,
        ];
      if (line) {
        x = bed.cx + ((spot.n + 0.5) / many - 0.5) * bed.rx * 2;
        y = bed.cy + (noise(id, spot.n) - 0.5) * bed.ry * 0.5;
      }
      const rest = y;
      if (hop < 1)
        y -=
          Math.sin(clamp(hop * 1.15 - noise(id, spot.n) * 0.15) * Math.PI) *
          unit *
          (0.16 + noise(id, spot.n, 9) * 0.16);
      if (born && !calm) {
        const fly = clamp((m.t - born.at - spot.n * 14) / FLY_MS);
        if (fly < 1) {
          x = born.from.x + (x - born.from.x) * ease(fly);
          y = born.from.y + (y - born.from.y) * ease(fly) - Math.sin(fly * Math.PI) * 46;
        }
      }
      const brown = clamp(
        h.golden + (h.golden > 0 ? (noise(id, spot.n, 11) - 0.5) * 0.25 : 0),
        0,
        3,
      );
      bits.push({
        y: rest,
        draw: () => {
          const width = Math.min(unit * 0.44, unit * size * (plate ? 1.15 : whole ? 1.5 : 1.12));
          drawPiece(
            ctx,
            art,
            h.look,
            spot.n,
            brown,
            x,
            y,
            width,
            whole ? 0 : line ? spot.turn * 0.12 : spot.turn,
          );
          if (foot && hop >= 1 && (!born || calm || m.t - born.at > FLY_MS + 200))
            foot(x, y, width);
        },
      });
    }
  });
  ctx.save();
  ctx.globalAlpha *= alpha;
  bits.sort((a, b) => a.y - b.y).forEach((b) => b.draw());
  ctx.restore();
}

/** What shines on the bottom of the pan. */
function poolOf(look: StationLook, m: StationMotion): Pool | null {
  const since = (id: BasicId) => look.basics.find((b) => b.id === id);
  const at =
    m.born.get(since("oil")?.move ?? since("butter")?.move ?? since("sesameoil")?.move ?? -1)?.at ??
    -1e5;
  switch (look.film) {
    case "oil":
      return filmOf([{ id: "oil", at }], m.t);
    case "butter":
      return filmOf([{ id: "butter", at }], m.t);
    case "egg":
      return { c: [248, 196, 58], solid: 0.96, size: 1 };
    case "tomato":
      return { c: [190, 48, 20], solid: 0.9, size: 1 };
    case "stock":
      return { c: [206, 138, 44], solid: 0.8, size: 1 };
    case "cheese":
      return { c: [250, 214, 116], solid: 0.96, size: 1 };
    case "sauce":
    case "cream":
      return { c: [250, 232, 190], solid: 0.96, size: 1 };
    case "red":
      return { c: [176, 30, 12], solid: 0.94, size: 1 };
    case "carrot":
    case "orange":
      return { c: [226, 134, 34], solid: 0.96, size: 1 };
    case "caramel": {
      const k = clamp(look.stage / 2);
      return { c: mix([246, 226, 170], [176, 84, 12], k), solid: 0.72, size: 0.96 };
    }
    default:
      return null;
  }
}

/** The dish with the flame's work on it: each place as brown as the flame has made it. */
let scratch: HTMLCanvasElement | null = null;
function drawFlamed(scene: StationScene, draw: (ctx: Ctx, stage: number) => void, b: Box) {
  const { ctx, state } = scene;
  draw(ctx, 0);
  const k = Math.min(2, window.devicePixelRatio || 1);
  for (const [stage, from, full] of [
    [2, 0, FLAME.GOLDEN_MS],
    [3, FLAME.GOLDEN_MS * 1.6, FLAME.DARK_MS * 1.3],
  ] as const) {
    if (!state.zones.some((z) => z > from)) continue;
    scratch ??= document.createElement("canvas");
    scratch.width = Math.max(1, Math.round(b.w * k));
    scratch.height = Math.max(1, Math.round(b.h * k));
    const c = scratch.getContext("2d");
    if (!c) return;
    c.setTransform(k, 0, 0, k, -b.x * k, -b.y * k);
    state.zones.forEach((z, i) => {
      const a = clamp((z - from) / (full - from));
      if (a <= 0) return;
      const x = b.x + (b.w * ((i % ZONES.cols) + 0.5)) / ZONES.cols;
      const y = b.y + (b.h * (Math.floor(i / ZONES.cols) + 0.5)) / ZONES.rows;
      const rx = (b.w / ZONES.cols) * 1.25;
      const ry = (b.h / ZONES.rows) * 1.05;
      c.save();
      c.translate(x, y);
      c.scale(rx, ry);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, `rgba(0,0,0,${a})`);
      g.addColorStop(0.5, `rgba(0,0,0,${a * 0.85})`);
      g.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = g;
      c.fillRect(-1, -1, 2, 2);
      c.restore();
    });
    c.globalCompositeOperation = "source-in";
    draw(c, stage);
    // (several pictures: each one only inside what the flame has reached)
    c.globalCompositeOperation = "source-over";
    ctx.drawImage(scratch, b.x, b.y, b.w, b.h);
  }
}

/** How far up something reaches in what it is made in, between its bottom (0) and its rim (1): these fill it from wall to wall. */
const FILLS: Partial<Record<StationId | StandId, number>> = {
  stone: 0.4,
  mortar: 0.5,
  paella: 0.42,
  hotpot: 0.34,
  ironpan: 0.34,
  tartpan: 0.6,
};
const SHEETS: ReadonlySet<StageSet> = new Set([
  ...(["enchiladafold", "dumplingfold", "springrollfold", "empanadafold", "samosafold"] as const),
  ...(["wellingtonfold", "croutefold", "papillote", "mash"] as const),
]);
const IN_IRON: ReadonlySet<StageSet> = new Set(["apples", "pastrylid"]);
/** Where the picture lies in its station, how wide it is, and how flat it is seen there (1: as it was painted). */
export function bodyBox(
  set: StageSet,
  place: Place,
): { x: number; y: number; w: number; flat: number } {
  const { mouth, station, stand } = place;
  const fill = ({ cx, cy, rx, ry }: Oval) => ({
    x: cx,
    y: cy,
    w: rx * 2,
    flat: Math.min(1, (ry * 2) / heightOf(set, rx * 2)),
  });
  if (isOven(station)) {
    const view = place.room!.w > place.room!.h ? "wide" : "tall";
    const wide =
      set === "souffle" || set === "potpie" || set === "pavlova"
        ? 0.66
        : set === "quiche"
          ? 0.8
          : 1;
    const w = mouth.rx * 2 * wide;
    if (stand === "ironpan") {
      // (in the iron pan, which stands on the tray)
      const pan = ovenPan(place);
      return fill(ovalIn(pan, SHAPE.ironpan.mouth, SHAPE.ironpan.floor!, FILLS.ironpan!));
    }
    const flat = ON_ITS_FLOOR[set]?.[view] ?? 1;
    // (everything stands on its foot)
    return { x: mouth.cx, y: place.foot - (heightOf(set, w) * flat) / 2, w, flat };
  }
  if (
    place.art &&
    ((HOME[set] && stand === HOME[set]) || (OWN_DISH.has(set) && stand === "ramekin"))
  ) {
    const { x, y, w, h } = place.art;
    return { x: x + w / 2, y: y + h - heightOf(set, w) / 2, w, flat: 1 };
  }
  if (OWN_DISH.has(set))
    // (a round dish is as high as it is wide; the flat baking dish is wider)
    return {
      x: mouth.cx,
      y: mouth.cy,
      w: mouth.rx * 2 * (set === "spanakopita" ? 1.45 : 1),
      flat: 1,
    };
  const key = station === "counter" ? stand : station;
  const up = key ? FILLS[key] : undefined;
  if (up !== undefined && (station !== "hotpot" || IN_IRON.has(set))) {
    const at = fill(levelOf(place, up));
    // (a mash is a heap; rice is one too, until it is pressed against the stone)
    return station === "mortar" ? { ...at, y: at.y - mouth.ry * 0.05, flat: 0.84 } : at;
  }
  /** (a mix is made in a mortar or a dish, and lies smaller on the board; noodles leave a pot its rim) */
  const less =
    station === "coals"
      ? 1.16
      : stand === "board" && (set === "falafelmix" || set === "fishcakemix")
        ? 0.52
        : // (no more rice than the four bars it is pressed into)
          stand === "board" && set === "stonerice"
          ? 0.56
          : // (a ball of dough for two flat cakes, not for a pizza)
            stand === "board" && set === "dough"
            ? 0.76
            : station === "pot"
              ? 0.88
              : 1;
  const w = mouth.rx * 2 * (IN[set] ?? 0.9) * less;
  const lift =
    station === "counter" && stand === "board"
      ? // (what stands on the board stands up from it; a sheet lies in its middle)
        heightOf(set, w) * (set === "pavlova" ? 0.34 : SHEETS.has(set) ? -0.03 : 0.06)
      : 0;
  const down = station === "pan" || station === "wok" || station === "pot" ? mouth.ry * 0.16 : 0;
  return { x: mouth.cx, y: mouth.cy + down - lift, w, flat: 1 };
}
/** The iron pan on the oven's tray. */
const ovenPan = (place: Place): Box => {
  const w = place.mouth.rx * 2 * 1.06;
  const h = w * SHAPE.ironpan.ratio;
  return { x: place.mouth.cx - w / 2, y: place.foot - h, w, h };
};
const ovalIn = (b: Box, mouth: readonly number[], floor: readonly number[], up: number): Oval => {
  const at = ([x, y, rx, ry]: readonly number[]): Oval => ({
    cx: b.x + b.w * x!,
    cy: b.y + b.h * y!,
    rx: b.w * rx!,
    ry: b.h * ry!,
  });
  return levelOf({ mouth: at(mouth), floor: at(floor) }, up);
};
/** Where the salt and the herbs lie: on the food, never on the rim and the wall of the dish it bakes in. */
export function grainsOn(set: StageSet | null, place: Place): Oval {
  const { bed } = place;
  if (!set || !isOven(place.station) || place.stand === "ironpan")
    return { cx: bed.cx, cy: bed.cy, rx: bed.rx * 0.95, ry: bed.ry * 0.95 };
  const b = bodyBox(set, place);
  const h = heightOf(set, b.w) * b.flat;
  const [x, y, rx, ry] =
    HOME[set] === "dish"
      ? [0.51, 0.422, 0.33, 0.28]
      : HOME[set] === "tartpan"
        ? [0.5, 0.45, 0.38, 0.33]
        : OWN_DISH.has(set)
          ? [0.5, 0.34, 0.34, 0.2]
          : [0.5, 0.48, 0.38, 0.34];
  return {
    cx: b.x + (x! - 0.5) * b.w,
    cy: b.y + (y! - 0.5) * h,
    rx: rx! * b.w,
    ry: ry! * h,
  };
}
/** The box the torch browns. */
export function flameBox(set: StageSet, place: Place): Box {
  const { x, y, w } = bodyBox(set, place);
  const many = manyOf(set, false);
  const rx = many.length > 1 ? place.mouth.rx * 0.77 + w / 2 : w / 2;
  const h = heightOf(set, w);
  // (only the top of a little dish is browned)
  const top = set === "brulee" ? 0.56 : 1;
  return { x: x - rx, y: y - h / 2, w: rx * 2, h: h * top };
}

function drawBody(
  scene: StationScene,
  look: StationLook,
  set: StageSet,
  stage: number,
  alpha: number,
  squash: number,
  flaming: boolean,
) {
  const { ctx, art, place } = scene;
  const at = bodyBox(set, place);
  const many =
    set === "enchiladafold" && place.stand === "dish"
      ? ROLLS
      : manyOf(set, place.station === "coals", place.station);
  // (rice in the stone bowl is a heap until it is pressed against the stone)
  const flat =
    set === "stonerice" && place.station === "stone"
      ? 0.78 + (at.flat - 0.78) * clamp(stage)
      : at.flat;
  const one = (c: Ctx, st: number) => {
    for (const [u, v, turn] of many)
      drawStage(c, art, set, st, at.x + u * place.mouth.rx, at.y + v * place.mouth.ry, at.w, {
        turn,
        squash: squash * flat,
        alpha: c === ctx ? alpha : 1,
      });
  };
  const h = heightOf(set, at.w) * at.flat;
  const im = art[`st-${set}`];
  const pressing = set === "stonerice" && place.station === "counter" && place.stand === "board";
  if (
    im &&
    !pressing &&
    (place.station === "counter" || isOven(place.station) || place.station === "coals")
  )
    for (const [u, v] of many) {
      const [n, sw, sh] = STAGES[set];
      const b = {
        x: at.x + u * place.mouth.rx - at.w / 2,
        y: at.y + v * place.mouth.ry - h / 2,
        w: at.w,
        h,
      };
      castShadow(
        ctx,
        im,
        b,
        { x: Math.round(clamp(stage, 0, n - 1)) * sw, y: 0, w: sw, h: sh },
        alpha,
      );
    }
  if (flaming) return drawFlamed(scene, one, flameBox(set, place));
  // rice pressed on the board: the heap becomes four small bars, a nigiri's
  if (pressing) {
    const bars = clamp(stage);
    if (bars < 1)
      drawStage(ctx, art, set, 0, at.x, at.y, at.w * (1 - bars * 0.25), {
        squash,
        alpha: alpha * (1 - bars),
      });
    if (bars > 0)
      for (const [u, v, turn] of IN_A_ROW)
        drawStage(
          ctx,
          art,
          set,
          0,
          at.x + u * place.mouth.rx,
          at.y + v * place.mouth.ry,
          // (a bar is a little shorter than the salmon that hangs over it)
          place.mouth.rx * 0.47,
          { turn, alpha: alpha * bars },
        );
    return;
  }
  if (look.fold && set === "omelette") return drawFolded(ctx, art, stage, at, alpha);
  if (look.fold)
    return drawHalf(ctx, art, set, stage, { x: at.x, y: at.y, w: at.w * 0.86 }, alpha, (bed) =>
      drawHeaps(scene, look.heaps, bed, at.w * 0.86, 1, 0),
    );
  one(ctx, stage);
}
/** The omelette folded in half: its plain side over the spinach. */
function drawFolded(
  ctx: Ctx,
  art: StoveArt,
  stage: number,
  at: { x: number; y: number; w: number },
  alpha: number,
) {
  const im = art["st-omelette"];
  if (!im) return;
  const [, sw, sh] = STAGES.omelette;
  const h = heightOf("omelette", at.w);
  const i = Math.round(clamp(stage, 0, 3));
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(at.x, at.y);
  // (a half moon, its round side to the front)
  ctx.scale(1.42, 0.78);
  ctx.rotate(Math.PI / 2 + 0.16);
  const half = at.w / 2;
  ctx.drawImage(im, i * sw + sw / 2, 0, sw / 2, sh, -half * 0.45, -h / 2, half, h);
  ctx.scale(-1, 1);
  ctx.drawImage(im, i * sw, 0, sw / 2, sh, -half * 0.37, -h / 2, half * 0.9, h);
  ctx.restore();
}

/** A crêpe folded over its filling: its near half, the filling that looks out of it, and the far half under it. */
function drawHalf(
  ctx: Ctx,
  art: StoveArt,
  set: StageSet,
  stage: number,
  at: { x: number; y: number; w: number },
  alpha: number,
  filling: (bed: Oval) => void,
) {
  const h = heightOf(set, at.w);
  for (const [down, k, dark] of [
    [h * 0.05, 1, 0.24],
    [-h * 0.04, 0.95, 0],
  ] as const) {
    if (!dark) filling({ cx: at.x, cy: at.y + h * 0.34, rx: at.w * 0.3, ry: h * 0.1 });
    ctx.save();
    ctx.translate(at.x, at.y + down);
    // (the fold is a soft line, not a cut)
    const a = (at.w * k) / 2;
    ctx.beginPath();
    ctx.moveTo(-a * 0.97, h * 0.02);
    ctx.quadraticCurveTo(-a * 0.95, -h * 0.2, -a * 0.7, -h * 0.22);
    ctx.quadraticCurveTo(0, -h * 0.3, a * 0.7, -h * 0.22);
    ctx.quadraticCurveTo(a * 0.95, -h * 0.2, a * 0.97, h * 0.02);
    ctx.lineTo(at.w, h * 2);
    ctx.lineTo(-at.w, h * 2);
    ctx.closePath();
    ctx.clip();
    // (the half that is seen is nearly as deep as the whole was)
    ctx.translate(0, -h * 0.26);
    ctx.scale(1, 1.5);
    drawStage(ctx, art, set, stage, 0, 0, at.w * k, { alpha });
    if (dark) {
      ctx.globalAlpha *= dark * alpha;
      ctx.fillStyle = "#4a2208";
      ctx.beginPath();
      ctx.ellipse(0, 0, (at.w * k) / 2, h / 2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

/** The flame under a pan. */
function drawBurner(scene: StationScene) {
  const { ctx, art, place, m, calm } = scene;
  const { ring, mouth, foot } = place;
  if (!ring) return;
  put(ctx, art["burner"], ring);
  shadow(ctx, mouth.cx, foot, ring.w * 0.45, ring.h * 0.3, 0.6);
  const flame = art["flame"];
  if (!flame) return;
  const w = ring.w * 0.86;
  const h = Math.min(w * 0.42, ring.h * 0.86);
  const cx = ring.x + ring.w / 2;
  const y = place.wok ? ring.y + ring.h * 0.62 : foot;
  const frame = calm ? 0 : Math.floor(m.t / 110) % 3;
  ctx.drawImage(flame, frame * 480, 0, 480, 210, cx - w / 2, y - h * 0.72, w, h);
  glow(ctx, cx, y, w * 0.62, h * 0.5, "70,140,255", 0.28);
}

const SPREAD_ON: ReadonlySet<StageSet> = new Set([
  ...([
    "dough",
    "tortilla",
    "stonerice",
    "pavlova",
    "calzonefold",
    "pastry",
    "pastrylid",
    "crepe",
  ] as const),
  ...(["nori", "sushiroll", "kimbaproll", "samosafold", "empanadafold", "naan"] as const),
]);
const LOW: ReadonlySet<StationId> = new Set([
  ...(["pan", "wok", "paella", "mortar", "stone", "steamer", "pot", "hotpot", "handi"] as const),
  "sizzle",
]);
/** Everything in its own corner of the iron pot. */
const CORNERS: Many = [
  [-0.52, -0.4, 0],
  [0.5, 0.42, 0],
  [0.52, -0.42, 0],
  [-0.5, 0.44, 0],
];
const cornerOf = (bed: Oval, k: number): Oval => {
  const [u, v] = CORNERS[k % CORNERS.length]!;
  return {
    cx: bed.cx + u * bed.rx,
    cy: bed.cy + v * bed.ry,
    rx: bed.rx * 0.5,
    ry: bed.ry * 0.56,
  };
};
/** What was made before, in one of the kitchen's trays beside the work. */
function drawWaits(scene: StationScene, look: StationLook) {
  const { ctx, art, dish, state, place, m } = scene;
  if (!look.waits || !place.art) return;
  const at = currentMove(dish, state);
  const move = at < 0 ? undefined : dish.moves[at];
  const b = place.side;
  const go =
    move?.do === "work" && move.bring ? { x: m.hand?.x ?? 0, y: m.hand?.y ?? 0 } : { x: 0, y: 0 };
  shadow(ctx, b.x + b.w / 2, b.y + b.h * 0.86, b.w * 0.55, b.h * 0.2, 0.5);
  put(ctx, art["tray"], b);
  ctx.save();
  ctx.translate(go.x, go.y);
  const inTray = { cx: b.x + b.w / 2, cy: b.y + b.h * 0.46, rx: b.w * 0.26, ry: b.h * 0.18 };
  const { body, stage, heaps } = look.waits;
  if (body) {
    const w = Math.min(b.w * 0.74, (b.h * 0.86 * STAGES[body][1]) / STAGES[body][2]);
    drawStage(ctx, art, body, stage, inTray.cx, inTray.cy, w);
  }
  drawHeaps(scene, heaps, inTray, b.w * 0.9, 1, 0);
  ctx.restore();
}
/** The fryer: the food lies in its basket, which is lifted out and carried to the plate. */
function drawFryerAt(scene: StationScene, look: StationLook) {
  const { ctx, art, dish, state, place, m, calm } = scene;
  if (!place.art) return;
  const at = currentMove(dish, state);
  const move = at < 0 ? undefined : dish.moves[at];
  const held = move?.do === "heat" || move?.do === "out" ? m.hand : null;
  const box = { art: place.art, bed: place.bed, mouth: place.mouth };
  const fryer = fryerAround(ctx, art, box, held, m.t, calm);
  fryer.under(1);
  const flying = look.heaps.some((h) => m.t - (m.born.get(h.move)?.at ?? -1e5) < FLY_MS + 240);
  const food = () =>
    drawHeaps(scene, look.heaps, fryer.bed, place.art!.w * 0.9, 1, 0, 1, {
      ...(fryer.lifted ? {} : { foot: (x, y, w) => inFryer(ctx, x, y, w) }),
    });
  const raw = move?.do === "heat" && sidePhase(move.sides[state.side]!, state.heat) === "raw";
  if (flying || fryer.lifted) food();
  else
    fryer.inOil(() => {
      food();
      if (look.heaps.length) fryer.bubbles(raw ? 46 : 18, 1);
    });
  fryer.front();
}

function drawAt(scene: StationScene, look: StationLook) {
  const { ctx, art, dish, state, place, m, calm } = scene;
  const { mouth, bed, station, stand } = place;
  if (station === "fryer") {
    drawFryerAt(scene, look);
    return drawWaits(scene, look);
  }
  const at = currentMove(dish, state);
  const move = at < 0 ? undefined : dish.moves[at];
  const held = m.hand;
  const fresh = calm ? 1 : clamp((m.t - m.bodyAt) / 260);
  // a toss, a flip or a turn that was just made
  const turned = m.turn && !calm ? m.turn : null;
  const tp = turned?.how === "toss" ? clamp((m.t - turned.at) / TOSS_MS) : 1;
  const fp =
    turned && (turned.how === "flip" || turned.how === "turn")
      ? clamp((m.t - turned.at) / FLIP_MS)
      : 1;
  const hop = Math.sin(fp * Math.PI) * mouth.rx * 0.34 + Math.sin(tp * Math.PI) * mouth.rx * 0.08;
  const squash = fp < 1 ? Math.max(0.12, Math.abs(Math.cos(fp * Math.PI))) : 1;
  const tosses = m.tosses.get("pan")?.n ?? 0;
  const running =
    m.t < m.runUntil || (move?.do === "work" && move.how === "hold" && m.tool?.on === true);
  const shake = running && !calm ? Math.sin(m.t / 18) * 1.8 : 0;

  if (place.ring) drawBurner(scene);
  ctx.save();
  // the whole pan is moved by its handle; in the oven, over the coals and on the board only the food is
  const wholePan =
    LOW.has(station) ||
    station === "blender" ||
    (station === "counter" && move?.do === "out" && stand === "tartpan");
  const lidOnly = move?.do === "heat" && move.sides[state.side]?.how === "lid";
  const dx = (held?.x ?? 0) + shake;
  const dy = held?.y ?? 0;
  if (wholePan && !lidOnly) ctx.translate(dx, dy);
  if (place.wok) {
    put(ctx, art["wok"], place.wok);
  }
  const eq = eqOf(station, stand);
  const own = look.body !== null && OWN_DISH.has(look.body);
  if (place.art) {
    if (ofTheStove(station)) put(ctx, art[station], place.art);
    else if (station === "coals") {
      castShadow(ctx, art["grill"], place.art);
      put(ctx, art["grill"], place.art);
    } else if (eq && !(own && station === "counter") && look.body !== "papillotefold") {
      if (!place.ring) castShadow(ctx, art[`eq-${eq}`], place.art);
      if (place.wok) {
        // (it sits down in the wok: the wok's front wall hides its foot, and the water simmers round it)
        const o = place.layout.wares.wok!;
        const k = place.wok.w / o.art.w;
        const rim = {
          cx: place.wok.x + (o.mouth.cx - o.art.x) * k,
          cy: place.wok.y + (o.mouth.cy - o.art.y) * k,
          rx: o.mouth.rx * k,
          ry: o.mouth.ry * k,
        };
        drawSurface(ctx, {
          mouth: rim,
          level: 1,
          at: { cx: rim.cx, cy: rim.cy + rim.ry * 0.1, rx: rim.rx * 0.93, ry: rim.ry * 0.86 },
          t: m.t,
          heat: 1,
          stir: 0,
          calm,
          liquid: "water",
          picture: undefined,
          looks: { cold: art["soup-water"] },
        });
        ctx.save();
        ctx.beginPath();
        ctx.rect(rim.cx - rim.rx * 2, 0, rim.rx * 4, rim.cy);
        ctx.ellipse(rim.cx, rim.cy, rim.rx, rim.ry, 0, 0, Math.PI);
        ctx.clip();
        put(ctx, art[`eq-${eq}`], place.art);
        ctx.restore();
      } else put(ctx, art[`eq-${eq}`], place.art);
    }
  } else if (stand && look.body && !own) {
    // (the iron pan the tatin was made in, on the oven's tray)
    const pan = ovenPan(place);
    castShadow(ctx, art[`eq-${equipmentOf(stand)}`], pan);
    put(ctx, art[`eq-${equipmentOf(stand)}`], pan);
  }
  if (station === "coals")
    glow(
      ctx,
      mouth.cx,
      mouth.cy,
      mouth.rx,
      mouth.ry,
      "255,96,20",
      0.4 + Math.sin(m.t / 190) * 0.06 + Math.sin(m.t / 83) * 0.04,
    );
  if (isOven(station))
    glow(
      ctx,
      mouth.cx,
      mouth.cy - mouth.ry,
      mouth.rx * 1.7,
      mouth.ry * 2.2,
      "255,120,40",
      0.16 + (calm ? 0 : Math.sin(m.t / 230) * 0.03),
    );
  ctx.save();
  if (!wholePan) ctx.translate(dx, dy);
  const flying = [...look.heaps, ...look.basics].some(
    (h) => m.t - (m.born.get(h.move)?.at ?? -1e5) < FLY_MS + 240,
  );
  const inside = LOW.has(station);
  const clip = () => {
    ctx.beginPath();
    ctx.ellipse(mouth.cx, mouth.cy, mouth.rx, mouth.ry, 0, 0, Math.PI * 2);
    ctx.clip();
  };
  ctx.save();
  if (inside) clip();
  const wet = station === "pot" && look.film ? LIQUID[look.film] : undefined;
  if (wet) {
    const surface = { mouth, level: 0.82, t: m.t, heat: move?.do === "heat" ? 1 : 0.4, stir: 0 };
    drawSurface(ctx, {
      ...surface,
      liquid: wet,
      calm,
      ...(wet === "water"
        ? { picture: undefined, looks: { cold: art["soup-water"] } }
        : { picture: art[`soup-${wet}`] }),
    });
  }
  const pool = wet ? null : poolOf(look, m);
  if (pool && look.body !== "frittata")
    drawFilm(
      ctx,
      // (oil and butter run over the flat bottom; a soup or a sauce stands higher)
      ofTheStove(station) || pool.solid < 0.75 ? place.floor : levelOf(place, 0.5),
      pool,
      m.t,
      1,
      calm,
      look.film === "oil"
        ? { cold: art["film-oil"], hot: art["film-oil-hot"] }
        : look.film === "butter"
          ? { foam: art["film-butter"] }
          : {},
    );
  if (isDrink(look.body) && place.art) {
    drawDrink(
      ctx,
      art,
      look.body!,
      look.stage,
      look.fill,
      place.art,
      JUG,
      running && !calm ? Math.sin(m.t / 60) * 4 : 0,
    );
    // the glass is in front of it
    ctx.save();
    ctx.globalAlpha = 0.3;
    put(ctx, art["eq-blender"], place.art);
    ctx.restore();
  } else {
    // being threaded, pounded, laid in a ring: the loose pieces go as the dish comes
    const coming =
      move?.do === "work" && move.body && state.part > 0 && move.body === look.body
        ? state.part
        : 1;
    const before = coming < 1 ? stationLook(dish, { ...state, part: 0 }) : null;
    const set = look.body;
    const unit =
      station === "counter" && stand === "board"
        ? mouth.rx * 1.7
        : Math.min(mouth.rx * 2.1, mouth.ry * 4.2);
    /** What lies on a dough, a tortilla, the rice: all over it. */
    const on = set !== null && move?.do !== "heat" && SPREAD_ON.has(set);
    const round = set ? bodyBox(set, place) : null;
    const lay =
      on && round
        ? set === "calzonefold"
          ? // (only on the near half: the other is folded over it)
            {
              cx: round.x,
              cy: round.y + heightOf(set, round.w) * 0.2,
              rx: round.w * 0.33,
              ry: heightOf(set, round.w) * 0.17,
            }
          : {
              cx: round.x,
              cy: round.y,
              rx: round.w * 0.37,
              ry: heightOf(set, round.w) * round.flat * 0.37,
            }
        : bed;
    const soup = wet ?? (look.film === "stock" || look.film === "red" ? LIQUID[look.film] : null);
    const foot = soup
      ? (x: number, y: number, w: number) => sink(ctx, x, y, w * 0.86, bodyOf(soup), hides(soup))
      : undefined;
    if (before && before.body !== look.body) {
      if (before.body) drawBody(scene, before, before.body, before.stage, 1, 1, false);
      drawHeaps(
        scene,
        before.heaps,
        bed,
        unit,
        1,
        tosses + Math.floor(state.part * 6),
        1 - clamp((coming - 0.45) / 0.55),
      );
    }
    if (set)
      drawBody(
        scene,
        look,
        set,
        look.stage,
        coming < 1 ? clamp(coming / 0.55) : fresh,
        squash,
        move?.do === "flame" && state.zones.some((z) => z > 0),
      );
    if (flying || hop > 0) {
      ctx.restore();
      ctx.save();
    }
    // (cream poured over what lies in the pastry)
    if (set === "pastry" && look.film && round)
      drawWet(scene, look.film, {
        cx: round.x,
        cy: round.y,
        rx: round.w * 0.42,
        ry: heightOf(set, round.w) * round.flat * 0.42,
      });
    if (look.heaps.length && !look.fold) {
      // (a sauce or an egg that covers the pan is not darkened by what lies in it; white paper only a little)
      if (!set && !(pool && pool.solid > 0.75))
        shadow(
          ctx,
          bed.cx,
          bed.cy + bed.ry * 0.6,
          bed.rx * 1.3,
          bed.ry * 1.5,
          stand === "paper" ? 0.14 : 0.35,
        );
      ctx.save();
      ctx.translate(0, fp < 1 ? -hop : 0);
      if (round && (set === "sushiroll" || set === "kimbaproll"))
        look.heaps.forEach((h, k) =>
          drawHeaps(
            scene,
            [h],
            {
              cx: round.x,
              cy: round.y + heightOf(set, round.w) * ((k + 0.5) / 5 - 0.42),
              rx: round.w * 0.33,
              ry: heightOf(set, round.w) * 0.06,
            },
            unit * 0.62,
            1,
            0,
            1,
            { line: true },
          ),
        );
      else if (station === "hotpot" && look.film === "stock")
        look.heaps.forEach((h, k) =>
          drawHeaps(scene, [h], cornerOf(bed, k), unit * 0.86, 1, 0, 1, {
            ...(foot ? { foot } : {}),
          }),
        );
      else
        drawHeaps(scene, look.heaps, lay, unit, tp, tosses, 1, {
          spread: on,
          ...(foot && !set ? { foot } : {}),
        });
      ctx.restore();
    }
    drawAdded(
      ctx,
      strewn(m, look.basics).filter((a) => !isPoured(a.id)),
      m.t,
      grainsOn(set, place),
      mouth.rx * 1.7,
      place.ring !== null,
    );
    const tint = sauceOn(look.basics);
    if (tint && (look.heaps.length || set)) {
      ctx.save();
      ctx.globalCompositeOperation = "multiply";
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, `rgba(${tint},.5)`);
      g.addColorStop(0.8, `rgba(${tint},.34)`);
      g.addColorStop(1, `rgba(${tint},0)`);
      ctx.translate(bed.cx, bed.cy);
      ctx.scale(bed.rx * 1.25, bed.ry * 1.3);
      ctx.fillStyle = g;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    }
    if (look.top) {
      const many = eggsOf(dish);
      const w = mouth.rx * (many.length > 1 ? 0.74 : 0.9);
      for (const [u, v, turn] of many)
        drawStage(
          ctx,
          art,
          look.top,
          look.topStage,
          mouth.cx + u * mouth.rx,
          mouth.cy + mouth.ry * (0.12 + v),
          w,
          { turn: turn * 0.2, alpha: fresh },
        );
    }
  }
  ctx.restore();
  ctx.restore();
  // the lid
  if (look.lid || (move?.do === "work" && move.how === "drop")) {
    const on = look.lid;
    const name = `eq-${station}lid`;
    const im = art[name];
    if (im && place.art) {
      const w = place.art.w * (station === "blender" ? 0.82 : station === "handi" ? 0.84 : 0.99);
      const h = station === "handi" && on ? handiLid(place).h : (w * im.height) / im.width;
      const y =
        station === "blender"
          ? place.art.y + place.art.h * 0.055 - h * 0.62
          : station === "handi"
            ? mouth.cy + mouth.ry * 1.05 - h
            : mouth.cy - h * 0.66;
      const mine = lidOnly || !on;
      const cx = station === "blender" ? place.art.x + place.art.w * 0.455 : mouth.cx;
      if (!on && hasLid(station)) {
        // waiting to be put on, it lies beside the steamer on the stove, and grows to its own size in the hand
        const b = place.side;
        const [fx, fy] = [b.x + b.w * 0.5, b.y + b.h * 0.5];
        const far = Math.hypot(cx - fx, y + h / 2 - fy) || 1;
        const near = clamp(Math.hypot(held?.x ?? 0, held?.y ?? 0) / far);
        const least = Math.min(0.52, (b.w * 1.04) / w);
        const k = least + (1 - least) * near;
        if (near < 0.1) shadow(ctx, fx, fy + h * k * 0.36, w * k * 0.9, h * k * 0.4, 0.5);
        ctx.drawImage(
          im,
          fx - (w * k) / 2 + (held?.x ?? 0),
          fy - (h * k) / 2 + (held?.y ?? 0),
          w * k,
          h * k,
        );
      } else {
        // (the blender's hangs over its jug)
        const up = on ? 0 : -h * 0.9 + (calm ? 0 : Math.sin(m.t / 300) * 4);
        ctx.drawImage(
          im,
          cx - w / 2 + (mine ? (held?.x ?? 0) : 0),
          y + up + (mine ? (held?.y ?? 0) : 0),
          w,
          h,
        );
      }
    }
  }
  ctx.restore();
  drawTool(scene, look);
  drawWaits(scene, look);
}
const TONES: Partial<Record<BasicId, string>> = {
  soy: "120,62,24",
  paprika: "214,86,34",
  spice: "224,150,40",
  oyster: "96,48,22",
  chillipaste: "214,70,40",
  peanut: "196,134,74",
  greencurry: "150,170,70",
};
const sauceOn = (list: readonly { id: BasicId }[]): string | undefined =>
  list.reduce<string | undefined>((t, b) => TONES[b.id] ?? t, undefined);

/** The pestle, the spoon or the torch in the hand. */
function drawTool(scene: StationScene, look: StationLook) {
  const { ctx, art, dish, state, place, m, calm } = scene;
  const at = currentMove(dish, state);
  const move = at < 0 ? undefined : dish.moves[at];
  const { mouth } = place;
  if (move?.do === "flame" && look.body) {
    const box = flameBox(look.body, place);
    const burst = m.burst && m.t < m.burst.until ? m.burst : null;
    const tip = m.tool ?? burst ?? { x: box.x + box.w * 0.98, y: box.y - box.h * 0.1 };
    const on = m.tool ? m.tool.on : !!burst;
    const w = Math.min(150, Math.max(92, place.mouth.rx * 0.62));
    const torch = art["eq-torch"];
    const fire = art["eq-flame"];
    // (while it waits it is seen whole, under the strip)
    const { guide } = place.layout;
    const under = guide.y + guide.h;
    const right = guide.x * 2 + guide.w;
    // the nozzle is at (0.03, 0.06) of the torch, and its flame goes down to the left
    const nozzle = on
      ? { x: tip.x + w * 0.58, y: tip.y - w * 0.3 }
      : {
          x: Math.min(tip.x + w * 0.5, right - w * 0.98),
          y: Math.max(under + w * 0.12 + 8, tip.y - w * 0.4),
        };
    if (on && fire) {
      const fw = w * (0.74 + (calm ? 0 : Math.sin(m.t / 40) * 0.03));
      ctx.save();
      ctx.translate(nozzle.x, nozzle.y);
      // (painted from the top left down to the right: turned over, so that it points at the food)
      ctx.scale(1, -1);
      ctx.rotate(-0.06);
      ctx.drawImage(fire, -fw * 0.96, -fw * 0.44, fw, fw * 0.515);
      ctx.restore();
      glow(ctx, tip.x, tip.y, w * 0.5, w * 0.34, "255,170,70", 0.5);
    }
    if (torch)
      ctx.drawImage(
        torch,
        nozzle.x - w * 0.04,
        nozzle.y - w * 0.12,
        w,
        (w * torch.height) / torch.width,
      );
    return;
  }
  if (move?.do !== "work" || !move.tool) return;
  const im = art[move.tool];
  if (!im) return;
  const pound = move.how === "pound";
  const across = move.tool === "eq-rollingpin" || move.tool === "eq-brush";
  const w =
    move.tool === "eq-rollingpin"
      ? mouth.rx * 1.5
      : move.tool === "eq-strainer"
        ? Math.max(130, mouth.rx * 1.1)
        : pound
          ? mouth.rx * 0.62
          : Math.max(120, mouth.rx * 0.95);
  const down = calm ? 0 : Math.max(0, 1 - Math.abs((m.t - m.poundAt) / 110 - 1));
  const rest = { x: mouth.cx + mouth.rx * 0.3, y: mouth.cy - mouth.ry * 0.1 };
  const p = m.tool ?? rest;
  const x = clamp(p.x, mouth.cx - mouth.rx * 0.6, mouth.cx + mouth.rx * 0.6);
  const y = clamp(p.y, mouth.cy - mouth.ry * 0.7, mouth.cy + mouth.ry * 0.6);
  const h = (w * im.height) / im.width;
  if (pound) ctx.drawImage(im, x - w * 0.3, y - h * 0.92 - (m.tool ? 26 : 8) * (1 - down), w, h);
  else if (move.tool === "eq-strainer") drawStrained(ctx, art, im, look, x, y - h * 0.3, w, h);
  else if (across)
    // (the pin lies under the hands; the brush touches with its hair)
    ctx.drawImage(im, x - w * (move.tool === "eq-brush" ? 0.06 : 0.5), y - h * 0.5, w, h);
  else ctx.drawImage(im, x - w * 0.12, y - h * 0.9, w, h);
}

/** The noodles in the strainer: they lie in it, behind its front. */
function drawStrained(
  ctx: Ctx,
  art: StoveArt,
  im: HTMLImageElement,
  look: StationLook,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const [left, top] = [x - w / 2, y - h * 0.3];
  ctx.drawImage(im, left, top, w, h);
  if (look.body) drawStage(ctx, art, look.body, look.stage, x, top + h * 0.17, w * 0.74);
  // (its front rim is before them)
  const from = 0.22;
  ctx.drawImage(
    im,
    0,
    im.height * from,
    im.width,
    im.height * (1 - from),
    left,
    top + h * from,
    w,
    h * (1 - from),
  );
}

/** Tortilla chips standing round the mortar. */
function drawChips(ctx: Ctx, { cx, cy, rx, ry }: Oval, w: number, go: number) {
  const n = 13;
  for (let i = 0; i < n; i++) {
    if (go < (i / n) * 0.7) continue;
    const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
    ctx.save();
    ctx.translate(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry);
    ctx.rotate(a + (noise(i, 5) - 0.5) * 0.9);
    ctx.scale(1, 0.84);
    const g = ctx.createLinearGradient(-w / 2, -w / 2, w / 2, w / 2);
    g.addColorStop(0, "#f6c65c");
    g.addColorStop(0.55, "#e59f33");
    g.addColorStop(1, "#c57a1f");
    ctx.beginPath();
    ctx.moveTo(w * 0.56, 0);
    ctx.quadraticCurveTo(0, -w * 0.2, -w * 0.4, -w * 0.46);
    ctx.quadraticCurveTo(-w * 0.28, 0, -w * 0.4, w * 0.46);
    ctx.quadraticCurveTo(0, w * 0.2, w * 0.56, 0);
    ctx.closePath();
    ctx.shadowColor = "rgba(70,35,10,.45)";
    ctx.shadowBlur = 3;
    ctx.shadowOffsetY = 1.5;
    ctx.fillStyle = g;
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(140,76,18,.7)";
    ctx.stroke();
    ctx.fillStyle = "rgba(150,82,20,.5)";
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      ctx.arc(
        (noise(i, k, 1) - 0.55) * w * 0.5,
        (noise(i, k, 2) - 0.5) * w * 0.3,
        w * 0.03,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    ctx.restore();
  }
}

/** The plate, with all that lies on it. */
function drawStationPlate(scene: StationScene, look: StationLook) {
  const { ctx, art, dish, place, m, calm, state } = scene;
  const b = place.layout.plate;
  shadow(ctx, b.x + b.w * 0.52, b.y + b.h * 0.86, b.w * 0.56, b.h * 0.26, 0.55);
  const made = { ctx, art, layout: place.layout, m, calm };
  if (art["dish"] && worked(made) >= 1) return drawMade(made);
  put(ctx, art["plate"], b);
  const { plate } = look;
  const cx = b.x + b.w * 0.5;
  const cy = b.y + b.h * 0.48;
  const go = calm ? 1 : clamp((m.t - m.outAt) / FLY_MS);
  const from = m.outFrom ?? { x: cx, y: cy };
  const x = from.x + (cx - from.x) * ease(go);
  const y = from.y + (cy - from.y) * ease(go) - Math.sin(go * Math.PI) * 36;
  const drink = inGlasses(plate.body) || inGlasses(look.body);
  const vessel = plate.station ? drawVessel(scene, plate.station, { x, y }, b) : null;
  if (plate.under) {
    // (beside what came in its own pan; else under everything)
    const aside = vessel ? [b.w * 0.33, b.h * 0.24] : [0, 0];
    const w = b.w * (vessel ? 0.3 : (ON_PLATE[plate.under] ?? 0.62));
    const came = [...m.born].find(
      ([move]) => dish.moves[move]?.show?.body === plate.under && isSide(dish, move),
    )?.[1];
    const tacos = plate.under === "tortilla" && !vessel;
    for (const [u, v] of tacos ? TORTILLAS : [[0, 0]])
      drawStage(
        ctx,
        art,
        plate.under,
        0,
        cx + aside[0]! + u! * b.w,
        cy + aside[1]! + v! * b.h,
        // (rice looks out from under the egg on it)
        w * (tacos ? 0.84 : plate.under === "stonerice" ? 1.56 : 1),
        { alpha: calm || !came ? 1 : clamp((m.t - came.at) / 260) },
      );
  }
  // (an opened roll: all that goes in it lies along its lower half, on the crumb, never over the crust and the plate)
  const rollW = b.w * ON_PLATE.rollopen!;
  const rollH = heightOf("rollopen", rollW);
  const inRoll: Oval | null =
    plate.under === "rollopen"
      ? { cx, cy: cy + rollH * 0.15, rx: rollW * 0.38, ry: rollH * 0.12 }
      : null;
  const mayoOnIt = inRoll && plate.basics.some((a) => a.id === "mayo");
  if (inRoll && mayoOnIt)
    drawDressing(ctx, { ...inRoll, cy: inRoll.cy + rollH * 0.02 }, plate.basics, m);
  if (plate.film && !vessel) drawSauce(scene, plate.film, { x, y }, b, !!plate.under);
  if (plate.body && !drink) {
    const w =
      b.w * (plate.body === "stonerice" && plate.top ? 0.74 : (ON_PLATE[plate.body] ?? 0.8));
    const many = manyOf(plate.body, false);
    const aside =
      plate.body === "stonerice" && !plate.top ? -0.14 : plate.body === "brulee" ? -0.08 : 0;
    const mortar = plate.body === "guacamole" || plate.body === "salsa";
    if (mortar) {
      const chips = plate.basics.find((a) => a.id === "chips");
      if (chips)
        drawChips(
          ctx,
          { cx, cy, rx: b.w * 0.36, ry: b.h * 0.34 },
          b.w * 0.15,
          calm ? 1 : clamp((m.t - (m.born.get(chips.move)?.at ?? -1e5)) / 420),
        );
    }
    if (mortar) {
      const mw = b.w * 0.52;
      const mh = mw * SHAPE.mortar.ratio;
      put(ctx, art["eq-mortar"], { x: x - mw / 2, y: y - mh * 0.56, w: mw, h: mh });
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(x, y - mh * 0.305, mw * 0.4, mh * 0.215, 0, 0, Math.PI * 2);
      ctx.clip();
      drawStage(ctx, art, plate.body, plate.stage, x, y - mh * 0.25, mw * 0.78);
      ctx.restore();
    } else if (plate.fold && plate.body === "omelette") {
      drawFolded(ctx, art, plate.stage, { x, y, w }, 1);
    } else if (plate.fold) {
      const filling = plate.heaps.filter((h) => !isSide(dish, h.move));
      drawHalf(ctx, art, plate.body, plate.stage, { x, y, w }, 1, (bed) =>
        drawHeaps(scene, filling, bed, w, 1, 0),
      );
    } else
      for (const [u, v, turn] of many)
        drawStage(
          ctx,
          art,
          plate.body,
          plate.stage,
          x + b.w * (aside + u * 0.34),
          y + b.h * (v * 0.3 + (plate.body === "souffle" ? -0.1 : many.length > 1 ? 0.06 : 0)),
          w,
          { turn },
        );
  }
  if (drink) {
    const set = (plate.body ?? look.body)!;
    const fill = plate.body ? plate.fill * clamp((m.t - m.outAt) / 800) : 0;
    const w = b.w * 0.27;
    const h = w * (310 / 170);
    for (const [u, v] of [
      [-0.1, -0.1],
      [0.2, 0.02],
    ] as const) {
      const g = { x: cx + b.w * u - w / 2, y: cy + b.h * (v + 0.3) - h, w, h };
      put(ctx, art["eq-glass"], g);
      drawDrink(
        ctx,
        art,
        set,
        plate.body ? plate.stage : 0,
        calm && plate.body ? plate.fill : fill,
        g,
        GLASS,
      );
      ctx.save();
      ctx.globalAlpha = 0.28;
      put(ctx, art["eq-glass"], g);
      ctx.restore();
    }
  }
  // what came with the dish lies where the dish lies; what was laid beside it, round it
  // (also what a move itself made: fried empanadas, falafel, spring rolls)
  const own = plate.fold ? [] : plate.heaps.filter((h) => !isSide(dish, h.move));
  const sides = plate.heaps.filter((h) => isSide(dish, h.move));
  const over = (h: (typeof sides)[number]) =>
    /(on top|over it|hot pizza|on the (tortillas|roll|rice|bread)|lettuce on the plate|in (it|them)\b)/i.test(
      dish.moves[h.move]!.text,
    );
  const outAt = dish.moves.findIndex((x) => x.do === "out");
  const laySide = (h: (typeof sides)[number], k: number) => {
    if (inRoll) {
      drawHeaps(scene, [h], { ...inRoll, cy: inRoll.cy - rollH * 0.05 }, b.w * 0.78, 1, 0, 1, {
        line: 7,
      });
      return;
    }
    const top = over(h);
    const a = -0.5 + k * 0.95;
    const bed = top
      ? { cx, cy: cy - b.h * 0.04, rx: b.w * 0.17, ry: b.h * 0.14 }
      : {
          cx: cx + Math.cos(a) * b.w * 0.33,
          cy: cy + Math.sin(a) * b.h * 0.3,
          rx: b.w * 0.08,
          ry: b.h * 0.1,
        };
    drawHeaps(scene, [h], bed, b.w * (top ? 0.9 : 0.95), 1, 0, 1, { plate: true });
  };
  // (a bed of cabbage lies under the fish that comes after it)
  const first = (h: (typeof sides)[number]) => over(h) && h.move < outAt;
  sides.forEach((h, k) => first(h) && laySide(h, k));
  if (own.length && vessel && plate.station === "hotpot")
    own.forEach((h, k) => drawHeaps(scene, [h], cornerOf(vessel, k), vessel.rx * 2.5, 1, 0));
  else if (own.length && inRoll)
    drawHeaps(
      scene,
      own,
      // (it comes from where it was cooked)
      { ...inRoll, cx: inRoll.cx + x - cx, cy: inRoll.cy + y - cy },
      b.w * 0.86,
      1,
      0,
      1,
      { line: 9 },
    );
  else if (own.length)
    drawHeaps(
      scene,
      own,
      vessel ?? { cx: x, cy: y, rx: b.w * 0.24, ry: b.h * 0.21 },
      vessel ? vessel.rx * 2.9 : b.w,
      1,
      0,
    );
  if (plate.top)
    for (const [u, v] of eggsOf(dish))
      drawStage(
        ctx,
        art,
        plate.top,
        plate.topStage,
        x + b.w * u * 0.4,
        y + b.h * v * 0.4,
        b.w * 0.34,
      );
  sides.forEach((h, k) => first(h) || laySide(h, k));
  const dressed = plate.body === "okonomiyaki" && go >= 1;
  if (dressed)
    drawDressing(
      ctx,
      { cx, cy: cy - b.h * 0.02, rx: b.w * 0.27, ry: b.h * 0.235 },
      plate.basics,
      m,
    );
  drawAdded(
    ctx,
    strewn(m, plate.basics).filter(
      (a) =>
        a.id !== "oil" &&
        a.id !== "butter" &&
        a.id !== "chips" &&
        // (the sauce is folded in)
        !(plate.fold && isPoured(a.id)) &&
        !(dressed && (a.id === "oyster" || a.id === "mayo")) &&
        !(mayoOnIt && a.id === "mayo"),
    ),
    m.t,
    inRoll ?? { cx, cy, rx: b.w * 0.24, ry: b.h * 0.2 },
    b.w,
    false,
  );
  void state;
  drawMade(made);
}
/** It is served in its own iron pot, hot plate or stone bowl. Where the food lies in it. */
function drawVessel(scene: StationScene, station: StationId, at: Point, b: Box): Oval | null {
  const { ctx, art, state, dish } = scene;
  const eq = eqOf(station, null);
  if (!eq || !(station in SHAPE)) return null;
  const s = SHAPE[station as keyof typeof SHAPE];
  const w = Math.min(b.w * 0.74, (b.h * 0.86) / s.ratio);
  const h = w * s.ratio;
  const box = { x: at.x - w / 2, y: at.y - h * 0.5, w, h };
  put(ctx, art[`eq-${eq}`], box);
  const [x, y, rx, ry] = s.mouth as [number, number, number, number];
  const film = stationLook(dish, state).plate.film;
  const wet = film ? LIQUID[film] : undefined;
  if (wet)
    drawSurface(ctx, {
      picture: art[`soup-${wet}`],
      liquid: wet,
      mouth: { cx: 0, cy: 0, rx: 1, ry: 1 },
      at: {
        cx: box.x + w * x,
        cy: box.y + h * (y + ry * 0.16),
        rx: w * rx * 0.92,
        ry: h * ry * 0.8,
      },
      level: 1,
      t: 0,
      heat: 0,
      stir: 0,
      calm: true,
    });
  const [bx, by, brx, bry] = s.bed as [number, number, number, number];
  return { cx: box.x + w * bx, cy: box.y + h * by, rx: w * brx, ry: h * bry };
}
/** The sauce it lies in, or the soup in its bowl. */
function drawSauce(scene: StationScene, film: Film, at: Point, b: Box, over: boolean) {
  const k = over ? 0.66 : 1;
  drawWet(scene, film, { cx: at.x, cy: at.y, rx: b.w * 0.33 * k, ry: b.h * 0.31 * k });
}
/** A still sauce as wide as it is told. */
function drawWet(scene: StationScene, film: Film, at: Oval) {
  const { ctx, art } = scene;
  const wet = LIQUID[film];
  if (!wet) return;
  drawSurface(ctx, {
    picture: art[`soup-${wet}`],
    liquid: wet,
    mouth: { cx: 0, cy: 0, rx: 1, ry: 1 },
    at,
    level: 1,
    t: 0,
    heat: 0,
    stir: 0,
    calm: true,
  });
}
/** An okonomiyaki's dark sauce, brushed on from the middle out, and the lines of mayonnaise drawn over it from left to right. */
function drawDressing(
  ctx: Ctx,
  o: Oval,
  basics: readonly { id: BasicId; move: number }[],
  m: StationMotion,
) {
  const part = (id: BasicId): number => {
    const b = basics.find((x) => x.id === id);
    return b ? clamp((m.t - (m.born.get(b.move)?.at ?? -1e5) - 250) / 900) : 0;
  };
  const [sauce, mayo] = [part("oyster"), part("mayo")];
  ctx.save();
  if (sauce > 0) {
    ctx.save();
    ctx.translate(o.cx, o.cy);
    ctx.scale(o.rx * sauce, o.ry * sauce);
    const g = ctx.createRadialGradient(0, 0, 0.1, 0, 0, 1);
    g.addColorStop(0, "rgba(74,30,10,.82)");
    g.addColorStop(0.86, "rgba(66,26,8,.78)");
    g.addColorStop(1, "rgba(66,26,8,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  if (mayo > 0) {
    ctx.beginPath();
    const turns = 9;
    const at = (n: number) => {
      const u = -0.84 + (1.68 * n) / turns;
      const r = Math.sqrt(1 - u * u) * 0.92;
      return { x: o.cx + o.rx * u, y: o.cy + o.ry * r * (n % 2 ? -1 : 1) };
    };
    const far = mayo * turns;
    ctx.moveTo(at(0).x, at(0).y);
    for (let n = 1; n <= Math.ceil(far); n++) {
      const [p, q] = [at(n - 1), at(n)];
      const k = Math.min(1, far - (n - 1));
      ctx.lineTo(p.x + (q.x - p.x) * k, p.y + (q.y - p.y) * k);
    }
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.lineWidth = o.rx * 0.075;
    ctx.strokeStyle = "rgba(70,34,12,.35)";
    ctx.translate(0, o.rx * 0.02);
    ctx.stroke();
    ctx.translate(0, -o.rx * 0.02);
    ctx.strokeStyle = "#fff4d6";
    ctx.lineWidth = o.rx * 0.062;
    ctx.stroke();
  }
  ctx.restore();
}
const isSide = (dish: StationDish, move: number): boolean => {
  const m = dish.moves[move]!;
  return m.do === "add" && m.on === "plate";
};

/** The steam, the sparks and the smoke of what is on the heat. */
function breathe(scene: StationScene) {
  const { m, dish, state, place, calm } = scene;
  if (m.t < m.nextPuff) return;
  m.nextPuff = m.t + (calm ? 420 : 130);
  const at = currentMove(dish, state);
  const move = at < 0 ? undefined : dish.moves[at];
  if (move?.do !== "heat") return;
  const phase = sidePhase(move.sides[state.side]!, state.heat);
  const { mouth } = place;
  const x = mouth.cx + (Math.random() - 0.5) * mouth.rx * 1.3;
  const y = mouth.cy + (Math.random() - 0.5) * mouth.ry;
  const late = phase === "over" || phase === "burnt";
  if (Math.random() < (late ? 0.6 : 0.3)) puff(m, late ? "smoke" : "steam", x, y, mouth.rx * 0.3);
  if (!calm && place.station === "coals" && Math.random() < 0.6) puff(m, "spark", x, y, 2.4);
  if (
    !calm &&
    (place.station === "pan" || place.station === "wok" || place.station === "paella") &&
    Math.random() < 0.45
  )
    puff(m, "drop", x, y, 2.2);
}

export function drawStation(scene: StationScene) {
  const { ctx, W, H, place, m, state, dish } = scene;
  const look = stationLook(dish, state);
  ctx.clearRect(0, 0, W, H);
  breathe(scene);
  const carried = !!m.hand;
  if (!isOven(place.station)) {
    if (carried) drawStationPlate(scene, look);
    drawAt(scene, look);
    if (!carried) drawStationPlate(scene, look);
  } else drawAt(scene, look);
  drawPuffs(ctx, scene.art, m);
  const { mouth, bed, foot, art } = place;
  // (the stove's own pouring, over this station)
  const layout = {
    ...place.layout,
    wares: {
      pan: {
        art: art ?? place.hit,
        ring: null,
        bed,
        mouth,
        foot,
        grip: { x: 0, y: 0 },
        floor: bed,
      },
    },
  } as StoveLayout;
  drawPours(ctx, scene.art, m, layout, { steps: [] } as unknown as CookRecipe);
  drawHeldPour(ctx, m, layout);
  drawWords(ctx, m);
  const at = currentMove(dish, state);
  const move = at < 0 ? undefined : dish.moves[at];
  if (move?.do === "heat") {
    const side = move.sides[state.side]!;
    const dial = dialOver(place, stationLook(dish, state).lid, scene.art);
    drawDial(
      ctx,
      sidePhase(side, state.heat),
      sidePart(side, state.heat),
      dial.x,
      dial.y,
      dial.r,
      m.t,
    );
  }
}

/** The copper pot's lid: in a low window a little flatter, so that its knob never goes behind the strip with the words. */
export function handiLid(place: Place): { h: number; flat: number } {
  const full = (place.art!.w * 0.84 * 304) / 540;
  const { guide } = place.layout;
  const free = place.mouth.cy + place.mouth.ry * 1.05 - (guide.y + guide.h + 8);
  const h = Math.min(full, free);
  return { h, flat: h / full };
}
/** The clock stands clear of a lid: over it, or beside it where the window has no room over it. */
function dialOver(place: Place, lid: boolean, art: StoveArt): Place["dial"] {
  const im = art[`eq-${place.station}lid`];
  const { dial, mouth } = place;
  // (the strip's painted frame hangs a little lower than the strip)
  const { guide } = place.layout;
  if (!lid || !im || !place.art) return dial;
  const handi = place.station === "handi";
  const w = place.art.w * (handi ? 0.84 : 0.99);
  const h = handi ? handiLid(place).h : (w * im.height) / im.width;
  const y = (handi ? mouth.cy + mouth.ry * 1.05 - h : mouth.cy - h * 0.66) - dial.r - 2;
  return y >= guide.y + guide.h + dial.r + 6
    ? { ...dial, y }
    : {
        ...dial,
        x: mouth.cx + w / 2 + dial.r + 8,
        y: Math.max(y, mouth.cy - h * 0.3, guide.y + guide.h + dial.r + 12),
      };
}

/** The room behind it: the kitchen with its hob or without it, or the inside of the oven. */
export const roomName = (place: Place): string =>
  isOven(place.station) ? `room-${place.station}` : ON_HOB.has(place.station) ? "hob" : "bare";
