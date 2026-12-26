import { SPOT_COUNT, isWaiting, reachableCells, type RunState } from "./dessertRun";

/**
 * WHAT TO DO NEXT in Dessert Run (developer 2026-12-26, testers: "how do I play?"; "add proper instruction of how to play"). It only READS the round: no rule, plate, star
 * or time changes. Two uses:
 *  - the one line on the board, at every level (`coachLine`): what to do now, or why nothing moves;
 *  - the first plate only (until one has been won): the hand, the lit blocks and the tick or cross on each front waiter (`coachLane`, `frontOpen`).
 */

/** Blocks of colour k no other waiter is already going to take: what a waiter sent now could still fetch. */
function freeBlocks(state: RunState, k: number): number {
  let promised = 0;
  for (const spot of state.spots) if (spot && spot.k === k) promised += Math.max(0, spot.n);
  // a block already on a waiter's tray is off the dessert, so it is not promised twice
  for (const spot of state.spots) if (spot && spot.k === k && spot.run.carry >= 0) promised--;
  return reachableCells(state, k).length - promised;
}

/** For each lane, whether its front waiter has a block to fetch right now (null: the lane is empty). */
export function frontOpen(state: RunState): Array<boolean | null> {
  return state.lanes.map((lane) => (lane[0] ? freeBlocks(state, lane[0].k) > 0 : null));
}

/**
 * The lane the hand points at, or -1 for "wait". Of the front waiters who could finish their whole number now, the one the plate was dealt for first; a waiter who would get
 * stuck half way is only pointed at when nothing else moves.
 */
export function coachLane(state: RunState): number {
  if (state.phase !== "play" || state.spots.indexOf(null) < 0) return -1;
  /** Where each lane's front waiter stands in the order the plate was dealt in (that order always wins). */
  const turn = state.lanes.map((lane, l) => {
    let skip = -lane.length;
    for (const d of state.deckLanes) if (d === l) skip++;
    return state.deckLanes.findIndex((d) => d === l && skip-- <= 0);
  });
  let best = -1;
  let partly = -1;
  let first = -1;
  let most = 0;
  state.lanes.forEach((lane, l) => {
    const w = lane[0];
    if (!w) return;
    const free = freeBlocks(state, w.k);
    if (first < 0 || turn[l]! < turn[first]!) first = l;
    if (free >= w.n && (best < 0 || turn[l]! < turn[best]!)) best = l;
    if (free > most) {
      most = free;
      partly = l;
    }
  });
  if (best >= 0) return best;
  const moving = state.spots.some((s) => s && !isWaiting(state, s));
  if (moving) return -1;
  return partly >= 0 ? partly : first;
}

export type CoachLine = {
  id: "start" | "number" | "full" | "stuck" | "covered" | "wait" | "none" | "last" | "tap";
  /** The words; `■` is where the colour's block is drawn. */
  text: string;
  /** The colour group of that block. */
  k?: number | undefined;
  warn?: boolean;
};

export const COACH_LINE_MAX = 40;

/** The line on the board. `sent` = waiters sent this round, `teach` = the player has not won a plate yet. */
export function coachLine(state: RunState, sent: number, teach: boolean): CoachLine {
  const waiting = state.spots.filter((s) => s && isWaiting(state, s));
  const free = state.spots.indexOf(null) >= 0;
  const left = state.lanes.some((lane) => lane.length > 0);
  if (sent === 0) {
    const l = Math.max(0, coachLane(state));
    return { id: "start", text: "Tap a waiter: ■ is on the edge", k: state.lanes[l]?.[0]?.k };
  }
  if (!left) return { id: "last", text: "All sent! They finish the plate" };
  if (waiting.length >= 3)
    return {
      id: "stuck",
      text: free
        ? `${waiting.length} of ${SPOT_COUNT} stuck! Tap a colour on the edge`
        : `${waiting.length} of ${SPOT_COUNT} stuck! Wait for a free spot`,
      warn: true,
    };
  if (!free) return { id: "full", text: "All 5 spots are busy. Wait for one" };
  const open = frontOpen(state);
  if (!open.some(Boolean))
    return state.spots.some((s) => s && !isWaiting(state, s))
      ? { id: "wait", text: "No colour is free yet. Wait a moment" }
      : { id: "none", text: "None is on the edge. Send one anyway" };
  if (waiting.length > 0)
    return { id: "covered", text: "■ is covered. Clear what is around it", k: waiting[0]!.k };
  if (teach && sent <= 2) return { id: "number", text: "The number is how many blocks they take" };
  return { id: "tap", text: "Tap a colour that is on the edge" };
}
