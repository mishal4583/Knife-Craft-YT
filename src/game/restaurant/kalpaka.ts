/**
 * THE KALPAKA TREE (developer 2026-12-28, their picture `art-source/kalpaka-tree/reference.png`): the wish-giving tree in the front courtyard of the Restaurant map.
 *
 * Decoration only: it gives no money, prize, Hype or Reputation, asks for nothing and carries no ad (it is a sacred tree to many players). Thirteen lamps hang on it, one for
 * each chapter of the campaign, lit when that chapter is finished. DERIVED from `levelProgress` on every read: nothing is saved.
 */
import type { SaveData } from "../SaveManager";
import { LEVELS } from "../levels/levelDefinitions";
import { isChapterComplete, isCompleted } from "../levels/LevelManager";
import { CAMPAIGN_150_CHAPTERS } from "../levels/campaignSelection";

export const KALPAKA_LAMPS = CAMPAIGN_150_CHAPTERS.length;

export type KalpakaState = {
  /** Lamps lit: chapters finished. */
  lit: number;
  /** Services still to finish for the next lamp; 0 when all are lit. */
  toNext: number;
};

export function kalpakaState(save: Pick<SaveData, "levelProgress">): KalpakaState {
  const progress = save.levelProgress;
  let lit = 0;
  let toNext = 0;
  for (let chapter = 1; chapter <= KALPAKA_LAMPS; chapter++) {
    if (isChapterComplete(chapter, progress)) lit++;
    else if (!toNext)
      toNext = LEVELS.filter((l) => l.chapter === chapter && !isCompleted(l.id, progress)).length;
  }
  return { lit, toNext };
}

/** Where each lamp's cord starts, in % of the tree picture's width and height (`public/kalpaka/tree.webp`), in the order they light up: spread over the whole tree from the first. */
export const KALPAKA_LAMP_SPOTS: readonly (readonly [number, number])[] = [
  [35, 14],
  [77, 39.5],
  [24, 43.5],
  [61, 12],
  [93.5, 34],
  [48.5, 19.5],
  [8.5, 33],
  [68, 43],
  [21, 21],
  [85, 37],
  [31.5, 43],
  [71, 23],
  [16, 41],
];

/** The silk tassels, the same way. */
export const KALPAKA_TASSEL_SPOTS: readonly (readonly [number, number])[] = [
  [12.3, 39.5],
  [28, 43],
  [73, 42],
  [81.5, 38.5],
];

/**
 * WHERE THE TREE STANDS (RULE CHANGE, developer 2026-12-31: "it feels like the tree is on top of the flower section, move the tree a little towards the empty space in front"): its round stone
 * bed lies on the bare paving, in front of the flower boxes and behind the planters at the picture's front edge. In % of the map picture. Two upright maps have a lantern standing further in, so
 * there the tree stands further back.
 */
export type KalpakaPlace = { left: number; bottom: number; width: number };
const WIDE: KalpakaPlace = { left: 66.6, bottom: 1.4, width: 11 };
const TALL: KalpakaPlace = { left: 5, bottom: 9.7, width: 25 };
const TALL_AT: Readonly<Record<string, KalpakaPlace>> = {
  "flourishing-cafe": { ...TALL, bottom: 11.6 },
  grand: { ...TALL, bottom: 11 },
};
export const kalpakaPlace = (wide: boolean, stage: string): KalpakaPlace =>
  wide ? WIDE : (TALL_AT[stage] ?? TALL);

/** The bed's picture (tree-bed.webp, 480 x 219) in % of the tree's own frame (1000 x 817), its middle under the trunk. */
export const KALPAKA_BED = { left: 4.5, top: 63, width: 82 } as const;
