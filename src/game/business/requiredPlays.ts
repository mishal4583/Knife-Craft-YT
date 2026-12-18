/**
 * THE GAMES A PLAYER MUST PLAY. First of all Stock the shelves before Level 2 (added the same day for "maximum engagement" early).
 * (developer 2026-11-28: "the game still feels like cutting game and boring for the first 5 levels. Check the delivery
 * ... before level 3 starts and make it mandatory; fridge sort before level 5; fridge check unlocks at level 9, mandatory; festival unlocks at 10 and
 * should be completed before going to level 11; car park unlocks at 12, mandatory before 13; unload the van unlocks at 15, mandatory").
 *
 * RULE CHANGE (developer 2026-12-05: "the game is asking to sort the shelves without even purchasing anything"): Stock the shelves is asked for only while a delivery of supplies
 * waits on the crate (`setsWaiting`); with nothing bought there is nothing to sort, so it is not required and the practice shelf is no longer forced on a new player.
 *
 * Each game here must be PLAYED BY THE PLAYER once before the first play of `beforeLevel` can start. Until then no rewarded ad skips it and the Prep
 * Cook cannot do it. After that once, the game keeps its old daily rules (where it has a daily step, that step can again be skipped as before).
 *
 *  - Check the delivery, Fridge Sort, Fridge Check: any finished round counts, whatever its score (their clocks always end the round).
 *  - Car Park, Unload the Van: the round must be won (every board can be won; "Try again" is one tap).
 *  - The Burger Festival: all three stages must be won. A lost round makes the next one gentler (festival/assist.ts), so nobody is stuck for ever.
 *
 * A save that had already finished `beforeLevel` (or any later level) before this rule is never sent back. Pure: no money, stock or ledger. The only
 * state is the list `business.firstPlays` (optional); the counters the games already keep also count.
 */
import type { SaveData } from "../SaveManager";
import { festivalsOf } from "../festival/state";
import { FESTIVAL_EVENTS, FESTIVAL_REQUIRED_BEFORE, FESTIVAL_STAGES } from "../festival/events";
import { carParkStateOf, CAR_PARK_FIRST_LEVEL } from "./carPark";
import { CRATE_FIRST_LEVEL } from "./crateDispatch";
import { deliveryInspectionOf, INSPECTION_FIRST_LEVEL } from "./deliveryInspection";
import { FRIDGE_SORT_FIRST_LEVEL, fridgeSortOf } from "./fridgeSort";
import { STOCKROOM_FIRST_LEVEL, setsWaiting, stockroomSortOf } from "./stockroomSort";
import { DESSERT_RUN_FIRST_LEVEL } from "./dessertRun";
import { SAUCE_FIRST_PLAY_BEFORE, sauceStationOf } from "./sauceStation";
import { FRIDGE_CHECK_FIRST_LEVEL, fridgeCheckOf } from "../restaurant/fridgeCheck";

export type RequiredPlayId =
  | "stockroom"
  | "inspection"
  | "fridge-sort"
  | "fridge-check"
  | "sauce"
  | "festival"
  | "car-park"
  | "kitchen-dispatch"
  | "dessert-run";

export type RequiredPlay = {
  id: RequiredPlayId;
  /** The first play of this level cannot start until the game was played. */
  beforeLevel: number;
};

/**
 * In the order they come. Moving one is one number here (its game must be open by then: `required-plays-qa`).
 * RULE CHANGE (developer 2026-12-18, "every mini game introduced before level 15 and played before 15 itself, the Burger Festival mandatory at level 6"; plan
 * docs/planning/MINIGAMES-BEFORE-L15-PLAN-2026-12-18.md): the Burger Festival is required before Level 6 (was 11), the Sauce Station's first round before Level 8 (new), the van before
 * Level 14 (it opens at 13, was 15) and Dessert Run before Level 15 (it opens at 14, was 18; new). Every mini-game is therefore played before the first play of Level 15.
 */
export const REQUIRED_PLAYS: readonly RequiredPlay[] = [
  { id: "stockroom", beforeLevel: STOCKROOM_FIRST_LEVEL },
  { id: "inspection", beforeLevel: INSPECTION_FIRST_LEVEL },
  { id: "fridge-sort", beforeLevel: FRIDGE_SORT_FIRST_LEVEL },
  { id: "festival", beforeLevel: FESTIVAL_REQUIRED_BEFORE },
  { id: "sauce", beforeLevel: SAUCE_FIRST_PLAY_BEFORE },
  { id: "fridge-check", beforeLevel: FRIDGE_CHECK_FIRST_LEVEL },
  { id: "car-park", beforeLevel: CAR_PARK_FIRST_LEVEL + 1 },
  { id: "kitchen-dispatch", beforeLevel: CRATE_FIRST_LEVEL + 1 },
  { id: "dessert-run", beforeLevel: DESSERT_RUN_FIRST_LEVEL + 1 },
];

/** The festival that must be completed: the first one (the Burger Festival). */
export const REQUIRED_FESTIVAL = FESTIVAL_EVENTS[0]!;

/** Whether the player has played this required game (a Prep Cook's or an ad's step never counts: neither touches these records). */
export function requiredPlayDone(save: SaveData, id: RequiredPlayId): boolean {
  if (id === "festival")
    return (festivalsOf(save).record[REQUIRED_FESTIVAL.id]?.cleared ?? 0) >= FESTIVAL_STAGES;
  if ((save.business.firstPlays ?? []).includes(id)) return true;
  if (id === "stockroom") return stockroomSortOf(save).rounds! > 0;
  if (id === "inspection") return deliveryInspectionOf(save).rounds! > 0;
  if (id === "fridge-sort") return fridgeSortOf(save).rounds! > 0;
  if (id === "fridge-check") {
    const check = fridgeCheckOf(save);
    return check.rounds! > 0 || check.bestWrap! > 0;
  }
  if (id === "car-park") return carParkStateOf(save).rounds! > 0;
  // (the Prep Cook's sauce covers the day's duty and counts no round, so it never satisfies this)
  if (id === "sauce") return (sauceStationOf(save).rounds ?? 0) > 0;
  return false;
}

/** A campaign level id's number ("level-12" → 12). Its own reading: the business rules never import the campaign's reward timeline. */
const numberOf = (levelId: string): number => Number(/-(\d+)$/.exec(levelId)?.[1] ?? 1);

/** The save had already played that level (or a later one): the rule came after it, so it never applies. */
const wasPast = (save: SaveData, beforeLevel: number): boolean =>
  save.levelProgress.completedLevelIds.some((id) => numberOf(id) >= beforeLevel);

/** The required games still to be played before the first play of level `level` can start. */
export function pendingRequiredPlays(save: SaveData, level: number): RequiredPlay[] {
  return REQUIRED_PLAYS.filter(
    (r) =>
      level >= r.beforeLevel &&
      !wasPast(save, r.beforeLevel) &&
      !requiredPlayDone(save, r.id) &&
      // Stock the shelves sorts what the player BOUGHT (developer 2026-12-05: "the game is asking to sort the shelves without even purchasing anything"): with no delivery
      // waiting on the crate there is nothing to sort, so it is not asked for yet (it used to deal a practice shelf of goods nobody had bought).
      (r.id !== "stockroom" || setsWaiting(save) > 0),
  );
}

export const isRequiredNow = (save: SaveData, level: number, id: RequiredPlayId): boolean =>
  pendingRequiredPlays(save, level).some((r) => r.id === id);

/** The save with a finished round of `id` remembered (the same save back when it already is). Nothing else changes. */
export function withRequiredPlayed(save: SaveData, id: RequiredPlayId): SaveData {
  const had = save.business.firstPlays ?? [];
  if (had.includes(id)) return save;
  return { ...save, business: { ...save.business, firstPlays: [...had, id] } };
}
