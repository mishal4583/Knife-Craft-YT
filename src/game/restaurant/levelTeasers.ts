/**
 * THE LEVEL-END TEASER (developer 2026-11-10, plan docs/planning/FIRST-20-LEVELS-ENGAGEMENT-PLAN-2026-11-10.md §5): the last plate of each of the
 * first 20 levels ends with one line about what the NEXT level brings, so the player has a reason to open it. Pure text, no money, no state.
 * `scripts/level-teaser-qa.mts` checks the lines against the schedule (config/earlyLevels.ts, the mini-games' first levels), so a moved unlock
 * cannot leave a teaser that promises the wrong thing.
 */

/**
 * Index = the level just finished (1-based); the line says what the next level brings.
 * RULE CHANGE (developer 2026-12-18, every mini game played before Level 15; the Burger Festival is required at Level 6): the Burger Festival's line moves
 * to the level it must be won, the van opens at Level 13 and Dessert Run at Level 14.
 */
const NEXT_UP: Readonly<Record<number, string>> = {
  1: "Next: buy the food, then peel a potato!",
  2: "Next: garlic bread and your first delivery!",
  3: "Next: a food critic, and cleaning night!",
  4: "Next: mushrooms, Fridge Sort, Burger Festival!",
  5: "Next: chicken, and win the Burger Festival!",
  6: "Next: a mystery guest and the Sauce Station!",
  7: "Next: onion rings, and Grandma's old friend!",
  8: "Next: eggplant and the Fridge Check!",
  9: "Next: minestrone and a big milestone!",
  10: "Next: the Second Floor, and a big eater!",
  11: "Next: dishwashing and the Car Park!",
  12: "Next: Italian night, and a van to unload!",
  13: "Next: julienne, and Dessert Run!",
  14: "Next: your first steak!",
  15: "Next: your first salmon!",
  16: "Next: kiwi and watermelon peels",
  17: "Next: steak service!",
  18: "Next: the salmon bistro",
  19: "Next: the Meat & Fish Night finale!",
  20: "Next: one chicken, two tables",
};

export const TEASER_LAST_LEVEL = 20;

/** The teaser for the level just finished, or null after Level 20. */
export function levelTeaser(finishedLevel: number): string | null {
  return NEXT_UP[finishedLevel] ?? null;
}
