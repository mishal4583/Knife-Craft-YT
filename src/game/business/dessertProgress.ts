/**
 * Dessert Run's progress (developer 2026-12-19, "I already finished this level and started the ice cream level and in the mid way I quit and restarted the game and when I clicked dessert
 * run it still continues with the already finished level and the next ice cream level is locked"): the farthest dessert of the list (1 to 50) the player has WON is kept in
 * `business.dessertCleared`, so "Next dessert" survives a restart. Dessert Run opens on the first dessert not yet won (never before the one the player's own level gives) and that one
 * is unlocked. No money and no Reputation: it is only where the player is up the list. Optional in the save; absent = none won.
 */
import type { SaveData } from "../SaveManager";
import { ladderLevelFor } from "./dessertRunContent";

/** The list's length (DESSERT_LADDER). */
export const DESSERT_COUNT = 50;

export const dessertClearedOf = (save: SaveData): number =>
  Math.min(DESSERT_COUNT, Math.max(0, Math.floor(save.business.dessertCleared ?? 0)));

/** The dessert Dessert Run opens on: the first not yet won, never below the player's own level's dessert, never past the 50th. */
export const dessertFrontier = (save: SaveData, level: number): number =>
  Math.min(DESSERT_COUNT, Math.max(ladderLevelFor(level), dessertClearedOf(save) + 1));

/** A dessert of the list was won (the farthest counts; the same save when it is not farther). */
export function withDessertCleared(save: SaveData, ladderLevel: number): SaveData {
  const won = Math.min(DESSERT_COUNT, Math.floor(ladderLevel));
  if (!(won > dessertClearedOf(save))) return save;
  return { ...save, business: { ...save.business, dessertCleared: won } };
}
