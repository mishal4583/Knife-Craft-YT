/**
 * THE NEW EQUIPMENT (developer 2027-01-01: "add any new kind of equipment and all to increase players engagement content"): what each dish is made with besides the hob, the
 * grill and the oven, and the first service that uses it. There the painted hand shows the moves once more (hands.ts `handShownAt` covers the first two services).
 */
import { LEVELS } from "../levels/levelDefinitions";
import { recipeIdsOfLevel } from "../levels/levelMastery";
import { cookRecipe } from "./cookRecipes";
import { stationDish } from "./stationDishes";

export const NEW_EQUIPMENT = [
  "pizzaoven",
  "coals",
  "torch",
  "mortar",
  "blender",
  "steamer",
  "stone",
  "paella",
  "fryer",
  // (the second plan; the hot iron plate of the fajitas is no new move: they are tipped on it)
  "hotpot",
  "paper",
  "mat",
  "handi",
] as const;
export type NewEquipment = (typeof NEW_EQUIPMENT)[number];

export function equipmentOf(recipeId: string): readonly NewEquipment[] {
  const dish = stationDish(recipeId);
  const used = new Set<string>();
  if (dish)
    for (const m of dish.moves) {
      if (m.at) used.add(m.at);
      if (m.stand) used.add(m.stand);
      if (m.do === "flame") used.add("torch");
    }
  else for (const w of cookRecipe(recipeId)?.wares ?? []) used.add(w);
  return NEW_EQUIPMENT.filter((e) => used.has(e));
}

let first: Map<NewEquipment, number> | null = null;
/** The service (level number) that brings each piece. */
export function equipmentFirstLevel(): ReadonlyMap<NewEquipment, number> {
  if (!first) {
    first = new Map();
    LEVELS.forEach((level, i) => {
      for (const id of recipeIdsOfLevel(level))
        for (const e of equipmentOf(id)) if (!first!.has(e)) first!.set(e, i + 1);
    });
  }
  return first;
}
/** This dish brings a piece of equipment the player has never used. */
export const bringsEquipment = (recipeId: string, level: number): boolean =>
  equipmentOf(recipeId).some((e) => equipmentFirstLevel().get(e) === level);
