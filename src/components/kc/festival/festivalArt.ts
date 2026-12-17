/**
 * The Festival Competition's pictures (public/festival, cut by scripts/make-festival-assets.py from the developer's Codex art) and the names its
 * words use. The Burger kit's pictures are named here; every other festival's food and background is listed by the script (paintedArt.ts).
 * Rival chefs use the game's own portraits (game/chefArt.ts). Every picture the festival names is listed here (ALL_ART), and festival-save-qa
 * checks that each one exists and that no other file is shipped.
 */
import { MENU_FOODS, type FestivalMenu } from "../../../game/festival/menus";
import type { FoodId } from "@/game/festival/types";
import {
  PAINTED_BASKETS,
  PAINTED_CHIPS,
  PAINTED_COOKWARE,
  PAINTED_LAYERS,
  PAINTED_MEATS,
  PAINTED_PLACES,
  PAINTED_SERVINGS,
  PAINTED_TRAYS,
} from "./paintedArt";

/**
 * LOOK-ALIKES (developer 2026-11-29: "if assets which are already can be reused use it", with the art quota nearly used up). A food that is not
 * painted yet, and looks like one that is, borrows that food's pictures in every place. Its own pictures win as soon as they are cut. No menu
 * ever shows two of its foods with one picture (festival-menus-qa B1d). The foods with no look-alike stay drawn until they are painted.
 */
export const BORROWED: Readonly<Record<string, FoodId>> = {
  // Indian Street Food
  "paneer-tikka": "tofu",
  coriander: "basil",
  curd: "cream",
  "mint-chutney": "pesto",
  "tamarind-chutney": "soy",
  "masala-chai": "coffee",
  "nimbu-pani": "lemonade",
  lassi: "milk",
  // Mexican
  tortilla: "flatbread",
  "carne-asada": "shawarma",
  salsa: "marinara",
  guacamole: "avocado",
  jalapeno: "pickles",
  "sour-cream": "yogurt-dressing",
  horchata: "milk",
  "lime-soda": "green-tea",
  "agua-fresca": "lychee",
  // Gourmet and the World Championship
  "fine-plate": "breakfast-plate",
  "champion-plate": "breakfast-plate",
  wagyu: "steak",
  lobster: "prawns",
  "glazed-chicken": "chicken",
  "cherry-tomato": "tomato",
  microgreens: "basil",
  jus: "bbq-sauce",
  "gold-glaze": "caramel",
  "truffle-fries": "fries",
  "golden-fries": "fries",
} as Readonly<Record<string, FoodId>>;

/** Whether any picture of a food's own has been cut. */
const ownArt = (id: string): boolean =>
  id in PAINTED_LAYERS ||
  [PAINTED_TRAYS, PAINTED_CHIPS, PAINTED_MEATS, PAINTED_BASKETS, PAINTED_SERVINGS].some((list) =>
    list.includes(id),
  );
/** The food whose pictures `id` is shown with: its own, or its look-alike's. */
export const artId = (id: FoodId): FoodId => (ownArt(id) ? id : (BORROWED[id] ?? id));

/** A table of pictures by food, with each look-alike given its lender's picture. */
const lend = (table: Readonly<Record<string, string>>): Readonly<Record<string, string>> => ({
  ...Object.fromEntries(
    Object.keys(BORROWED).flatMap((id) => {
      const from = artId(id as FoodId);
      return from !== id && table[from] ? [[id, table[from]]] : [];
    }),
  ),
  ...table,
});

/** The other festivals' pictures of one kind, by food. */
const painted = (foods: readonly string[], kind: string): Record<string, string> =>
  Object.fromEntries(foods.map((id) => [id, `food/${kind}-${id}`]));

export const festivalUrl = (name: string) => `${import.meta.env.BASE_URL}festival/${name}.webp`;
export const gameUrl = (path: string) => `${import.meta.env.BASE_URL}${path}`;

/** The customers drawn in four moods, each one person. */
export const PEOPLE = [
  "elderly-woman",
  "office-man",
  "student-woman",
  "tourist-man",
  "teen-girl",
  "family-dad",
] as const;
export const MOODS = ["happy", "neutral", "impatient", "excited"] as const;
export type Mood = (typeof MOODS)[number];
export const personUrl = (look: number, mood: Mood) =>
  festivalUrl(`people/${PEOPLE[look % PEOPLE.length]}-${mood}`);

/** The mood a waiting customer shows for the patience left (0-1). */
export const moodFor = (left: number): Mood =>
  left > 0.6 ? "happy" : left > 0.3 ? "neutral" : "impatient";

/** Every food's name on the screen (the menus' own). */
export const FOOD_NAMES: Readonly<Record<FoodId, string>> = Object.fromEntries(MENU_FOODS);

export const STATION_ART = {
  grill: "burger/station-grill",
  board: "burger/station-board",
  plate: "burger/station-plate",
  fryer: "burger/station-fryer",
  bin: "burger/station-bin",
  blender: "burger/station-blender",
} as const;

/** The drink machine's taps (the shake has the blender instead) and what stands under them. */
export const TAP_ART: Readonly<Record<string, string>> = {
  cola: "burger/tap-cola",
  lemonade: "burger/tap-lemonade",
};
export const CUP_EMPTY = "burger/cup-empty";

/** A finished side or drink. */
export const SIDE_ART: Readonly<Record<string, string>> = lend({
  ...painted(PAINTED_SERVINGS, "serving"),
  fries: "burger/fries",
  cola: "burger/cup-cola",
  lemonade: "burger/cup-lemonade",
  milkshake: "burger/milkshake",
});

/** What the player taps to start something. */
export const TRAY_ART: Readonly<Record<string, string>> = lend({
  ...painted(PAINTED_TRAYS, "tray"),
  // a fried side waits on the counter as its basket of raw food
  ...Object.fromEntries(PAINTED_BASKETS.map((id) => [id, `food/basket-${id}-raw`])),
  bun: "burger/tray-bun",
  patty: "burger/tray-patty",
  chicken: "burger/tray-chicken",
  veggie: "burger/tray-veggie",
  cheese: "burger/tray-cheese",
  lettuce: "burger/tray-lettuce",
  tomato: "burger/tray-tomato",
  onion: "burger/tray-onion",
  pickles: "burger/tray-pickles",
  ketchup: "burger/tray-ketchup",
  mustard: "burger/tray-mustard",
  fries: "burger/tray-fries",
});

/** The little pictures of an order card's ingredient list: the base, the meat and each topping. */
export const CHIP_ART: Readonly<Record<string, string>> = lend({
  ...painted(PAINTED_CHIPS, "chip"),
  patty: "burger/chip-patty",
  chicken: "burger/chip-chicken",
  veggie: "burger/chip-veggie",
  cheese: "burger/chip-cheese",
  lettuce: "burger/chip-lettuce",
  tomato: "burger/chip-tomato",
  onion: "burger/chip-onion",
  pickles: "burger/chip-pickles",
  ketchup: "burger/chip-ketchup",
  mustard: "burger/chip-mustard",
  // (developer 2026-12-17: the ingredient list shows the base too, and the burger's bun had no small picture: its layer is used)
  bun: "burger/layer-bun",
});

/** The meats the Burger kit painted in every state. */
const BURGER_MEATS: readonly FoodId[] = ["patty", "chicken", "veggie"];
const OWN_MEATS: readonly FoodId[] = [...BURGER_MEATS, ...PAINTED_MEATS];
/** Every main with all four cooking pictures, its own or a look-alike's. */
export const MEATS: readonly FoodId[] = [
  ...OWN_MEATS,
  ...(Object.keys(BORROWED) as FoodId[]).filter(
    (id) => artId(id) !== id && OWN_MEATS.includes(artId(id)),
  ),
];
export const MEAT_STATES = ["raw", "cooking", "cooked", "burnt"] as const;
export type MeatState = (typeof MEAT_STATES)[number];
export const meatArt = (item: FoodId, state: MeatState) => {
  const from = artId(item);
  return `${BURGER_MEATS.includes(from) ? "burger" : "food"}/meat-${from}-${state}`;
};

/** The Burger's fries in their basket. */
export const BASKET_ART = {
  raw: "burger/basket-raw",
  golden: "burger/basket-golden",
  burnt: "burger/basket-burnt",
} as const;
/** A fried side's raw, golden and burnt baskets, if they are painted. */
export const basketArt = (
  side: FoodId,
): Readonly<Record<keyof typeof BASKET_ART, string>> | undefined => {
  const item = artId(side);
  return item === "fries"
    ? BASKET_ART
    : PAINTED_BASKETS.includes(item)
      ? {
          raw: `food/basket-${item}-raw`,
          golden: `food/basket-${item}-golden`,
          burnt: `food/basket-${item}-burnt`,
        }
      : undefined;
};

/** The layers the Burger kit painted (the other festivals' are in paintedArt.ts). */
export type LayerId =
  | "bun"
  | "patty"
  | "chicken"
  | "veggie"
  | "cheese"
  | "lettuce"
  | "tomato"
  | "onion"
  | "pickles"
  | "ketchup"
  | "mustard"
  | "lid";
/**
 * The burger's layers. Each picture is a square with the layer in its middle, as wide as the square. `height` is how much of a 400-high square the
 * layer covers, and `thick` how far it raises what is stacked on it (tuned so the burgers look like burgers: scratch stack tests, 2026-11-27).
 */
export const LAYERS: Record<LayerId, { height: number; thick: number }> = {
  bun: { height: 170, thick: 46 },
  patty: { height: 256, thick: 56 },
  chicken: { height: 188, thick: 44 },
  veggie: { height: 247, thick: 56 },
  cheese: { height: 181, thick: 12 },
  pickles: { height: 183, thick: 16 },
  onion: { height: 163, thick: 14 },
  tomato: { height: 168, thick: 28 },
  lettuce: { height: 163, thick: 22 },
  ketchup: { height: 54, thick: 14 },
  mustard: { height: 42, thick: 14 },
  lid: { height: 265, thick: 96 },
};
export const isPaintedLayer = (id: FoodId): boolean =>
  artId(id) in LAYERS || artId(id) in PAINTED_LAYERS;
export const layerArt = (id: FoodId) => {
  const from = artId(id);
  return `${from in LAYERS ? "burger" : "food"}/layer-${from}`;
};

/** The Burger Festival's background. */
export const BACKDROP_ART = { wide: "burger/backdrop-wide", tall: "burger/backdrop-tall" } as const;
/** A festival's own background, wide and upright. */
export const backdropArt = (menuId: string): Readonly<Record<keyof typeof BACKDROP_ART, string>> =>
  PAINTED_PLACES.includes(menuId)
    ? { wide: `places/${menuId}-wide`, tall: `places/${menuId}-tall` }
    : BACKDROP_ART;
/** Where the wooden counter's front edge is painted on the upright backdrops, as a part of their height. */
export const TALL_COUNTER_EDGE = 0.445;

/** The painted brick oven (Pizza and Bakery). */
export const OVEN_ART = "food/oven";
/** A pot, a wok or a pan painted to stand on its ring; the ones not painted yet are drawn. */
export const cookwareArt = (kind: string): string | undefined =>
  PAINTED_COOKWARE.includes(kind) ? `food/cookware-${kind}` : undefined;

/** The stall around the kitchen (the concept image of 2026-11-27): props that stand on the counter or hang from the roof, and its wood. */
export const STALL_ART = {
  ketchup: "stall/ketchup",
  mustard: "stall/mustard",
  mayo: "stall/mayo",
  napkins: "stall/napkins",
  "salt-pepper": "stall/salt-pepper",
  spatula: "stall/spatula",
  tongs: "stall/tongs",
  cup: "stall/cup",
  box: "stall/box",
  planter: "stall/planter",
  garland: "stall/garland",
  lights: "stall/lights",
  wood: "stall/wood",
} as const;

export const UI_ART = {
  trophy: "ui/trophy",
  firstTrophy: "ui/first-trophy",
  confetti: "ui/confetti",
  star: "ui/star",
  hand: "ui/hand",
  heartFull: "ui/heart-full",
  heartEmpty: "ui/heart-empty",
  ready: "ui/ready",
  warning: "ui/warning",
  trash: "ui/trash",
  lock: "ui/lock",
  smoke: "ui/smoke",
  patience: "ui/power-patience",
  instant: "ui/power-instant",
  freeze: "ui/power-freeze",
} as const;

const peopleArt = PEOPLE.flatMap((who) => MOODS.map((mood) => `people/${who}-${mood}`));
const stationArt: readonly string[] = [
  ...Object.values(STATION_ART),
  ...Object.values(TAP_ART),
  CUP_EMPTY,
];
const foodArt: readonly string[] = [
  ...Object.values(SIDE_ART),
  ...Object.values(TRAY_ART),
  ...Object.values(CHIP_ART),
  ...MEATS.flatMap((m) => MEAT_STATES.map((s) => meatArt(m, s))),
  ...["fries", ...PAINTED_BASKETS].flatMap((side) => Object.values(basketArt(side)!)),
  ...[...Object.keys(LAYERS), ...Object.keys(PAINTED_LAYERS)].map(layerArt),
  ...PAINTED_COOKWARE.map((kind) => cookwareArt(kind)!),
  OVEN_ART,
];

/** Every picture in public/festival. */
export const ALL_ART: readonly string[] = [
  ...new Set([
    ...stationArt,
    ...foodArt,
    ...Object.values(BACKDROP_ART),
    ...PAINTED_PLACES.flatMap((id) => Object.values(backdropArt(id))),
    ...Object.values(STALL_ART),
    ...Object.values(UI_ART),
    ...peopleArt,
  ]),
];

/** The pictures of one festival's own food and cooker. */
export function menuArt(menu: FestivalMenu): string[] {
  const foods = [
    menu.base,
    ...menu.mains,
    ...menu.toppings,
    ...menu.sauces,
    menu.side,
    ...menu.drinks,
  ].map((f) => f.id);
  // (a burger is shown with its top bun on)
  if (menu.base.id === "bun") foods.push("lid");
  const cooker =
    menu.hot === "Oven" ? OVEN_ART : (cookwareArt(menu.hot.toLowerCase()) ?? undefined);
  return [
    ...new Set(
      [
        ...foods.flatMap((id) => [
          TRAY_ART[id],
          CHIP_ART[id],
          SIDE_ART[id],
          isPaintedLayer(id) ? layerArt(id) : undefined,
          ...(MEATS.includes(id) ? MEAT_STATES.map((s) => meatArt(id, s)) : []),
          ...Object.values(basketArt(id) ?? {}),
        ]),
        cooker,
      ].filter((name): name is string => !!name),
    ),
  ];
}

/** What a festival's round shows, fetched before its first customer: only its own food, so no round downloads another's. */
export const roundArt = (menu: FestivalMenu): string[] => [
  ...stationArt,
  ...menuArt(menu),
  ...Object.values(STALL_ART),
  ...peopleArt,
  UI_ART.star,
  UI_ART.hand,
  UI_ART.heartFull,
  UI_ART.heartEmpty,
  UI_ART.ready,
  UI_ART.warning,
  UI_ART.trash,
  UI_ART.lock,
  UI_ART.smoke,
  UI_ART.patience,
  UI_ART.instant,
  UI_ART.freeze,
  UI_ART.firstTrophy,
  UI_ART.confetti,
];
