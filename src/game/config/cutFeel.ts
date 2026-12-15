/**
 * CUT FEEL LEVELS (developer 2026-12-06, plan `docs/planning/CUTTING-FEEL-BRAINROT-PLAN-2026-12-06.md`, Step 0, "the feel lab").
 *
 * How loud the normal cutting is. Presentation only: it never touches cuts, grades, pay, Reputation or the save, so every economy baseline stays as it is.
 *
 *   0 calm      the quiet cutting (what Reduced motion already gives: no flecks, no hit-stop, only the edge's colour and a short flash).
 *   1 juicy     the cutting as it was before the plan (the blade's glint, tiers, hit-stop on a perfect cut, flecks).
 *   2 spicy     the DEFAULT (developer 2026-12-06: "go with your recommendations"): everything of "juicy" plus what Steps 1 to 5 add.
 *   3 unhinged  all of it, at full strength.
 *
 * Steps 1 to 5 gate each new effect with `feelAtLeast(n)`. Until a step is built, levels 1 to 3 look the same; only calm differs.
 * The lab (`game/feelLab.ts`, `?feelHud`) switches the level while playing and measures what each level costs; `?feel=0..3` starts at a level.
 * The level lives in memory for the session (no storage: a later "Calm cuts" setting is its own step).
 */
export type FeelLevel = 0 | 1 | 2 | 3;

export const FEEL_LEVELS: readonly { level: FeelLevel; name: string }[] = [
  { level: 0, name: "calm" },
  { level: 1, name: "juicy" },
  { level: 2, name: "spicy" },
  { level: 3, name: "unhinged" },
];

/** The level a player gets with no `?feel=`. */
export const FEEL_DEFAULT: FeelLevel = 2;

/** `?feel=2` / `&feel=calm` read from a query string; anything else is the default. */
export function feelFromSearch(search: string): FeelLevel {
  const raw = new URLSearchParams(search).get("feel");
  if (raw === null) return FEEL_DEFAULT;
  const byName = FEEL_LEVELS.find((l) => l.name === raw.toLowerCase());
  if (byName) return byName.level;
  const n = Number(raw);
  return n === 0 || n === 1 || n === 2 || n === 3 ? n : FEEL_DEFAULT;
}

let current: FeelLevel = FEEL_DEFAULT;
let started = false;
/** Settings > Calm cuts (developer 2026-12-06): the player's own switch to the quiet cutting, whatever `?feel=` says. */
let calmSetting = false;
const listeners = new Set<(l: FeelLevel) => void>();

function rawLevel(): FeelLevel {
  if (!started) {
    started = true;
    if (typeof location !== "undefined") current = feelFromSearch(location.search);
  }
  return current;
}

/** The level now (Calm cuts forces calm). The first read takes `?feel=` from the address, once. */
export function feelLevel(): FeelLevel {
  const l = rawLevel();
  return calmSetting ? 0 : l;
}

export function setFeelLevel(level: FeelLevel): void {
  rawLevel();
  if (level === current) return;
  current = level;
  for (const fn of listeners) fn(feelLevel());
}

/** Settings > Calm cuts: on = the quiet cutting (level 0), off = the level the player's build or `?feel=` gives. */
export function setCalmCuts(on: boolean): void {
  if (on === calmSetting) return;
  calmSetting = on;
  for (const fn of listeners) fn(feelLevel());
}

export function onFeelLevel(fn: (l: FeelLevel) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** A feature of level `n` and above is on. */
export const feelAtLeast = (n: FeelLevel): boolean => feelLevel() >= n;

/** The calm level: the scene treats it as Reduced motion. */
export const feelCalm = (): boolean => feelLevel() === 0;

/**
 * WHAT EACH LEVEL ADDS TO THE NORMAL CUTTING (plan Step 1, developer 2026-12-06). Index = the level (calm, juicy, spicy, unhinged). Looks and sounds only: nothing here is read
 * by a cut's position, grade, score, pay or the plating. Calm and juicy are neutral (juicy is the cutting as it was); the scene also ignores all of it under Reduced motion.
 * Every sound is a recording the game already ships (the Quick Cut combo hits and the perfect thunk), so no new file and no new credit.
 */
/**
 * WHICH FOODS PULL A FACE (developer 2026-12-06, after a review of the first build: "keep the food looking appetising; let the characters express the excitement"): only vegetables, fruit and
 * the onion-and-garlic family, and only at the special moments (perfect cut, tier-up, golden cut, the last cut, the avalanche), never meat, poultry, fish, bread, cheese or herbs
 * and never on every cut. Presentation only.
 */
export const FACE_CATEGORIES: readonly string[] = ["Vegetable", "Fruit", "Aromatic"];
export const faceAllowed = (category: string): boolean => FACE_CATEGORIES.includes(category);

/**
 * THE FOOD SPEAKS FIRST, THE SOUND PACK SECOND (same review): a worn cut-sound pack is laid under the knife's own material sound and is bent to the food, so a Crunch pack never makes a
 * steak sound like a biscuit. Gain and playback rate multipliers by ingredient category (1 = the pack as it is).
 */
export function packForMaterial(
  pack: "bonk" | "pop" | "crunch",
  category: string,
): { gain: number; rate: number } {
  if (category === "Protein")
    return {
      crunch: { gain: 0.25, rate: 0.72 },
      bonk: { gain: 0.55, rate: 0.85 },
      pop: { gain: 0.3, rate: 0.8 },
    }[pack];
  if (category === "Dairy")
    return {
      crunch: { gain: 0.45, rate: 0.85 },
      bonk: { gain: 0.65, rate: 0.9 },
      pop: { gain: 0.6, rate: 0.9 },
    }[pack];
  if (category === "Herb")
    return {
      crunch: { gain: 0.6, rate: 1.15 },
      bonk: { gain: 0.5, rate: 1.2 },
      pop: { gain: 0.8, rate: 1.1 },
    }[pack];
  return { gain: 1, rate: 1 };
}

/**
 * ANTICIPATION (same review): one cut before a ladder tier the board's halo starts to glow in the NEXT tier's colour, so a run feels like it is building. Returns that tier (1-3), or 0.
 * `combo` = cuts landed on the current ingredient.
 */
export function anticipatedTier(combo: number): 0 | 1 | 2 | 3 {
  for (let i = 0; i < ESCALATION_AT.length; i++)
    if (ESCALATION_AT[i]! - combo === 1) return (i + 1) as 1 | 2 | 3;
  return 0;
}

export const CUT_JUICE = {
  /** How much further the pieces part as they settle (1 = as before). */
  PARTING: [1, 1, 1.5, 2],
  /** How high a new piece hops as it settles, as a share of the canvas width (0 = no hop). */
  HOP: [0, 0, 0.014, 0.024],
  /** The pitched combo hit laid under every cut, as a gain (0 = none): a bright tail that rises with the combo. */
  LAYER_GAIN: [0, 0, 0.16, 0.26],
  /** The deeper thunk under a perfect cut, as a gain (0 = none). */
  THUNK_GAIN: [0, 0, 0.3, 0.45],
  /** A perfect cut's hit-stop, times the base (1 = as before). */
  HITSTOP: [1, 1, 1.5, 2.2],
  /** The slow beat on a dish's last cut: real milliseconds (0 = none) and how slow time runs. */
  SLOW_MS: [0, 0, 220, 360],
  SLOW_FACTOR: [1, 1, 0.4, 0.25],
  /** The soft white flash on a dish's last cut: opacity (0 = none) and real milliseconds. */
  FLASH_ALPHA: [0, 0, 0.1, 0.18], // (halved 2026-12-07: the stronger flash washed the food out)
  /** Step 2, the ladder: how strong the dressed-up board is (config/cutThemes.ts; 0 = none). */
  GLOW: [0, 0, 1, 1.5],
  /** Step 2: how much louder the cutting music gets per tier (a share of its own level), and how much faster it plays per tier. */
  MUSIC_SWELL: [0, 0, 0.18, 0.3],
  MUSIC_RATE: [0, 0, 0.01, 0.018],
  /** Step 4: a golden cut can happen mid-dish (1), and about one eligible cut in this many is golden. */
  GOLDEN: [0, 0, 1, 1],
  GOLDEN_EVERY: [0, 0, 14, 10],
  /** Step 3: the cast peeks in (1) or not (0), and the least real milliseconds between two reactions. */
  CAST: [0, 0, 1, 1],
  CAST_GAP_MS: [0, 0, 3200, 2200],
  /** The ingredient pulls a face on a cut (1) or not (0): a painted face laid over it for a moment. */
  FACE: [0, 0, 1, 1],
  /** A perfect cut draws a thin gold line along its seam with a sparkle running down it, and a small PERFECT! (1) or not (0). Distinct from the golden cut's ring and burst. */
  PERFECT_SEAM: [0, 0, 1, 1],
  /** The finishing pulse of the board's halo and a small burst on a dish's last cut (1) or not (0). */
  FINISH: [0, 0, 1, 1],
  /** Step 2: a milestone word pops in (1) or not (0). */
  WORDS: [0, 0, 1, 1],
  /** The painted effect sprites (developer 2026-12-15; `scenes/cutSprites.ts`): a blade swipe, juice, impact bursts, rings, hearts, stars and bolts on the cuts that deserve them (1) or none (0). */
  SPRITES: [0, 0, 1, 1],
  FLASH_MS: 150,
} as const;

export type CutJuiceKey = Exclude<keyof typeof CUT_JUICE, "FLASH_MS">;

/** The number of `key` at the level now. */
export const cutJuice = (key: CutJuiceKey): number => CUT_JUICE[key][feelLevel()];

/**
 * STEP 2, THE LADDER (plan 2026-12-06): the combo (cuts landed on the current ingredient, as the HUD's pips show them) climbs three tiers. The board's edge glows warmer, the cutting music
 * swells and a milestone word pops in as each tier is reached. A tier is read from the combo every frame and never stored in a save; nothing reads it back into a rule.
 * (The plan said x5 / x10 / x20, but a step has at most 12 cuts, so the ladder sits at 4 / 7 / 10; Fever, the blade tiers and `cutMoment` keep their own marks.)
 */
export const ESCALATION_AT = [4, 7, 10] as const;

/** The tier (0-3) a combo has reached. */
export function escalationTier(combo: number): 0 | 1 | 2 | 3 {
  let t = 0;
  for (const at of ESCALATION_AT) if (combo >= at) t++;
  return t as 0 | 1 | 2 | 3;
}

/**
 * Milestone words, an original short list (developer 2026-12-06: catchphrases written by Claude, for approval). A few words, English only; none names a dish, a plate or a to-do.
 * The word for a tier is picked by the cut count (no random), so the same run reads the same.
 */
export const CUT_WORDS: readonly (readonly string[])[] = [
  [],
  [
    "NICE CHOP!",
    "CRISP!",
    "BONK!",
    "SNAP!",
    "CHOP CHOP!",
    "TIMBER!",
    "ZING!",
    "WHACK!",
    "THWACK!",
    "CRUNCHY!",
    "TAP TAP!",
    "SPLIT!",
  ],
  [
    "SLICE OF LIFE!",
    "CERTIFIED CHOP",
    "SO SMOOTH!",
    "SHARP!",
    "BLADE DANCER!",
    "KNIFE SKILLS!",
    "BUTTER SMOOTH!",
    "ON A ROLL!",
    "RAZOR EDGE!",
    "FLAWLESS!",
    "HOT STREAK!",
    "SLICE SLICE!",
  ],
  [
    "CHEF MODE!",
    "UNREAL!",
    "BLADE LEGEND!",
    "NO NOTES!",
    "KNIFE MASTER!",
    "CUT LEGEND!",
    "UNSTOPPABLE!",
    "SLICE KING!",
    "BLADE STORM!",
    "IRON CHEF!",
    "CHEF'S KISS!",
    "CUT FEVER!",
    "WORLD CLASS!",
    "MAX SPICE!",
  ],
];

/**
 * The small word of a PERFECT cut and the big one of a GOLDEN cut (developer 2026-12-15, "add more different words ... to make cutting less boring"; they were the single words
 * PERFECT! and GOLDEN CUT!). The scene picks by the cut count (no random), so the same run reads the same. The first of each is the old word.
 */
export const PERFECT_WORDS: readonly string[] = [
  "PERFECT!",
  "BULLSEYE!",
  "DEAD CENTRE!",
  "SPOT ON!",
  "PIN POINT!",
  "SURGICAL!",
];
export const GOLDEN_WORDS: readonly string[] = [
  "GOLDEN CUT!",
  "SHINY BLADE!",
  "JACKPOT!",
  "GOLD RUSH!",
  "TREASURE CUT!",
];

/**
 * STEP 4, THE GOLDEN CUT (plan 2026-12-06): now and then, in the middle of an ordinary dish, ONE cut is golden: a gold burst, a bright rising chime, the word GOLDEN CUT! and the cast's wow.
 * A surprise rhythm inside a dish, nothing more: the cut itself, its grade, the combo, the pay and the save are exactly what they would have been. (The plan's other surprises already exist
 * in the normal game: Kitchen Chaos's giant and rush-hour orders, the early surprises and the special variants such as the Golden Tomato; Quick Cut's belt has no counterpart here.)
 *
 * Seeded, never random: the same dish cut the same way has its golden cut on the same cut every time. At most one a step, never in the first three cuts, never the step's last cut.
 */
export function isGoldenCut(
  seed: string,
  cutInStep: number,
  requiredCuts: number,
  every: number,
): boolean {
  if (!(every > 0) || cutInStep < 3 || cutInStep >= requiredCuts) return false;
  let h = 2166136261;
  const s = `${seed}:${cutInStep}`;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  h ^= h >>> 15; // a final mix, so the low bits (all `% every` reads) depend on the whole seed
  h = Math.imul(h, 2246822519) >>> 0;
  h ^= h >>> 13;
  return h % every === 0;
}
