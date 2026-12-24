/**
 * THE STAR SAVER (developer 2026-12-24: "when players are about to lose the three stars, pause the game and show them a hint to use the boosters ... and watch an ad to
 * refill"). Pure: says when the NEXT customer to leave would cost the round its third star, and which power-ups would keep them. The screen pauses and offers; the player
 * chooses, and "Keep cooking" is always there. At most RESCUE_MAX pauses a round for the boosters they still have and one more for the ad, RESCUE_GAP_MS of play apart.
 */
import { accuracyOf, buildingFor, cookerOf, missingFrom, queueOf, slotPhase } from "./kitchen";
import type { PowerId, RoundConfig, RoundState } from "./types";

export const RESCUE_MAX = 2;
export const RESCUE_GAP_MS = 12_000;
/** Below this share of patience a customer is about to leave; when all they still want is ready to hand over, only the last moment counts. */
export const RESCUE_AT = 0.22;
export const RESCUE_AT_READY = 0.1;
/** The power-ups that keep a customer, the best first. */
export const KEEPERS: readonly PowerId[] = ["patience", "freeze"];

export type Rescue = {
  /** The leaving customer, and their place in line (1 = the front). */
  id: number;
  place: number;
  /** The power-ups the player still has that would keep them (empty: only a refill would). */
  powers: readonly PowerId[];
};

/** Is everything this customer still wants finished and waiting for a tap? */
function allReady(round: RoundConfig, state: RoundState, id: number): boolean {
  const customer = state.customers.find((c) => c.id === id)!;
  const builds = buildingFor(round.kitchen, state);
  return customer.wants.every((w, at) => {
    if (w.done) return true;
    if (w.item.kind === "dish") {
      const b = builds.find((x) => x.customer.id === id && x.at === at);
      // (a pizza still has to be baked)
      return (
        !cookerOf(round.kitchen, "grill")?.bake &&
        !!b &&
        missingFrom(state.plates[b.plate]!, b.parts).length === 0
      );
    }
    const item = w.item.item;
    return round.kitchen.cookers.some((def) =>
      state.cookers[def.id]!.some(
        (slot) => slot?.item === item && ["ready", "over"].includes(slotPhase(def, slot)),
      ),
    );
  });
}

export function rescueNeeded(round: RoundConfig, state: RoundState): Rescue | null {
  // only while the third star is still there (cooked well enough too, else the card would promise what is already gone) and the very next customer to leave takes it
  if (accuracyOf(state) < round.pace.accuracyGoal) return null;
  if (state.done || state.frozenMs > 0 || state.lost !== (round.pace.lostAllowed ?? 0)) return null;
  const line = queueOf(state.customers);
  const place = line.findIndex(
    (c) => c.patience < c.max * (allReady(round, state, c.id) ? RESCUE_AT_READY : RESCUE_AT),
  );
  if (place < 0) return null;
  return {
    id: line[place]!.id,
    place: place + 1,
    powers: KEEPERS.filter((p) => state.powers[p] > 0),
  };
}
