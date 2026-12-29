import {
  cookedThrough,
  isBurnt,
  isWet,
  trayPictureOf,
  type CookRecipe,
  type CookState,
  type Guide,
  type WareId,
} from "@/game/cooking/cookLine";
import type { RecipeStep } from "@/game/cooking/cookSteps";
import { garnishOf, garnishPicture, type FinishMove } from "@/game/cooking/finishing";
import { basicUrl, cookUrl } from "./stoveDraw";

/**
 * A STEP AS A PICTURE (developer 2026-12-28, their two mock-ups): the player's own pot, pan or plate, the very food or bottle of the step, and an arrow that says what
 * to do with it. Put together from the stove's pictures, so all 222 dishes have theirs in all six kitchens and it always looks like what is on the counter.
 */
export type StepMove =
  | "in"
  | "heat"
  | "cook"
  | "flip"
  | "toss"
  | "out"
  | "burnt"
  | "tossed"
  | "laid"
  | "garnish"
  | "bell";
export type StepPic = {
  move: StepMove;
  /** What it happens in: a pan of this kitchen, or the plate. */
  into: WareId | "plate";
  /** The food's or the basic's picture. */
  food?: string | undefined;
  /** What the pan is full of. */
  liquid?: string | undefined;
};

const foodAt = (recipe: CookRecipe, step: number): string => {
  const s = recipe.steps[step]!;
  return s.kind === "basic" ? basicUrl(s.id) : cookUrl(`tray-${trayPictureOf(s, false)}`);
};
const intoOf = (recipe: CookRecipe, step: number): WareId | "plate" => {
  const s = recipe.steps[step]!;
  return s.kind === "fresh" ? "plate" : s.on;
};
/** The first food that cooks in this pan stands for all of it. */
const mainFood = (recipe: CookRecipe, ware: WareId): string | undefined => {
  const i = recipe.steps.findIndex((s) => s.kind === "food" && s.on === ware);
  return i < 0 ? undefined : foodAt(recipe, i);
};
const liquidOf = (recipe: CookRecipe, wet: boolean) =>
  wet ? cookUrl(`soup-${recipe.liquid ?? "water"}`) : undefined;

/** A last touch: the spoon or the tongs over the plate with the dish's first food on it, or the garnish going on. */
const pictureOfTouch = (recipe: CookRecipe, move: FinishMove): StepPic => {
  if (move === "garnish")
    return { move: "garnish", into: "plate", food: cookUrl(garnishPicture(garnishOf(recipe.id)!)) };
  const i = recipe.steps.findIndex((s) => s.kind !== "basic");
  return {
    move: move === "toss" || move === "stir" ? "tossed" : "laid",
    into: "plate",
    food: foodAt(recipe, i),
  };
};

/** The picture of a line of the recipe card. */
export function pictureOfStep(recipe: CookRecipe, step: RecipeStep): StepPic {
  if (step.kind === "serve") return { move: "bell", into: "plate" };
  if (step.kind === "finish") return pictureOfTouch(recipe, step.move);
  const liquid = liquidOf(recipe, step.wet);
  if (step.kind === "cook")
    return { move: "cook", into: step.ware, food: mainFood(recipe, step.ware), liquid };
  return {
    move: "in",
    into: intoOf(recipe, step.step),
    food: foodAt(recipe, step.step),
    liquid,
  };
}

/** The picture of what the guide says this very moment. */
export function pictureOfGuide(
  recipe: CookRecipe,
  state: CookState,
  guide: Guide,
  step: RecipeStep,
): StepPic {
  const { target } = guide;
  const inPan = (move: StepMove, ware: WareId): StepPic => ({
    move,
    into: ware,
    food: move === "heat" ? undefined : mainFood(recipe, ware),
    liquid: liquidOf(recipe, isWet(recipe, state, ware)),
  });
  switch (target.kind) {
    case "finish":
      return pictureOfTouch(recipe, recipe.finish![state.finished]!);
    case "bell":
      return { move: "bell", into: "plate" };
    case "step":
      return {
        move: "in",
        into: intoOf(recipe, target.step),
        food: foodAt(recipe, target.step),
        liquid: pictureOfStep(recipe, step).liquid,
      };
    case "item": {
      const item = state.hot.find((h) => h.id === target.id);
      return inPan(
        !item || isBurnt(item) ? "burnt" : cookedThrough(item) ? "out" : "flip",
        "grill",
      );
    }
    case "ware":
      return inPan(
        state.hot.some((h) => h.on === target.ware && isBurnt(h)) ? "burnt" : "toss",
        target.ware,
      );
    case "plate":
      return inPan("out", state.hot[0]?.on ?? recipe.wares[0] ?? "pan");
    case "wait": {
      if (state.hot.length) return inPan("cook", state.hot[0]!.on);
      const next = step.kind === "add" ? intoOf(recipe, step.step) : recipe.wares[0];
      return inPan("heat", next && next !== "plate" ? next : (recipe.wares[0] ?? "pan"));
    }
  }
}
