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
const listeners = new Set<(l: FeelLevel) => void>();

/** The level now. The first read takes `?feel=` from the address, once. */
export function feelLevel(): FeelLevel {
  if (!started) {
    started = true;
    if (typeof location !== "undefined") current = feelFromSearch(location.search);
  }
  return current;
}

export function setFeelLevel(level: FeelLevel): void {
  feelLevel();
  if (level === current) return;
  current = level;
  for (const fn of listeners) fn(level);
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
  FLASH_ALPHA: [0, 0, 0.2, 0.36],
  FLASH_MS: 150,
} as const;

export type CutJuiceKey = Exclude<keyof typeof CUT_JUICE, "FLASH_MS">;

/** The number of `key` at the level now. */
export const cutJuice = (key: CutJuiceKey): number => CUT_JUICE[key][feelLevel()];
