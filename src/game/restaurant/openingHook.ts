/**
 * THE OPENING HOOK (developer 2026-12-19, "egoistic hooks ... can you handle the business, can you make the restaurant popular ... in the beginning to gain retention"; plan
 * `docs/planning/PLAYER-HOOKS-EGO-PLAN-2026-12-19.md`, release H1). Two short challenges, both copy over data the game already has:
 *
 *  - `openingBet`: before the very first cut of a new restaurant, the city's weakest-but-one rival chef dares the player (the chef is whoever `cityRanking` says is next to pass, so a
 *    new restaurant meets the chef of Corner Toast Co.) and the card asks "Can you put it on the map?". One fixed wording (no variants) so the effect can be read release to release.
 *  - `rivalTease`: on the Level Complete card of the first services (before the rank is news at `RANKING_NEWS_FROM_LEVEL`, developer 2026-11-11: no "50 -> 48" row at the first serve),
 *    ONE line from the NEXT rival to pass, in their chef's voice. No rank number, no digit claim.
 *
 * Rules (Chef Pride guardrails): every line is the rival chef's existing, QA'd `dare` text; the restaurant's name is the one the player PICKED; services never a level number; no money,
 * no save field, no clock, no random. Pure and deterministic.
 */
import type { SaveData } from "../SaveManager";
import { RANKING_NEWS_FROM_LEVEL } from "../config/earlyLevels";
import { cityRanking } from "./cityRanking";
import { chefCallName, rivalChefOf } from "./rivalChefs";
import { restaurantNameOf } from "./restaurantName";

export type OpeningBet = {
  /** "The Copper Pan opens today." */
  title: string;
  /** The challenge itself. */
  ask: string;
  /** "Chef Bea": what the game calls the rival. */
  chef: string;
  /** The rival's restaurant. */
  from: string;
  /** The rival's own dare line (rivalChefs.ts). */
  dare: string;
};

/** The one wording of the challenge (kept fixed so a change in plays can be read against it). */
export const OPENING_ASK = "Can you put it on the map?";

/** The first-minute challenge for this save, or null when no rival is ahead (the city's best). */
export function openingBet(save: SaveData): OpeningBet | null {
  const next = cityRanking(save).next;
  const chef = next ? rivalChefOf(next.id) : undefined;
  if (!next || !chef) return null;
  return {
    title: `${restaurantNameOf(save)} opens today.`,
    ask: OPENING_ASK,
    chef: chefCallName(chef),
    from: next.name,
    dare: chef.dare,
  };
}

/** The last service number that gets a rival tease (the rank itself is news from the next one). */
export const RIVAL_TEASE_THROUGH = RANKING_NEWS_FROM_LEVEL - 1;

/**
 * One line for the Level Complete card of service `service` (1-based): the next rival's dare. Null from the service where the rank is news (its own row and
 * the celebration card carry the rival's voice from there), and when no rival is ahead.
 */
export function rivalTease(save: SaveData, service: number): string | null {
  if (service > RIVAL_TEASE_THROUGH) return null;
  const next = cityRanking(save).next;
  const chef = next ? rivalChefOf(next.id) : undefined;
  if (!next || !chef) return null;
  return `Next to beat: ${chefCallName(chef)} of ${next.name}. “${chef.dare}”`;
}
