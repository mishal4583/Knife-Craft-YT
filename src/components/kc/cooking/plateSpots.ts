import type { CookRecipe, CookStep } from "@/game/cooking/cookLine";
import { pictureOf, portionsOf } from "@/game/cooking/cookLine";
import type { FinishMove } from "@/game/cooking/finishing";

/**
 * WHERE EVERY PIECE LIES ON THE PLATE (RULE CHANGE, developer 2026-12-31: "drop on the plate and that too together, but not every piece stick together like a ball, few pieces
 * can stick together"). A tray that is tipped out does not land in a heap and not in even rows either: most pieces land in twos and threes that touch, some alone, with
 * plate showing between them. So the plate is filled with small groups (a clustered scatter: evenly spread middles, each with one to three pieces of ONE food round it), and
 * the groups of the foods are mixed. The finished dish is its own painting (stoveDraw.ts), so nothing has to move into place. Pure and the same every time.
 * Places and sizes are parts of the plate's width (x) and height (y), from its middle.
 */
export type Spot = {
  step: number;
  look: string;
  /** Which of its pictures, and which of the step's portions it belongs to. */
  n: number;
  portion: number;
  x: number;
  y: number;
  /** Part of the plate's width. */
  size: number;
  turn: number;
  /** 0-1: how late it leaves the tray, against the others of its tray. */
  late: number;
};

const noise = (a: number, b: number, c: number) => {
  const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return v - Math.floor(v);
};
/** Small things: a little of them, over everything. */
const LITTLE =
  /^(garlic|ginger|chilli|springonion|basil|parsley|cilantro|butter|onion-chopped)(-|$)/;
/** Whole round slices, and slices of meat: the biggest things on their plate. */
const ROUND = /^(tomato|cucumber|mozzarella|orange|eggplant|zucchini|beetroot|kiwi)$/;
const MEAT = /^(chicken|steak|salmon)-slice$/;
/** A dish that has something else gets a few wedges of lemon only. */
const WEDGE = /^(lemon|lime)$/;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));
/** How far from the middle a piece may lie, so that it stays inside the rim. */
const REACH = { x: 0.36, y: 0.34 } as const;
/** How much of the plate the food covers (its pieces lie over each other a little; a bowl shows its soup). */
const COVER = { plate: 1.05, bowl: 0.6 } as const;
/** How far apart the pieces of one little group lie, in parts of a piece. */
const TOUCH = 0.62;
/** The same for pieces of two groups: they come to rest beside each other. */
const REST = 0.8;
const inRim = (x: number, y: number): [number, number] => {
  const out = Math.max(1, Math.hypot(x / REACH.x, y / REACH.y));
  return [x / out, y / out];
};

export function plateSpots(
  recipe: CookRecipe,
  move: FinishMove,
  sizeOf: (look: string) => number,
  /** The plate's height against its width. */
  ratio: number,
): readonly Spot[] {
  const foods = recipe.steps.flatMap((s: CookStep, step) => {
    if (s.kind === "basic") return [];
    const look = pictureOf(s);
    const little = LITTLE.test(look);
    const by = ROUND.test(look) ? 1.4 : MEAT.test(look) ? 1.5 : little ? 0.9 : 1.1;
    return [
      { step, look, little, size: Math.min(0.27, sizeOf(look) * by), portions: portionsOf(s) },
    ];
  });
  // (a plate of nothing but herbs or garlic is covered with them)
  const some = foods.some((f) => !f.little);
  const main = foods.filter((f) => (some ? !f.little : true));
  const cover = (move === "stir" ? COVER.bowl : COVER.plate) / Math.max(1, main.length);
  const area = Math.PI * REACH.x * REACH.y * ratio;
  const groups = foods.map((f) => {
    const full = Math.round((area * cover) / (f.size * f.size * 0.6));
    const count =
      f.look === "butter"
        ? 1
        : f.little && some
          ? 7
          : WEDGE.test(f.look) && main.length > 1
            ? 3
            : Math.max(5, f.portions, Math.min(22, full));
    // twos and threes, now and then one alone
    const sizes: number[] = [];
    for (let left = count, k = 0; left > 0; k++) {
      const many = f.little && some ? 1 : Math.min(left, [2, 3, 1, 2, 3, 2][(k + f.step) % 6]!);
      sizes.push(many);
      left -= many;
    }
    return { f, sizes };
  });
  // the groups of all foods take their turns, so that each food is found all over the plate
  const row = groups
    .flatMap(({ f, sizes }) =>
      sizes.map((many, k) => ({ f, many, k, at: (k + 0.5) / sizes.length + f.step * 0.013 })),
    )
    .sort((a, b) => a.at - b.at);
  const nth = new Map<number, number>();
  const made = row.flatMap(({ f, many, k }, i) => {
    const r = Math.sqrt((i + 0.5) / row.length);
    // (each food goes round the plate by itself: a food of a few pieces must not land on one side)
    const a = k * GOLDEN + f.step * 1.3 + (noise(f.step, k, 1) - 0.5) * 0.7;
    const middle = { x: Math.cos(a) * r * REACH.x, y: Math.sin(a) * r * REACH.y };
    const start = noise(f.step, k, 2) * Math.PI * 2;
    return Array.from({ length: many }, (_, j) => {
      const n = nth.get(f.step) ?? 0;
      nth.set(f.step, n + 1);
      const away = many === 1 ? 0 : f.size * TOUCH * (0.85 + noise(f.step, n, 3) * 0.3);
      const b = start + (j / many) * Math.PI * 2 + (noise(f.step, n, 4) - 0.5) * 0.8;
      let x = middle.x + (Math.cos(b) * away) / 1.6;
      let y = middle.y + (Math.sin(b) * away) / (1.6 * ratio);
      [x, y] = inRim(x, y);
      return {
        group: i,
        step: f.step,
        look: f.look,
        n,
        portion: n % f.portions,
        x,
        y,
        size: f.size * (0.92 + noise(f.step, n, 6) * 0.14),
        turn: (noise(f.step, n, 5) - 0.5) * 2.4,
        // (a group lands together)
        late: noise(f.step, k, 7) * 0.8 + noise(f.step, n, 8) * 0.2,
      };
    });
  });
  // they come to rest: pieces of different groups that landed on each other slide apart a little (what fell together stays together)
  for (let turn = 0; turn < 14; turn++)
    for (let i = 1; i < made.length; i++)
      for (let j = 0; j < i; j++) {
        const [p, o] = [made[i]!, made[j]!];
        const [dx, dy] = [p.x - o.x || 0.001, (p.y - o.y) * ratio];
        const apart = Math.hypot(dx, dy);
        const want = ((p.size + o.size) / 2) * (p.group === o.group ? TOUCH : REST);
        if (apart >= want) continue;
        const by = ((want - apart) / apart) * 0.3;
        [p.x, p.y] = inRim(p.x + dx * by, p.y + (dy * by) / ratio);
        [o.x, o.y] = inRim(o.x - dx * by, o.y - (dy * by) / ratio);
      }
  return made.map(({ group: _, ...spot }): Spot => spot);
}
