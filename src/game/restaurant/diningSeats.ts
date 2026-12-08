/**
 * THE CHAIRS OF THE DINING ROOMS (developer 2026-12-08: "customer sitting not arranged properly for all screens"). The chairs are part of each
 * painting, so a seated guest must be put on a REAL chair of that painting and cut where the painting would hide them: along the top of the chair
 * back (a chair in front of the table), the table's far edge (a chair behind it) or the seat (a side chair). Before this, every room was treated as
 * "one chair on each side", which is true of the upright maps and of the first two wide pictures only: the other wide rooms have their chairs on
 * the diagonals (rooms 3, 4, 6) or two in front and two behind (room 5), and guests were drawn in the gaps and on top of the chair backs.
 *
 * Measured on a grid over every painting, in percent of the picture. Pure; presentation only (no order, stock, money or save reads this).
 */
import type { KitchenMapArtStage } from "../kitchen/kitchenMapArt";
import type { Slot } from "./guestWalk";

export type SeatPoint = { x: number; y: number };
/** Which way the sitter looks: "up" = their back to us (a chair in front of the table), "down" = facing us (behind it), "r" / "l" = a side chair. */
export type Facing = "up" | "down" | "r" | "l";
export type Chair = {
  facing: Facing;
  /** The middle of the chair. */
  x: number;
  /** The line the guest is cut along, left to right: nothing of them is drawn below it. */
  edge: readonly (readonly [number, number])[];
};
export type DiningTable = {
  /** In the order a party fills them. */
  chairs: readonly [Chair, Chair, Chair, Chair];
  /** The table top: its middle and half size (where the plates lie). */
  top: { x: number; y: number; rx: number; ry: number };
};

/** The picture's width over its height. */
export const WIDE_ASPECT = 16 / 9;
export const TALL_ASPECT = 2 / 3;

/** How wide one cell of a person's sheet is drawn, percent of the picture's width: people are sized by the furniture of their room. */
export const WIDE_CELL: Readonly<Record<KitchenMapArtStage, number>> = {
  humble: 11,
  growing: 10.6,
  established: 10,
  "neighborhood-cafe": 8.8,
  "flourishing-cafe": 9.6,
  grand: 8.4,
};
/** The upright maps are all drawn to one scale. */
export const TALL_CELL = 10.4;

/** Where the cut line lies in a person's cell (0 top, 1 bottom): the sheets draw the head at 0.125 and the feet at 0.925. */
const CUT_ROW: Readonly<Record<Facing, number>> = { up: 0.52, down: 0.56, r: 0.58, l: 0.58 };
/** The profile cells draw the figure beside the middle of the cell: moved onto the chair by this share of the cell. */
const SIDE_SHIFT: Readonly<Record<Facing, number>> = { up: 0, down: 0, r: 0.09, l: -0.09 };
/** A guest walks to this far below the cut line (share of the cell's height), where an adult sits down without moving. */
const SPOT_BELOW_CUT = 0.33;

/**
 * Where each guest's head starts in their own cell (pixels of 160, measured on public/people/<id>/a.webp): [sitting facing us, in
 * profile]. Some sheets draw the sitting figure low (half a body, or cross-legged), so that guest was nearly hidden behind the chair
 * line (developer 2026-12-08). A NEW guest look needs its two numbers here (dining-seats-qa G1).
 */
export const SEATED_HEAD: Readonly<Record<string, readonly [number, number]>> = {
  mara: [31, 33],
  tobias: [81, 47],
  priya: [36, 38],
  oscar: [46, 46],
  lena: [31, 41],
  diego: [35, 45],
  yuki: [27, 31],
  amir: [40, 42],
  rosa: [30, 35],
  felix: [35, 41],
  sana: [39, 40],
  noah: [42, 53],
  "office-f": [32, 38],
  "office-m": [32, 38],
  "student-f": [53, 46],
  "student-m": [46, 60],
  "tourist-f": [28, 28],
  "tourist-m": [38, 41],
  "sporty-m": [47, 43],
  "elder-f2": [35, 41],
  "international-tourist-f": [35, 35],
  "international-tourist-m": [34, 35],
  "food-blogger-f": [35, 36],
  "food-blogger-m": [34, 34],
  businessman: [35, 35],
  "affluent-diner-f": [32, 33],
  "family-mother": [36, 36],
  "family-father": [32, 32],
  "family-child": [29, 29],
};
/** At least this share of the cell shows between the top of a seated guest's head and the chair's line. */
export const SEATED_SHOWS = 0.32;

/** How far (share of the cell) a low sitting picture is drawn higher; the cut stays on the chair. A back view needs none. */
export function seatedLift(look: string, facing: Facing): number {
  const head = SEATED_HEAD[look];
  if (!head || facing === "up") return 0;
  const row = head[facing === "down" ? 0 : 1] / 160;
  return Math.max(0, row - (CUT_ROW[facing] - SEATED_SHOWS));
}

/** The height of the cut line at `x`. */
export function edgeY(edge: Chair["edge"], x: number): number {
  const first = edge[0]!;
  if (x <= first[0]) return first[1];
  for (let i = 1; i < edge.length; i++) {
    const [ax, ay] = edge[i - 1]!;
    const [bx, by] = edge[i]!;
    if (x <= bx) return ay + ((by - ay) * (x - ax)) / (bx - ax || 1);
  }
  return edge[edge.length - 1]![1];
}

/** Where a guest of this chair walks to, and sits (their feet, picture percent). */
export function chairSpot(chair: Chair, cell: number, aspect: number): SeatPoint {
  return { x: chair.x, y: edgeY(chair.edge, chair.x) + SPOT_BELOW_CUT * cell * aspect };
}

/**
 * How the seated figure is drawn inside the cell that stands at `spot`: moved (percent of the cell) and cut along the chair's line.
 * `scale` is the look's own size (a child is smaller, and is raised so their head still shows over the chair).
 */
export function seatedFit(
  chair: Chair,
  spot: SeatPoint,
  cell: number,
  aspect: number,
  scale = 1,
  lift = 0,
): { dx: number; dy: number; clip: [number, number][] } {
  const w = cell * scale;
  const h = w * aspect;
  // The standing cell: centred on the spot, its feet a little under it (people.css `.guest-sprite`).
  const standLeft = spot.x - w / 2;
  const standTop = spot.y + 0.0753 * cell * aspect - 0.925 * h;
  const left = chair.x - w / 2 + SIDE_SHIFT[chair.facing] * w;
  const top = edgeY(chair.edge, chair.x) - (CUT_ROW[chair.facing] + lift) * h;
  const pt = ([x, y]: readonly [number, number]): [number, number] => [
    ((x - left) / w) * 100,
    ((y - top) / h) * 100,
  ];
  const line = chair.edge.map(pt);
  const first = line[0]!;
  const last = line[line.length - 1]!;
  return {
    dx: ((left - standLeft) / w) * 100,
    dy: ((top - standTop) / h) * 100,
    clip: [[-50, -50], [150, -50], [150, last[1]], ...[...line].reverse(), [-50, first[1]]],
  };
}

type Edge = [number, number][];
/** A level line across a chair `w` wide, its ends dropped by `drop` (a rounded chair back). */
const flat = (x: number, w: number, y: number, drop = 0): Edge => [
  [x - w / 2, y + drop],
  [x - w / 4, y],
  [x + w / 4, y],
  [x + w / 2, y + drop],
];
/** The back of a chair set at 45 degrees: high at the outer corner, lower toward the middle of the table. `side` -1 = the left chair. */
const angled = (x: number, w: number, outer: number, inner: number, side: -1 | 1): Edge => {
  const low = outer + (inner - outer) * 0.65;
  const pts: Edge = [
    [-w / 2, outer + 0.3],
    [-w / 5, outer],
    [w / 5, outer + (inner - outer) * 0.45],
    [w / 2, low],
  ];
  return (side < 0 ? pts : pts.map(([a, b]) => [-a, b] as [number, number]).reverse()).map(
    ([a, b]) => [x + a, b],
  );
};
const chair = (facing: Facing, x: number, edge: Edge): Chair => ({ facing, x, edge });

/** One front chair, the one behind and the two sides (the upright maps, and wide rooms 1 and 2). Heights are picture percent. */
const cross = (c: {
  front: { x: number; w: number; y: number; drop: number };
  back: { x: number; w: number; y: number };
  side: { left: number; right: number; w: number; y: number };
}): DiningTable["chairs"] => [
  chair("up", c.front.x, flat(c.front.x, c.front.w, c.front.y, c.front.drop)),
  chair("down", c.back.x, flat(c.back.x, c.back.w, c.back.y)),
  chair("r", c.side.left, flat(c.side.left, c.side.w, c.side.y)),
  chair("l", c.side.right, flat(c.side.right, c.side.w, c.side.y)),
];

/** Four chairs on the diagonals (wide rooms 3, 4 and 6): two with their backs to us, two behind the table. Offsets from the cloth's centre. */
const diagonal = (
  cx: number,
  cy: number,
  d: { front: number; back: number; w: number; outer: number; inner: number; far: number },
): DiningTable["chairs"] => {
  const front = (side: -1 | 1) =>
    chair(
      "up",
      cx + side * d.front,
      angled(cx + side * d.front, d.w, cy + d.outer, cy + d.inner, side),
    );
  const back = (side: -1 | 1) =>
    chair("down", cx + side * d.back, flat(cx + side * d.back, d.w + 1, cy + d.far));
  return [front(-1), back(1), back(-1), front(1)];
};

/**
 * A table of the wide dining picture, from the centre of its cloth as `serviceFloor.ts` and `ambientDiners.ts` measure it. Every table of a
 * room is the same furniture.
 */
export function wideTable(stage: KitchenMapArtStage, cx: number, cy: number): DiningTable {
  const top = (dy: number, rx: number, ry: number) => ({ x: cx, y: cy + dy, rx, ry });
  switch (stage) {
    case "humble":
      return {
        top: top(-1.2, 4, 4.4),
        chairs: cross({
          front: { x: cx + 0.45, w: 4.2, y: cy + 3.4, drop: 0.35 },
          back: { x: cx - 0.6, w: 5, y: cy - 5.8 },
          side: { left: cx - 5.7, right: cx + 5.8, w: 5, y: cy + 3.1 },
        }),
      };
    case "growing":
      return {
        top: top(-1, 3, 3.6),
        chairs: cross({
          front: { x: cx, w: 3.8, y: cy + 3.7, drop: 0.35 },
          back: { x: cx, w: 5, y: cy - 4.2 },
          side: { left: cx - 5.1, right: cx + 5.1, w: 5, y: cy + 1.6 },
        }),
      };
    case "established":
      return {
        top: top(1.9, 4.2, 4.2),
        chairs: diagonal(cx, cy, { front: 5, back: 5.3, w: 3, outer: 3.5, inner: 6, far: 1 }),
      };
    case "neighborhood-cafe":
      return {
        top: top(-0.8, 3.2, 3),
        chairs: diagonal(cx, cy, {
          front: 3,
          back: 3.6,
          w: 2.6,
          outer: 1.2,
          inner: 3.6,
          far: -1.2,
        }),
      };
    case "flourishing-cafe":
      return {
        // six chairs: two in front and two behind are used
        top: top(0.3, 3.6, 2.4),
        chairs: [
          chair("up", cx - 2.1, flat(cx - 2.1, 2.9, cy + 3.5, 0.2)),
          chair("down", cx + 2.3, flat(cx + 2.3, 5, cy - 2)),
          chair("down", cx - 2.7, flat(cx - 2.7, 5, cy - 2)),
          chair("up", cx + 2.25, flat(cx + 2.25, 2.9, cy + 3.5, 0.2)),
        ],
      };
    default:
      return {
        top: top(0.1, 2.8, 2.2),
        chairs: diagonal(cx, cy, {
          front: 3.3,
          back: 3.35,
          w: 2.4,
          outer: 0.9,
          inner: 2.8,
          far: -1.9,
        }),
      };
  }
}

/** The two front tables of each upright map: middle, top of the front chair, the table's far edge, how far the side chairs stand, their seat. */
const TALL_TABLES: Readonly<Record<KitchenMapArtStage, readonly [TallTableAt, TallTableAt]>> = {
  humble: [
    [42, 71.8, 66.3, 5.5, 70.1],
    [70.2, 71.8, 66.3, 5.4, 70.1],
  ],
  growing: [
    [55.5, 73.3, 68.1, 5.7, 71.4],
    [67.5, 62.2, 57.6, 5.1, 60.6],
  ],
  established: [
    [44.6, 72.8, 68.1, 5.3, 71.5],
    [68, 72.8, 68.1, 5.2, 71.5],
  ],
  "neighborhood-cafe": [
    [41.9, 73.2, 68.7, 5.3, 71.6],
    [75.8, 73.2, 68.7, 5.5, 71.6],
  ],
  "flourishing-cafe": [
    [43.1, 72.1, 67, 5.9, 70.9],
    [67.4, 72.1, 67, 6, 70.9],
  ],
  grand: [
    [42.25, 75.9, 72.3, 5.1, 75],
    [71.2, 75.9, 72.3, 5.1, 75],
  ],
};
type TallTableAt = readonly [x: number, front: number, far: number, side: number, seat: number];

export function tallTable(stage: KitchenMapArtStage, index: 0 | 1): DiningTable {
  const [x, front, far, side, seat] = TALL_TABLES[stage][index];
  return {
    top: { x, y: (far + front) / 2 - 0.25, rx: 3.6, ry: (front - far) / 2 - 0.2 },
    chairs: cross({
      front: { x, w: 4.2, y: front, drop: 0.25 },
      back: { x, w: 6, y: far },
      side: { left: x - side, right: x + side, w: 6, y: seat },
    }),
  };
}

/**
 * One chair on its own, for the other diners: a back table of a room is often other furniture than its front ones, so each of those is measured
 * by itself. `back`: seen from behind, the top of the chair back; `angled`: the same on a chair set at 45 degrees (`side` -1 left of its table);
 * `side`: a side chair, the height of its seat.
 */
export type LoneChair =
  | { kind: "back"; x: number; y: number; w: number }
  | { kind: "angled"; x: number; w: number; outer: number; inner: number; side: -1 | 1 }
  | { kind: "side"; x: number; y: number; side: -1 | 1 };

export function loneChair(c: LoneChair): Chair {
  if (c.kind === "back") return chair("up", c.x, flat(c.x, c.w, c.y, 0.3));
  if (c.kind === "angled") return chair("up", c.x, angled(c.x, c.w, c.outer, c.inner, c.side));
  return chair(c.side < 0 ? "r" : "l", c.x, flat(c.x, 5, c.y));
}

// ---------------------------------------------------------------------------------------------------------------------------------------
// THE RESTAURANT MAP AND THE SECOND FLOOR. Other paintings (the wide map plans, both Second Floors), and the upright map's other tables. The
// walkers keep their routes (guestWalk.ts, floorLife.ts); once they sit, the figure is drawn here, on the painted chair.

/** A seated guest on a map: their chair, and the person size and picture shape of that plan. */
export type MapSeat = { chair: Chair; cell: number; aspect: number };

/** Which way the sitter looks, the chair's middle and the height of the line they are cut along. */
type Mark = readonly [facing: Facing, x: number, y: number];
const marked = ([facing, x, y]: Mark, w: number): Chair => chair(facing, x, flat(x, w, y));

/** The wide map plans: per table (guestWalk.ts `STAGE_TABLES_WIDE`) the chairs it really has, as offsets from its centre. */
const MAP_WIDE: Readonly<Record<KitchenMapArtStage, readonly Partial<Record<Slot, Mark>>[]>> = {
  humble: [
    { top: ["down", 0, -1.3], left: ["r", -3, 2.7], right: ["l", 3.1, 2.7] },
    { top: ["down", -0.2, -1.7], left: ["r", -3.1, 2.7], right: ["l", 3.6, 2.7] },
    { top: ["down", -0.15, -2.6], left: ["r", -3.2, 1.6], right: ["l", 3.5, 1.6] },
  ],
  growing: [
    {
      bottom: ["up", 0, 2.1],
      top: ["down", 0, -3.6],
      left: ["r", -3.5, 0.4],
      right: ["l", 3.6, 0.4],
    },
    {
      bottom: ["up", 0.5, 3],
      top: ["down", 0.4, -2.8],
      left: ["r", -3.4, 1.1],
      right: ["l", 4.1, 1.1],
    },
    {
      bottom: ["up", -3.1, 2.1],
      right: ["up", 3.4, 2.1],
      left: ["down", -3.1, -1.1],
      top: ["down", 3.1, -1.1],
    },
  ],
  established: [
    {
      bottom: ["up", -3.1, 1.6],
      right: ["up", 3, 1.6],
      left: ["r", -3.7, 0],
      top: ["down", 0, -3.6],
    },
    {
      bottom: ["up", -2.6, 2.5],
      right: ["up", 3.1, 2.5],
      left: ["r", -3.1, 1.3],
      top: ["l", 3.8, 1.3],
    },
    {
      bottom: ["up", -2.7, 2.5],
      right: ["up", 2.7, 2.5],
      left: ["r", -3.4, 1.3],
      top: ["l", 3.4, 1.3],
    },
  ],
  "neighborhood-cafe": [
    { bottom: ["up", -0.3, 1.6], left: ["r", -3.6, 1.1], right: ["l", 3.2, 1.1] },
    { bottom: ["up", -0.2, 3.1], left: ["r", -3.5, 2.2], right: ["l", 3.3, 2.2] },
    {
      bottom: ["r", -2.9, 2.2],
      right: ["l", 2.7, 2.2],
      left: ["r", -2.8, -0.3],
      top: ["l", 2.7, -0.3],
    },
    { bottom: ["r", -3, 2.1], right: ["l", 3, 2.1], left: ["r", -3, -0.4], top: ["l", 3, -0.4] },
  ],
  "flourishing-cafe": [
    {
      bottom: ["up", 0.2, 2],
      top: ["down", 0, -2],
      left: ["r", -3.3, 0.9],
      right: ["l", 3.4, 0.9],
    },
    { left: ["r", -3.1, 2.7], right: ["l", 3.1, 2.7] },
    { left: ["r", -3.4, 0.9], right: ["l", 3.4, 0.9] },
    { bottom: ["up", -1.6, 3.2], left: ["r", -3.7, 1.6], right: ["l", 3.8, 1.6] },
  ],
  grand: [
    { left: ["r", -2.6, 1], right: ["l", 2.7, 1] },
    { left: ["r", -3.1, 0.8], right: ["l", 2.3, 0.8] },
    {
      bottom: ["up", -0.9, 1.1],
      right: ["up", 2.1, 1.1],
      left: ["r", -2.4, 0.6],
      top: ["l", 2.5, 0.6],
    },
    { left: ["r", -2.6, 2], right: ["l", 2.4, 2] },
    {},
    {},
    {},
    {
      bottom: ["up", -1.1, 1.4],
      top: ["down", -0.1, -1.4],
      left: ["r", -2.6, 0.2],
      right: ["l", 2.3, 0.2],
    },
  ],
};
const MAP_WIDE_CELL: Readonly<Record<KitchenMapArtStage, number>> = {
  humble: 4.4,
  growing: 4.4,
  established: 4.4,
  "neighborhood-cafe": 4,
  "flourishing-cafe": 4,
  grand: 3.8,
};
/** On an upright map every table is the furniture of its first party table: the map centre (guestWalk.ts) that table was measured around. */
const MAP_TALL_AT: Readonly<Record<KitchenMapArtStage, SeatPoint>> = {
  humble: { x: 42, y: 69 },
  growing: { x: 55, y: 70.8 },
  established: { x: 44.5, y: 69.5 },
  "neighborhood-cafe": { x: 42, y: 70.3 },
  "flourishing-cafe": { x: 43, y: 70 },
  grand: { x: 42.5, y: 72 },
};

/** The painted chair of a map table's `slot`, or null: that table has no such chair, so nobody is sent to sit there. */
export function mapSeat(
  stage: KitchenMapArtStage,
  wide: boolean,
  table: number,
  slot: Slot,
  at: SeatPoint,
): MapSeat | null {
  if (wide) {
    const mark = MAP_WIDE[stage][table]?.[slot];
    if (!mark) return null;
    const [facing, dx, dy] = mark;
    return {
      chair: marked([facing, at.x + dx, at.y + dy], 2.4),
      cell: MAP_WIDE_CELL[stage],
      aspect: WIDE_ASPECT,
    };
  }
  const order: Readonly<Record<Slot, 0 | 1 | 2 | 3>> = { bottom: 0, top: 1, left: 2, right: 3 };
  const c = tallTable(stage, 0).chairs[order[slot]];
  const dx = at.x - MAP_TALL_AT[stage].x;
  const dy = at.y - MAP_TALL_AT[stage].y;
  return {
    chair: {
      facing: c.facing,
      x: c.x + dx,
      edge: c.edge.map(([x, y]) => [x + dx, y + dy] as const),
    },
    cell: TALL_CELL,
    aspect: TALL_ASPECT,
  };
}

/** The Second Floor's chairs, one for each of `floorLife.ts`'s seats, in the same order. Wide: every guest takes the chair in front of a table. */
const FLOOR_WIDE: readonly Mark[] = [
  ["up", 44, 70.3],
  ["up", 56.5, 70.3],
  ["up", 44, 84.4],
  ["up", 56.5, 84.4],
  ["up", 29, 70.3],
  ["up", 71, 70.3],
  ["up", 29, 84.4],
  ["up", 71, 84.4],
  ["up", 89, 71.6],
  ["up", 89.4, 84.5],
  ["up", 11.4, 71.6],
];
/** Tall: the chairs at the sides of the tables. */
const FLOOR_TALL: readonly Mark[] = [
  ["l", 47.4, 65.8],
  ["r", 56.4, 65.8],
  ["l", 46.6, 78.3],
  ["r", 57.3, 78.3],
  ["r", 34.6, 65.8],
  ["l", 69.2, 65.8],
  ["r", 35.5, 78.3],
  ["l", 68.4, 78.3],
  ["l", 20.9, 65.8],
  ["l", 20.5, 78.5],
  ["r", 79.9, 72.3],
];
export const FLOOR_TALL_ASPECT = 941 / 1672;

export function floorSeat(wide: boolean, index: number): MapSeat | undefined {
  const mark = (wide ? FLOOR_WIDE : FLOOR_TALL)[index];
  if (!mark) return undefined;
  if (!wide) return { chair: marked(mark, 5), cell: 10, aspect: FLOOR_TALL_ASPECT };
  // The wide floor's front chairs have a back rail that dips in the middle: the sitter is cut along that curve.
  const [facing, x, y] = mark;
  const rail: Edge = [
    [x - 1.4, y],
    [x - 0.8, y + 0.9],
    [x, y + 1.1],
    [x + 0.8, y + 0.9],
    [x + 1.4, y],
  ];
  return { chair: chair(facing, x, rail), cell: 4.6, aspect: WIDE_ASPECT };
}
