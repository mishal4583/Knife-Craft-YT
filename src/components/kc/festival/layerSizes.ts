import type { FoodId } from "../../../game/festival/types";
import { LAYERS, artId, type LayerId } from "./festivalArt";
import { FOOD_LOOKS, type Look, type Shape } from "./foodLooks";
import { PAINTED_LAYERS } from "./paintedArt";

/** How tall a layer is in the plate's 400-wide square, and how far it raises what is stacked on it. */
export type LayerSize = { height: number; thick: number };

/** The drawn layers' sizes (the Burger's painted layers' are festivalArt.ts LAYERS). */
const BASES: Partial<Record<Shape, LayerSize>> = {
  flat: { height: 196, thick: 22 },
  slice: { height: 196, thick: 38 },
  plate: { height: 196, thick: 20 },
  bowl: { height: 224, thick: 52 },
  board: { height: 170, thick: 18 },
};
const FLAT: ReadonlySet<Shape> = new Set<Shape>([
  "rounds",
  "rings",
  "leaves",
  "shreds",
  "beads",
  "crumbs",
  "bottle",
]);

export const isBaseShape = (shape: Shape) => shape in BASES;

export const layerSize = (look: Look): LayerSize =>
  BASES[look.shape] ??
  (FLAT.has(look.shape) ? { height: 150, thick: 15 } : { height: 160, thick: 34 });

/** A food's size on a plate: the Burger kit's, a painted layer's own height, or the drawn shape's. */
export const sizeOf = (id: FoodId): LayerSize => {
  const from = artId(id); // (a look-alike is as tall as the picture it borrows)
  if (from in LAYERS) return LAYERS[from as LayerId];
  const drawn = layerSize(FOOD_LOOKS[id]!);
  const height = PAINTED_LAYERS[from];
  return height === undefined ? drawn : { height, thick: drawn.thick };
};

/**
 * THE PAINTED PLATES AND BOWLS are each seen from its own angle, so food rests on each in its own place. `lift` is how far above the base's
 * middle the first thing lies (a bowl's rice is near its rim, a cake stand's plate is high on its foot); `rise` is how much of its own thickness
 * each later thing is raised (a flat pizza hardly rises, a sandwich almost like a burger). A base not listed here stacks like the Burger's.
 */
export const PAINTED_BASES: Readonly<Record<string, { lift: number; rise: number }>> = {
  dough: { lift: 2, rise: 0.12 },
  toast: { lift: 22, rise: 0.8 },
  "breakfast-plate": { lift: 0, rise: 0.45 },
  flatbread: { lift: 6, rise: 0.45 },
  "rice-bowl": { lift: 62, rise: 0.4 },
  "salad-bowl": { lift: 24, rise: 0.4 },
  "bbq-board": { lift: 4, rise: 0.4 },
  "pasta-bowl": { lift: 16, rise: 0.4 },
  "rice-plate": { lift: 10, rise: 0.45 },
  "cake-plate": { lift: 78, rise: 0.5 },
  // (look-alikes rest food where the plate they borrow does)
  tortilla: { lift: 6, rise: 0.45 },
  "fine-plate": { lift: 0, rise: 0.45 },
  "champion-plate": { lift: 0, rise: 0.45 },
};

/** Where each layer's middle lies above the base's, bottom to top; `spread` holds the layers apart. */
export function stackCentres(ids: readonly FoodId[], spread = 1): number[] {
  const base = ids[0] === undefined ? undefined : PAINTED_BASES[ids[0]];
  return ids.reduce<number[]>((done, id, i) => {
    if (i === 0) return [0];
    if (base && i === 1) return [0, base.lift];
    const step = ((sizeOf(ids[i - 1]!).thick + sizeOf(id).thick) / 2) * spread * (base?.rise ?? 1);
    return done.concat(done[i - 1]! + step);
  }, []);
}
