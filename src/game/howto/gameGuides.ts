import type { SaveData } from "../SaveManager";
import type { MiniGameId } from "../business/miniGames";
import { festivalsOf } from "../festival/state";
import { miniGamePosterDue } from "../poster/posterData";
import { restaurantLevelOf } from "../restaurant/restaurantMenu";

/**
 * THE PICTURE GUIDES (RULE CHANGE, developer 2026-12-26, from players: "no proper instruction", "the instruction button is some long essay"; their reference: a
 * dark screen, the game's logo, three big pictures joined by gold arrows, a few words under each, "Tap to Continue"). One guide a game, and the ONE place it is
 * explained: the text cards, the pointing tour that came after them (tourData.ts, 2026-12-15) and the essays behind the ⓘ are gone, and the ? button of every
 * game opens the same guide. The pictures are guideScenes.tsx (festival: FestivalGuideScenes.tsx), drawn from the game's own art; the words are here.
 *
 * Rules (game-guide-qa): exactly three steps, a caption is one short line, the goal is said once, no rule of the game is left out because a tier is harder.
 */
export type GuideId = MiniGameId | "fridge-wrap" | "festival" | "dishwashing";

export type GuideData = {
  title: string;
  /** What the player is trying to do, under the title. */
  goal: string;
  /** Three pictures, in the order the hands do it. */
  steps: readonly [string, string, string];
  /** The emblem (public/poster/<name>.webp); a festival has its own, dishwashing has none. */
  emblem?: string;
};

export const GUIDE_CAPTION_MAX = 30;

export const GAME_GUIDES: Readonly<Record<GuideId, GuideData>> = {
  stockroom: {
    title: "Stock the Shelves",
    goal: "Sort everything into sets of 3",
    steps: ["Tap a product", "Tap a free spot", "3 alike are stocked!"],
    emblem: "mg-stockroom",
  },
  inspection: {
    title: "Delivery Inspection",
    goal: "Find the food that is NOT FRESH",
    steps: ["Tap the bad food", "Drag good food aside", "Zoom in with the magnifier"],
    emblem: "mg-inspection",
  },
  "fridge-sort": {
    title: "Fridge Sort",
    goal: "Put the food where it belongs",
    steps: ["Tap food in the basket", "Tap its own shelf", "Be quick for 3 stars"],
    emblem: "mg-fridge-sort",
  },
  "fridge-check": {
    title: "Fridge Check",
    goal: "Swipe each food to its place",
    steps: ["Spoiled? Swipe left: Bin", "Getting old? Up: Use next", "Fresh? Swipe right: Keep"],
    emblem: "mg-fridge-check",
  },
  "fridge-wrap": {
    title: "Wrap and Label",
    goal: "Wrap the food in the right order",
    steps: ["Tap what goes off first", "It gets wrapped", "Then the next one"],
    emblem: "mg-fridge-check",
  },
  sauce: {
    title: "Sauce Station",
    goal: "Copy the sauce colour",
    steps: ["Tap to pour what it lists", "Draw circles to blend", "Hold to fill to the line"],
    emblem: "mg-sauce",
  },
  "car-park": {
    title: "Car Park",
    goal: "Drive every car out",
    steps: ["Tap a car with a clear way", "A blocked car honks!", "3 honks and you start over"],
    emblem: "mg-car-park",
  },
  "kitchen-dispatch": {
    title: "Unload the Van",
    goal: "Empty the van before time is up",
    steps: ["Drag a crate to a door", "The pictures must match", "In the way? Move it first"],
    emblem: "mg-kitchen-dispatch",
  },
  "dessert-run": {
    title: "Dessert Run",
    goal: "Clear every block off the plate",
    steps: [
      "Tap the colour on the edge",
      "The waiter carries it off",
      "5 waiters stuck? You lose!",
    ],
    emblem: "mg-dessert-run",
  },
  festival: {
    title: "Food Festival",
    goal: "Score more than the rival chef",
    steps: ["Tap raw food to cook it", "Build what they ask for", "Tap the plate to serve"],
  },
  dishwashing: {
    title: "Dishwashing",
    goal: "Washed by hand, nothing breaks",
    steps: ["Scrub off the dirt", "Rinse off the suds", "Clean! Next one"],
  },
};

/** A festival whose dish is built first and baked whole (pizza). */
export const FESTIVAL_BAKE_STEPS: GuideData["steps"] = [
  "Build what they ask for",
  "Tap it to bake it",
  "Tap the plate to serve",
];

/** The guides whose first show is asked here; the others keep the "seen" record their game already saves (inspection a tier, Fridge Check a stage, sauce, car park). */
export type DueGuideId = MiniGameId | "festival";

/**
 * Whether the guide of `id` opens by itself: every time until the player has finished that game once (the same rule as its poster, no save field), the
 * festival's until any festival round is on record.
 */
export function guideDue(save: SaveData, id: DueGuideId): boolean {
  if (id === "festival") return Object.keys(festivalsOf(save).record).length === 0;
  return miniGamePosterDue(save, id, restaurantLevelOf(save.levelProgress));
}
