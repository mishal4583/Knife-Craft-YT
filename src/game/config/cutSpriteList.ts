/**
 * The list of the cutting screen's painted effect sprites (developer 2026-12-15) and the pick of a juice colour. No Phaser here, so the QA suites can read it; the player is `scenes/cutSprites.ts`.
 */

/** Every effect and how many frames it has. The file of frame `n` (1-based) is `<set>-<n>.webp`. */
export const CUT_SPRITES = {
  "slash-white": 4,
  "slash-gold": 4,
  "impact-star": 4,
  "impact-boom": 4,
  "ring-shock": 3,
  "juice-splat-red": 3,
  "juice-splat-green": 3,
  "juice-splat-orange": 3,
  "juice-splat-yellow": 3,
  "juice-splat-purple": 3,
  "juice-splat-white": 3,
  "speed-lines": 3,
  lightning: 3,
  "ice-shard": 3,
  "heart-pop": 3,
  "star-pop": 3,
  "crown-pop": 2,
  "ribbon-sparkle": 3,
} as const;

export type CutSpriteSet = keyof typeof CUT_SPRITES;

/** The six juice colours the pack has, with the colour each stands for (to find the nearest to a food's own juice). */
export const JUICE_SETS = [
  { set: "juice-splat-red", rgb: 0xd8232a },
  { set: "juice-splat-green", rgb: 0x6cbd2c },
  { set: "juice-splat-orange", rgb: 0xf28a1c },
  { set: "juice-splat-yellow", rgb: 0xf4cf2a },
  { set: "juice-splat-purple", rgb: 0x8a3fb5 },
  { set: "juice-splat-white", rgb: 0xf4f0e6 },
] as const satisfies readonly { set: CutSpriteSet; rgb: number }[];

/** The splash set nearest to a juice colour (so a tomato bleeds red, a cucumber green, an onion white). */
export function juiceSetFor(color: number): CutSpriteSet {
  const r = (color >> 16) & 255;
  const g = (color >> 8) & 255;
  const b = color & 255;
  let best: CutSpriteSet = JUICE_SETS[0].set;
  let bestD = Infinity;
  for (const j of JUICE_SETS) {
    const d =
      (r - ((j.rgb >> 16) & 255)) ** 2 + (g - ((j.rgb >> 8) & 255)) ** 2 + (b - (j.rgb & 255)) ** 2;
    if (d < bestD) {
      bestD = d;
      best = j.set;
    }
  }
  return best;
}

/** How far (squared RGB distance) a juice colour may be from a painted splash colour and still use that splash. */
const JUICE_NEAR = 6000;

/**
 * The splash for a food's juice: the nearest painted colour when the food's own is close to one (a tomato bleeds red, a cucumber green), else the WHITE splash tinted
 * to the food's colour (developer 2026-12-15, a mushroom splashed bright green because green was merely the nearest of six: its juice is brown).
 */
export function juiceStyleFor(color: number): { set: CutSpriteSet; tint?: number } {
  const set = juiceSetFor(color);
  const rgb = JUICE_SETS.find((j) => j.set === set)!.rgb;
  const d =
    (((color >> 16) & 255) - ((rgb >> 16) & 255)) ** 2 +
    (((color >> 8) & 255) - ((rgb >> 8) & 255)) ** 2 +
    ((color & 255) - (rgb & 255)) ** 2;
  return d <= JUICE_NEAR ? { set } : { set: "juice-splat-white", tint: color };
}
