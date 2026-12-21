/**
 * SIGNATURE EFFECTS (developer 2026-12-21, "add one unique effect to each and every cutting board and knife; let the old effects be there, add one more unique one; when expensive
 * boards and knives are used the effect is premium and distinguished"; plan `docs/planning/SIGNATURE-EFFECTS-PLAN-2026-12-21.md`).
 *
 * Every board and every knife has ONE signature: a short burst of its own shape and colour at each cut. It is added ON TOP of the old effects (the blade's glint and juice, the stage's
 * glowing edge); none of those changed. Looks only: nothing here is read by a cut, a grade, pay, Reputation or the save (a signature is never a stat, like everything in knives and boards).
 *
 * PREMIUM follows the price, so a new board or knife needs no extra rule: under $800 is TIER 1, $800 to $1,799 is TIER 2, $1,800 and up is TIER 3. A higher tier draws more of the same
 * signature, adds a second ring or halo, lasts a little longer, and tier 3 boards also let their own light drift along their edge while you cut (`ambient`). The numbers for that are `TIER`.
 *
 * Shapes are never four-pointed stars (developer 2026-12-19: "it looked like an AI logo"). The renderer is `scenes/signatureFx.ts`; the colours come from the board's / knife's own material.
 */
import type { BoardId } from "../boards/boardTypes";
import type { KnifeId } from "../knives/knifeTypes";

/** The painted shapes the renderer makes once (white, tinted per particle). */
export type SigTex =
  | "chip"
  | "leaf"
  | "slab"
  | "orb"
  | "bubble"
  | "ring"
  | "wave"
  | "shard"
  | "streak"
  | "line"
  | "seed"
  | "cloud"
  | "drop";

export type SigLayer = {
  tex: SigTex;
  /** How many at tier 1; tiers 2 and 3 draw `TIER[t].count` times as many. */
  n: number;
  /** Each particle takes one of these (0xRRGGBB). */
  colors: readonly number[];
  /** px per second, and the direction in degrees (0 = right, -90 = up). */
  speed: readonly [number, number];
  angle: readonly [number, number];
  /** px per second squared; negative rises. */
  gravity: number;
  /** milliseconds. */
  life: readonly [number, number];
  /** The longest side, in scene px (the scene is 540 x 960). */
  size: readonly [number, number];
  /** Scale at the end of life as a multiple of the start (rings widen, dust puffs). */
  grow?: number;
  /** Degrees per second at most (random sign). */
  spin?: number;
  /** Sideways wobble in px (drifting petals and bubbles). */
  sway?: number;
  /** Additive light (glows, sparks) rather than a solid piece. */
  add?: boolean;
  alpha?: number;
  /** Starts this many ms after the cut (a second ring). */
  delay?: number;
  /** Spawns within this many px of the cut. */
  spread?: number;
  /** The layer runs ALONG the cut: its angle turns with the seam (a vertical cut turns it a quarter). */
  alongCut?: boolean;
  /** Turns to face where it flies (a spark's tail follows it). */
  face?: boolean;
  /** Only from this tier up (the premium layers). */
  minTier?: 1 | 2 | 3;
};

export type SigAmbient = {
  tex: SigTex;
  colors: readonly number[];
  /** Per second at tier 2 and 3 (`TIER[t].ambient` scales it). */
  rate: number;
  size: readonly [number, number];
  life: readonly [number, number];
  /** px per second, upward drift. */
  rise: number;
  alpha: number;
};

export type Signature = {
  id: BoardId | KnifeId;
  kind: "board" | "knife";
  /** What the player may be told (a Workshop line, a tooltip). */
  name: string;
  /** One line for the design plan and the Workshop: what it looks like. */
  motif: string;
  /** The material's three colours: main, accent, light (for the plan, the Workshop swatch and the blade's afterimage). */
  palette: readonly [number, number, number];
  layers: readonly SigLayer[];
  /** Boards only, premium: the board's own light drifting along its edge while you cut. */
  ambient?: SigAmbient;
};

export type SigTier = 1 | 2 | 3;

/** Price in cents. */
export const TIER_AT = { fine: 80_000, premium: 180_000 } as const;

export function signatureTier(priceCents: number): SigTier {
  return priceCents >= TIER_AT.premium ? 3 : priceCents >= TIER_AT.fine ? 2 : 1;
}

/** What each tier changes. `count` multiplies every layer, `life` stretches it, `ambient` scales the edge light (0 = none), `lastRing` adds a halo on a step's last cut. */
export const TIER: Record<
  SigTier,
  { count: number; life: number; ambient: number; lastRing: boolean }
> = {
  1: { count: 1, life: 1, ambient: 0, lastRing: false },
  2: { count: 1.35, life: 1.12, ambient: 0.4, lastRing: true },
  3: { count: 1.8, life: 1.25, ambient: 1, lastRing: true },
};

/** A perfect cut draws this much more, a step's last cut this much more. */
export const MOMENT = { perfect: 1.4, last: 1.8 } as const;

/** The scene is 540 px wide and the food about 250: the sizes, speeds and spread written in the recipes are multiplied by these so a signature reads on a phone next to the old effects. */
export const VISUAL = { size: 2.4, speed: 1.6, spread: 2.4 } as const;

/** The most particles alive at once (phones). */
export const MAX_PARTICLES = 150;

const UP = [-150, -30] as const;
const FAN = [-165, -15] as const;

export const BOARD_SIGNATURES: Record<BoardId, Signature> = {
  walnut: {
    id: "walnut",
    kind: "board",
    name: "Wood Chips",
    motif: "Warm wood curls pop off the cut and a pinch of amber dust hangs in the air.",
    palette: [0xc98a52, 0x8a5b36, 0xf2c58a],
    layers: [
      {
        tex: "chip",
        n: 6,
        colors: [0xe6b27a, 0xf2d3a0, 0xc98a52],
        speed: [90, 210],
        angle: UP,
        gravity: 520,
        life: [520, 760],
        size: [9, 14],
        spin: 420,
        spread: 18,
      },
      {
        tex: "orb",
        n: 3,
        colors: [0xf2c58a, 0xffe0b0],
        speed: [20, 60],
        angle: UP,
        gravity: -20,
        life: [500, 800],
        size: [16, 26],
        add: true,
        alpha: 0.45,
        spread: 22,
      },
    ],
  },
  maple: {
    id: "maple",
    kind: "board",
    name: "Maple Drift",
    motif: "Two or three autumn maple leaves float down from the cut, swaying as they fall.",
    palette: [0xe6892a, 0xf2b84b, 0xd9531e],
    layers: [
      {
        tex: "leaf",
        n: 5,
        colors: [0xd9531e, 0xe6892a, 0xf2b84b],
        speed: [30, 80],
        angle: [-120, -60],
        gravity: 90,
        life: [900, 1300],
        size: [16, 24],
        spin: 200,
        sway: 14,
        spread: 26,
      },
      {
        tex: "orb",
        n: 2,
        colors: [0xfff3d6],
        speed: [15, 40],
        angle: UP,
        gravity: -10,
        life: [600, 900],
        size: [12, 20],
        add: true,
        alpha: 0.4,
        spread: 24,
      },
    ],
  },
  herb: {
    id: "herb",
    kind: "board",
    name: "Sprout Pop",
    motif: "Little green sprouts pop up from the board with a puff of pollen.",
    palette: [0x7fa06d, 0xb7d98a, 0x4f7a3a],
    layers: [
      {
        tex: "leaf",
        n: 5,
        colors: [0x7fa06d, 0xb7d98a, 0x4f7a3a],
        speed: [60, 130],
        angle: [-140, -40],
        gravity: 260,
        life: [600, 850],
        size: [11, 16],
        spin: 260,
        spread: 22,
      },
      {
        tex: "orb",
        n: 4,
        colors: [0xeaf7c2, 0xb7d98a],
        speed: [10, 40],
        angle: UP,
        gravity: -30,
        life: [700, 1100],
        size: [8, 14],
        add: true,
        alpha: 0.6,
        spread: 30,
      },
    ],
  },
  marble: {
    id: "marble",
    kind: "board",
    name: "Vein Light",
    motif:
      "Thin white-blue light runs out of the cut like the veins in the stone, with a breath of crystal dust.",
    palette: [0xf2ede4, 0xbfd6f0, 0xffffff],
    layers: [
      {
        tex: "streak",
        n: 5,
        colors: [0xffffff, 0xbfd6f0],
        speed: [260, 420],
        angle: [-180, 180],
        gravity: 0,
        life: [260, 380],
        size: [34, 60],
        add: true,
        face: true,
        alpha: 0.9,
      },
      {
        tex: "orb",
        n: 5,
        colors: [0xffffff, 0xddebff],
        speed: [30, 90],
        angle: [-180, 180],
        gravity: 0,
        life: [600, 900],
        size: [6, 10],
        add: true,
        spread: 20,
      },
      {
        tex: "ring",
        n: 1,
        colors: [0xffffff],
        speed: [0, 0],
        angle: [0, 0],
        gravity: 0,
        life: [420, 420],
        size: [36, 36],
        grow: 2.8,
        add: true,
        alpha: 0.7,
      },
      {
        tex: "ring",
        n: 1,
        colors: [0xbfd6f0],
        speed: [0, 0],
        angle: [0, 0],
        gravity: 0,
        life: [520, 520],
        size: [36, 36],
        grow: 3.4,
        add: true,
        alpha: 0.6,
        delay: 110,
        minTier: 2,
      },
    ],
  },
  darkoak: {
    id: "darkoak",
    kind: "board",
    name: "Ember Drift",
    motif: "Deep amber embers rise from the dark oak with a wisp of smoke.",
    palette: [0xffb45a, 0xe2701c, 0x402c17],
    layers: [
      {
        tex: "orb",
        n: 5,
        colors: [0xffb45a, 0xe2701c, 0xffd9a0],
        speed: [20, 70],
        angle: [-120, -60],
        gravity: -60,
        life: [900, 1400],
        size: [8, 14],
        add: true,
        sway: 10,
        spread: 26,
      },
      {
        tex: "cloud",
        n: 2,
        colors: [0x6b5236, 0x402c17],
        speed: [10, 30],
        angle: [-110, -70],
        gravity: -25,
        life: [900, 1200],
        size: [30, 50],
        grow: 1.8,
        alpha: 0.32,
        spread: 20,
      },
      {
        tex: "orb",
        n: 2,
        colors: [0xffd9a0],
        speed: [30, 80],
        angle: [-130, -50],
        gravity: -30,
        life: [700, 1000],
        size: [18, 28],
        add: true,
        alpha: 0.5,
        minTier: 2,
      },
    ],
  },
  copper: {
    id: "copper",
    kind: "board",
    name: "Copper Ring",
    motif: "A bright copper ring spreads from the cut and hot copper sparks arc away.",
    palette: [0xe0aa5c, 0xffd9a0, 0xc6813f],
    layers: [
      {
        tex: "streak",
        n: 6,
        colors: [0xe0aa5c, 0xffd9a0, 0xffffff],
        speed: [160, 300],
        angle: FAN,
        gravity: 480,
        life: [400, 650],
        size: [12, 20],
        add: true,
        face: true,
        spread: 12,
      },
      {
        tex: "ring",
        n: 1,
        colors: [0xe0aa5c],
        speed: [0, 0],
        angle: [0, 0],
        gravity: 0,
        life: [480, 480],
        size: [34, 34],
        grow: 2.6,
        add: true,
        alpha: 0.85,
      },
      {
        tex: "ring",
        n: 1,
        colors: [0xffd9a0],
        speed: [0, 0],
        angle: [0, 0],
        gravity: 0,
        life: [560, 560],
        size: [34, 34],
        grow: 3.2,
        add: true,
        alpha: 0.7,
        delay: 120,
        minTier: 2,
      },
    ],
    ambient: {
      tex: "orb",
      colors: [0xe0aa5c, 0xffd9a0],
      rate: 3,
      size: [6, 10],
      life: [1100, 1600],
      rise: 26,
      alpha: 0.7,
    },
  },
  butcherblock: {
    id: "butcherblock",
    kind: "board",
    name: "Heavy Thud",
    motif:
      "A heavy thump: chips fly, a ruby shock ring rolls out twice, and crimson sparks follow.",
    palette: [0xb3262e, 0xe8594f, 0xe0b88a],
    layers: [
      {
        tex: "chip",
        n: 5,
        colors: [0xa8683f, 0x7a4a2e, 0xe0b88a],
        speed: [120, 280],
        angle: UP,
        gravity: 640,
        life: [500, 760],
        size: [10, 16],
        spin: 480,
        spread: 16,
      },
      {
        tex: "cloud",
        n: 2,
        colors: [0xd8c2a8],
        speed: [10, 40],
        angle: [-170, -10],
        gravity: 0,
        life: [500, 700],
        size: [28, 42],
        grow: 2,
        alpha: 0.38,
        spread: 14,
      },
      {
        tex: "ring",
        n: 1,
        colors: [0xe8594f],
        speed: [0, 0],
        angle: [0, 0],
        gravity: 0,
        life: [520, 520],
        size: [40, 40],
        grow: 2.8,
        add: true,
        alpha: 0.85,
      },
      {
        tex: "ring",
        n: 1,
        colors: [0xffd2b0],
        speed: [0, 0],
        angle: [0, 0],
        gravity: 0,
        life: [600, 600],
        size: [40, 40],
        grow: 3.4,
        add: true,
        alpha: 0.7,
        delay: 140,
      },
      {
        tex: "streak",
        n: 4,
        colors: [0xff6a5a, 0xb3262e],
        speed: [100, 220],
        angle: UP,
        gravity: 300,
        life: [500, 700],
        size: [10, 16],
        add: true,
        face: true,
      },
    ],
    ambient: {
      tex: "orb",
      colors: [0xe8594f, 0xffb08a],
      rate: 4,
      size: [6, 11],
      life: [1200, 1800],
      rise: 24,
      alpha: 0.7,
    },
  },
  seafoodslate: {
    id: "seafoodslate",
    kind: "board",
    name: "Tidal Ripple",
    motif:
      "Bubbles rise and water drops fly from the cut while a double ripple rolls across the slate.",
    palette: [0x35a7c4, 0x7fe0e8, 0xe9ffff],
    layers: [
      {
        tex: "bubble",
        n: 5,
        colors: [0xbff4f7, 0x7fe0e8],
        speed: [30, 80],
        angle: [-120, -60],
        gravity: -90,
        life: [900, 1400],
        size: [10, 20],
        sway: 10,
        alpha: 0.85,
        spread: 26,
      },
      {
        tex: "drop",
        n: 3,
        colors: [0x9ae6f0, 0x35a7c4],
        speed: [120, 220],
        angle: UP,
        gravity: 560,
        life: [450, 650],
        size: [8, 12],
        spread: 12,
      },
      {
        tex: "ring",
        n: 1,
        colors: [0x7fe0e8],
        speed: [0, 0],
        angle: [0, 0],
        gravity: 0,
        life: [600, 600],
        size: [40, 40],
        grow: 3,
        add: true,
        alpha: 0.8,
      },
      {
        tex: "ring",
        n: 1,
        colors: [0xffffff],
        speed: [0, 0],
        angle: [0, 0],
        gravity: 0,
        life: [680, 680],
        size: [40, 40],
        grow: 3.6,
        add: true,
        alpha: 0.6,
        delay: 160,
      },
    ],
    ambient: {
      tex: "bubble",
      colors: [0xbff4f7, 0x7fe0e8],
      rate: 3.5,
      size: [8, 16],
      life: [1400, 2200],
      rise: 30,
      alpha: 0.7,
    },
  },
};

export const KNIFE_SIGNATURES: Record<KnifeId, Signature> = {
  chef: {
    id: "chef",
    kind: "knife",
    name: "Clean Seam",
    motif:
      "A thin line of white-gold light runs along the cut like a freshly opened seam, and a few silver flecks fly.",
    palette: [0xc9cfd6, 0xffe9a0, 0xffffff],
    layers: [
      {
        tex: "line",
        n: 1,
        colors: [0xfff4c8],
        speed: [0, 0],
        angle: [0, 0],
        gravity: 0,
        life: [420, 420],
        size: [70, 70],
        add: true,
        alpha: 0.95,
        alongCut: true,
        face: true,
      },
      {
        tex: "line",
        n: 1,
        colors: [0xffffff],
        speed: [0, 0],
        angle: [0, 0],
        gravity: 0,
        life: [300, 300],
        size: [46, 46],
        add: true,
        alpha: 0.9,
        alongCut: true,
        face: true,
        delay: 60,
      },
      {
        tex: "seed",
        n: 5,
        colors: [0xffffff, 0xc9cfd6, 0xffe9a0],
        speed: [80, 190],
        angle: UP,
        gravity: 400,
        life: [380, 520],
        size: [4, 7],
        add: true,
        spread: 10,
      },
    ],
  },
  santoku: {
    id: "santoku",
    kind: "knife",
    name: "Cool Draft",
    motif: "Thin cool-blue streaks of air lift off the hollow-ground edge.",
    palette: [0x9bd0f0, 0xe6f6ff, 0xffffff],
    layers: [
      {
        tex: "streak",
        n: 4,
        colors: [0xe6f6ff, 0x9bd0f0, 0xffffff],
        speed: [100, 200],
        angle: [-100, -80],
        gravity: -200,
        life: [500, 750],
        size: [26, 44],
        add: true,
        face: true,
        spread: 28,
      },
      {
        tex: "orb",
        n: 2,
        colors: [0xe6f6ff],
        speed: [10, 30],
        angle: UP,
        gravity: -30,
        life: [500, 800],
        size: [12, 18],
        add: true,
        alpha: 0.4,
        spread: 24,
      },
    ],
  },
  nakiri: {
    id: "nakiri",
    kind: "knife",
    name: "Jade Sheets",
    motif: "Thin jade-green sheets, like perfect vegetable slices, flutter down from the cut.",
    palette: [0x6fcb86, 0xa8e6a1, 0xd8f8d0],
    layers: [
      {
        tex: "slab",
        n: 3,
        colors: [0xa8e6a1, 0x6fcb86, 0xd8f8d0],
        speed: [40, 90],
        angle: [-110, -70],
        gravity: 140,
        life: [800, 1100],
        size: [26, 36],
        spin: 70,
        sway: 16,
        alpha: 0.78,
        spread: 26,
      },
      {
        tex: "orb",
        n: 2,
        colors: [0xd8f8d0],
        speed: [10, 30],
        angle: UP,
        gravity: -20,
        life: [500, 800],
        size: [12, 18],
        add: true,
        alpha: 0.4,
        spread: 22,
      },
    ],
  },
  paring: {
    id: "paring",
    kind: "knife",
    name: "Cherry Pips",
    motif: "A tight pop of little cherry-pink pips and a small pink ring.",
    palette: [0xff6f91, 0xffd1dc, 0xffffff],
    layers: [
      {
        tex: "drop",
        n: 6,
        colors: [0xff6f91, 0xffd1dc, 0xffffff],
        speed: [90, 200],
        angle: UP,
        gravity: 380,
        life: [380, 560],
        size: [5, 8],
        spread: 8,
      },
      {
        tex: "ring",
        n: 1,
        colors: [0xff9fb5],
        speed: [0, 0],
        angle: [0, 0],
        gravity: 0,
        life: [320, 320],
        size: [20, 20],
        grow: 2.2,
        add: true,
        alpha: 0.8,
      },
    ],
  },
  bread: {
    id: "bread",
    kind: "knife",
    name: "Golden Crumbs",
    motif: "Golden crumbs and seeds scatter from the crust like a shaken loaf.",
    palette: [0xe8b65a, 0xf6dfa0, 0xb77b2d],
    layers: [
      {
        tex: "seed",
        n: 7,
        colors: [0xe8b65a, 0xf6dfa0, 0xb77b2d],
        speed: [80, 190],
        angle: FAN,
        gravity: 520,
        life: [550, 800],
        size: [6, 10],
        spin: 400,
        spread: 14,
      },
      {
        tex: "orb",
        n: 2,
        colors: [0xffe9b0],
        speed: [10, 30],
        angle: UP,
        gravity: -20,
        life: [500, 800],
        size: [16, 24],
        add: true,
        alpha: 0.4,
        minTier: 2,
      },
    ],
  },
  cleaver: {
    id: "cleaver",
    kind: "knife",
    name: "Anvil Ring",
    motif: "A shock line runs out both ways along the board with orange sparks and a puff of dust.",
    palette: [0xffb347, 0xffd9a0, 0xd8d2c8],
    layers: [
      {
        tex: "streak",
        n: 1,
        colors: [0xffd9a0],
        speed: [620, 620],
        angle: [0, 0],
        gravity: 0,
        life: [260, 260],
        size: [70, 90],
        add: true,
        alpha: 0.9,
        alongCut: true,
        face: true,
      },
      {
        tex: "streak",
        n: 1,
        colors: [0xffd9a0],
        speed: [620, 620],
        angle: [180, 180],
        gravity: 0,
        life: [260, 260],
        size: [70, 90],
        add: true,
        alpha: 0.9,
        alongCut: true,
        face: true,
      },
      {
        tex: "seed",
        n: 5,
        colors: [0xffb347, 0xffe3a0, 0xffffff],
        speed: [120, 260],
        angle: UP,
        gravity: 640,
        life: [400, 600],
        size: [5, 8],
        add: true,
      },
      {
        tex: "cloud",
        n: 2,
        colors: [0xe8e0d4],
        speed: [5, 20],
        angle: [-120, -60],
        gravity: -10,
        life: [480, 640],
        size: [30, 46],
        grow: 2.2,
        alpha: 0.36,
        spread: 12,
      },
    ],
  },
  damascus: {
    id: "damascus",
    kind: "knife",
    name: "Watered Steel",
    motif:
      "Rippling rings of watered steel, silver-blue with a gold edge, spread from the cut and fold-lines of light follow the blade.",
    palette: [0x8fa9c7, 0xdde8f5, 0xffe9a0],
    layers: [
      {
        tex: "wave",
        n: 1,
        colors: [0xdde8f5],
        speed: [0, 0],
        angle: [0, 0],
        gravity: 0,
        life: [700, 700],
        size: [40, 40],
        grow: 3,
        add: true,
        alpha: 0.85,
      },
      {
        tex: "wave",
        n: 1,
        colors: [0x8fa9c7],
        speed: [0, 0],
        angle: [0, 0],
        gravity: 0,
        life: [800, 800],
        size: [40, 40],
        grow: 3.6,
        add: true,
        alpha: 0.7,
        delay: 140,
      },
      {
        tex: "streak",
        n: 3,
        colors: [0xffffff, 0xb7c9e0],
        speed: [90, 150],
        angle: [-8, 8],
        gravity: 0,
        life: [520, 700],
        size: [60, 90],
        add: true,
        alpha: 0.8,
        spread: 16,
        alongCut: true,
        face: true,
      },
      {
        tex: "orb",
        n: 6,
        colors: [0xdde8f5, 0x8fa9c7, 0xffe9a0],
        speed: [20, 70],
        angle: [-180, 180],
        gravity: -10,
        life: [700, 1000],
        size: [6, 10],
        add: true,
        spread: 30,
      },
    ],
  },
  obsidian: {
    id: "obsidian",
    kind: "knife",
    name: "Void Glass",
    motif:
      "Glassy violet shards with a crimson edge burst out in a dark glow, and violet embers rise.",
    palette: [0x7a3cff, 0xb678ff, 0xff4d6d],
    layers: [
      {
        tex: "orb",
        n: 1,
        colors: [0x7a3cff],
        speed: [0, 0],
        angle: [0, 0],
        gravity: 0,
        life: [360, 360],
        size: [90, 90],
        grow: 1.5,
        add: true,
        alpha: 0.6,
      },
      {
        tex: "shard",
        n: 7,
        colors: [0xb678ff, 0x7a3cff, 0xff4d6d],
        speed: [140, 300],
        angle: [-170, -10],
        gravity: 520,
        life: [600, 900],
        size: [14, 24],
        spin: 520,
        alpha: 0.95,
        spread: 12,
      },
      {
        tex: "ring",
        n: 1,
        colors: [0xb678ff],
        speed: [0, 0],
        angle: [0, 0],
        gravity: 0,
        life: [600, 600],
        size: [40, 40],
        grow: 3,
        add: true,
        alpha: 0.8,
      },
      {
        tex: "orb",
        n: 4,
        colors: [0xff4d6d, 0xb678ff],
        speed: [20, 60],
        angle: [-120, -60],
        gravity: -70,
        life: [1000, 1500],
        size: [6, 10],
        add: true,
        spread: 26,
      },
    ],
  },
};

export function signatureFor(kind: "board" | "knife", id: string): Signature | undefined {
  return (kind === "board" ? BOARD_SIGNATURES : KNIFE_SIGNATURES)[id as never];
}
