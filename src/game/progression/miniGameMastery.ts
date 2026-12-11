/**
 * MINI-GAME MASTERY (retention roadmap Batch 3, developer 2026-12-11): a long-term reason to replay the mini-games that already exist.
 *
 * A VIEW over records the games already keep, never a second count: the three-star rounds each game saves (`perfect`), or for Car Park (whose `perfect` is a
 * streak that resets) its total stars. Three tiers a game (Apprentice, Sous Chef, Master Chef, like every skill badge). The tiers are read by the skill
 * badges (`skillBadges.ts`: one badge per game and a "Game Master"), which pay Reputation once a tier through the existing badge rule (+5 / +10 / +15) and
 * keep a tier once earned. NO money, no ledger, no stock, no perk, no new save field.
 *
 *  - The Prep Cook's work counts for nothing: his "put it away" paths never finish a round, so no `perfect` or star moves.
 *  - A game that is still locked at the player's level asks for nothing (`firstLevel`).
 *  - Dessert Run and Unload the Van keep no stars and no best (audit 2026-12-11), so they have no mastery until the developer approves a nested field.
 *  - There is no time record in any game, so no "best time".
 *
 * `firstLevel` repeats each game's own constant on purpose (the games import the badges, and a constant read here at load time would be a cycle);
 * `mini-game-mastery-qa` pins every one to the real constant.
 *
 * Pure: no clock, no random.
 */
import type { SaveData } from "../SaveManager";
import { fridgeSortOf } from "../business/fridgeSort";
import { stockroomSortOf } from "../business/stockroomSort";
import { deliveryInspectionOf } from "../business/deliveryInspection";
import { fridgeCheckOf } from "../restaurant/fridgeCheck";
import { sauceStationOf } from "../business/sauceStation";
import { carParkStateOf } from "../business/carPark";

export type MasteryGameId =
  "fridge-sort" | "stockroom" | "inspection" | "fridge-check" | "sauce" | "car-park";

/** Apprentice, Sous Chef, Master Chef: the same names as every skill badge. */
export const MASTERY_TIER_NAMES: readonly string[] = ["Apprentice", "Sous Chef", "Master Chef"];

export type MasteryGame = {
  id: MasteryGameId;
  /** The badge's name and the Mastery row's label. */
  badgeId: string;
  name: string;
  /** What the game's value counts, for the row ("3-star rounds"). */
  unit: string;
  /** The value each tier asks for. */
  tiers: readonly [number, number, number];
  /** The level the game opens at (pinned to the game's own constant by QA). */
  firstLevel: number;
  /** What to do for the asked value, a few words. */
  ask: (target: number) => string;
  value: (save: SaveData) => number;
};

const s = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
/** Three-star rounds: 1, 5, 15. */
const ROUNDS = [1, 5, 15] as const;

export const MASTERY_GAMES: readonly MasteryGame[] = [
  {
    id: "stockroom",
    badgeId: "shelf-master",
    name: "Shelf Master",
    unit: "3-star boards",
    tiers: ROUNDS,
    firstLevel: 2,
    ask: (t) => `Stock the shelves with 3 stars ${s(t, "time", "times")}.`,
    value: (save) => stockroomSortOf(save).perfect ?? 0,
  },
  {
    id: "inspection",
    badgeId: "delivery-master",
    name: "Delivery Master",
    unit: "3-star checks",
    tiers: ROUNDS,
    firstLevel: 3,
    ask: (t) => `Check the delivery with 3 stars ${s(t, "time", "times")}.`,
    value: (save) => deliveryInspectionOf(save).perfect ?? 0,
  },
  {
    id: "fridge-sort",
    badgeId: "fridge-sort-master",
    name: "Fridge Sort Master",
    unit: "3-star rounds",
    tiers: ROUNDS,
    firstLevel: 5,
    ask: (t) => `Sort the fridge with 3 stars ${s(t, "time", "times")}.`,
    value: (save) => fridgeSortOf(save).perfect ?? 0,
  },
  {
    id: "sauce",
    badgeId: "sauce-master",
    name: "Sauce Master",
    unit: "3-star sauces",
    tiers: ROUNDS,
    firstLevel: 7,
    ask: (t) => `Make ${s(t, "sauce", "sauces")} with 3 stars.`,
    value: (save) => sauceStationOf(save).perfect ?? 0,
  },
  {
    id: "fridge-check",
    badgeId: "freshness-master",
    name: "Freshness Master",
    unit: "3-star checks",
    tiers: ROUNDS,
    firstLevel: 9,
    ask: (t) => `Finish the fridge check with 3 stars ${s(t, "time", "times")}.`,
    value: (save) => fridgeCheckOf(save).perfect ?? 0,
  },
  {
    // Car Park's own `perfect` is the three-star STREAK and resets, so its total stars are the count (3 stars is one perfect lot).
    id: "car-park",
    badgeId: "parking-master",
    name: "Parking Master",
    unit: "stars",
    tiers: [3, 15, 45],
    firstLevel: 12,
    ask: (t) => `Earn ${s(t, "star", "stars")} in the car park.`,
    value: (save) => carParkStateOf(save).stars ?? 0,
  },
];

/** The level from which every game with a mastery is open (the "Game Master" badge opens with it). */
export const ALL_GAMES_FROM_LEVEL = Math.max(...MASTERY_GAMES.map((g) => g.firstLevel));

export const masteryOf = (id: string): MasteryGame | undefined =>
  MASTERY_GAMES.find((g) => g.id === id);

/** The tier a value reaches (0 none). */
export const masteryTierFor = (game: MasteryGame, value: number): number =>
  game.tiers.filter((t) => value >= t).length;

/** How many of the games have at least one tier (the "Game Master" badge counts these). */
export const gamesMastered = (save: SaveData): number =>
  MASTERY_GAMES.filter((g) => masteryTierFor(g, g.value(save)) >= 1).length;

export type MasteryView = {
  game: MasteryGame;
  /** 0 none, 1-3. */
  tier: number;
  value: number;
  /** The next tier's target, or null when the last is held. */
  next: number | null;
  /** The game is not open at this level yet. */
  locked: boolean;
};

export function masteryViews(save: SaveData, level: number): MasteryView[] {
  return MASTERY_GAMES.map((game) => {
    const value = game.value(save);
    const tier = masteryTierFor(game, value);
    return { game, tier, value, next: game.tiers[tier] ?? null, locked: level < game.firstLevel };
  });
}

/** One short line for a game's Mastery row: "Apprentice · 3 / 5 3-star rounds", or "3-star rounds: 0 / 1". Null for a game without a mastery. */
export function masteryLine(save: SaveData, id: string): string | null {
  const game = masteryOf(id);
  if (!game) return null;
  const value = game.value(save);
  const tier = masteryTierFor(game, value);
  const next = game.tiers[tier];
  const name = tier > 0 ? `${MASTERY_TIER_NAMES[tier - 1]} · ` : "";
  return next === undefined
    ? `${name}${value} ${game.unit}`
    : `${name}${value} / ${next} ${game.unit}`;
}

/** The card's short chip: "1 / 5" before a tier, "Apprentice · 3 / 5" after, "Master Chef" when the last is held. Null for a game without a mastery. */
export function masteryShort(save: SaveData, id: string): string | null {
  const game = masteryOf(id);
  if (!game) return null;
  const value = game.value(save);
  const tier = masteryTierFor(game, value);
  const next = game.tiers[tier];
  if (next === undefined) return MASTERY_TIER_NAMES[tier - 1] ?? null;
  return tier > 0 ? `${MASTERY_TIER_NAMES[tier - 1]} · ${value} / ${next}` : `${value} / ${next}`;
}
