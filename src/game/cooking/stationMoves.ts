/** The words the station dishes are written in (stationDishes.ts, stationDishesMore.ts): one small function a kind of move. */
import { COOK_FOODS, type BasicId, type CookFoodId } from "./cookLine";
import type {
  AddMove,
  FlameMove,
  HeatMove,
  OutMove,
  Side,
  StationDish,
  StationId,
  StationMove,
  WorkMove,
} from "./stationLine";
import type { FinishMove } from "./finishing";

type Extra<T> = Partial<Omit<T, "do" | "text">>;
/** `look` is the food's picture as it was cut: "tomato-diced"; its food is the one it belongs to. */
const foodOf = (look: string): CookFoodId => {
  const parts = look.split("-");
  for (let n = parts.length; n > 0; n--) {
    const id = parts.slice(0, n).join("-");
    if (id in COOK_FOODS) return id as CookFoodId;
  }
  throw new Error(`no food for ${look}`);
};
export const food = (look: string, text: string, more: Extra<AddMove> = {}): AddMove => ({
  do: "add",
  thing: { food: foodOf(look), look },
  text,
  ...more,
});
export const basic = (id: BasicId, text: string, more: Extra<AddMove> = {}): AddMove => ({
  do: "add",
  thing: { basic: id },
  text,
  ...more,
});
export const work = (how: WorkMove["how"], text: string, more: Extra<WorkMove> = {}): WorkMove => ({
  do: "work",
  how,
  text,
  ...more,
});
export const heat = (
  text: string,
  sides: readonly Side[],
  more: Extra<HeatMove> = {},
): HeatMove => ({
  do: "heat",
  text,
  sides,
  ...more,
});
export const side = (
  how: Side["how"],
  ms: number,
  from: number,
  to: number,
  say: string,
  more: Partial<Side> = {},
): Side => ({
  how,
  ms,
  from,
  to,
  say,
  ...more,
});
export const flame = (text: string, more: Extra<FlameMove> = {}): FlameMove => ({
  do: "flame",
  text,
  ...more,
});
export const out = (text: string, more: Extra<OutMove> = {}): OutMove => ({
  do: "out",
  text,
  ...more,
});
export const free = { free: true } as const;
export const plate = { on: "plate", free: true } as const;
export const SPOON = { tool: "tool-spoon", sound: "stir" } as const;

/** Skewers are turned a quarter at a time over the coals. */
export const overTheCoals = (what: string): StationMove[] => [
  work("push", "Lay the skewers over the coals"),
  heat(
    "Let them char a little…",
    [
      side("turn", 2600, 0, 0.8, "Charred! Turn the skewers"),
      side("turn", 2300, 0.8, 1.5, "Turn them once more"),
      side("lift", 2000, 1.5, 2, "Done! Take them off"),
    ],
    { at: "coals", what },
  ),
  out("Lay the skewers on the plate"),
];
/** A ball of dough on the board or the peel. */
export const dough = (
  stand: "board" | "peel",
  text: string,
  what: "dough" | "corndough" = "dough",
): AddMove =>
  basic(what, text, { at: "counter", stand, hidden: true, show: { body: "dough", stage: 0 } });
/** One thing to do while it cooks: until it is this golden. */
export const golden = (how: Side["how"], ms: number, to: number, say: string): readonly Side[] => [
  side(how, ms, 0, to, say),
];
/** All that lies on the counter goes over to another station with one push. */
export const flat = (at: StationId) => ({ at, leave: true, bring: true }) as const;
/** Into the basket, down into the oil, and up again when it is golden. */
export const fry = (
  lower: string,
  wait: string,
  ms: number,
  what: string,
  more: Extra<WorkMove> = {},
): StationMove[] => [
  work("push", lower, { ...flat("fryer"), ...more }),
  heat(wait, golden("lift", ms, 2, "Golden! Lift the basket"), { what }),
];

/** One dish: its real name, its one last touch, or the meat that is cut when it comes out of the oven (`carve`), and its moves. */
export type Made = {
  real?: string;
  finish?: FinishMove;
  carve?: StationDish["carve"];
  moves: readonly StationMove[];
};
