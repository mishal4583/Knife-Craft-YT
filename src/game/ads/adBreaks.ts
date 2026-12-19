/**
 * THE MINI-GAMES' AD BREAK (developer 2026-12-19, plan docs/planning/INTERSTITIAL-ADS-PLAN-2026-12-19.md, release A2). A result card whose player LEAVES after a WIN may ask for one
 * interstitial, through the same gate as every other break (`interstitialPolicy.ts` and its pacing). It is called by `ResultCard` only, from a button marked `leaves` (never a retry,
 * never "Next dispatch"), and never for a loss. YouTube Monetization 2.2: a natural transition between two different screens, never between two screens of the same content.
 *
 * Which games carry it (the map in the plan): Unload the Van, Dessert Run and the festivals (a finished festival that is not the required first one). The delivery routine's small
 * games (Fridge Sort, Stock the shelves, Check the delivery, Sauce Station, Fridge Check, Car Park) never do: they are a chain before each service and the service's end carries the
 * one break. A required first play carries none.
 */
import { AD_PLACEMENT } from "../PlayablesSDK";
import { maybeShowInterstitial, type InterstitialDecision } from "./interstitialPolicy";

let leaves = 0;

/** A won mini-game's result was left: one possible break. `game` names it for the transition id (stable per game, unique per leave). */
export function requestGameLeaveBreak(game: string): InterstitialDecision {
  leaves += 1;
  return maybeShowInterstitial(`game-leave:${game}:${leaves}`, AD_PLACEMENT.levelCompleted, true);
}
