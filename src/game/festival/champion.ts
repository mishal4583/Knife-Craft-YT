/**
 * FESTIVAL CHAMPION (retention roadmap Batch 5, developer 2026-12-11). A festival's champion is the player who TRULY won every stage of it.
 *
 * Why not `record.cleared`: an ad's pass (`gameAds.ts withPassedByAd`) writes `cleared` through `recordFestivalRound` with `won: true`, so a passed stage looks cleared.
 * A true win is the only thing that comes through `applyFestivalResult` (rewards.ts), and that marks the stage's prize as paid (`prizePaid`), once, ever. So a champion is
 * a festival whose every stage prize is marked: never a partial win, never an ad's pass, and a replay can never change it. Derived, pure, nothing is written.
 */
import type { SaveData } from "../SaveManager";
import { FESTIVAL_EVENTS, FESTIVAL_STAGES } from "./events";
import { prizePaid } from "./rewards";

/** Whether every stage of the festival was won for real. */
export function isChampion(save: SaveData, eventId: string): boolean {
  if (!FESTIVAL_EVENTS.some((e) => e.id === eventId)) return false;
  for (let stage = 1; stage <= FESTIVAL_STAGES; stage++)
    if (!prizePaid(save, eventId, stage)) return false;
  return true;
}

/** The festivals this save is champion of, in the festivals' own order. */
export const championsOf = (save: SaveData): string[] =>
  FESTIVAL_EVENTS.filter((e) => isChampion(save, e.id)).map((e) => e.id);
