/**
 * THE SAFETY NET OF THE FESTIVAL THAT MUST BE COMPLETED (developer 2026-11-28: the Burger Festival must be completed before Level 11,
 * business/requiredPlays.ts). Without it a slower player could never pass: the simulated player at a tap every 2 s wins stage 3 only 5 % of the time,
 * and at 2.5 s never. So while the Burger Festival is not completed, each LOST round makes the next one gentler: customers wait 30 % longer, cooked
 * food keeps 30 % longer and the rival scores 15 % less, a step at a time, up to ASSIST_MAX steps. `required-plays-qa` proves that a tap every 4 s
 * completes it. A stage already won is played as it always was.
 * RULE CHANGE (developer 2026-12-24, "okay good plan"): every OTHER festival has the same help, up to ASSIST_MAX_OTHER steps, so nobody is stuck on one. There only the losses of
 * the stage itself count, and winning it ends the help (the next stage starts at its full pace).
 */
import type { SaveData } from "../SaveManager";
import { REQUIRED_FESTIVAL } from "../business/requiredPlays";
import { festivalsOf } from "./state";
import type { Pace } from "./types";

export const ASSIST_MAX = 5;
export const ASSIST_MAX_OTHER = 2;

export const easedPace = (pace: Pace, steps: number): Pace => {
  const k = Math.min(ASSIST_MAX, Math.max(0, Math.floor(steps)));
  return k === 0
    ? pace
    : {
        ...pace,
        patienceMs: Math.round(pace.patienceMs * (1 + 0.3 * k)),
        overMs: Math.round(pace.overMs * (1 + 0.3 * k)),
        rivalShare: pace.rivalShare * (1 - 0.15 * k),
      };
};

/** How many steps gentler this stage is for this save, on a stage not won yet: a step for each lost round (the required festival: of all its stages). */
export function assistSteps(save: SaveData, eventId: string, stage: number): number {
  const record = festivalsOf(save).record[eventId];
  if (!record || stage <= record.cleared) return 0;
  if (eventId !== REQUIRED_FESTIVAL.id)
    return stage === record.cleared + 1 ? Math.min(ASSIST_MAX_OTHER, record.lostHere ?? 0) : 0;
  return Math.min(ASSIST_MAX, Math.max(0, record.plays - record.wins));
}

/** The rewarded ad's extra help for ONE next round (ads/gameAds.ts), on top of the free steps: customers wait half as long again, the rival -30 %. */
export const boostedPace = (pace: Pace): Pace => ({
  ...pace,
  patienceMs: Math.round(pace.patienceMs * 1.5),
  overMs: Math.round(pace.overMs * 1.5),
  rivalShare: pace.rivalShare * 0.7,
});

export const assistedPace = (save: SaveData, eventId: string, stage: number, pace: Pace): Pace =>
  easedPace(pace, assistSteps(save, eventId, stage));
