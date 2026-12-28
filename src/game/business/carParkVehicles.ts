/**
 * THE CAR PARK'S VEHICLES (developer 2026-12-27: "add more different types of vehicles, not only cars"). Looks only: what a vehicle may do is its length and direction
 * (carPark.ts). One cell is about two metres, so every vehicle is as long as it is in real life. Pictures: `public/business/carpark/v-<kind>.webp`, front up
 * (`scripts/make-car-park-assets.py`).
 */
export type CarParkTheme = "market" | "school" | "weekend" | "moving" | "city";

/** The day's theme (picked by the lot's seed) only decides which vehicles come more often. */
export const CAR_PARK_THEMES: Record<CarParkTheme, string> = {
  market: "Market Day",
  school: "School Run",
  weekend: "Weekend",
  moving: "Moving Day",
  city: "City Rush",
};

export type CarParkKind = {
  length: 1 | 2 | 3 | 4;
  /** Said to a screen reader and in the emergency line. */
  name: string;
  themes: readonly CarParkTheme[];
  /** The neighbour's own (grey and white, tidy). */
  neighbor?: true;
  /** A blue light: how far down the vehicle it sits (0 = front). Only the lot's one emergency vehicle has a light, so a light always means the same thing. */
  light?: number;
};

export const CAR_PARK_KINDS = {
  "pizza-scooter": { length: 1, name: "pizza scooter", themes: ["city", "school"] },
  moped: { length: 1, name: "moped", themes: ["city", "school"] },
  motorbike: { length: 1, name: "motorbike", themes: ["weekend", "city"] },
  tourer: { length: 1, name: "touring motorbike", themes: ["weekend"] },
  quad: { length: 1, name: "quad bike", themes: ["weekend", "market"] },
  "cargo-bike": { length: 1, name: "cargo bike", themes: ["market", "school"] },
  "ice-trike": { length: 1, name: "ice cream tricycle", themes: ["weekend", "market"] },

  taxi: { length: 2, name: "taxi", themes: ["city"] },
  city: { length: 2, name: "city car", themes: ["city", "school"] },
  estate: { length: 2, name: "family car", themes: ["school", "weekend"] },
  convertible: { length: 2, name: "open car", themes: ["weekend"] },
  jeep: { length: 2, name: "jeep", themes: ["weekend", "market"] },
  pickup: { length: 2, name: "pickup", themes: ["market", "moving"] },
  classic: { length: 2, name: "classic car", themes: ["weekend"] },
  buggy: { length: 2, name: "beach buggy", themes: ["weekend"] },
  sports: { length: 2, name: "sports car", themes: ["city"] },
  wedding: { length: 2, name: "wedding car", themes: ["market"] },
  vintage: { length: 2, name: "vintage car", themes: ["market", "moving"] },
  hatchback: { length: 2, name: "pink hatchback", themes: ["school", "weekend"] },
  "golf-cart": { length: 2, name: "golf cart", themes: ["weekend"] },
  saloon: { length: 2, name: "silver car", themes: [], neighbor: true },
  electric: { length: 2, name: "white car", themes: [], neighbor: true },
  police: { length: 2, name: "police car", themes: [], light: 0.46 },

  bakery: { length: 3, name: "bakery van", themes: ["market", "city"] },
  "ice-cream": { length: 3, name: "ice cream van", themes: ["weekend", "school"] },
  "food-truck": { length: 3, name: "food truck", themes: ["market", "city"] },
  camper: { length: 3, name: "camper van", themes: ["weekend"] },
  "farm-truck": { length: 3, name: "vegetable truck", themes: ["market"] },
  flower: { length: 3, name: "flower van", themes: ["market", "moving"] },
  builder: { length: 3, name: "builder's van", themes: ["moving"], neighbor: true },
  ambulance: { length: 3, name: "ambulance", themes: [], light: 0.355 },

  "city-bus": { length: 4, name: "city bus", themes: ["city"] },
  "school-bus": { length: 4, name: "school bus", themes: ["school"] },
  "tour-bus": { length: 4, name: "tour bus", themes: ["weekend", "city"] },
  removal: { length: 4, name: "removal lorry", themes: ["moving"] },
  "milk-tanker": { length: 4, name: "milk tanker", themes: ["market"] },
  "hay-lorry": { length: 4, name: "hay lorry", themes: ["market"] },
  limousine: { length: 4, name: "limousine", themes: ["city"] },
  "fire-engine": { length: 4, name: "fire engine", themes: [], light: 0.19 },
} as const satisfies Record<string, CarParkKind>;

export type CarParkKindId = keyof typeof CAR_PARK_KINDS;
export const CAR_PARK_KIND_IDS = Object.keys(CAR_PARK_KINDS) as CarParkKindId[];
export const kindOf = (id: CarParkKindId): CarParkKind => CAR_PARK_KINDS[id];
