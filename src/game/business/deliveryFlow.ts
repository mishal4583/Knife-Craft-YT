/**
 * THE DELIVERY ROUTINE (developer 2026-11-11): "receive the delivery, check for damaged product, unpack, sort to the fridge, then the Fridge Check:
 * like in the real world. Every mini-game should be mandatory to go on, and unlock in its right order. The inventory sorting too."
 *
 *   1  CHECK    Delivery Inspection   (business/deliveryInspection.ts): look over every basket for NOT FRESH food
 *   2  UNPACK   Unpack the delivery   (business/fridgeSort.ts, "Fridge Sort"): sort the checked food into the fridge. Locked until step 1 is done
 *   3  SHELVES  Stock the shelves     (business/stockroomSort.ts): the supplies bought go on the shelves
 *   4  FRIDGE   Fridge Check          (restaurant/fridgeCheck.ts): the closing chores "throw out spoiled food" / "wrap and label" are the game
 *   5  SAUCE    Sauce Station         (business/sauceStation.ts): from Level 10 one round a business day before the first service (developer
 *               2026-11-11: "Sauce Station and Fridge Check are still not mandatory")
 *
 * A step is only ever waiting when there is something for it (a delivery, a crate of supplies, a fridge chore) AND its game is open at the
 * player's level. While any step waits, the next service cannot be opened (`serviceGate`): the Kitchen shows the steps in order instead. A hired
 * Prep Cook can do a step for the player (a button inside each game, no reward), and a rewarded ad can skip one (`SKIPS_PER_DAY` a day).
 *
 * REQUIRED (developer 2026-11-28, business/requiredPlays.ts): the first time, some games must be played by the player. Their step is marked
 * `required`: no ad and no Prep Cook for it. A required game with nothing waiting is a step of its own (a practice round counts).
 *
 * Pure: it reads the save and moves nothing. No money, stock or ledger.
 */
import type { SaveData } from "../SaveManager";
import { playDayOf } from "./playDay";
import { piecesWaiting, roundFor as fridgeRound } from "./fridgeSort";
import { pendingInspections } from "./deliveryInspection";
import { roundFor as stockroomRound } from "./stockroomSort";
import { cleanlinessOf } from "../restaurant/cleanliness";
import { CHECK_TASK, isFridgeCheckOpen } from "../restaurant/fridgeCheck";
import { sauceDue } from "./sauceStation";
import { carParkDue } from "./carPark";
import { pendingRequiredPlays, type RequiredPlayId } from "./requiredPlays";

export type FlowStepId =
  | "inspect"
  | "unpack"
  | "shelves"
  | "fridge-check"
  | "sauce"
  | "carpark"
  | "fridge-trial"
  | "festival"
  | "van"
  | "dessert";

/** The routine step each required game is (its own daily step where it has one) and what to say when nothing else waits for it. */
export const REQUIRED_STEP: Readonly<
  Record<
    RequiredPlayId,
    { id: FlowStepId; icon: string; label: string; detail: string; to: string }
  >
> = {
  stockroom: {
    id: "shelves",
    icon: "🗄️",
    label: "Stock the shelves",
    detail: "match three",
    to: "stockroom-sort",
  },
  inspection: {
    id: "inspect",
    icon: "🔎",
    label: "Check the delivery",
    detail: "play one round",
    to: "delivery-inspection",
  },
  "fridge-sort": {
    id: "unpack",
    icon: "🧊",
    label: "Fridge Sort",
    detail: "play one round",
    to: "fridge-sort",
  },
  "fridge-check": {
    id: "fridge-trial",
    icon: "🔍",
    label: "Fridge Check",
    detail: "play one round",
    to: "fridge-check",
  },
  // RULE CHANGE (developer 2026-12-18; docs/planning/MINIGAMES-BEFORE-L15-PLAN-2026-12-18.md): the Sauce Station's first round and Dessert Run's first plate are required too.
  sauce: {
    id: "sauce",
    icon: "🥣",
    label: "Make a sauce",
    detail: "play one round",
    to: "sauce-station",
  },
  festival: {
    id: "festival",
    icon: "🍔",
    label: "Burger Festival",
    detail: "win all 3 stages",
    to: "festival",
  },
  "car-park": {
    id: "carpark",
    icon: "🚗",
    label: "Clear the car park",
    detail: "clear one lot",
    to: "car-park",
  },
  "kitchen-dispatch": {
    id: "van",
    icon: "🚚",
    label: "Unload the Van",
    detail: "empty one van",
    to: "kitchen-dispatch",
  },
  "dessert-run": {
    id: "dessert",
    icon: "🍰",
    label: "Dessert Run",
    detail: "win one plate",
    to: "dessert-run",
  },
};

export type FlowStep = {
  id: FlowStepId;
  /** Its place in the list the player sees: 1, 2, 3, with no number left out. */
  n: number;
  icon: string;
  /** The action, short ("Check the delivery"). */
  label: string;
  /** What it is about, short ("2 baskets"). */
  detail: string;
  /** The screen the app opens (`go`). */
  to: string;
  /** Waiting for an earlier step: the reason ("Check the delivery first"), else null. */
  lockedBy: string | null;
  /** The player has to play it themselves: no ad skip and no Prep Cook. */
  required?: boolean;
  /** Nothing real waits for it (no delivery, no new supplies): it is only the first play. Nothing may speak of a delivery here. */
  practice?: boolean;
};

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** The steps that are waiting now, in the order they must be done. */
export function flowSteps(save: SaveData, level: number): FlowStep[] {
  const out: FlowStep[] = [];
  const toCheck = pendingInspections(save, level);
  if (toCheck > 0)
    out.push({
      id: "inspect",
      n: 1,
      icon: "🔎",
      label: "Check the delivery",
      detail: plural(toCheck, "basket", "baskets"),
      to: "delivery-inspection",
      lockedBy: null,
    });
  if (fridgeRound(save, level)) {
    out.push({
      id: "unpack",
      n: 2,
      icon: "🧊",
      label: "Fridge Sort",
      detail: plural(piecesWaiting(save), "piece", "pieces"),
      to: "fridge-sort",
      lockedBy: toCheck > 0 ? "Check the delivery first" : null,
    });
  }
  if (stockroomRound(save, level))
    out.push({
      id: "shelves",
      n: 3,
      icon: "🗄️",
      label: "Stock the shelves",
      detail: "supplies",
      to: "stockroom-sort",
      lockedBy: null,
    });
  const chores = cleanlinessOf(save).tasks.filter(
    (t) =>
      (t.kind === CHECK_TASK.sort || t.kind === CHECK_TASK.wrap) &&
      isFridgeCheckOpen(save, level, t.kind),
  );
  if (chores.length > 0)
    out.push({
      id: "fridge-check",
      n: 4,
      icon: "🔍",
      label: "Fridge Check",
      detail: "spoiled food",
      to: "business-cleanliness",
      lockedBy: null,
    });
  if (sauceDue(save, level))
    out.push({
      id: "sauce",
      n: 5,
      icon: "🥣",
      label: "Make today's sauce",
      detail: "Sauce Station",
      to: "sauce-station",
      lockedBy: null,
    });
  if (carParkDue(save, level))
    out.push({
      id: "carpark",
      n: 6,
      icon: "🚗",
      label: "Clear the car park",
      detail: "make room for guests",
      to: "car-park",
      lockedBy: null,
    });
  return withRequired(save, level, toCheck, out);
}

/** Marks the waiting steps that are required, adds the required games with no step of their own waiting, and numbers the list in order (always, developer 2026-12-25: it read 1, 2, 3, 5, 6). */
function withRequired(
  save: SaveData,
  level: number,
  toCheck: number,
  steps: FlowStep[],
): FlowStep[] {
  const pending = pendingRequiredPlays(save, level);
  const out = [...steps];
  for (const play of pending) {
    const spec = REQUIRED_STEP[play.id];
    const at = out.findIndex((s) => s.id === spec.id);
    if (at >= 0) out[at] = { ...out[at]!, required: true };
    else
      out.push({
        ...spec,
        n: 0,
        lockedBy: spec.id === "unpack" && toCheck > 0 ? "Check the delivery first" : null,
        required: true,
        practice: true,
      });
  }
  const ORDER: readonly FlowStepId[] = [
    "inspect",
    "unpack",
    "shelves",
    "fridge-check",
    "fridge-trial",
    "sauce",
    "carpark",
    "festival",
    "van",
    "dessert",
  ];
  return out
    .sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id))
    .map((s, i) => ({ ...s, n: i + 1 }));
}

/** Whether `stepId` is a game the player must play themselves right now (no ad skip, no Prep Cook). */
export const isRequiredStep = (save: SaveData, level: number, stepId: string): boolean =>
  flowSteps(save, level).some((s) => s.id === stepId && s.required === true);

/** Whether Unpack the delivery may be played now: not while baskets still wait to be checked. */
export const unpackLocked = (save: SaveData, level: number): boolean =>
  pendingInspections(save, level) > 0;

/**
 * Whether a button may send the player to Fridge Sort right now (bug report 2026-12-03: at Level 3, after Check the delivery, a "Fridge Sort" button opened an
 * empty "The fridge is tidy" screen, because food was waiting but the sorting game opens only at its own level). The game must be OPEN, there must be a
 * crate to sort (`fridgeRound` is null below that level), and no basket may still wait for the check.
 */
export const unpackOffered = (save: SaveData, level: number): boolean =>
  !!fridgeRound(save, level) && !unpackLocked(save, level);

export type ServiceGate = {
  open: boolean;
  steps: FlowStep[];
  /** The first step the player can do now (never a locked one), or null when nothing waits. */
  next: FlowStep | null;
};

/** Can the next service open? Only when no step of the routine waits. */
export function serviceGate(save: SaveData, level: number): ServiceGate {
  const steps = flowSteps(save, level);
  return { open: steps.length === 0, steps, next: steps.find((s) => !s.lockedBy) ?? null };
}

// ── The rewarded skip (developer 2026-11-11: "if the player does not want to play them, let them skip by watching an ad") ──

/**
 * The steps the Prep Cook does for the player, one paid job each (restaurant/helperHire.ts; the Fridge Check is the Cleaner's chore). RULE CHANGE
 * (developer 2026-12-27): never the Car Park.
 */
export const PREP_COOK_JOBS: Readonly<Record<string, string>> = {
  inspect: "Check the delivery",
  unpack: "Fridge Sort",
  shelves: "Stock the shelves",
  sauce: "Make a sauce",
};
export const PREP_COOK_STEPS: readonly string[] = Object.keys(PREP_COOK_JOBS);

/** Steps a rewarded ad may skip in one day. */
export const SKIPS_PER_DAY = 3;

/** How many skips are left today. */
export function skipsLeft(save: SaveData): number {
  const s = save.business.stepSkips;
  const day = playDayOf(save);
  return Math.max(0, SKIPS_PER_DAY - (s && s.day === day ? Math.max(0, Math.floor(s.used)) : 0));
}

/** Counts one skip for today. Never touches money, stock or the ledger. */
export function withSkipUsed(save: SaveData): SaveData {
  const day = playDayOf(save);
  const used =
    save.business.stepSkips && save.business.stepSkips.day === day
      ? save.business.stepSkips.used
      : 0;
  return { ...save, business: { ...save.business, stepSkips: { day, used: used + 1 } } };
}
