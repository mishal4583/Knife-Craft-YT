/**
 * HELPERS INSIDE THE GAMES (developer 2026-12-27: "after level 15 add a prep cook hire button for all the minigames and cleaner for cleaning"): what the
 * hire buttons in the mini-games and in the cleaning may offer now. Nothing is ever hired without the player's tap.
 *
 *  - PREP COOK, BY THE JOB (RULE CHANGE, developer 2026-12-27: "pay 40 per work, in order to do another work he has to be hired again"): $40 for one job, paid
 *    at the tap, one "staff-purchase" entry, all or nothing; he does that job and is gone. The same for a player whose own Prep Cook is on the team
 *    (that one, from Level 30, cuts the orders). Never in a festival or in the Car Park (developer 2026-12-27).
 *  - CLEANER: hired for good through the one staff rule (`hireRestaurantStaff`).
 *
 * By Level 16 every mini-game has been played once (business/requiredPlays.ts), so a helper never takes a first play away. Pure.
 */
import type { SaveData } from "../SaveManager";
import { appendLedgerEntry } from "../economy/EconomyLedger";
import { debitWallet } from "../economy/wallet";
import { areaCovered, hasCleaner, type CleanArea } from "./cleanliness";
import { restaurantLevelOf } from "./restaurantMenu";
import { staffHireFee } from "./staffRequirements";

/** "After Level 15": the hire buttons stand in the games and the cleaning from here. */
export const HELPER_BUTTONS_FROM = 16;

/** What one job of the Prep Cook costs, whole cents. */
export const COOK_JOB_FEE = 4000;

export type CookJobOffer = { fee: number; affordable: boolean };

/** The Prep Cook for one job, or null before the button opens. */
export function cookJobOffer(save: SaveData): CookJobOffer | null {
  if (restaurantLevelOf(save.levelProgress) < HELPER_BUTTONS_FROM) return null;
  return { fee: COOK_JOB_FEE, affordable: save.credits >= COOK_JOB_FEE };
}

/** `done` is `before` with one job done: the same save with the job paid, or null (too early, nothing was done, not enough money). */
export function payCookJob(before: SaveData, done: SaveData, job: string): SaveData | null {
  if (done === before || !cookJobOffer(before)?.affordable) return null;
  const paid = debitWallet(done, COOK_JOB_FEE);
  if (!paid.ok) return null;
  return appendLedgerEntry(paid.save, "staff-purchase", -COOK_JOB_FEE, `Prep Cook · ${job}`);
}

export type CleanerHireOffer = { fee: number; affordable: boolean };

/** The Cleaner to hire for good, or null: too early, already on the team, or someone already cleans `area` today. */
export function cleanerOffer(save: SaveData, area: CleanArea): CleanerHireOffer | null {
  const level = restaurantLevelOf(save.levelProgress);
  if (level < HELPER_BUTTONS_FROM || hasCleaner(save) || areaCovered(save, area)) return null;
  const fee = staffHireFee("cleaner");
  if (fee === null) return null;
  return { fee, affordable: save.credits >= fee };
}
