/**
 * THE CUTTING STAGE'S COLOURS (developer 2026-12-07, four pictures of a glowing board with a ribbon: "plan which colour for which ingredients and when";
 * plan `docs/planning/CUTTING-STAGE-THEMES-PLAN-2026-12-07.md`).
 *
 * COLOUR says WHAT is being cut, ORNAMENT says HOW WELL it goes, and purple is the reward for ten in a row. Looks only: nothing here is read by a cut, a grade, pay,
 * Reputation or the save, and the player's own board is shaded, never replaced.
 */
export type CutThemeId = "garden" | "sage" | "wine" | "neon";

export type CutTheme = {
  id: CutThemeId;
  name: string;
  /** The board edge's light, the line inside it, and the dark tint laid over the board so the food stands out. */
  glow: number;
  core: number;
  shade: number;
  /** The ribbon (top to bottom), its trim and its word. */
  ribbon: readonly [string, string, string];
  trim: string;
  word: string;
  wordEdge: string;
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
    ribbon: ["#357f49", "#215a32", "#123a20"],
    trim: "#eac562",
    word: "#fff3c8",
    wordEdge: "#0f2f1a",
    leaves: ["#f0c75a", "#77ab45"],
  },
  sage: {
    id: "sage",
    name: "Fresh Sage",
    glow: 0xa9e15f,
    core: 0xf1ffd0,
    shade: 0x18220a,
    ribbon: ["#86ad6a", "#5e874a", "#3b5b2f"],
    trim: "#ece6aa",
    word: "#fbffe6",
    wordEdge: "#27401c",
    leaves: ["#e6e2a0", "#8bbe55"],
  },
  wine: {
    id: "wine",
    name: "Royal Wine",
    glow: 0xff9a2e,
    core: 0xffe2a0,
    shade: 0x3a0412,
    ribbon: ["#a42c48", "#761630", "#47091c"],
    trim: "#f3c55c",
    word: "#ffe9be",
    wordEdge: "#3c0717",
    leaves: ["#f6d378", "#c8932f"],
  },
  neon: {
    id: "neon",
    name: "Neon Night",
    glow: 0xc44dff,
    core: 0xf4e6ff,
    shade: 0x17042f,
    ribbon: ["#3b78ee", "#2149b8", "#10286e"],
    trim: "#f3c55c",
    word: "#fff6da",
    wordEdge: "#0c1f58",
    leaves: ["#7fd8ff", "#b66bff"],
  },
};

/** Neon's second colour: its edge runs violet to blue. */
export const NEON_BLUE = 0x37c8ff;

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

/** The colour a food is cut in: wine, sage, or (everything else: bread, dairy, roots, red and yellow produce) garden gold. Purple is never a food's own. */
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
  /** Leaf sprigs on the board and behind the ribbon (without them the ribbon has little bursts of light). */
  leaves: boolean;
};

/** By the ladder's tier (cuts 1-3, then x4, x7, x10): nothing, then more of it. x10 is the purple night: no leaves, the most light. */
export const STAGE_LOOKS: readonly StageLook[] = [
  { shade: 0, rim: 0, swirl: 0, sparkles: 0, leaves: false },
  { shade: 0.26, rim: 0.75, swirl: 0, sparkles: 3, leaves: false },
  { shade: 0.4, rim: 0.9, swirl: 0.7, sparkles: 6, leaves: true },
  { shade: 0.5, rim: 1, swirl: 0.95, sparkles: 10, leaves: false },
];

/**
 * The tier and colour on screen: the food's own colour, and purple from x10. (Fever, at x5, is not the trigger: it came so early that a food
 * with one step would hardly ever have shown its own colour.)
 */
export function stageNow(
  tier: number,
  ingredientId: string,
): { tier: 0 | 1 | 2 | 3; theme: CutThemeId } {
  const t = Math.max(0, Math.min(3, tier)) as 0 | 1 | 2 | 3;
  return { tier: t, theme: t === 3 ? "neon" : themeForFood(ingredientId) };
}

/** The chef's hat on the ribbon: the mark of a main course (meat, fish and the jewel produce), from x7. */
export const stageHat = (tier: number, theme: CutThemeId): boolean => tier >= 2 && theme === "wine";
