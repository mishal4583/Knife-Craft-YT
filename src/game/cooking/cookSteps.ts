import {
  act,
  boils,
  guideOf,
  isWet,
  startCooking,
  tick,
  type CookRecipe,
  type CookState,
  type Guide,
  type WareId,
} from "./cookLine";
import { finishText, type FinishMove } from "./finishing";

/**
 * THE RECIPE AS NUMBERED STEPS (developer 2026-12-28: "make the instructions for cooking proper with images and steps counting"). One list for the strip over the
 * stove ("Step 3 of 9") and for the recipe card behind it. It is not written by hand: a perfect cook follows the guide (cookLine.ts `guideOf`) through the dish once,
 * and what they do is the list, so the card, the count and the guide can never disagree. Pure; no rule reads it.
 */
export type RecipeStep =
  /** Something from the counter goes in (or on the plate). `wet`: the pan already holds its water or stock. */
  | { kind: "add"; step: number; text: string; wet: boolean }
  /** What is in this pan is cooked, and comes out of it. */
  | { kind: "cook"; ware: WareId; text: string; wet: boolean }
  /** A last touch on the full plate (finishing.ts); `at`: its place among them. */
  | { kind: "finish"; move: FinishMove; at: number; text: string }
  | { kind: "serve"; text: string };

const cookText = (recipe: CookRecipe, ware: WareId): string => {
  if (ware === "grill") return "Flip when golden, then take off";
  if (ware === "pot")
    return boils(recipe, ware)
      ? "Cook until tender, then drain"
      : recipe.liquid === "oil"
        ? "Fry until golden, then tip out"
        : "Let it simmer, then pour it out";
  if (ware === "oven") return "Bake until golden, then tip out";
  if (ware === "fryer") return "Fry until golden, lift the basket";
  return `${ware === "wok" ? "Toss" : "Shake"} until golden, then tip out`;
};

const plans = new WeakMap<CookRecipe, readonly RecipeStep[]>();

export function recipeSteps(recipe: CookRecipe): readonly RecipeStep[] {
  const known = plans.get(recipe);
  if (known) return known;
  const plan: RecipeStep[] = [];
  let s = startCooking(recipe);
  while (!s.done && s.now < 180_000) {
    const g = guideOf(recipe, s);
    if (g.action) {
      const { action } = g;
      if (action.kind === "step" && !plan.some((p) => p.kind === "add" && p.step === action.step)) {
        const at = recipe.steps[action.step]!;
        plan.push({
          kind: "add",
          step: action.step,
          text: g.text,
          wet: at.kind !== "fresh" && at.on !== "plate" && isWet(recipe, s, at.on),
        });
      }
      const wet = recipe.wares.filter((w) => isWet(recipe, s, w));
      s = act(recipe, s, action).state;
      for (const ware of recipe.wares)
        if (!plan.some((p) => p.kind === "cook" && p.ware === ware) && emptied(recipe, s, ware))
          plan.push({
            kind: "cook",
            ware,
            text: cookText(recipe, ware),
            wet: wet.includes(ware),
          });
    }
    s = tick(recipe, s, 100).state;
  }
  recipe.finish?.forEach((move, at) =>
    plan.push({ kind: "finish", move, at, text: finishText(recipe.id, move) }),
  );
  plan.push({
    kind: "serve",
    text: recipe.carve ? "Ring the bell, then cut the meat" : "Ring the bell",
  });
  plans.set(recipe, plan);
  return plan;
}

/** Everything that cooks in this pan has been in it and is out again. */
function emptied(recipe: CookRecipe, state: CookState, ware: WareId): boolean {
  let any = false;
  for (const [i, s] of recipe.steps.entries())
    if (s.kind === "food" && s.on === ware) {
      any = true;
      if ((state.left[i] ?? 0) > 0) return false;
    }
  return any && !state.hot.some((h) => h.on === ware);
}

export function stepDone(recipe: CookRecipe, state: CookState, step: RecipeStep): boolean {
  if (step.kind === "serve") return state.done;
  if (step.kind === "finish") return state.finished > step.at;
  if (step.kind === "cook") return emptied(recipe, state, step.ware);
  return recipe.steps[step.step]!.kind === "basic"
    ? state.used.includes(step.step)
    : (state.left[step.step] ?? 0) === 0;
}

/**
 * Which step the player is on (its place in the list). What the guide points at on the counter is the step; a flip, a stir, a burnt piece or a wait in between never
 * moves the count: it stays on the first step that is not finished.
 */
export function stepNow(recipe: CookRecipe, state: CookState, guide: Guide): number {
  const plan = recipeSteps(recipe);
  const { target } = guide;
  if (target.kind === "step") {
    const at = plan.findIndex((p) => p.kind === "add" && p.step === target.step);
    if (at >= 0) return at;
  }
  const open = plan.findIndex((p) => !stepDone(recipe, state, p));
  return open < 0 ? plan.length - 1 : open;
}
