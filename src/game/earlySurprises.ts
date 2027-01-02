/**
 * THE EARLY SURPRISES (developer 2026-11-28: "we don't even know players will stay till level 10, so there should be maximum engagement").
 *
 * Kitchen Chaos events never came before Level 11, and special customers came by a page-session counter, so the first levels were cutting and
 * nothing else. Each level listed here now has ONE planned surprise on the first order of its first play: a kitchen event (it changes the board or
 * the pace, so never on a level that teaches a new cut) or a special customer (their face and reaction only, so they may visit a teaching level).
 * With the mini-games of business/requiredPlays.ts, every level from 2 to 12 brings something besides cutting (`early-engagement-qa`).
 *
 * Presentation and play only, like both systems it uses: no score, pay, stock, ledger or save. No customer from Level 13: Sofia, the regular,
 * comes first on those orders (restaurant/regularGuest.ts).
 */
import type { ChaosEventId } from "./kitchenChaos";
import type { PersonalityId } from "./customers/personalities";

export type EarlySurprise = { event?: ChaosEventId; guest?: PersonalityId };

export const EARLY_SURPRISES: Readonly<Record<number, EarlySurprise>> = {
  4: { guest: "food-critic" },
  6: { guest: "impatient-regular" }, // was the Vegetable Avalanche (removed 2026-12-12): a customer's face only, which may visit a teaching level
  7: { guest: "mystery-customer" },
  8: { guest: "grandmas-old-friend" },
  9: { event: "giant" },
  10: { event: "rush-hour" },
  11: { guest: "giant-eater" },
  // (swapped 2027-01-01: one of Level 17's dishes is now the souvlaki, whose dice are too few cuts for Grandma's combo)
  16: { event: "grandma" },
  17: { event: "perfect-plating" },
  19: { event: "rush-hour" },
};

/** The surprise planned for a campaign level's first play, or null (none planned, or the level was already won). */
export const earlySurpriseFor = (level: number, firstPlay: boolean): EarlySurprise | null =>
  firstPlay ? (EARLY_SURPRISES[level] ?? null) : null;

// Which order of this page session took each level's surprise: the first that asks, and that one again if it is asked twice (a remount).
const taken = new Map<string, string>();

/** True when `orderKey` is the order of `slot` ("event:6", "guest:4") that gets the surprise. */
export function claimSurprise(slot: string, orderKey: string): boolean {
  const holder = taken.get(slot);
  if (holder === undefined) {
    taken.set(slot, orderKey);
    return true;
  }
  return holder === orderKey;
}

/** Test hook: a fresh page session. */
export function resetSurprisesForTests(): void {
  taken.clear();
}
