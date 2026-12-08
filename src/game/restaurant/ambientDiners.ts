import type { KitchenMapArtStage } from "@/game/kitchen/kitchenMapArt";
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
