/**
 * THE COOKING TEST SECTION (developer 2026-12-24: "add these levels 2, 3, 5 and 6 as a separate section in the minigame section for testing").
 *
 * TESTING ONLY, not a feature: the Mini-games sheet shows these levels' dishes at any point of the game, so the stove can be tried on a phone without playing up to them.
 * Each is the real thing (cut, oven, stove, Knife Report) with nothing behind it: no money, no stock, no progress, no record, no platform message.
 * BEFORE A YOUTUBE RELEASE turn it off: `COOK_TEST_ON = false` (or build with `VITE_COOK_TEST=0`). The cards show the dish and a bare number (2, 3, 5, 6): restaurant screens never name a level (`service-loop-qa` U1).
 */
const COOK_TEST_ON = true;
export const COOK_TEST_SECTION: boolean =
  COOK_TEST_ON && import.meta.env?.["VITE_COOK_TEST"] !== "0";

export const COOK_TEST_LEVELS = [2, 3, 5, 6] as const;
export type CookTestScreen = `cook-test-${(typeof COOK_TEST_LEVELS)[number]}`;

/** "cook-test-5" -> 5; null for every other screen, and for all of them once the section is off. */
export function cookTestLevelOf(screen: string): number | null {
  if (!COOK_TEST_SECTION) return null;
  return COOK_TEST_LEVELS.find((n) => screen === `cook-test-${n}`) ?? null;
}
