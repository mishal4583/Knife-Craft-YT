import type { SaveData } from "../SaveManager";
import { festivalsOf } from "../festival/state";
import type { MiniGameId } from "../business/miniGames";
import { restaurantLevelOf } from "../restaurant/restaurantMenu";
import { miniGamePosterDue, type CoachMarkData } from "./posterData";

/**
 * THE FIRST-PLAY TOURS (developer 2026-12-15, from a reference: a dimmed screen with a few REAL things left bright, a short label and a curved arrow for
 * each, "Tap to Continue"; "did we add proper game play instructions for minigames and festivals?"). The Mini-games sheet and the festival list had that
 * overlay already; this puts it INSIDE each game, on the first play, over the live board, pointing at what to touch. Plan:
 * docs/planning/GAME-TOURS-PLAN-2026-12-15.md.
 *
 * Pure data, no save field (rule D7): a tour is DUE while the player is still new to the game, derived from what the game already saves (the same rule
 * as its poster, `miniGamePosterDue`), and shows at most once a visit (tourBus.ts). The how-to card (the developer's rule: every game opens with one) is
 * unchanged; the tour comes AFTER it and costs one tap. The clock is stopped while it is up (PauseManager).
 */
export type TourId = MiniGameId | "festival";

export type TourData = {
  id: TourId;
  /** At most three real elements, in the order a beginner needs them. Labels are plain English, 40 characters at most. */
  marks: readonly CoachMarkData[];
};

const m = (
  testid: string,
  label: string,
  part?: CoachMarkData["part"],
  partWide?: CoachMarkData["partWide"],
): CoachMarkData => ({
  target: `[data-testid="${testid}"]`,
  label,
  ...(part ? { part } : {}),
  ...(partWide ? { partWide } : {}),
});

export const TOURS: Readonly<Record<TourId, TourData>> = {
  stockroom: {
    id: "stockroom",
    marks: [
      m("stock-shelf", "Tap a product, then a free slot."),
      m("stock-undo", "Undo is always free."),
    ],
  },
  inspection: {
    id: "inspection",
    marks: [
      m("insp-crate", "Tap the food that is off."),
      m("insp-lens-btn", "The magnifier looks closer."),
    ],
  },
  "fridge-sort": {
    id: "fridge-sort",
    marks: [
      m("sort-crate", "Pick a piece from the basket."),
      m("sort-targets", "Put it on its own shelf."),
    ],
  },
  "fridge-check": {
    id: "fridge-check",
    marks: [
      m("fc-swipe", "Say if each card is fresh or spoiled."),
      m("fc-piles", "Tap a pile to answer."),
    ],
  },
  sauce: {
    id: "sauce",
    marks: [m("sauce-pantry", "Tap the pantry to pour."), m("sauce-steps", "Follow the steps.")],
  },
  "car-park": {
    id: "car-park",
    marks: [
      m("carpark-board", "Tap a car. It drives out."),
      m("carpark-honks", "Three honks, start over."),
    ],
  },
  "dessert-run": {
    id: "dessert-run",
    marks: [
      // the waiters and their standby spots are drawn in the lower part of the one canvas
      m(
        "dr-canvas",
        "Tap a waiter at a lane's front.",
        [0.02, 0.7, 0.96, 0.29],
        [0.5, 0.04, 0.47, 0.92],
      ),
      m("dr-name", "Fill the picture to win."),
    ],
  },
  "kitchen-dispatch": {
    id: "kitchen-dispatch",
    marks: [
      // the van itself, not the power-up row under it
      m(
        "kd-canvas",
        "Slide crates out of the way.",
        [0.03, 0.3, 0.94, 0.6],
        [0.3, 0.08, 0.5, 0.84],
      ),
      m("kd-time", "Unload before the clock ends."),
    ],
  },
  festival: {
    id: "festival",
    marks: [
      // the stall is one scene element: the food trays are its lower part, the two plates its right-hand middle
      m("fest-stage", "Tap the foods to build the order.", [0, 0.77, 1, 0.12]),
      m("fest-stage", "Finish the plate, then serve it.", [0.48, 0.53, 0.52, 0.21]),
      m("fest-rival-score", "Out-score the rival."),
    ],
  },
};

export const COACH_LABEL_MAX_CHARS = 40;

/**
 * Whether the tour of `id` is due for this save: a mini-game is due while it is still new to the player (its poster's rule), the festival tour until the
 * player has entered any festival. A game with no tour is never due.
 */
export function tourDue(save: SaveData, id: TourId): boolean {
  if (id === "festival") return Object.keys(festivalsOf(save).record).length === 0;
  return miniGamePosterDue(save, id, restaurantLevelOf(save.levelProgress));
}
