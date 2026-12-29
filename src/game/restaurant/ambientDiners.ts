import type { KitchenMapArtStage } from "@/game/kitchen/kitchenMapArt";
import { GUEST_LOOKS, pickLooks } from "./peopleLooks";
import {
  WIDE_ASPECT,
  WIDE_CELL,
  chairSpot,
  loneChair,
  type Chair,
  type LoneChair,
} from "./diningSeats";

/**
 * The other diners of the wide dining room (developer 2026-11-20: "the customers are not integrated properly"): each dining picture (`landscape-art/true/dining-0N.webp`) has
 * a dozen tables and, until now, only the party being served was drawn, so the room looked empty. Most of the other tables each get one guest. Fixed by the stage (the same
 * room always looks the same); presentation only, nothing to do with the orders, the save or the money.
 *
 * Each guest has their OWN measured chair (developer 2026-12-08: guests sat on air; the back tables of a room are not the furniture of its front ones), in percent of the
 * whole picture. The two front tables of each stage are not listed (the served parties use them), nor the second row right behind them (a guest there would read as sitting at
 * the party's table), nor the booths (their seats are drawn in the picture).
 *
 * RULE CHANGE (developer 2026-12-29, bug list 2, 2: "this grandmother is sitting there for at least 4 serves and not leaving or ordering anything"): the chairs are fixed, the
 * people are not. Each guest makes a VISIT (`ambientVisits`): they order, eat, go, and somebody else takes the chair.
 */
export type Diner = { id: string; at: { x: number; y: number }; chair: Chair };

const back = (x: number, y: number, w: number): LoneChair => ({ kind: "back", x, y, w });
const angled = (x: number, outer: number, inner: number, side: -1 | 1, w = 2.8): LoneChair => ({
  kind: "angled",
  x,
  w,
  outer,
  inner,
  side,
});
const side = (x: number, y: number, s: -1 | 1): LoneChair => ({ kind: "side", x, y, side: s });

const CHAIRS: Readonly<Record<KitchenMapArtStage, readonly LoneChair[]>> = {
  humble: [back(48.6, 46, 4.2)],
  growing: [back(30.2, 31.4, 3.3), back(50.1, 38.7, 3.9), back(69.65, 31.4, 3.4)],
  established: [
    angled(34.6, 29.6, 32.2, -1),
    angled(65.8, 29.6, 32.2, 1),
    angled(10.3, 44.5, 47, -1),
  ],
  "neighborhood-cafe": [
    angled(26.95, 29.1, 31.7, -1, 2.6),
    side(42.2, 31.8, -1),
    side(59.6, 32.3, 1),
    side(42.1, 49.6, -1),
    side(59.2, 49.6, 1),
  ],
  "flourishing-cafe": [
    back(32.1, 27.55, 2.9),
    back(51.7, 27.2, 2.9),
    back(66.4, 27.2, 2.9),
    back(81.4, 41.9, 2.9),
  ],
  grand: [
    angled(36.3, 23.1, 25.4, -1, 2.4),
    angled(64.2, 23.1, 25.4, 1, 2.4),
    side(21.45, 33.8, -1),
    side(25.7, 44.4, 1),
    angled(73.2, 31.9, 34.4, -1, 2.4),
  ],
};

/** The diners of a stage, from the back of the room to the front, so a nearer guest is drawn over a farther one. */
export function ambientDiners(stage: KitchenMapArtStage): Diner[] {
  return CHAIRS[stage]
    .map((c, i) => {
      const chair = loneChair(c);
      return {
        id: `diner-${stage}-${i}`,
        at: chairSpot(chair, WIDE_CELL[stage], WIDE_ASPECT),
        chair,
      };
    })
    .sort((a, b) => a.at.y - b.at.y);
}

/** What an extra guest is doing: waiting for the plate they ordered, eating it, or done with it. */
export type VisitState = "ordered" | "eating" | "done";
export type Visit = Diner & {
  /** This visit's own name (another guest has another one). */
  visitId: string;
  look: string;
  state: VisitState;
  /** How many orders ago they ordered. */
  back: number;
  /** Where their plate lies, on the table in front of them. */
  plate: { x: number; y: number };
};
const CAST_SEED = 1229;
/** A visit lasts this many of the kitchen's orders; the chair is empty for the end of the last one. */
export const VISIT_TURNS = 3;

const plateOf = ({ chair, at }: Diner, stage: KitchenMapArtStage): { x: number; y: number } => {
  const cell = WIDE_CELL[stage];
  // (the cut line lies 0.33 of the person's height above their feet: diningSeats.ts `chairSpot`)
  const line = at.y - 0.33 * cell * WIDE_ASPECT;
  if (chair.facing === "r") return { x: chair.x + cell * 0.42, y: line - cell * 0.36 };
  if (chair.facing === "l") return { x: chair.x - cell * 0.42, y: line - cell * 0.36 };
  // seen from behind: the plate lies beside them, towards the middle of the table (the higher end of a slanted chair back is the outer one)
  const slant = chair.edge[0]![1] - chair.edge[chair.edge.length - 1]![1];
  const slanted = Math.abs(slant) > 0.5;
  return {
    x: chair.x + (slant > 0.5 ? -1 : 1) * cell * (slanted ? 0.4 : 0.26),
    y: line - cell * (slanted ? 0.5 : 0.42),
  };
};

/**
 * Who sits in the extra chairs while the kitchen works on its `turn`-th order: `deliver` = the plate of that order is being served. The chairs take turns, so the room never
 * empties at once (a room of one chair is empty for a moment between two guests). The guests come and go while the player is at the board.
 */
export function ambientVisits(stage: KitchenMapArtStage, turn: number, deliver: boolean): Visit[] {
  const diners = ambientDiners(stage);
  // (a long list without repeats: nobody comes back until everyone has been)
  const n = GUEST_LOOKS.length;
  const cast = pickLooks(CAST_SEED, n, GUEST_LOOKS);
  return diners.flatMap((d, i) => {
    const at = Math.max(0, turn) + i;
    const step = at % VISIT_TURNS;
    if (step === VISIT_TURNS - 1 && deliver) return [];
    const visit = Math.floor(at / VISIT_TURNS);
    const guest = visit * diners.length + i;
    return [
      {
        ...d,
        visitId: `${d.id}-${visit}`,
        look: cast[guest % n]!,
        state: step === 0 ? "ordered" : step === 1 ? "eating" : "done",
        back: step,
        plate: plateOf(d, stage),
      } satisfies Visit,
    ];
  });
}
