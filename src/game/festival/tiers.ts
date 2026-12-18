/**
 * THE FESTIVALS' RAMP (developer 2026-11-27: "start from 5 or something, then gradually increase the toughness of the game (reduce the cooking time and
 * all and add more customers if possible, don't let players wait too much time)"). One row an event, 1 to 15: more customers and more of them at once,
 * shorter cooking and a shorter window before food spoils, a faster rival. Cooking is short at every tier and an empty counter fills at once, so the
 * player is never left waiting. Every tier is proved winnable by a simulated player (scripts/festival-rival-qa.mts).
 */
import type { Pace } from "./types";

const row = (
  tier: number,
  orders: number,
  atOnce: number,
  patienceS: number,
  arriveS: number,
  cookSpeed: number,
  readyS: number,
  overS: number,
  grillSlots: number,
  plates: number,
  rivalShare: number,
  rivalSlips: number,
): Pace => ({
  tier,
  orders,
  atOnce,
  patienceMs: patienceS * 1000,
  arriveMs: arriveS * 1000,
  cookSpeed,
  readyMs: readyS * 1000,
  overMs: overS * 1000,
  grillSlots,
  plates,
  rivalShare,
  rivalSlips,
  accuracyGoal: 0.9,
});

export const PACES: readonly Pace[] = [
  row(1, 5, 2, 32, 3.5, 1.0, 8, 4.5, 2, 2, 0.52, 2),
  row(2, 6, 2, 31, 3.4, 0.97, 7.5, 4.2, 2, 2, 0.55, 2),
  row(3, 7, 3, 36, 3.4, 0.94, 7.2, 4, 3, 2, 0.56, 2),
  row(4, 8, 3, 36, 3.3, 0.92, 7, 4, 3, 3, 0.57, 2),
  row(5, 9, 3, 36, 3.2, 0.89, 6.8, 3.8, 3, 3, 0.58, 2),
  row(6, 10, 3, 36, 3.1, 0.86, 6.6, 3.6, 3, 3, 0.59, 2),
  row(7, 11, 3, 35, 3.0, 0.83, 6.4, 3.5, 4, 3, 0.6, 1),
  row(8, 12, 4, 44, 3.2, 0.81, 6.4, 3.5, 4, 3, 0.61, 1),
  row(9, 13, 4, 43, 3.1, 0.79, 6.2, 3.4, 4, 4, 0.62, 1),
  row(10, 14, 4, 42, 3.0, 0.77, 6, 3.3, 4, 4, 0.63, 1),
  row(11, 15, 4, 41, 2.9, 0.76, 5.8, 3.2, 4, 4, 0.64, 1),
  row(12, 16, 4, 40, 2.8, 0.74, 5.6, 3.1, 4, 4, 0.65, 1),
  row(13, 17, 4, 39, 2.7, 0.72, 5.4, 3, 4, 4, 0.66, 1),
  row(14, 18, 4, 38, 2.6, 0.7, 5.2, 2.9, 4, 4, 0.67, 0),
  row(15, 20, 4, 37, 2.5, 0.68, 5, 2.8, 4, 4, 0.68, 0),
];

/**
 * THE STAGES' RAMP (RULE CHANGE, developer 2026-11-28: "keep only 3 stages ... try to increase customers as players progress stages and festivals").
 * CUSTOMERS: every stage has 3 more than the one before it, and every festival has 1 more than the festival before at the same stage (Burger 5, 8, 11;
 * the Championship 19, 22, 25). A new festival starts below the last one's final, since its food is new. WAITING AT ONCE never falls from a festival to
 * the next at the same stage: Burger 2, 3, 3; four at once comes in later festivals (in the simulation it, more than the count, is what makes a round
 * hard). The timing (cooking, patience, spoiling, the rival) comes from the table above: the first stage a row an event, the other two three rows on.
 */
const STAGE_ROW = [1, 4, 4] as const;
const AT_ONCE = [
  { to: 1, stages: [2, 3, 3] },
  { to: 4, stages: [3, 3, 3] },
  { to: 7, stages: [3, 3, 4] },
  { to: 11, stages: [3, 4, 4] },
  { to: 15, stages: [4, 4, 4] },
] as const;
/** Burners and plates (the same number of each). */
const STATIONS = [
  { to: 1, stages: [2, 3, 4] },
  { to: 4, stages: [3, 3, 4] },
  { to: 15, stages: [4, 4, 4] },
] as const;

/**
 * THE GENTLE START (developer 2026-12-07: "it is little hard to get three stars in the festival ... the customers are coming so fast ... this is the first festival, so make it little
 * easy and gradually increase the difficulty as the festivals pass": a player needed three tries for 3 stars in stage 2 and stage 3 (11 customers) stayed at one star with 85 % perfect).
 * Festival 1 gets the most relief and it fades to none at festival GENTLE_FESTIVALS (7): customers walk up further apart and wait longer, food stays at its best and before it spoils
 * longer, and the "cook it perfectly" goal for the second star starts at 70 % (it was 90 % everywhere) and climbs to 90 % by the eighth festival. RULE CHANGE 2026-12-19: see `accuracyGoalOf` and
 * GENTLE_FESTIVALS (now 9): the goal starts at 55 % and the relief lasts to festival 9. The rival, the customer counts, the
 * burners and plates and the pay are untouched, and every later festival is exactly as hard as before; `gentle(e)` only falls, so nothing eases from one festival to the next.
 */
export const GENTLE_FESTIVALS = 9;
export const gentle = (event: number): number =>
  Math.max(0, (GENTLE_FESTIVALS - Math.max(1, event)) / (GENTLE_FESTIVALS - 1));
/**
 * The second star's accuracy goal. RULE CHANGE (developer 2026-12-19, a phone screenshot of festival 2's third stage: 12 of 12 served, none wasted, the rival beaten 2778 to 1994 and
 * 78 % perfect, which stayed at ONE star because the goal was 79 %: "make the festival little easy to score 3 stars in early festivals and gradually increase the difficulty"):
 * 55 % in the first festival's first stage (was 70 %), +4 points a festival and +3 a stage, never above 90 %, which is reached at festival 10 (was 8). The same goal is the third
 * star's accuracy, so both stars are easier early; nobody left unserved is still the third star's other half.
 */
export const accuracyGoalOf = (event: number, stage: number): number =>
  Math.min(0.9, Math.round((0.55 + 0.04 * (event - 1) + 0.03 * (stage - 1)) * 100) / 100);

/** How many customers may leave and the round still earns its third star: one in the first four festivals (RULE CHANGE 2026-12-19), none after, so it tightens as the festivals pass. */
export const LENIENT_FESTIVALS = 4;
export const lostAllowedOf = (event: number): number => (event <= LENIENT_FESTIVALS ? 1 : 0);

/** The pace of a stage (1-3) of an event number (1-15), both clamped. */
export function stagePace(event: number, stage: number): Pace {
  const e = Math.min(15, Math.max(1, Math.floor(event) || 1));
  const s = Math.min(3, Math.max(1, Math.floor(stage) || 1)) - 1;
  const base = PACES[Math.min(PACES.length, STAGE_ROW[s]! + e - 1) - 1]!;
  const g = gentle(e);
  const timing: Pace = {
    ...base,
    arriveMs: Math.round(base.arriveMs * (1 + 0.4 * g)),
    patienceMs: Math.round(base.patienceMs * (1 + 0.25 * g)),
    // (the window food stays at its best, the "perfect" window, grows by 40 % in festival 1, was 25 %: perfect cooks are what the stars ask for)
    readyMs: Math.round(base.readyMs * (1 + 0.4 * g)),
    overMs: Math.round(base.overMs * (1 + 0.25 * g)),
    accuracyGoal: accuracyGoalOf(e, s + 1),
    lostAllowed: lostAllowedOf(e),
  };
  const stations = STATIONS.find((row) => e <= row.to)!.stages[s]!;
  return {
    ...timing,
    orders: 5 + (e - 1) + 3 * s,
    atOnce: AT_ONCE.find((row) => e <= row.to)!.stages[s]!,
    grillSlots: stations,
    plates: stations,
  };
}

/** A row of the table (1-15), clamped. */
export const paceFor = (tier: number): Pace =>
  PACES[Math.min(PACES.length, Math.max(1, Math.floor(tier) || 1)) - 1]!;
