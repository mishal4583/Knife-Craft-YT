import type { CookRecipe, CookStep } from "@/game/cooking/cookLine";
import { pictureOf, portionsOf } from "@/game/cooking/cookLine";
import type { FinishMove } from "@/game/cooking/finishing";

/**
 * WHERE EVERY PIECE LIES ON THE PLATE (developer 2026-12-29: "the raw and cooked ingredients needs to match the final dish image"). Two places for each piece: where it
 * falls when it comes out of the pan or the tray, and where it lies once the player has tossed or arranged the dish; the picture glides from one to the other
 * (stoveDraw.ts `drawPlate`). There are as many pieces as the finished dish shows, so the plate is as full as its painting. Pure and the same every time.
 * Places and sizes are parts of the plate's width (x) and height (y), from its middle.
 */
export type Spot = {
  step: number;
  look: string;
  /** Which of its pictures, and which of the step's portions it belongs to. */
  n: number;
  portion: number;
  x0: number;
  y0: number;
  x: number;
  y: number;
  /** Part of the plate's width. */
  size: number;
  turn0: number;
  turn: number;
  /** Drawn in this order once it is tossed: what is at the back first. */
  z: number;
};

const noise = (a: number, b: number, c: number) => {
  const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return v - Math.floor(v);
};
/** Small things: a little of them, over everything. */
const LITTLE =
  /^(garlic|ginger|chilli|springonion|basil|parsley|cilantro|butter|onion-chopped)(-|$)/;
const MEAT = /^(chicken|steak|salmon)-(slice|cube)$/;
/** Whole round slices: the biggest thing on their plate. */
const ROUND = /^(tomato|cucumber|mozzarella|orange|eggplant|zucchini|beetroot|kiwi)$/;
/** Lemon, lime and orange lie at the side of a dish that has something else. */
const WEDGE = /^(lemon|lime)$/;
/** How far from the middle a piece may lie, so that it stays inside the rim. */
const REACH = 0.43;
const reach = (size: number, ratio: number) => ({
  rx: REACH - size * 0.42,
  ry: REACH - (size * 0.34) / ratio,
});
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

type Group = { step: number; look: string; size: number; portions: number };

/** (where a piece falls is settled at the end, when it is known how many there are: `loose`) */
const AWAY = { x: 0, y: 0 };
/**
 * AS THEY FALL (RULE CHANGE, developer 2026-12-30, "the cut pieces stick together"): loose over the whole plate, every food spread evenly through the others, so that no
 * food lies in a clump and each few pieces land apart (before, each food fell in a tight heap of its own).
 */
function loose(spots: readonly Spot[]): readonly Spot[] {
  const many = new Map<number, number>();
  spots.forEach((s) => many.set(s.step, (many.get(s.step) ?? 0) + 1));
  const nth = new Map<number, number>();
  const row = spots
    .map((s) => {
      const k = nth.get(s.step) ?? 0;
      nth.set(s.step, k + 1);
      return { s, at: (k + 0.5) / many.get(s.step)! + s.step * 0.013 };
    })
    .sort((a, b) => a.at - b.at);
  const place = new Map(
    row.map(({ s }, i) => {
      const r = Math.sqrt((i + 0.5) / row.length) * 0.35;
      return [
        s,
        { x0: Math.cos(i * GOLDEN) * r * 1.1, y0: Math.sin(i * GOLDEN) * r * 0.95 },
      ] as const;
    }),
  );
  return spots.map((s) => ({ ...s, ...place.get(s)! }));
}

/** How many pieces cover a patch, with the ones on top of them. */
const fill = (rx: number, ry: number, size: number, ratio: number) =>
  Math.max(3, Math.min(40, Math.round((Math.PI * rx * ry * ratio * 2.5) / (size * size * 0.62))));

export function plateSpots(
  recipe: CookRecipe,
  move: FinishMove,
  sizeOf: (look: string) => number,
  /** The plate's height against its width. */
  ratio: number,
): readonly Spot[] {
  const groups: Group[] = recipe.steps.flatMap((s: CookStep, step) => {
    if (s.kind === "basic") return [];
    const look = pictureOf(s);
    return [
      {
        step,
        look,
        size: Math.min(
          0.3,
          sizeOf(look) * (ROUND.test(look) ? 1.6 : LITTLE.test(look) ? 1.05 : 1.28),
        ),
        portions: portionsOf(s),
      },
    ];
  });
  const little = groups.filter((g) => LITTLE.test(g.look));
  const main = groups.filter((g) => !LITTLE.test(g.look));
  // (a plate of nothing but herbs or garlic is a heap of them)
  const big = main.length ? main : little;
  const small = main.length ? little : [];
  const spots: Spot[] = [];
  const add = (
    g: Group,
    n: number,
    at: { x: number; y: number; turn: number; z: number },
    from: { x: number; y: number },
    size = g.size,
  ) =>
    spots.push({
      step: g.step,
      look: g.look,
      n,
      portion: n % g.portions,
      x0: from.x,
      y0: from.y,
      x: at.x,
      y: at.y,
      size,
      turn0: (noise(g.step, n, 5) - 0.5) * 2.2,
      turn: at.turn,
      z: at.z,
    });
  const scatter = (g: Group, over: { x: number; y: number; rx: number; ry: number }) => {
    const count = /^(chilli|butter)/.test(g.look) ? (g.look === "butter" ? 1 : 5) : 7;
    for (let n = 0; n < count; n++) {
      const a = n * GOLDEN + g.step;
      const r = g.look === "butter" ? 0 : Math.sqrt((n + 0.5) / count) * 0.92;
      add(
        g,
        n,
        {
          x: over.x + Math.cos(a) * r * over.rx,
          y: over.y + Math.sin(a) * r * over.ry - 0.02,
          turn: (noise(g.step, n, 7) - 0.5) * 2,
          z: 500 + n,
        },
        AWAY,
        g.size * 0.88,
      );
    }
  };

  if (move === "skewer") {
    // two or three sticks, threaded in turn
    const sticks = /caprese/.test(recipe.id) ? 3 : 2;
    const each = 5;
    for (let s = 0; s < sticks; s++)
      for (let i = 0; i < each; i++) {
        const g = big[i % big.length]!;
        const n = s * each + i;
        const u = i / (each - 1) - 0.5;
        const v = (s - (sticks - 1) / 2) * (sticks === 3 ? 0.21 : 0.26);
        add(
          g,
          n,
          { x: u * 0.46 + v * 0.08, y: v - u * 0.16, turn: -0.2, z: s * 10 + i },
          AWAY,
          g.size * 0.92,
        );
      }
    small.forEach((g) => scatter(g, { x: 0, y: 0, rx: 0.26, ry: 0.24 }));
    return loose(spots);
  }

  if (move !== "arrange") {
    // one heap of everything, highest in the middle: the pieces of each food spread evenly through it
    const wedges = big.length > 1 ? big.filter((g) => WEDGE.test(g.look)) : [];
    const mixed = big.filter((g) => !wedges.includes(g));
    // (in a bowl the soup shows between them)
    const soup = move === "stir";
    mixed.forEach((g, k) => {
      const size = g.size * (soup ? 0.88 : 1);
      const full = fill(0.36, 0.36, size, ratio) * (soup ? 0.5 : 1);
      const count = Math.max(4, Math.round(full / mixed.length));
      const { rx, ry } = soup ? { rx: 0.25, ry: 0.22 } : reach(size, ratio);
      for (let n = 0; n < count; n++) {
        // (every food is spread over the whole dish by itself, so no two of one kind lie in a clump)
        const r = Math.sqrt((n + 0.35 + 0.5 * noise(g.step, n, 9)) / (count + 0.1));
        const a = n * GOLDEN + k * 2.1;
        add(
          g,
          n,
          {
            x: Math.cos(a) * r * rx,
            y: Math.sin(a) * r * ry - (1 - r) * (soup ? 0 : 0.07),
            turn: (noise(g.step, n, 7) - 0.5) * 1.9,
            // the rim first, the top of the heap last; of the rim, what is behind first
            z: (1 - r) * 60 + Math.sin(a) * r * 30 + noise(g.step, n, 8) * 30,
          },
          AWAY,
          size,
        );
      }
    });
    wedges.forEach((g, k) => wedge(g, k));
    small.forEach((g) => scatter(g, { x: 0, y: -0.02, rx: 0.3, ry: 0.28 }));
    return loose(spots);
  }

  // laid out: the meat in a fan in front, the rest in places of their own round it
  const meats = big.filter((g) => MEAT.test(g.look));
  const wedges = big.length > 1 ? big.filter((g) => WEDGE.test(g.look)) : [];
  const sides = big.filter((g) => !meats.includes(g) && !wedges.includes(g));
  const patches: { g: Group; x: number; y: number; rx: number; ry: number }[] = [];
  const places = meats.length + sides.length;
  [...sides, ...meats].forEach((g) => {
    if (MEAT.test(g.look)) {
      const k = meats.indexOf(g);
      const two = meats.length > 1;
      const alone = sides.length === 0;
      const cx = two ? (k === 0 ? -0.18 : 0.17) : alone ? 0 : -0.12;
      const cy = two && !alone ? 0.07 : 0.01;
      if (!g.look.endsWith("-slice")) {
        const rx = two ? 0.15 : alone ? 0.29 : 0.21;
        patches.push({ g, x: cx, y: cy, rx, ry: two ? 0.24 : 0.28 });
        return;
      }
      // slices, each leaning on the one behind it
      const count = two ? 4 : 5;
      for (let n = 0; n < count; n++) {
        const u = n / (count - 1) - 0.5;
        add(
          g,
          n,
          { x: cx - u * (two ? 0.1 : 0.2), y: cy + u * 0.4, turn: 0.05 - u * 0.2, z: 60 + n },
          AWAY,
          two ? 0.3 : alone ? 0.45 : 0.38,
        );
      }
      return;
    }
    const k = sides.indexOf(g);
    const only = sides.length === 1;
    if (meats.length) {
      const u = only ? 0.5 : k / (sides.length - 1);
      patches.push(
        meats.length > 1
          ? // behind two meats, from the left to the right
            { g, x: -0.2 + u * 0.4, y: -0.26, rx: only ? 0.24 : 0.13, ry: 0.13 }
          : // beside one, from the back to the front
            {
              g,
              x: 0.24 - Math.abs(u - 0.5) * 0.1,
              y: -0.24 + u * 0.48,
              rx: 0.13,
              ry: only ? 0.27 : 0.32 / sides.length,
            },
      );
      return;
    }
    if (places === 1) {
      patches.push({ g, x: 0, y: 0, ...reach(g.size, ratio) });
      return;
    }
    const a = Math.PI + (k / places) * Math.PI * 2;
    patches.push({
      g,
      x: Math.cos(a) * 0.18,
      y: Math.sin(a) * 0.18,
      rx: places === 2 ? 0.18 : 0.155,
      ry: places === 2 ? 0.29 : 0.19,
    });
  });
  patches.forEach(({ g, x, y, rx, ry }, p) => {
    const count = fill(rx, ry, g.size, ratio);
    for (let n = 0; n < count; n++) {
      const r = Math.sqrt((n + 0.5) / count) * (count === 1 ? 0 : 1);
      const a = n * GOLDEN + p;
      add(
        g,
        n,
        {
          x: x + Math.cos(a) * r * rx,
          y: y + Math.sin(a) * r * ry - (1 - r) * 0.03,
          turn: (noise(g.step, n, 7) - 0.5) * 0.7,
          z: (MEAT.test(g.look) ? 60 : p * 0.1) + (1 - r) * 10 + Math.sin(a) * r * 14,
        },
        AWAY,
      );
    }
  });
  wedges.forEach((g, k) => wedge(g, k));
  small.forEach((g) =>
    scatter(
      g,
      meats.length ? { x: -0.05, y: 0.06, rx: 0.18, ry: 0.14 } : { x: 0, y: 0, rx: 0.27, ry: 0.26 },
    ),
  );
  return loose(spots);

  function wedge(g: Group, k: number) {
    for (let n = 0; n < 2; n++)
      add(
        g,
        n,
        {
          x: 0.3 - n * 0.08 - k * 0.55,
          y: 0.14 + n * 0.13,
          turn: -0.3 + n * 0.5,
          z: 200 + n,
        },
        AWAY,
      );
  }
}
