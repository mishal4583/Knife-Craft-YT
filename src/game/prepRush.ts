/**
 * PREP_RUSH — Phase 3 (B, developer 2026-10-21): Endless Prep Rush, an
 * optional arcade challenge on its own screen. Ingredients ride a conveyor
 * belt; the player cuts them as they pass.
 *
 * Kept entirely apart from the restaurant: it reads and writes no save
 * state, credits no money, records no ledger entry and touches no
 * achievement, ranking or progression. Its only memory is the best score of
 * this browser session (no save field — the brief's allowance when a saved
 * high score would need one).
 *
 * The rules, all from PREP_RUSH below:
 * - CUT: a swipe across an ingredient cuts it. Through the middle (the
 *   swipe's line passes within CLEAN_OFFSET of the centre, as a fraction of
 *   its radius) is a CLEAN cut; a tap cuts too but is never clean (the main
 *   game's rule: tap is the relaxed mode, swipe the precise one).
 * - Each ingredient is scored exactly once: on the belt -> cut (it hops into
 *   the Prepared bowl) or -> missed (it falls off the belt's end into the
 *   Missed bin). Nothing else can score it.
 * - POINTS: PREPARED per cut, + CLEAN for a clean one, + COMBO_BONUS every
 *   COMBO_EVERY cuts in a row; a miss resets the run.
 * - DIFFICULTY rises in steps every STEP_MS: the belt speeds up and
 *   ingredients come closer together, both capped; the first STEP_MS is
 *   gentle. At most MAX_ON_BELT ingredients at once (a spawn waits if the
 *   belt is full), so it can never flood.
 * - SEQUENCE: a fixed seed, so every run brings the same ingredients in the
 *   same order — a fair, learnable, testable challenge.
 * - END: after DURATION_MS of play (the clock stops while paused) or at
 *   MAX_MISSES misses, whichever comes first.
 */
export const PREP_RUSH = {
  DURATION_MS: 60_000,
  MAX_MISSES: 5,
  SEED: 20261021,
  KINDS: ["tomato", "onion", "orange", "potato"] as const,
  /** Size on the belt, as a fraction of the same ingredient on the cutting board. */
  SIZE_FRAC: 0.42,
  /** Belt speed, in belt-lengths per second: START, + STEP every STEP_MS, never above MAX. */
  SPEED_START: 0.16,
  SPEED_STEP: 0.012,
  SPEED_MAX: 0.28,
  /** Time between ingredients: START, − STEP every STEP_MS, never below MIN. */
  INTERVAL_START_MS: 1500,
  INTERVAL_STEP_MS: 90,
  INTERVAL_MIN_MS: 850,
  STEP_MS: 10_000,
  MAX_ON_BELT: 6,
  CLEAN_OFFSET: 0.28,
  POINTS: { PREPARED: 10, CLEAN: 5, COMBO_EVERY: 5, COMBO_BONUS: 10 },
} as const;

/** Every food the belt can carry: the four of Prep Rush, and the carrot that only the pot version of Quick Cut brings (config/potMode.ts). */
export type RushKind = (typeof PREP_RUSH.KINDS)[number] | "carrot";

/**
 * The pot version's foods (developer 2026-12-16: "carrot"): soup foods, tomato, onion, potato and carrot, so an orange never falls into the soup.
 * Prep Rush and the plain Quick Cut keep `PREP_RUSH.KINDS` and their exact sequences.
 */
export const POT_KINDS: readonly RushKind[] = ["tomato", "onion", "potato", "carrot"];

export type RushStats = {
  score: number;
  prepared: number;
  clean: number;
  missed: number;
  combo: number;
  bestCombo: number;
};

export const EMPTY_STATS: RushStats = {
  score: 0,
  prepared: 0,
  clean: 0,
  missed: 0,
  combo: 0,
  bestCombo: 0,
};

/**
 * QUICK CUT (YouTube build, developer 2026-12-04; growth research 7.2): the same belt, cuts, bowl and scoring as Prep Rush in a no-reading,
 * no-fail form: it starts at once (no intro card), runs QUICK_CUT.DURATION_MS, and a missed ingredient only resets the combo (there is no
 * miss limit and no hearts). Ingredients come a little faster so the first cut pays at once. Like Prep Rush it reads and writes no save
 * state and moves no money, Reputation or progress (production rules: no rewards or ads until the developer has played it on a phone).
 */
export const QUICK_CUT = {
  DURATION_MS: 30_000,
  SPEED_START: 0.2,
  SPEED_MAX: 0.3,
  INTERVAL_START_MS: 1100,
  INTERVAL_MIN_MS: 700,
  /** The rewarded ad's "extra 10 seconds" (developer 2026-12-04): one run may be extended this much, once per ad. */
  EXTRA_MS: 10_000,
  /** Prepared pieces for 2 and for 3 stars (a miss only resets the combo, so this is a cutting count, never a penalty). */
  STARS_AT: [8, 12] as const,
} as const;

/**
 * The FIRST-SCREEN TASTER's assist (developer 2026-12-12, Gate 4 of docs/planning/GATE4-GATE5-PLAN-2026-12-12.md: "a stranger always gets 2 stars"): a brand-new player's first run needs fewer pieces for
 * its stars (4 and 8 instead of 8 and 12) and sees ingredients a fifth larger until the first chaos moment (ASSIST_MS is before QUICK_CHAOS.FIRST_MS, so the two never overlap). Difficulty only:
 * nothing is hidden, no money, no Reputation (the taster pays none), and it never applies outside the taster.
 */
export const QUICK_TASTER = {
  STARS_AT: [4, 8] as const,
  ASSIST_MS: 8_000,
  SCALE: 1.2,
} as const;

/** The stars' piece counts for a run: the taster's lighter table, or the normal one. */
export const starsAtFor = (taster = false): readonly [number, number] =>
  taster ? QUICK_TASTER.STARS_AT : QUICK_CUT.STARS_AT;

/** Quick Cut's stars from a finished run: 1 for taking part, 2 and 3 by how many pieces were cut (the 3-star round gives Reputation, once a game day). `taster`: the first-screen run's table. */
export const quickCutStars = (s: RushStats, taster = false): 1 | 2 | 3 => {
  const [two, three] = starsAtFor(taster);
  return s.prepared >= three ? 3 : s.prepared >= two ? 2 : 1;
};

/** Quick Cut's "juice" (developer 2026-12-04, plan section 5): how long and how slow the milestone beat is, and how the pieces fall. Looks only: no score reads it. */
export const QUICK_JUICE = {
  SLOW_MS: 260,
  SLOW_FACTOR: 0.3,
  FLASH_ALPHA: 0.35,
  FLASH_MS: 160,
  /** Juice dots per cut (a clean cut makes more). */
  DOTS: 6,
  DOTS_CLEAN: 10,
  /** How far a half hops up before it falls, in ingredient radii. */
  HOP: 0.9,
} as const;

/**
 * QUICK CUT CHAOS (developer 2026-12-04, plan section 8: "fruit storm, double speed, giant knife, a golden fruit: 10 seconds, seeded generator, score of the
 * mini-mode only, no effect on pay"). One ten-second moment every EVERY_MS from FIRST_MS, picked by a seeded rule (never Math.random), so a run is the same
 * every time. Storm: ingredients come twice as fast. Double: the belt runs 1.6x. Giant: ingredients are half as big again (a bigger target: easier).
 * Golden: one golden ingredient is worth GOLDEN_BONUS extra points. They change the belt and the score of this mini-mode only; no money, no pay, no stock.
 */
export const QUICK_CHAOS = {
  FIRST_MS: 8_000,
  EVERY_MS: 12_000,
  LAST_MS: 10_000,
  STORM_INTERVAL: 0.5,
  DOUBLE_SPEED: 1.6,
  GIANT_SCALE: 1.5,
  GOLDEN_BONUS: 40,
} as const;
export type ChaosKind = "storm" | "double" | "giant" | "golden";
export const CHAOS_KINDS: readonly ChaosKind[] = ["storm", "double", "giant", "golden"];
export const CHAOS_NAMES: Record<ChaosKind, string> = {
  storm: "Fruit storm!",
  double: "Double speed!",
  giant: "Giant fruit!",
  golden: "Golden fruit!",
};

/** A tiny seeded pick (mulberry32 on the moment's number): the same moment is always the same kind. */
function chaosPick(n: number): number {
  let t = (n * 2654435761 + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) % CHAOS_KINDS.length;
}

/** The chaos moment on at `ms` of a Quick Cut run (index, kind and when it began), or null between moments. */
export function chaosAt(ms: number): { index: number; kind: ChaosKind; startMs: number } | null {
  if (ms < QUICK_CHAOS.FIRST_MS) return null;
  const index = Math.floor((ms - QUICK_CHAOS.FIRST_MS) / QUICK_CHAOS.EVERY_MS);
  const startMs = QUICK_CHAOS.FIRST_MS + index * QUICK_CHAOS.EVERY_MS;
  if (ms >= startMs + QUICK_CHAOS.LAST_MS) return null;
  return { index, kind: CHAOS_KINDS[chaosPick(index)]!, startMs };
}

/** "rush": Endless Prep Rush as before. "quick": Quick Cut. */
export type RushMode = "rush" | "quick";

/** How long a run of this mode lasts. */
export const durationOf = (mode: RushMode = "rush"): number =>
  mode === "quick" ? QUICK_CUT.DURATION_MS : PREP_RUSH.DURATION_MS;

const level = (ms: number) => Math.floor(Math.max(0, ms) / PREP_RUSH.STEP_MS);

/** Belt speed (belt-lengths per second) after `ms` of play. */
export function speedAt(ms: number, mode: RushMode = "rush"): number {
  if (mode === "quick")
    return Math.min(QUICK_CUT.SPEED_MAX, QUICK_CUT.SPEED_START + PREP_RUSH.SPEED_STEP * level(ms));
  return Math.min(PREP_RUSH.SPEED_MAX, PREP_RUSH.SPEED_START + PREP_RUSH.SPEED_STEP * level(ms));
}

/** Time to the next ingredient after `ms` of play. */
export function intervalAt(ms: number, mode: RushMode = "rush"): number {
  if (mode === "quick")
    return Math.max(
      QUICK_CUT.INTERVAL_MIN_MS,
      QUICK_CUT.INTERVAL_START_MS - PREP_RUSH.INTERVAL_STEP_MS * level(ms),
    );
  return Math.max(
    PREP_RUSH.INTERVAL_MIN_MS,
    PREP_RUSH.INTERVAL_START_MS - PREP_RUSH.INTERVAL_STEP_MS * level(ms),
  );
}

/**
 * The ingredient sequence: mulberry32 from the fixed seed, never the same
 * kind three times running (a little variety, never a pattern that can't
 * be read). The same seed always gives the same sequence.
 */
export function rushSequence(
  seed: number = PREP_RUSH.SEED,
  kinds: readonly RushKind[] = PREP_RUSH.KINDS,
): () => RushKind {
  let a = seed >>> 0;
  const rand = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const last: RushKind[] = [];
  return () => {
    let k = kinds[Math.floor(rand() * kinds.length)]!;
    if (last.length === 2 && last[0] === k && last[1] === k)
      k = kinds[(kinds.indexOf(k) + 1) % kinds.length]!;
    last.push(k);
    if (last.length > 2) last.shift();
    return k;
  };
}

/** A cut: one ingredient prepared (clean or not). `bonus`: extra points (Quick Cut's golden ingredient). */
export function scoreCut(s: RushStats, clean: boolean, extra = 0): RushStats {
  const combo = s.combo + 1;
  const bonus = combo % PREP_RUSH.POINTS.COMBO_EVERY === 0 ? PREP_RUSH.POINTS.COMBO_BONUS : 0;
  return {
    score:
      s.score + PREP_RUSH.POINTS.PREPARED + (clean ? PREP_RUSH.POINTS.CLEAN : 0) + bonus + extra,
    prepared: s.prepared + 1,
    clean: s.clean + (clean ? 1 : 0),
    missed: s.missed,
    combo,
    bestCombo: Math.max(s.bestCombo, combo),
  };
}

/** A miss: the run resets. */
export function scoreMiss(s: RushStats): RushStats {
  return { ...s, missed: s.missed + 1, combo: 0 };
}

/** The session is over: out of time or out of misses. */
export function rushOver(playedMs: number, s: RushStats, mode: RushMode = "rush"): boolean {
  if (mode === "quick") return playedMs >= QUICK_CUT.DURATION_MS; // never out of misses: a miss only resets the combo
  return playedMs >= PREP_RUSH.DURATION_MS || s.missed >= PREP_RUSH.MAX_MISSES;
}

/**
 * Whether a swipe's line (through a and b) is a clean cut of an ingredient
 * of radius `r` at (cx, cy): it must pass within CLEAN_OFFSET × r of the
 * centre. (That it crosses the ingredient at all is the scene's check.)
 */
export function isCleanCut(
  a: { x: number; y: number },
  b: { x: number; y: number },
  cx: number,
  cy: number,
  r: number,
): boolean {
  const vx = b.x - a.x;
  const vy = b.y - a.y;
  const len = Math.hypot(vx, vy);
  if (len < 1e-6 || r <= 0) return false;
  const off = Math.abs((cx - a.x) * vy - (cy - a.y) * vx) / len;
  return off <= PREP_RUSH.CLEAN_OFFSET * r;
}

/** True when the segment a→b passes within r of (cx, cy) — "did this stroke cross it". Also used by the Vegetable Avalanche (kitchenChaos.ts). */
export function segmentNear(
  a: { x: number; y: number },
  b: { x: number; y: number },
  cx: number,
  cy: number,
  r: number,
): boolean {
  const vx = b.x - a.x;
  const vy = b.y - a.y;
  const len2 = vx * vx + vy * vy;
  const t = len2 > 0 ? Math.max(0, Math.min(1, ((cx - a.x) * vx + (cy - a.y) * vy) / len2)) : 0;
  return Math.hypot(cx - (a.x + t * vx), cy - (a.y + t * vy)) <= r;
}

let sessionBest = 0;
/** Records a finished run's score; `isNew` when it beat this session's best (a first run with points counts as new). */
export function recordRushScore(score: number): { best: number; isNew: boolean } {
  const isNew = score > sessionBest;
  if (isNew) sessionBest = score;
  return { best: sessionBest, isNew };
}
/** This browser session's best (0 before any run). */
export function rushSessionBest(): number {
  return sessionBest;
}
