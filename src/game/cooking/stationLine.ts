/**
 * THE OTHER STATIONS OF THE KITCHEN (developer 2027-01-01: "add much better real world recipes with cooking or any other interesting kind of activity ... add any new kind of
 * equipment"; docs/planning/BETTER-DISHES-PLAN-2027-01-01.md). The stove (cookLine.ts) cooks loose pieces that each brown by themselves. What is made here is ONE thing that
 * changes as a whole: a pizza, an omelette, skewers, a souffle, guacamole, a drink. So a dish is a list of MOVES, one after another: something is added, worked by hand
 * (stretched, pounded, blended, stirred), left on the heat and turned, lifted or pulled out in time, or browned with the flame. Which dish has which moves: stationDishes.ts.
 * PURE rules, as at the stove: time and hands in, state and events out; no wallet, no save, no stock, no Math.random. Nothing raw is served, burnt food only costs time.
 */
import type { StageSet } from "@/components/kc/cooking/stationArt";
import {
  CREW_CALM,
  CREW_QUICK,
  OVER_QUALITY,
  type BasicId,
  type CookHelp,
  type CookPhase,
  type CookResult,
} from "./cookLine";
import { finishText, type FinishMove } from "./finishing";

/** counter: the worktop, with the board, the peel or the baking dish that stands on it. */
export type StationId =
  | "counter"
  | "pizzaoven"
  | "oven"
  | "pan"
  | "wok"
  | "paella"
  | "coals"
  | "mortar"
  | "blender"
  | "steamer"
  | "stone"
  // (the forty-eight further dishes)
  | "pot"
  | "fryer"
  | "hotpot"
  | "handi"
  | "sizzle";
/** What stands on the counter. */
export type StandId =
  "board" | "peel" | "tartpan" | "ironpan" | "dish" | "bowl" | "ramekin" | "mat" | "paper";

/** What is seen after a move. */
export type Show = {
  /** The dish as one picture in stages, in place of the loose pieces. `null`: gone. */
  body?: StageSet | null;
  /** Its stage: 0 raw, 2 just right, 3 burnt (what is pounded or blended has 0 to 2). */
  stage?: number;
  /** How much of the jug or the glasses is full (0-1). */
  fill?: number;
  /** A second picture on top of everything (the egg on a bibimbap). */
  top?: StageSet | null;
  /** The loose pieces are gone (they also go when a new body comes, unless they are to be seen on it: `keep`). */
  clear?: true;
  keep?: true;
  /** The loose pieces turn into these (raw chicken into crumbed chicken); one that was there already stays as brown as it was. */
  heaps?: readonly string[];
  /** How brown those new pieces are already. */
  golden?: number;
  /** Folded in half. */
  fold?: true;
  /** The lid is on. */
  lid?: boolean;
  /** What shines at the bottom. */
  film?: Film | null;
};
export type Film =
  | "oil"
  | "butter"
  | "caramel"
  | "sauce"
  | "stock"
  | "tomato"
  | "egg"
  | "cheese"
  | "water"
  | "red"
  | "cream"
  | "orange"
  | "carrot";
/** A food as the player cut it (its picture, public/cook/<look>.webp), or a free kitchen basic. */
export type Thing = { food: string; look: string } | { basic: BasicId };
type Base = {
  text: string;
  /** What is seen once it is done. */
  show?: Show;
  /** From here on the work goes on at this station. */
  at?: StationId;
  stand?: StandId;
  /** What was being made waits on the counter while this is done ... */
  leave?: true;
  /** ... and all that waits comes back with this move. */
  bring?: true;
};
export type AddMove = Base & {
  do: "add";
  thing: Thing;
  /** What it is called in its tray, when that is not the basic's or the food's own name. */
  name?: string;
  on?: "plate";
  /** It may go in before or after its neighbours that are `free` too. */
  free?: true;
  /** Nothing of it is seen as loose pieces. */
  hidden?: true;
};
/** rub: the finger goes round on it. pound: the pestle comes down, touch by touch. hold: the button is held. push: one move, upwards. drop: one tap or a push down (the lid). */
export type WorkHow = "rub" | "pound" | "hold" | "push" | "drop";
export type WorkMove = Base & {
  do: "work";
  how: WorkHow;
  from?: number;
  to?: number;
  fillTo?: number;
  /** How much of it is needed, 1 is usual. */
  much?: number;
  /** The tool in the hand (public/cook/<name>.webp). */
  tool?: string;
  /** What is made of the loose pieces while it is worked. */
  body?: StageSet;
  on?: "plate";
  sound?: "stir" | "pound" | "blend" | "press";
};
export type Side = {
  /** Heat until it is golden. */
  ms: number;
  golden?: number;
  over?: number;
  /** What the player sees change: from this stage to that one. */
  from: number;
  to: number;
  how: "flip" | "turn" | "toss" | "lid" | "pull" | "lift";
  /** What to do when it is golden. */
  say: string;
};
export type HeatMove = Base & {
  do: "heat";
  sides: readonly Side[];
  /** The picture on top is what cooks (an egg). */
  top?: true;
  /** What it is, in "… burnt!". */
  what?: string;
};
export type FlameMove = Base & { do: "flame" };
/** Everything goes from the station onto the plate. */
export type OutMove = Base & { do: "out" };
export type StationMove = AddMove | WorkMove | HeatMove | FlameMove | OutMove;

export type StationDish = {
  id: string;
  name: string;
  real?: string;
  moves: readonly StationMove[];
  /** The last touch. None when it is cut at the board after the oven (`carve`): a Wellington, a salmon in pastry. */
  finish: readonly FinishMove[];
  /** The bell sends it to the board: its meat was baked whole in its pastry, and is sliced now. `as`: the picture of the whole. */
  carve?: { meat: "steak" | "salmon"; as: "wellington" | "croute" };
};

/** The flame is moved over this many places; each of them browns by itself. */
export const ZONES = { cols: 7, rows: 3 } as const;
export const ZONE_COUNT = ZONES.cols * ZONES.rows;
export const FLAME = {
  /** Heat until a place is golden, until it is too dark. */
  GOLDEN_MS: 620,
  DARK_MS: 3000,
  /** How far the flame reaches, in parts of the width and the height. */
  REACH: [0.17, 0.3] as const,
  /** Done when this much of it is golden. */
  ENOUGH: 0.86,
  /** ... and never less than a fingertip, in px. */
  TIP: 27,
} as const;
/** The flame's reach over a piece of `w` x `h` px: on a low window the salmon is 40 px high, and its three rows could not be met one by one. */
export const flameReach = (w: number, h: number): readonly [number, number] => [
  Math.max(FLAME.REACH[0], FLAME.TIP / w),
  Math.max(FLAME.REACH[1], FLAME.TIP / h),
];
export const GOLDEN_MS = 4200;
export const OVER_MS = 3600;
/** How long the button of the blender is held, and how often the pestle comes down. */
export const WORK = { HOLD_MS: 2300, POUNDS: 7, RUB: 1.5, TAP: 0.25 } as const;

export type StationState = {
  now: number;
  /** The moves that are done, in the order they were done in. */
  done: readonly number[];
  /** How much of the work is done (0-1). */
  part: number;
  side: number;
  heat: number;
  zones: readonly number[];
  /** What each side on the heat was worth. */
  marks: readonly number[];
  binned: number;
  finished: number;
  served: boolean;
};
export type StationAction =
  /** The move with this number: an ingredient, a turn, the whole of a piece of work (a key press). */
  | { kind: "move"; move: number }
  | { kind: "work"; by: number }
  | { kind: "flame"; x: number; y: number; ms: number; reach?: readonly [number, number] }
  | { kind: "finish" }
  | { kind: "bell" };
export type StationEvent =
  | { type: "added"; move: number }
  | { type: "worked"; move: number }
  | { type: "golden"; move: number; side: number }
  | { type: "over"; move: number }
  | { type: "burnt"; move: number }
  | { type: "turned"; move: number; side: number; good: boolean }
  | { type: "flamed"; move: number; good: boolean }
  | { type: "out"; move: number }
  | { type: "cleared"; move: number }
  | { type: "finish"; move: FinishMove }
  | { type: "served" }
  | { type: "hint"; text: string };
export type StationStep = { state: StationState; events: readonly StationEvent[] };

export const startStation = (): StationState => ({
  now: 0,
  done: [],
  part: 0,
  side: 0,
  heat: 0,
  zones: Array.from({ length: ZONE_COUNT }, () => 0),
  marks: [],
  binned: 0,
  finished: 0,
  served: false,
});

/** The move the dish is at, or -1 when only the last touch and the bell are left. */
export const currentMove = (dish: StationDish, s: StationState): number =>
  dish.moves.findIndex((_, i) => !s.done.includes(i));

const goldenOf = (side: Side) => side.golden ?? GOLDEN_MS;
const overOf = (side: Side) => side.over ?? OVER_MS;
export function sidePhase(side: Side, heat: number): CookPhase {
  if (heat < side.ms) return "raw";
  if (heat < side.ms + goldenOf(side)) return "golden";
  if (heat < side.ms + goldenOf(side) + overOf(side)) return "over";
  return "burnt";
}
/** How much of the time it has: until golden, until it is over, until it is burnt (0-1 each). */
export const sidePart = (side: Side, heat: number): number => {
  const phase = sidePhase(side, heat);
  return phase === "raw"
    ? heat / side.ms
    : phase === "golden"
      ? 1 - (heat - side.ms) / goldenOf(side)
      : phase === "over"
        ? 1 - (heat - side.ms - goldenOf(side)) / overOf(side)
        : 1;
};
/** The stage that is seen: it browns to the side's own, and only what is left too long goes on to burnt. */
export const sideStage = (side: Side, heat: number): number => {
  if (heat < side.ms) return side.from + (side.to - side.from) * (heat / side.ms);
  const late = heat - side.ms - goldenOf(side);
  return late <= 0 ? side.to : side.to + (3 - side.to) * Math.min(1, late / overOf(side));
};

/** May this move be made now? Ingredients that are `free` may change places with each other. */
export const mayAdd = (dish: StationDish, s: StationState, move: number): boolean => {
  const at = currentMove(dish, s);
  if (move === at) return true;
  const m = dish.moves[move];
  if (at < 0 || move < at || s.done.includes(move) || m?.do !== "add" || !m.free) return false;
  return dish.moves
    .slice(at, move)
    .every((x, i) => s.done.includes(at + i) || (x.do === "add" && !!x.free));
};

const nothing = (state: StationState): StationStep => ({ state, events: [] });
const hint = (state: StationState, text: string): StationStep => ({
  state,
  events: [{ type: "hint", text }],
});
const next = (s: StationState, move: number): StationState => ({
  ...s,
  done: [...s.done, move],
  part: 0,
  side: 0,
  heat: 0,
  zones: s.zones.map(() => 0),
});
const goldenPart = (zones: readonly number[]) =>
  zones.filter((z) => z >= FLAME.GOLDEN_MS).length / zones.length;

function flamed(s: StationState, move: number): StationStep {
  const dark = s.zones.filter((z) => z >= FLAME.DARK_MS).length / s.zones.length;
  const good = dark < 0.12;
  return {
    state: { ...next(s, move), marks: [...s.marks, good ? 1 : OVER_QUALITY] },
    events: [{ type: "flamed", move, good }],
  };
}

function endSide(dish: StationDish, s: StationState, move: number): StationStep {
  const m = dish.moves[move] as HeatMove;
  const side = m.sides[s.side]!;
  const phase = sidePhase(side, s.heat);
  if (phase === "raw") return hint(s, m.text);
  if (phase === "burnt")
    return {
      state: {
        ...s,
        side: 0,
        heat: 0,
        binned: s.binned + 1,
        marks: s.marks.slice(0, s.marks.length - s.side),
      },
      events: [{ type: "cleared", move }],
    };
  const good = phase === "golden";
  const marks = [...s.marks, good ? 1 : OVER_QUALITY];
  const last = s.side === m.sides.length - 1;
  return {
    state: last ? { ...next(s, move), marks } : { ...s, side: s.side + 1, heat: 0, marks },
    events: [{ type: "turned", move, side: s.side, good }],
  };
}

export function actStation(dish: StationDish, s: StationState, a: StationAction): StationStep {
  if (s.served) return nothing(s);
  const at = currentMove(dish, s);
  const m = at < 0 ? undefined : dish.moves[at];
  if (a.kind === "finish") {
    const move = at < 0 ? dish.finish[s.finished] : undefined;
    return move
      ? { state: { ...s, finished: s.finished + 1 }, events: [{ type: "finish", move }] }
      : hint(s, m ? m.text : "Ring the bell!");
  }
  if (a.kind === "bell")
    return at < 0 && s.finished >= dish.finish.length
      ? { state: { ...s, served: true }, events: [{ type: "served" }] }
      : hint(
          s,
          m
            ? "The dish is not finished yet"
            : `${finishText(dish.id, dish.finish[s.finished]!)} first`,
        );
  if (!m) return nothing(s);
  if (a.kind === "work") {
    if (m.do !== "work") return nothing(s);
    const part = Math.min(1, s.part + Math.max(0, a.by) / (m.much ?? 1));
    return part >= 1
      ? { state: next(s, at), events: [{ type: "worked", move: at }] }
      : { state: { ...s, part }, events: [] };
  }
  if (a.kind === "flame") {
    if (m.do !== "flame") return nothing(s);
    const zones = s.zones.map((z, i) => {
      const x = ((i % ZONES.cols) + 0.5) / ZONES.cols;
      const y = (Math.floor(i / ZONES.cols) + 0.5) / ZONES.rows;
      const [rx, ry] = a.reach ?? FLAME.REACH;
      const far = Math.hypot((a.x - x) / rx, (a.y - y) / ry);
      return far >= 1 ? z : z + a.ms * (1.25 - far * 0.75);
    });
    const now = { ...s, zones };
    return goldenPart(zones) >= FLAME.ENOUGH ? flamed(now, at) : nothing(now);
  }
  if (!mayAdd(dish, s, a.move)) return hint(s, `First: ${lower(m.text)}`);
  const made = dish.moves[a.move]!;
  switch (made.do) {
    case "add": {
      // (out of turn: the work of the current move has not begun, so nothing of it is lost)
      return { state: next(s, a.move), events: [{ type: "added", move: a.move }] };
    }
    case "work":
      return { state: next(s, at), events: [{ type: "worked", move: at }] };
    case "flame":
      return flamed({ ...s, zones: s.zones.map(() => FLAME.GOLDEN_MS) }, at);
    case "out":
      return { state: next(s, at), events: [{ type: "out", move: at }] };
    case "heat":
      return endSide(dish, s, at);
  }
}
const lower = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

/** Time passes: only what is on the heat knows it. */
export function tickStation(
  dish: StationDish,
  s: StationState,
  ms: number,
  help: CookHelp = {},
): StationStep {
  if (s.served || ms <= 0) return nothing(s);
  const at = currentMove(dish, s);
  const m = at < 0 ? undefined : dish.moves[at];
  const now = s.now + ms;
  if (m?.do !== "heat") return nothing({ ...s, now });
  const side = m.sides[s.side]!;
  const was = sidePhase(side, s.heat);
  let heat =
    s.heat + ms * (was === "raw" ? (help.quick ? CREW_QUICK : 1) : 1 / (help.calm ? CREW_CALM : 1));
  const end = side.ms + goldenOf(side) + overOf(side);
  // (the dish's own specialist takes it off the flame in time; and burnt is burnt, it does not get worse)
  if (heat >= end) heat = help.noBurn ? end - 1 : end;
  const is = sidePhase(side, heat);
  return {
    state: { ...s, now, heat },
    events:
      is === was
        ? []
        : [
            is === "golden"
              ? { type: "golden", move: at, side: s.side }
              : { type: is === "burnt" ? "burnt" : "over", move: at },
          ],
  };
}

export type StationGuide = {
  text: string;
  target:
    | { kind: "step"; move: number }
    | { kind: "station" }
    /** What is ready goes onto the plate. */
    | { kind: "plate" }
    | { kind: "finish" }
    | { kind: "bell" }
    | { kind: "wait" };
  /** null while there is nothing to do but watch. */
  action: StationAction | null;
  urgent?: boolean;
};
export function stationGuide(dish: StationDish, s: StationState): StationGuide {
  const at = currentMove(dish, s);
  if (at < 0) {
    const move = dish.finish[s.finished];
    return move
      ? { text: finishText(dish.id, move), target: { kind: "finish" }, action: { kind: "finish" } }
      : {
          text: dish.carve ? "Ring the bell, then slice it" : "Ring the bell!",
          target: { kind: "bell" },
          action: { kind: "bell" },
        };
  }
  const m = dish.moves[at]!;
  const action = { kind: "move", move: at } as const;
  if (m.do === "add") return { text: m.text, target: { kind: "step", move: at }, action };
  if (m.do === "out") return { text: m.text, target: { kind: "plate" }, action };
  if (m.do !== "heat") return { text: m.text, target: { kind: "station" }, action };
  const side = m.sides[s.side]!;
  const phase = sidePhase(side, s.heat);
  if (phase === "raw") return { text: m.text, target: { kind: "wait" }, action: null };
  if (phase === "burnt")
    return {
      text: `${m.what ?? "It"} burnt! Tap to start it again`,
      target: { kind: "station" },
      action,
      urgent: true,
    };
  return { text: side.say, target: { kind: "station" }, action, urgent: phase === "over" };
}

/** What lies and stands where, after every move that was made (and the part of the one that is being made). */
export type Piece = { look: string; move: number; golden: number };
export type StationLook = {
  station: StationId;
  stand: StandId | null;
  body: StageSet | null;
  stage: number;
  fill: number;
  top: StageSet | null;
  topStage: number;
  lid: boolean;
  film: Film | null;
  fold: boolean;
  /** What was made before and waits beside it. */
  waits: Pick<StationLook, "body" | "stage" | "heaps" | "basics"> | null;
  /** The loose foods, each a heap. */
  heaps: readonly Piece[];
  /** What was sprinkled, poured or dropped on it. */
  basics: readonly { id: BasicId; move: number }[];
  plate: {
    /** What it is served in: the iron pot, the hot plate, the stone bowl. */
    station: StationId | null;
    /** What lies under it: the rice, the noodles, an open roll, tortillas. */
    under: StageSet | null;
    body: StageSet | null;
    stage: number;
    top: StageSet | null;
    topStage: number;
    fold?: boolean;
    /** The tomato sauce it lies in. */
    film?: Film | null;
    fill: number;
    heaps: readonly Piece[];
    basics: readonly { id: BasicId; move: number }[];
  };
};
const EMPTY = { body: null, stage: 0, fill: 0, top: null, topStage: 0, heaps: [], basics: [] };
/** It comes to the table in what it was cooked in. */
const SERVED_IN: ReadonlySet<StationId> = new Set(["hotpot", "sizzle", "stone"]);
export function stationLook(dish: StationDish, s: StationState): StationLook {
  let v: StationLook = {
    station: "counter",
    stand: null,
    lid: false,
    film: null,
    fold: false,
    waits: null,
    ...EMPTY,
    plate: { ...EMPTY, station: null, under: null },
  };
  /** What waits on the counter meanwhile. */
  type Waiting = Pick<StationLook, "body" | "stage" | "heaps" | "basics">;
  const aside: Waiting[] = [];
  const enter = (m: StationMove) => {
    if (m.leave) {
      const waits = { body: v.body, stage: v.stage, heaps: v.heaps, basics: v.basics };
      aside.push(waits);
      v = { ...v, waits, body: null, stage: 0, heaps: [], basics: [] };
    }
    if (m.at) v = { ...v, station: m.at, stand: m.stand ?? null, film: null, lid: false };
    else if (m.stand) v = { ...v, stand: m.stand };
  };
  const after = (show: Show | undefined, move: number) => {
    if (!show) return;
    v = {
      ...v,
      ...(show.clear || show.heaps || (show.body && !show.keep) ? { heaps: [], basics: [] } : {}),
      ...(show.body !== undefined
        ? { body: show.body, stage: show.stage ?? 0 }
        : show.stage !== undefined
          ? { stage: show.stage }
          : {}),
      ...(show.fill !== undefined ? { fill: show.fill } : {}),
      ...(show.top !== undefined ? { top: show.top, topStage: 0 } : {}),
      ...(show.lid !== undefined ? { lid: show.lid } : {}),
      ...(show.film !== undefined ? { film: show.film } : {}),
      ...(show.fold ? { fold: true } : {}),
    };
    if (show.heaps)
      v = { ...v, heaps: show.heaps.map((look) => ({ look, move, golden: show.golden ?? 0 })) };
  };
  /** The same pieces as before, turned: each keeps its colour and its place. */
  const turned = (show: Show | undefined, was: readonly Piece[]) => {
    if (show?.heaps)
      v = { ...v, heaps: v.heaps.map((h) => was.find((w) => w.look === h.look) ?? h) };
  };
  const out = () => {
    // (what lies on the plate already, the rice under a curry, the roll, stays there)
    const { plate } = v;
    v = {
      ...v,
      ...EMPTY,
      lid: false,
      film: null,
      fold: false,
      plate: {
        under: plate.under,
        station: SERVED_IN.has(v.station) && !v.body ? v.station : plate.station,
        body: v.body ?? plate.body,
        stage: v.body ? v.stage : plate.stage,
        top: v.top ?? plate.top,
        topStage: v.top ? v.topStage : plate.topStage,
        fold: v.body ? v.fold : plate.fold === true,
        // (fat stays in the pan, and the water in the pot)
        film:
          (v.film === "oil" || v.film === "butter" || v.film === "water" ? null : v.film) ??
          plate.film ??
          null,
        fill: v.body ? v.fill : plate.fill,
        heaps: [...plate.heaps, ...v.heaps],
        basics: [...plate.basics, ...v.basics],
      },
    };
  };
  for (const i of s.done) {
    const m = dish.moves[i]!;
    enter(m);
    if (m.do === "add") {
      const piece =
        "food" in m.thing && !m.hidden ? [{ look: m.thing.look, move: i, golden: 0 }] : [];
      const basic = "basic" in m.thing && !m.hidden ? [{ id: m.thing.basic, move: i }] : [];
      v =
        m.on === "plate"
          ? {
              ...v,
              plate: {
                ...v.plate,
                heaps: [...v.plate.heaps, ...piece],
                basics: [...v.plate.basics, ...basic],
                ...(m.show?.film ? { film: m.show.film } : {}),
                ...(m.show?.body ? { under: m.show.body } : {}),
              },
            }
          : { ...v, heaps: [...v.heaps, ...piece], basics: [...v.basics, ...basic] };
    } else if (m.do === "work") {
      if (m.body) v = { ...v, body: m.body, heaps: [], basics: [] };
      if (m.to !== undefined) v = { ...v, stage: m.to };
      if (m.fillTo !== undefined)
        v =
          m.on === "plate"
            ? { ...v, fill: 0, plate: { ...v.plate, body: v.body, stage: v.stage, fill: m.fillTo } }
            : { ...v, fill: m.fillTo };
    } else if (m.do === "heat") {
      const to = m.sides.at(-1)!.to;
      v = m.top
        ? { ...v, topStage: to }
        : {
            ...v,
            stage: to,
            heaps: v.heaps.map((h) => ({ ...h, golden: Math.max(h.golden, to) })),
          };
    } else if (m.do === "flame") v = { ...v, stage: 2 };
    // (two things may wait: the seared beef, and the mushrooms that were made after it)
    for (const waiting of m.bring ? aside.splice(0) : []) {
      v = {
        ...v,
        waits: null,
        ...(v.body ? {} : { body: waiting.body, stage: waiting.stage }),
        heaps: [...v.heaps, ...waiting.heaps],
        basics: [...v.basics, ...waiting.basics],
      };
    }
    const was = v.heaps;
    if (!(m.do === "add" && m.on === "plate")) after(m.show, i);
    turned(m.show, was);
    if (m.do === "out") out();
  }
  const at = currentMove(dish, s);
  const m = at < 0 ? undefined : dish.moves[at];
  if (!m) return v;
  enter(m);
  if (m.do === "work") {
    const started = s.part > 0;
    if (m.body && started) v = { ...v, body: m.body, heaps: [], basics: [] };
    if (m.to !== undefined && (!m.body || started))
      v = { ...v, stage: (m.from ?? v.stage) + (m.to - (m.from ?? v.stage)) * s.part };
    if (m.fillTo !== undefined) {
      if (m.on === "plate")
        v = {
          ...v,
          fill: v.fill * (1 - s.part),
          plate: { ...v.plate, body: v.body, stage: v.stage, fill: m.fillTo * s.part },
        };
      else v = { ...v, fill: v.fill + (m.fillTo - v.fill) * s.part };
    }
  } else if (m.do === "heat") {
    const stage = sideStage(m.sides[s.side]!, s.heat);
    v = m.top
      ? { ...v, topStage: stage }
      : { ...v, stage, heaps: v.heaps.map((h) => ({ ...h, golden: Math.max(h.golden, stage) })) };
  }
  return v;
}

/** The dish as numbered lines, for the strip over the station and the recipe card. */
export type StationLine = { move: number | "finish" | "serve"; text: string };
const lineOf = (m: StationMove): string =>
  m.do === "heat"
    ? `${m.text.replace(/…$/, "")}, then ${lower(m.sides.at(-1)!.say.replace(/^[^!]*! /, ""))}`
    : m.text;
export const stationLines = (dish: StationDish): readonly StationLine[] => [
  ...dish.moves.map((m, move) => ({ move, text: lineOf(m) })),
  ...dish.finish.map((f) => ({ move: "finish" as const, text: finishText(dish.id, f) })),
  { move: "serve", text: dish.carve ? "Ring the bell, then slice it" : "Ring the bell" },
];
export const lineDone = (s: StationState, line: StationLine): boolean =>
  line.move === "serve"
    ? s.served
    : line.move === "finish"
      ? s.finished > 0
      : s.done.includes(line.move);

export function stationResult(dish: StationDish, s: StationState): CookResult {
  const golden = s.marks.length ? s.marks.reduce((a, b) => a + b, 0) / s.marks.length : 1;
  return {
    stars: golden >= 0.93 && s.binned === 0 ? 3 : golden >= 0.62 && s.binned <= 2 ? 2 : 1,
    golden,
    binned: s.binned,
    stuck: 0,
    ms: s.now,
    cooked: dish.moves.some((m) => m.do === "heat" || m.do === "flame"),
  };
}
