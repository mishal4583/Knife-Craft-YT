/**
 * THE CUTTING STAGE'S COLOURS (developer 2026-12-07, four pictures of a glowing board with a ribbon: "plan which colour for which ingredients and when";
 * plan `docs/planning/CUTTING-STAGE-THEMES-PLAN-2026-12-07.md`).
 *
 * COLOUR says WHAT is being cut, ORNAMENT says HOW WELL it goes, and ten in a row (the BLADE LEGEND tier) is the food's own colour in swirls on a warm gold edge with the
 * leaf sprigs back (RULE CHANGE, developer 2026-12-12, from the developer's picture of a fennel board: it used to turn purple, "Neon Night"). Looks only: nothing here is read by a cut, a grade, pay,
 * Reputation or the save, and the player's own board is shaded, never replaced.
 */
export type CutThemeId = "garden" | "sage" | "wine";

export type CutTheme = {
  id: CutThemeId;
  name: string;
  /** The board edge's light, the line inside it, and the dark tint laid over the board so the food stands out. */
  glow: number;
  core: number;
  shade: number;
  /** The two leaf colours of the sprigs. */
  leaves: readonly [string, string];
};

export const CUT_THEMES: Record<CutThemeId, CutTheme> = {
  garden: {
    id: "garden",
    name: "Garden Gold",
    glow: 0xffc23d,
    core: 0xfff0b0,
    shade: 0x2a1604,
    leaves: ["#f0c75a", "#77ab45"],
  },
  sage: {
    id: "sage",
    name: "Fresh Sage",
    glow: 0xa9e15f,
    core: 0xf1ffd0,
    shade: 0x18220a,
    leaves: ["#e6e2a0", "#8bbe55"],
  },
  wine: {
    id: "wine",
    name: "Royal Wine",
    glow: 0xff9a2e,
    core: 0xffe2a0,
    shade: 0x3a0412,
    leaves: ["#f6d378", "#c8932f"],
  },
};

/**
 * The Blade Legend tier (x10): whatever the food, the board's edge is a warm gold-orange with a pale gold line inside it and the board is tinted warm brown; the SWIRLS and
 * sprigs stay the food's own colour (green for herbs, amber for meat, gold for the rest), so a fennel board is gold and green.
 */
export const LEGEND = { glow: 0xff9d1c, core: 0xffe9a8, shade: 0x2a1604 } as const;

/** Herbs and the green vegetables and fruit. */
export const SAGE_FOODS: readonly string[] = [
  "basil",
  "parsley",
  "cilantro",
  "cucumber",
  "zucchini",
  "broccoli",
  "celery",
  "lettuce",
  "cabbage",
  "spinach",
  "asparagus",
  "greenbean",
  "fennel",
  "artichoke",
  "peapod",
  "springonion",
  "avocado",
  "kiwi",
  "lime",
];

/** Meat and fish, and the deep jewel-coloured produce. */
export const WINE_FOODS: readonly string[] = [
  "chicken",
  "steak",
  "salmon",
  "eggplant",
  "beetroot",
  "grapes",
  "pomegranate",
];

/** The colour a food is cut in: wine, sage, or (everything else: bread, dairy, roots, red and yellow produce) garden gold. */
export function themeForFood(ingredientId: string): CutThemeId {
  if (WINE_FOODS.includes(ingredientId)) return "wine";
  return SAGE_FOODS.includes(ingredientId) ? "sage" : "garden";
}

export type StageLook = {
  /** Opacities 0 to 1: the board's dark tint, the edge light, the two light swirls. */
  shade: number;
  rim: number;
  swirl: number;
  /** How many sparkles twinkle round the food. */
  sparkles: number;
  /** Leaf sprigs on the board. */
  leaves: boolean;
};

/** By the ladder's tier (cuts 1-3, then x4, x7, x10): nothing, then more of it. x10 is the Blade Legend: the most light, with the sprigs. */
export const STAGE_LOOKS: readonly StageLook[] = [
  { shade: 0, rim: 0, swirl: 0, sparkles: 0, leaves: false },
  { shade: 0.26, rim: 0.75, swirl: 0, sparkles: 3, leaves: false },
  { shade: 0.4, rim: 0.9, swirl: 0.7, sparkles: 6, leaves: true },
  { shade: 0.5, rim: 1, swirl: 0.95, sparkles: 10, leaves: true },
];

/**
 * The tier and colour on screen: the food's own colour at every tier (x10 adds the gold edge, `LEGEND`). (Fever, at x5, is not the trigger: it came so early
 * that a food with one step would hardly ever have shown its own colour.)
 */
export function stageNow(
  tier: number,
  ingredientId: string,
): { tier: 0 | 1 | 2 | 3; theme: CutThemeId } {
  const t = Math.max(0, Math.min(3, tier)) as 0 | 1 | 2 | 3;
  return { tier: t, theme: themeForFood(ingredientId) };
}
