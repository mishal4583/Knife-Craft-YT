/**
 * STOCKROOM SORT — the rules of the "Stock the shelves" mini-game (developer 2026-11-06; plan: docs/planning/STOCKROOM-SORT-MINIGAME-PLAN-2026-11-06.md).
 *
 * When the player buys supplies in the Market, the delivery waits as SETS of three identical products. The player moves the goods between
 * the cubbies of a shelf (three slots each) until three of a kind stand together: those are "stocked" and pop away. Everything must be
 * stocked before a timer ends. Pure rules: no I/O, no unseeded randomness (a small seeded generator), and NEVER any money or stock: the game
 * reads which supplies were bought and changes no quantity, price, credit or ledger entry. Its only effects are the stars, a Hype top-up
 * (the Second Floor's Rush meter, `addHype`, the same table as Fridge Sort) and the shelf badges. It is always optional.
 *
 * State lives in `business.stockroomSort` (optional; absent = nothing waiting), read through `stockroomSortOf` which drops bad values.
 *
 * The board is dealt at random and then PROVEN solvable by a small search (`solve`); that search also gives the number of moves the
 * timer is built from, and the Hint button's next move.
 */
import { rampBetweenExact, rampOfExact } from "./difficultyRamp";
import type { SaveData } from "../SaveManager";
import { STOCKROOM_FROM_LEVEL } from "../config/earlyLevels";
import { addHype } from "../restaurant/secondFloor";
import { getSupplyItem } from "./businessSupplies";
import { HYPE_BY_STARS, bigDeliveryHype } from "./fridgeSort";

// ── When it opens ────────────────────────────────────────────────────────────

/** The first supply purchase: the kitchen-tools shopping list is Level 10 (preServiceCheck.ts), the Market's supplies come with it. */
export const STOCKROOM_FIRST_LEVEL = STOCKROOM_FROM_LEVEL;

/** Dev test: `?stockroomSort` in the address shows the game below its level (the same pattern as `?fridgeSort`). */
export const STOCKROOM_TEST_UNLOCK: boolean =
  typeof location !== "undefined" && /[?&]stockroomSort\b/.test(location.search);

export const isStockroomOpen = (reachedLevel: number): boolean =>
  STOCKROOM_TEST_UNLOCK || reachedLevel >= STOCKROOM_FIRST_LEVEL;

// ── Difficulty by level (plan §4) ────────────────────────────────────────────

export type Tier = {
  /** From this level. */
  from: number;
  /**
   * How many cubbies (compartments) the cabinet has (developer 2026-12-10: "as the game progresses increase the number of rows and columns"; RULE CHANGE
   * developer 2026-12-15, bug document "Stock the shelves": a BIGGER shelf with more ROWS, never more columns): a phone shows them two across, so 4 / 5 / 6 /
   * 6 / 6 rows; a wide window also grows the columns (`wideColumnChoices`).
   */
  cubbies: number;
  /** The most SETS a SHELF holds with nothing behind (the cubbies less the free and locked ones, plus the tier's own hidden rows). A smaller delivery is filled out to it. */
  maxSets: number;
  /**
   * The most sets ONE RUN holds (developer 2026-12-10: "let the sorted items bring the unsorted items from behind"): every cubby that starts filled
   * hides one more row behind its front one, so twice the filled cubbies. A longer delivery than this makes another run.
   */
  runSets: number;
  /** Empty cubbies on top of the ones the goods need. */
  spare: number;
  /** Cubbies with a hidden second row behind the front one (at most; a small board has fewer). */
  depth: number;
  /** Empty cubbies that start locked (they open after some sets are stocked). */
  locks: number;
  /** Pieces wrapped in paper (they show their product when picked). */
  mystery: number;
  /** Time multiplier (the player is learning in the first tiers). */
  timeFactor: number;
  /** When the Hint button is free. */
  hint: "always" | "after-miss" | "never";
};

/** The first tier's own level: the game opens earlier (Level 2), and those levels play this tier as it stands, so nothing from here on changed. */
const FIRST_TIER_FROM = 6;

export const TIERS: readonly Tier[] = [
  {
    from: FIRST_TIER_FROM,
    cubbies: 8,
    maxSets: 6,
    runSets: 12,
    spare: 2,
    depth: 0,
    locks: 0,
    mystery: 0,
    timeFactor: 2.0,
    hint: "always",
  },
  {
    from: 19,
    cubbies: 10,
    maxSets: 9,
    runSets: 16,
    spare: 2,
    depth: 1,
    locks: 0,
    mystery: 0,
    timeFactor: 1.6,
    hint: "always",
  },
  {
    from: 31,
    cubbies: 12,
    maxSets: 10,
    runSets: 18,
    spare: 3,
    depth: 1,
    locks: 0,
    mystery: 0,
    timeFactor: 1.3,
    hint: "after-miss",
  },
  {
    from: 44,
    cubbies: 12,
    maxSets: 12,
    runSets: 22,
    spare: 1,
    depth: 1,
    locks: 0,
    mystery: 0,
    timeFactor: 1.0,
    hint: "never",
  },
  {
    from: 74,
    cubbies: 12,
    maxSets: 12,
    runSets: 20,
    spare: 1,
    depth: 2,
    locks: 1,
    mystery: 2,
    timeFactor: 0.9,
    hint: "never",
  },
];

/** From the last tier's level to the campaign's end the clock keeps tightening, to this (RULE CHANGE developer 2026-12-10, "reduce the time available": the tiers' factors were 2 / 1.6 / 1.3 / 1.1 / 1 and the end 0.9). */
export const LAST_TIME_FACTOR = 0.8;
const LAST_LEVEL = 91;

export function tierAt(level: number): Tier {
  let t = TIERS[0]!;
  for (const x of TIERS) if (level >= x.from) t = x;
  // The TIME shrinks smoothly level by level (developer 2026-11-29: "as levels progress reduce the time allocated for them to sort"): between two
  // tiers toward the next one's factor, and after the last tier toward LAST_TIME_FACTOR. On a tier's first level it is exactly the tier's own.
  const last = TIERS[TIERS.length - 1]!;
  const timeFactor =
    level >= last.from
      ? rampBetweenExact(level, last.from, LAST_LEVEL, last.timeFactor, LAST_TIME_FACTOR)
      : rampOfExact(TIERS, level, (x) => x.timeFactor);
  return { ...t, timeFactor };
}

export const SLOTS = 3;
/**
 * A board never has more cubbies than this: two to a row on a phone, SIX rows (developer 2026-11-13, "add more shelves as the levels
 * pass"; it was five rows until the delivery slip left the screen and the helper buttons shrank, which gave the shelves the height for a
 * sixth row at a piece size of about 47 px). A third column does not fit a phone: three slots of a finger's size in a third of its width are
 * under 36 px.
 *
 * THE CABINET GROWS (RULE CHANGE, developer 2026-12-10, "currently the easiest and slowest levels look same ... as the game gradually progress
 * increase the number of rows and columns and reduce the time"; it was twelve cubbies at every level since 2026-11-29): each tier has its own
 * `cubbies` (6 / 8 / 10 / 12 / 12) and so holds 4 / 6 / 9 / 12 / 12 sets (the cubbies less the free ones, plus the hidden rows); a phone grows
 * 3 / 4 / 5 / 6 / 6 rows, a wide window grows its columns as well (`wideColumnChoices`). A delivery of fewer sets is dealt together with other
 * goods from the kitchen's own shelves (`fillShelf`).
 *
 * BIGGER SHELF, MORE ROWS (RULE CHANGE, developer 2026-12-15, bug document "Stock the shelves ... make the shelf big, extra items hidden behind and coming
 * forward"; answer "don't add columns, add rows"): the tiers are now 8 / 10 / 12 / 12 / 12 cubbies (4 / 5 / 6 / 6 / 6 rows on a phone; it was 6 / 8 / 10 / 12 / 12, so
 * the first levels stood a three-row shelf on an empty wall), they hold 6 / 9 / 10 / 12 / 12 sets, and goods stand hidden behind a cubby from the second tier
 * (`depth` 0 / 1 / 1 / 1 / 2; it was only from Level 44), so the player sees the hidden goods come forward early. Columns stay two on a phone.
 *
 * THE SHELF REFILLS (RULE CHANGE, developer 2026-12-10: "instead of completing multiple shelves when more ingredients are purchased, let the
 * sorted items bring the unsorted items from behind"): a delivery longer than the shelf is NOT another board. The extra sets stand HIDDEN behind
 * the cubbies (one row each, `hiddenRows`) and slide forward as a cubby empties, so one run holds up to `Tier.runSets` sets (every filled cubby
 * with a row behind it); only a longer delivery than that, or a look-alike, waits for the next run.
 */
export const MAX_CUBBIES = 12;

/**
 * The compartments across on a WIDE window, best first (a phone is always two across): the divisors of the cabinet's cubby count from five down
 * to two that leave at least two rows, so there is no empty place in the cabinet (6 = 3 x 2, 8 = 4 x 2, 10 = 5 x 2, 12 = 4 x 3). Two is always the
 * last choice. The screen takes the first one whose compartments are still finger-sized.
 */
export function wideColumnChoices(cubbies: number): number[] {
  const out = [5, 4, 3, 2].filter((c) => cubbies % c === 0 && cubbies / c >= 2);
  return out.includes(2) ? out : [...out, 2];
}

// ── State ────────────────────────────────────────────────────────────────────

export type CrateLine = { id: string; sets: number };

export type StockroomSortState = {
  /** What waits to be stocked: one line per supply, with its sets of three (the order bought). */
  crate?: CrateLine[];
  /** Raises each time a new delivery starts: the seed of its boards. */
  seed?: number;
  /** The best score. */
  best?: number;
  /** Stars won in all rewarded boards. */
  stars?: number;
  /** Rewarded boards finished with three stars (every 3 earn a badge). */
  perfect?: number;
  /** Rewarded boards finished. */
  rounds?: number;
  /** Boards of the CURRENT delivery already stocked with at least one star (0 = none; a 0-star board starts it over). */
  chain?: number;
};

export const MAX_CRATE_LINES = 30;
/** The most sets of ONE supply: a bulk line is 4 sets at most (was 3, developer 2026-11-12: bigger deliveries), so it cannot swamp the shelf. */
export const MAX_SETS_PER_LINE = 4;
export const MAX_BADGES = 12;
export const PERFECTS_PER_BADGE = 3;
const whole = (v: unknown, max = Number.MAX_SAFE_INTEGER) =>
  Math.min(max, Math.max(0, Math.floor(Number(v) || 0)));

/** Sets for a purchase of `packs`: 1 pack = 1 set, 2-3 = 2 sets, 4-6 = 3 sets, 7 or more = 4 sets (was 1-2 / 3-5 / 6+, developer 2026-11-12: buy more, sort more). */
export const setsFor = (packs: number): number =>
  Math.min(MAX_SETS_PER_LINE, packs >= 7 ? 4 : packs >= 4 ? 3 : packs >= 2 ? 2 : 1);

/** The saved state (absent on older saves = nothing waiting); unknown supplies, duplicates and bad numbers are dropped. */
export function stockroomSortOf(save: SaveData): StockroomSortState {
  const raw = save.business.stockroomSort;
  const seen = new Set<string>();
  const crate: CrateLine[] = [];
  for (const line of Array.isArray(raw?.crate) ? raw.crate : []) {
    const id = (line as CrateLine | undefined)?.id;
    if (typeof id !== "string" || !getSupplyItem(id) || seen.has(id)) continue;
    const sets = whole((line as CrateLine).sets, MAX_SETS_PER_LINE);
    if (sets <= 0) continue;
    seen.add(id);
    crate.push({ id, sets });
    if (crate.length >= MAX_CRATE_LINES) break;
  }
  return {
    ...(crate.length > 0 ? { crate } : {}),
    seed: whole(raw?.seed),
    best: whole(raw?.best),
    stars: whole(raw?.stars),
    perfect: whole(raw?.perfect),
    rounds: whole(raw?.rounds),
    ...(whole(raw?.chain, 50) > 0 ? { chain: whole(raw?.chain, 50) } : {}),
  };
}

function withState(save: SaveData, state: StockroomSortState): SaveData {
  return { ...save, business: { ...save.business, stockroomSort: state } };
}

/** How many shelf badges the player has earned (shown in Inventory → Supplies): purely a trophy. */
export const badgesOf = (save: SaveData): number =>
  Math.min(MAX_BADGES, Math.floor(stockroomSortOf(save).perfect! / PERFECTS_PER_BADGE));

// ── The crate ────────────────────────────────────────────────────────────────

/** Every set waiting (what the "Stock the shelves" chip counts). */
export const setsWaiting = (save: SaveData): number =>
  (stockroomSortOf(save).crate ?? []).reduce((n, l) => n + l.sets, 0);

/**
 * Puts what was just bought on the crate (the ONE place that fills it is the supply purchase commit). `lines` = what was bought and how many
 * packs. Only from the game's level; a supply already waiting gets more sets (up to the cap); nothing is lost if more than a board waits.
 */
export function addToSupplyCrate(
  save: SaveData,
  lines: ReadonlyArray<{ id: string; packs: number }>,
  reachedLevel: number,
): SaveData {
  if (!isStockroomOpen(reachedLevel)) return save;
  const state = stockroomSortOf(save);
  const crate = (state.crate ?? []).map((l) => ({ ...l }));
  const had = crate.length;
  let changed = false;
  for (const b of lines) {
    if (!getSupplyItem(b.id) || !(b.packs > 0)) continue;
    const add = setsFor(Math.floor(b.packs));
    const line = crate.find((l) => l.id === b.id);
    if (line) {
      const now = Math.min(MAX_SETS_PER_LINE, line.sets + add);
      if (now !== line.sets) {
        line.sets = now;
        changed = true;
      }
      continue;
    }
    if (crate.length >= MAX_CRATE_LINES) continue;
    crate.push({ id: b.id, sets: add });
    changed = true;
  }
  if (!changed) return save;
  // A new delivery (the old crate was empty) gets a new seed, so its boards are new and never repeat by accident.
  return withState(save, { ...state, crate, seed: had === 0 ? state.seed! + 1 : state.seed! });
}

/**
 * A practice shelf for a first play with nothing waiting (business/requiredPlays.ts): everyday kitchen supplies. It is built on a copy of the save
 * and never stored, so it moves no money or stock.
 */
export function practiceShelf(save: SaveData, reachedLevel: number): Round | null {
  const empty = withState(save, { ...stockroomSortOf(save), crate: [] });
  const goods = ["dish-soap", "sponges-cloths", "napkins", "bin-liners"].map((id) => ({
    id,
    packs: 2,
  }));
  return roundFor(addToSupplyCrate(empty, goods, reachedLevel), reachedLevel, true);
}

/**
 * Goods that look alike at the size of a slot (the Codex art check, 2026-11-06): one board never holds two of the same group, or a player
 * could not tell the forks apart. The second one waits for the next board.
 */
export const LOOKALIKES: ReadonlyArray<readonly string[]> = [
  ["dinner-forks", "dessert-forks"],
  ["dinner-knives", "steak-knives"],
  ["teaspoons", "soup-spoons"],
  ["dinner-plates", "side-plates", "dessert-plates"],
  ["water-glasses", "highball-glasses"],
  ["stock-pot", "saute-pans"],
];
const GROUP_OF: ReadonlyMap<string, number> = new Map(
  LOOKALIKES.flatMap((g, i) => g.map((id) => [id, i] as const)),
);

/** One board's worth of sets: the crate's sets in the order bought, at most `max`, never two look-alikes; the first always goes in. */
export function packSets(
  crate: readonly CrateLine[],
  max: number,
): { take: string[]; rest: CrateLine[] } {
  const take: string[] = [];
  const used = new Set<number>();
  const rest: CrateLine[] = [];
  for (const line of crate) {
    let left = line.sets;
    const g = GROUP_OF.get(line.id);
    while (left > 0 && take.length < max) {
      // a second look-alike of a group already on the board waits (the same product twice is fine: it is just two sets)
      if (g !== undefined && used.has(g) && !take.some((t) => t === line.id)) break;
      take.push(line.id);
      if (g !== undefined) used.add(g);
      left--;
    }
    if (left > 0) rest.push({ id: line.id, sets: left });
  }
  return { take, rest };
}

/** Everyday goods every kitchen keeps, for filling out a small delivery's board. */
const SHELF_GOODS: readonly string[] = [
  "dish-soap",
  "sponges-cloths",
  "hand-soap",
  "bin-liners",
  "paper-towels",
  "toilet-paper",
  "floor-cleaner",
  "disinfectant",
];
/** How many different goods a filled-out board shows beyond the delivery's own. */
const SHELF_VARIETY = 4;

/**
 * The sets that fill a small delivery's board up to `capacity`: goods the kitchen owns first, then everyday goods, never one of the delivery's own
 * (so stocking a filler can never count as stocking what was bought) and never a look-alike of anything on the board. They are only on the board:
 * nothing is bought, used or put in the crate.
 */
export function fillShelf(
  save: SaveData,
  take: readonly string[],
  capacity: number,
  seed: number,
): string[] {
  const want = capacity - take.length;
  if (want <= 0) return [];
  const groups = new Set(take.map((id) => GROUP_OF.get(id)).filter((g) => g !== undefined));
  const owned = Object.keys(save.business.supplies?.stock ?? {}).sort();
  const pool: string[] = [];
  const candidates = [...owned, ...SHELF_GOODS];
  // the board's own order of goods: a different start each board, always the same one for the same board
  for (let i = 0; i < candidates.length && pool.length < SHELF_VARIETY; i++) {
    const id = candidates[(i + Math.abs(seed)) % candidates.length]!;
    const group = GROUP_OF.get(id);
    if (take.includes(id) || pool.includes(id) || !getSupplyItem(id)) continue;
    if (group !== undefined && groups.has(group)) continue;
    if (group !== undefined) groups.add(group);
    pool.push(id);
  }
  return Array.from({ length: want }, (_, i) => pool[i % pool.length]!);
}

/**
 * The most sets one run takes: the tier's `runSets`; but the very FIRST board a player ever plays (and the practice shelf) is a plain shelf with nothing behind
 * it (`maxSets`), so a beginner meets the goods that slide forward on a later board, which the how-to card explains.
 */
const capFor = (state: StockroomSortState, tier: Tier, plain = false): number =>
  plain || (state.rounds ?? 0) === 0 ? tier.maxSets : tier.runSets;

/** How many runs the waiting crate makes at this level (0 = nothing waits, or the game is not open). */
export function boardsLeft(save: SaveData, reachedLevel: number): number {
  if (!isStockroomOpen(reachedLevel)) return 0;
  const state = stockroomSortOf(save);
  let rest: CrateLine[] = state.crate ?? [];
  const max = capFor(state, tierAt(reachedLevel));
  let n = 0;
  while (rest.length > 0) {
    const out = packSets(rest, max);
    if (out.take.length === 0) break;
    rest = out.rest;
    n++;
  }
  return n;
}

/** About how many boards `extraLines` more purchases would make with what already waits (the Market's hint). */
export function boardsFor(
  save: SaveData,
  reachedLevel: number,
  extraLines: ReadonlyArray<{ id: string; packs: number }>,
): number {
  if (!isStockroomOpen(reachedLevel)) return 0;
  const state = stockroomSortOf(save);
  const crate = (state.crate ?? []).map((l) => ({ ...l }));
  for (const b of extraLines) {
    if (!getSupplyItem(b.id) || !(b.packs > 0)) continue;
    const line = crate.find((l) => l.id === b.id);
    const add = setsFor(Math.floor(b.packs));
    if (line) line.sets = Math.min(MAX_SETS_PER_LINE, line.sets + add);
    else crate.push({ id: b.id, sets: add });
  }
  let rest: CrateLine[] = crate;
  const max = capFor(state, tierAt(reachedLevel));
  let n = 0;
  while (rest.length > 0) {
    const out = packSets(rest, max);
    if (out.take.length === 0) break;
    rest = out.rest;
    n++;
  }
  return n;
}

// ── The board ────────────────────────────────────────────────────────────────

export type Piece = {
  /** The supply id (a picture in public/business/stockroom/goods/). */
  id: string;
  /** Tells two pieces of the same product apart (for the screen). */
  uid: number;
  /** Wrapped in paper until picked (Level 74+). The rules treat it as its product. */
  mystery?: boolean;
};

export type Cubby = {
  /** The three visible slots; null = free. */
  front: (Piece | null)[];
  /** A hidden second row: it slides to the front when the front row empties (Level 44+). */
  back: Piece[];
  /** Locked until this many sets are stocked (0 = never locked). */
  lockAt: number;
};

export type Board = { cubbies: Cubby[]; sets: number; stocked: number };

export type Move = { from: number; slot: number; to: number };

export const isLocked = (b: Board, c: number): boolean => b.cubbies[c]!.lockAt > b.stocked;
export const freeSlotOf = (b: Board, c: number): number =>
  isLocked(b, c) ? -1 : b.cubbies[c]!.front.indexOf(null);

const cloneBoard = (b: Board): Board => ({
  ...b,
  cubbies: b.cubbies.map((c) => ({ ...c, front: [...c.front], back: [...c.back] })),
});

const isTriple = (c: Cubby): boolean =>
  c.front.every((p) => p !== null) &&
  c.front[0]!.id === c.front[1]!.id &&
  c.front[1]!.id === c.front[2]!.id;

/** What one move did: the sets that popped (a chain is possible when a hidden row slides forward into a triple). */
export type MoveEvents = { stocked: { cubby: number; id: string }[]; slid: number[] };

/** Slides a hidden row forward in a cubby whose front is empty. Returns true if it did. */
function slide(c: Cubby): boolean {
  if (c.back.length === 0 || c.front.some((p) => p !== null)) return false;
  c.front = [...c.back, null, null, null].slice(0, SLOTS) as (Piece | null)[];
  c.back = [];
  return true;
}

/** The legal move `from` (cubby, slot) to cubby `to`, or null. Pure: it returns a new board. */
export function applyMove(board: Board, m: Move): { board: Board; events: MoveEvents } | null {
  const src = board.cubbies[m.from];
  const dst = board.cubbies[m.to];
  if (!src || !dst || m.from === m.to) return null;
  if (isLocked(board, m.from) || isLocked(board, m.to)) return null;
  const piece = src.front[m.slot];
  if (!piece) return null;
  const free = dst.front.indexOf(null);
  if (free < 0) return null;
  const next = cloneBoard(board);
  next.cubbies[m.from]!.front[m.slot] = null;
  next.cubbies[m.to]!.front[free] = piece;
  const events: MoveEvents = { stocked: [], slid: [] };
  // settle: pop triples, slide hidden rows forward, until nothing changes (a slide can make a new triple)
  for (let guard = 0; guard < 40; guard++) {
    let changed = false;
    next.cubbies.forEach((c, i) => {
      if (isTriple(c)) {
        events.stocked.push({ cubby: i, id: c.front[0]!.id });
        c.front = [null, null, null];
        next.stocked += 1;
        changed = true;
      }
      if (slide(c)) {
        events.slid.push(i);
        changed = true;
      }
    });
    if (!changed) break;
  }
  return { board: next, events };
}

/** Every piece still on the board (front and hidden). */
export const piecesLeft = (b: Board): number =>
  b.cubbies.reduce((n, c) => n + c.front.filter(Boolean).length + c.back.length, 0);

export const isCleared = (b: Board): boolean => b.stocked >= b.sets;

// ── The solver (proves a board is solvable, gives its length and the next hint) ──
//
// Any piece on a front row can be picked up, so the sure way to clear a board is one product at a time: empty the strangers out of one of its
// cubbies and bring its pieces there. With one free cubby's worth of room that always works on a flat board; only hidden rows and locks can get
// in the way, and then it tries another product or first uncovers a hidden row. It looks at a few hundred boards at most, so it is instant even on
// six full rows (the search it replaces, over single moves, took half a minute a deal at that size).

/** Every product still on the board: how many of its pieces can be picked up now. */
function visible(b: Board): Map<string, number> {
  const out = new Map<string, number>();
  b.cubbies.forEach((c, i) => {
    if (isLocked(b, i)) return;
    for (const p of c.front) if (p) out.set(p.id, (out.get(p.id) ?? 0) + 1);
  });
  return out;
}

const countOf = (c: Cubby, id: string): number => c.front.filter((p) => p?.id === id).length;

/** The best free place for a stranger being moved out of the way: where it joins its own kind, else a part-filled cubby, else an empty one. */
function placeFor(b: Board, id: string, not: number): number {
  let best = -1;
  let bestScore = -Infinity;
  b.cubbies.forEach((c, i) => {
    if (i === not || isLocked(b, i) || c.front.indexOf(null) < 0) return;
    const filled = c.front.filter(Boolean).length;
    const mates = countOf(c, id);
    const score = mates === 2 ? 100 : mates === 1 ? 50 - filled : filled > 0 ? 10 - filled : 0;
    if (score > bestScore) {
      bestScore = score;
      best = i;
    }
  });
  return best;
}

type Step = { board: Board; moves: Move[] };

/** Gathers the three pieces of `id` in cubby `target`, or null when there is no room to do it. */
function gather(board: Board, id: string, target: number): Step | null {
  let b = board;
  const moves: Move[] = [];
  const done = () => b.stocked > board.stocked && !visibleHas(b, id);
  const push = (m: Move): boolean => {
    const r = applyMove(b, m);
    if (!r) return false;
    b = r.board;
    moves.push(m);
    return true;
  };
  for (let guard = 0; guard < 12; guard++) {
    const stranger = b.cubbies[target]!.front.findIndex((p) => p !== null && p.id !== id);
    if (stranger < 0) break;
    const to = placeFor(b, b.cubbies[target]!.front[stranger]!.id, target);
    if (to < 0 || !push({ from: target, slot: stranger, to })) return null;
  }
  for (let guard = 0; guard < 6; guard++) {
    if (done() || countOf(b.cubbies[target]!, id) >= SLOTS) break;
    const from = b.cubbies.findIndex(
      (c, i) => i !== target && !isLocked(b, i) && countOf(c, id) > 0,
    );
    if (from < 0) break;
    const slot = b.cubbies[from]!.front.findIndex((p) => p?.id === id);
    if (!push({ from, slot, to: target })) return null;
  }
  return b.stocked > board.stocked ? { board: b, moves } : null;
}

const visibleHas = (b: Board, id: string): boolean => (visible(b).get(id) ?? 0) > 0;

/** Moves a cubby's whole front row elsewhere so its hidden row comes forward. */
function uncover(board: Board, cubby: number): Step | null {
  let b = board;
  const moves: Move[] = [];
  const hidden = board.cubbies[cubby]!.back.length;
  for (let guard = 0; guard < SLOTS && b.cubbies[cubby]!.back.length === hidden; guard++) {
    const slot = b.cubbies[cubby]!.front.findIndex(Boolean);
    if (slot < 0) break;
    const to = placeFor(b, b.cubbies[cubby]!.front[slot]!.id, cubby);
    const m = { from: cubby, slot, to };
    const r = to < 0 ? null : applyMove(b, m);
    if (!r) return null;
    b = r.board;
    moves.push(m);
  }
  return b.cubbies[cubby]!.back.length < hidden ? { board: b, moves } : null;
}

/** The next things worth doing from a board, the cheapest first: a product gathered where it is cheapest, then a hidden row uncovered. */
function steps(b: Board): Step[] {
  const gathered: Step[] = [];
  for (const [id, n] of visible(b)) {
    if (n < SLOTS) continue;
    let best: Step | null = null;
    b.cubbies.forEach((c, i) => {
      if (isLocked(b, i) || countOf(c, id) === 0) return;
      const step = gather(b, id, i);
      if (step && (!best || step.moves.length < best.moves.length)) best = step;
    });
    if (best) gathered.push(best);
  }
  gathered.sort((x, y) => x.moves.length - y.moves.length);
  const opened: Step[] = [];
  b.cubbies.forEach((c, i) => {
    if (c.back.length === 0 || isLocked(b, i)) return;
    const step = uncover(b, i);
    if (step) opened.push(step);
  });
  opened.sort((x, y) => x.moves.length - y.moves.length);
  return [...gathered.slice(0, 4), ...opened.slice(0, 2)];
}

/** A way to stock everything, or null when none is found within `budget` tries. */
export function solve(board: Board, budget = 400): Move[] | null {
  let left = budget;
  const walk = (b: Board, depth: number): Move[] | null => {
    if (isCleared(b)) return [];
    if (left <= 0 || depth > 40) return null;
    for (const step of steps(b)) {
      left--;
      const rest = walk(step.board, depth + 1);
      if (rest) return [...step.moves, ...rest];
      if (left <= 0) break;
    }
    return null;
  };
  return walk(board, 0);
}

/** Legal moves from a board, without the pointless ones (a lone piece into an empty cubby; two empty targets are one move). */
export function legalMoves(b: Board): Move[] {
  const out: Move[] = [];
  b.cubbies.forEach((src, from) => {
    if (isLocked(b, from)) return;
    const pieces = src.front.filter(Boolean).length;
    const seenId = new Set<string>();
    src.front.forEach((p, slot) => {
      if (!p || seenId.has(p.id)) return;
      seenId.add(p.id);
      const seenDst = new Set<string>();
      b.cubbies.forEach((dst, to) => {
        if (to === from || isLocked(b, to) || dst.front.indexOf(null) < 0) return;
        const filled = dst.front.filter(Boolean).length;
        if (filled === 0 && pieces === 1 && src.back.length === 0) return; // moving a lone piece to an empty cubby
        const sig = `${dst.front
          .filter(Boolean)
          .map((q) => q!.id)
          .sort()
          .join(",")}|${dst.back.length}|${dst.lockAt}`;
        if (seenDst.has(sig)) return; // an identical cubby already tried
        seenDst.add(sig);
        out.push({ from, slot, to });
      });
    });
  });
  return out;
}

function rng(seed: number): () => number {
  let s = (Math.imul(seed >>> 0, 2654435761) ^ 0x9e3779b9) >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

function shuffle<T>(items: readonly T[], rnd: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/**
 * How many hidden rows (one behind a cubby, three goods each) a deal of `n` sets has: the tier's own (`depth`, a difficulty from Level 44), or as many as the
 * sets that do not fit the filled cubbies of the shelf (developer 2026-12-10: the rest of a delivery waits BEHIND the shelf and slides forward). Never more
 * than one to a cubby, so never more than half the sets. A `lite` deal (the last resort) hides nothing and gets more cubbies instead.
 */
function hiddenRows(n: number, tier: Tier, lite: boolean): number {
  if (lite) return 0;
  const locks = n < 4 ? 0 : tier.locks;
  const filledMax = Math.max(1, tier.cubbies - tier.spare - locks);
  return Math.min(
    Math.floor(n / 2),
    Math.max(Math.min(tier.depth, Math.floor(n / 3)), n - filledMax),
  );
}

/** One random deal of `sets` (a supply id per set) for a tier; it may be unsolvable or already hold a triple (`dealBoard` checks). */
function deal(sets: readonly string[], tier: Tier, rnd: () => number, lite: boolean): Board {
  const n = sets.length;
  const pieces = n * SLOTS;
  const depthN = hiddenRows(n, tier, lite);
  // One or two sets are dealt loosely over one more cubby than they fill (three alike must not start together); more are dealt into
  // full cubbies, so the spare cubbies stay really empty.
  const tiny = n <= 2;
  const filled = tiny ? n + 1 : depthN + Math.ceil((pieces - 2 * SLOTS * depthN) / SLOTS);
  const locks = lite || n < 4 ? 0 : tier.locks;
  const spare = Math.max(1, Math.min(tier.spare, tier.cubbies - filled - locks));
  const list: Piece[] = [];
  let uid = 1;
  for (const id of sets) for (let k = 0; k < SLOTS; k++) list.push({ id, uid: uid++ });
  const mystery = lite ? 0 : Math.min(tier.mystery, n);
  for (const p of shuffle(list, rnd).slice(0, mystery)) p.mystery = true;
  const order = shuffle(list, rnd);
  const cubbies: Cubby[] = [];
  if (tiny) {
    const slots = shuffle(
      Array.from({ length: filled * SLOTS }, (_, i) => i),
      rnd,
    ).slice(0, pieces);
    for (let c = 0; c < filled; c++)
      cubbies.push({ front: [null, null, null], back: [], lockAt: 0 });
    slots.forEach((slot, i) => {
      cubbies[Math.floor(slot / SLOTS)]!.front[slot % SLOTS] = order[i]!;
    });
  } else {
    let at = 0;
    for (let c = 0; c < filled; c++) {
      const front = order.slice(at, at + SLOTS);
      at += SLOTS;
      const back = c < depthN ? order.slice(at, at + SLOTS) : [];
      if (c < depthN) at += SLOTS;
      cubbies.push({ front: [...front, null, null, null].slice(0, SLOTS), back, lockAt: 0 });
    }
  }
  for (let c = 0; c < spare + locks; c++)
    cubbies.push({ front: [null, null, null], back: [], lockAt: c < locks ? 2 * (c + 1) : 0 });
  return { cubbies: shuffle(cubbies, rnd), sets: n, stocked: 0 };
}

/**
 * A board built BACKWARDS from a cleared shelf, so it is solvable by construction (a random deal with hidden rows was often a dead end and
 * the search took seconds to say so). Each step is the undo of something the player does: three alike appear in an empty cubby (a "pop"
 * undone), optionally on top of a full row that goes behind them (a "slide" undone), and then one of the three is carried to a free slot
 * elsewhere (the last move undone). A few extra undone moves mix it up. Returns null if it paints itself into a corner (the caller retries).
 */
function dealBackwards(
  sets: readonly string[],
  tier: Tier,
  rnd: () => number,
  lite: boolean,
): Board | null {
  const n = sets.length;
  const depthN = hiddenRows(n, tier, lite);
  const locks = lite || n < 4 ? 0 : tier.locks;
  const filled = depthN + Math.ceil((n * SLOTS - 2 * SLOTS * depthN) / SLOTS);
  const spare = Math.max(1, Math.min(tier.spare, tier.cubbies - filled - locks));
  const total = filled + spare;
  const cubbies: Cubby[] = Array.from({ length: total + locks }, (_, i) => ({
    front: [null, null, null],
    back: [],
    lockAt: i >= total ? 2 * (i - total + 1) : 0,
  }));
  const usable = cubbies.slice(0, total); // locked cubbies stay empty: extra room that opens up later
  const count = (c: Cubby) => c.front.filter(Boolean).length;
  const triple = (c: Cubby) => count(c) === SLOTS && c.front.every((p) => p!.id === c.front[0]!.id);
  let uid = 1;
  let deepLeft = depthN;
  const carry = (allowEmpty: boolean, only?: Cubby): boolean => {
    // undo a move: any front piece (not the last one of a cubby with a hidden row) goes to a free slot elsewhere, never making a triple
    const from = only ? [only] : shuffle(usable, rnd);
    for (const a of from) {
      const slots = shuffle(
        [0, 1, 2].filter((k) => a.front[k]),
        rnd,
      );
      for (const k of slots) {
        if (a.back.length > 0 && count(a) === 1) continue;
        const piece = a.front[k]!;
        // fill cubbies that already hold something first: the empty ones are needed for the sets still to come
        const dests = shuffle(usable, rnd).sort(
          (x, y) => Number(count(x) === 0) - Number(count(y) === 0),
        );
        for (const b of dests) {
          if (b === a || count(b) >= SLOTS || (count(b) === 0 && !allowEmpty)) continue;
          const mates = b.front.filter((q) => q && q.id === piece.id).length;
          if (mates >= SLOTS - 1) continue;
          a.front[k] = null;
          b.front[b.front.indexOf(null)] = piece;
          return true;
        }
      }
    }
    return false;
  };
  for (const id of sets) {
    const empty = usable.filter((c) => count(c) === 0 && c.back.length === 0);
    const fullPlain = usable.filter((c) => count(c) === SLOTS && c.back.length === 0 && !triple(c));
    let target: Cubby | undefined;
    if (deepLeft > 0 && fullPlain.length > 0 && (empty.length === 0 || rnd() < 0.7)) {
      target = shuffle(fullPlain, rnd)[0]!;
      target.back = target.front.filter(Boolean) as Piece[];
      target.front = [null, null, null];
      deepLeft--;
    } else if (empty.length > 0) {
      target = shuffle(empty, rnd)[0]!;
    } else return null;
    target.front = [0, 1, 2].map(() => ({ id, uid: uid++ })) as (Piece | null)[];
    if (!carry(true, target)) return null; // the move that completed this set
    for (let k = Math.floor(rnd() * 3); k > 0; k--) carry(false);
  }
  if (cubbies.some(triple)) return null;
  const all = cubbies.flatMap((c) => [...c.front, ...c.back]).filter(Boolean) as Piece[];
  for (const p of shuffle(all, rnd).slice(0, lite ? 0 : Math.min(tier.mystery, n)))
    p.mystery = true;
  return { cubbies: shuffle(cubbies, rnd), sets: n, stocked: 0 };
}

export type Deal = { board: Board; solution: Move[]; lite: boolean };

/** A board for `sets` that holds no triple yet and is proven solvable (retries with new random deals; a plain board is the last resort). */
export function dealBoard(sets: readonly string[], level: number, seed: number): Deal {
  const tier = tierAt(level);
  for (const lite of [false, true]) {
    for (let attempt = 0; attempt < 40; attempt++) {
      const r = rng(seed * 7919 + attempt * 104729 + (lite ? 17 : 0));
      // a random deal is the mixed-up shelf; a board built backwards (solvable by construction) is the way out when hidden rows keep blocking
      const b =
        attempt < 30
          ? deal(sets, tier, r, lite)
          : (dealBackwards(sets, tier, r, lite) ?? deal(sets, tier, r, lite));
      if (b.cubbies.some(isTriple)) continue;
      const solution = solve(b);
      if (solution) return { board: b, solution, lite };
    }
  }
  // Never reached in the tests (thousands of seeds a tier); kept so a save can never hang on a board it cannot deal.
  const b = deal(sets, { ...tier, spare: 3 }, rng(seed), true);
  return { board: b, solution: solve(b, 4000) ?? [], lite: true };
}

// ── The clock and the score ──────────────────────────────────────────────────

/** Seconds of the board: 12 s plus 1.9 s a move of the proven solution, times the tier's factor (never under 20 s). */
export const timeLimitMs = (moves: number, level: number): number =>
  Math.max(20, Math.round((12 + 1.9 * moves) * tierAt(level).timeFactor)) * 1000;

export const POINTS_PER_SET = 100;
export const COMBO_STEP = 0.25;
export const COMBO_MAX = 3;
/** A set stocked within this long after the previous one keeps the combo going. */
export const COMBO_WINDOW_MS = 8000;
export const TIME_BONUS_PER_SECOND = 20;
export const comboMultiplier = (streak: number): number =>
  Math.min(COMBO_MAX, 1 + COMBO_STEP * streak);
/** One stocked set's points; `streak` = how many sets in a row came fast just before it. */
export const pointsFor = (streak: number): number =>
  Math.round(POINTS_PER_SET * comboMultiplier(streak));

/** Score so far: `gaps` = the milliseconds between each stocked set and the one before it (the first is measured from the start). */
export function scoreBoard(gaps: readonly number[], sets: number, msLeft: number): number {
  let streak = 0;
  let score = 0;
  gaps.forEach((gap, i) => {
    streak = i > 0 && gap <= COMBO_WINDOW_MS ? streak + 1 : 0;
    score += pointsFor(streak);
  });
  if (gaps.length >= sets) score += TIME_BONUS_PER_SECOND * Math.floor(Math.max(0, msLeft) / 1000);
  return score;
}

/** The star thresholds on the painted star bar (the share of `progressOf`): half the sets, all the sets, all the sets with time to spare. */
export const STAR_AT: readonly [number, number, number] = [0.5, 0.74, 0.92];
/** Three stars need this share of the clock left when the last set is stocked. */
export const THREE_STAR_TIME_SHARE = 0.4;

/** 0..1 for the star bar: half the sets = 0.5, all of them = 0.74, then up to 0.92 as the time left reaches 40 %. */
export function progressOf(stocked: number, sets: number, msLeft: number, timeMs: number): number {
  const f = Math.min(1, stocked / Math.max(1, sets));
  if (f < 1) return f <= 0.5 ? f : 0.5 + (f - 0.5) * 0.48;
  const t = Math.min(1, Math.max(0, msLeft) / Math.max(1, timeMs) / THREE_STAR_TIME_SHARE);
  return STAR_AT[1] + (STAR_AT[2] - STAR_AT[1]) * t;
}

export function starsFor(
  stocked: number,
  sets: number,
  msLeft: number,
  timeMs: number,
): 0 | 1 | 2 | 3 {
  const p = progressOf(stocked, sets, msLeft, timeMs);
  return p >= STAR_AT[2] ? 3 : p >= STAR_AT[1] ? 2 : p >= STAR_AT[0] ? 1 : 0;
}

// ── A round ──────────────────────────────────────────────────────────────────

export type Round = {
  /** The supply of each set on this board. */
  sets: string[];
  board: Board;
  /** A proven way to stock everything (its length sets the clock; its first move is the hint). */
  solution: Move[];
  /** How many more sets wait for the next board. */
  queued: number;
  timeMs: number;
  tier: Tier;
};

/**
 * The board the crate offers now, or null when nothing waits or the game is not open yet. A run takes up to `Tier.runSets` sets (the first board ever, and
 * `plain`, only a plain shelf of `maxSets`); the sets that do not fit the shelf stand hidden behind it (`hiddenRows`).
 */
export function roundFor(save: SaveData, reachedLevel: number, plain = false): Round | null {
  if (!isStockroomOpen(reachedLevel)) return null;
  const state = stockroomSortOf(save);
  const crate = state.crate ?? [];
  if (crate.length === 0) return null;
  const tier = tierAt(reachedLevel);
  const { take, rest } = packSets(crate, capFor(state, tier, plain));
  if (take.length === 0) return null;
  const seed = state.seed! * 1009 + state.rounds!;
  // nothing left over: the delivery's last board is filled out to the tier's cabinet (a board that overflows is already full)
  const sets = rest.length === 0 ? [...take, ...fillShelf(save, take, tier.maxSets, seed)] : take;
  const deal = dealBoard(sets, reachedLevel, seed);
  return {
    sets,
    board: deal.board,
    solution: deal.solution,
    queued: rest.reduce((n, l) => n + l.sets, 0),
    timeMs: timeLimitMs(deal.solution.length, reachedLevel),
    tier,
  };
}

// ── Finishing a round ────────────────────────────────────────────────────────

export type RoundOutcome = {
  stars: 0 | 1 | 2 | 3;
  score: number;
  /** The supply of each set that was stocked (those leave the crate; the rest wait for the next board). */
  stocked: readonly string[];
  /** "Again" boards score and show stars but give nothing and keep nothing. */
  practice?: boolean;
  /** What the skill badges read (progression/skillBadges.ts); no part of the round's score or reward. */
  badge?: { done: boolean; msLeft: number; timeMs: number };
};

export type RoundEffects = {
  hype: number;
  badge: boolean;
  newBest: boolean;
  /** The big-delivery Hype on top of `hype` (0 = none), and how many boards the delivery had. */
  bigHype?: number;
  boards?: number;
};

/**
 * Applies a finished board: the stocked sets leave the crate, the best score, stars and perfect count are kept, and Hype is added.
 * A practice board (or one with nothing stocked) changes nothing. NEVER touches credits, supplies or the ledger.
 */
export function finishRound(
  save: SaveData,
  o: RoundOutcome,
): { save: SaveData; effects: RoundEffects } {
  const none: RoundEffects = { hype: 0, badge: false, newBest: false };
  if (o.practice || o.stocked.length === 0) return { save, effects: none };
  const state = stockroomSortOf(save);
  const crate = (state.crate ?? []).map((l) => ({ ...l }));
  for (const id of o.stocked) {
    const line = crate.find((l) => l.id === id);
    if (line) line.sets -= 1;
  }
  const left = crate.filter((l) => l.sets > 0);
  const newBest = o.score > (state.best ?? 0);
  const perfect = state.perfect! + (o.stars === 3 ? 1 : 0);
  const badge =
    Math.min(MAX_BADGES, Math.floor(perfect / PERFECTS_PER_BADGE)) >
    Math.min(MAX_BADGES, Math.floor(state.perfect! / PERFECTS_PER_BADGE));
  // A delivery is a run of boards: each needs a star to keep the run; a 0-star board starts it over.
  const chain = o.stars > 0 ? (state.chain ?? 0) + 1 : 0;
  const bigHype = left.length === 0 ? bigDeliveryHype(chain) : 0;
  const next: StockroomSortState = {
    ...state,
    ...(left.length > 0 ? { crate: left } : {}),
    best: newBest ? o.score : state.best!,
    stars: state.stars! + o.stars,
    perfect,
    rounds: state.rounds! + 1,
  };
  if (left.length === 0) {
    delete next.crate;
    delete next.chain;
  } else if (chain > 0) next.chain = chain;
  else delete next.chain;
  const hype = HYPE_BY_STARS[o.stars];
  let out = withState(save, next);
  if (hype + bigHype > 0) out = addHype(out, hype + bigHype);
  return { save: out, effects: { hype, badge, newBest, bigHype, boards: chain } };
}

/** The Prep Cook stocks the crate on its own: no stars, no reward, no Hype. */
export function autoStock(save: SaveData): SaveData {
  const state = stockroomSortOf(save);
  if (!state.crate || state.crate.length === 0) return save;
  const next = { ...state };
  delete next.crate;
  delete next.chain;
  return withState(save, next);
}

// ── What the screen asks of the app ──────────────────────────────────────────

/** The one action the game screen sends: a board ended (the app applies it to the LATEST save). */
export type StockroomSortAction =
  | { kind: "finish"; outcome: RoundOutcome }
  | { kind: "auto" }
  /** Only for analytics: a board began / the player left a crate without stocking it. */
  | { kind: "start"; sets: number; cubbies: number; practice: boolean }
  | { kind: "skip" };

export type StockroomSortResult = { ok: true; effects: RoundEffects } | { ok: false };
