/**
 * COLLECTION MEMENTOS (retention roadmap Batch 4, developer 2026-12-11): the list. Pure data, no imports, so collection.ts can know the ids (a save keeps them in
 * `business.collection.owned`, next to the chest items: no new save field). A memento is never found in a chest and never equipped: it is GIVEN, once, when
 * its one stated source is reached (mementos.ts reads the skill badges and the services finished). It is a keepsake: no money, no Reputation, no advantage.
 *
 * Sources: a skill-badge tier (mini-game mastery, Batch 3) or a number of services finished. A festival's champion memento (Batch 5, `{ champion }`) is given when every stage of it was truly won.
 * Pictures (2026-12-11): `public/collection/<id>.webp`, built by scripts/make-collection-assets.py from `Collection Assets/mementos/`, drawn by `mementoArt` in art.ts. `icon` stays as the data's plain fallback (not drawn).
 */
export type MementoSource =
  | { badge: string; tier: 1 | 2 | 3 }
  | { services: number }
  /** A festival whose every stage was truly won (festival/champion.ts). */
  | { champion: string };

export type Memento = {
  id: string;
  group: "mastery" | "journey" | "festival";
  name: string;
  icon: string;
  source: MementoSource;
};

const TIERS = ["Apprentice", "Sous Chef", "Master Chef"] as const;

/** badge id, its name (pinned to the real badge by mementos-qa), the emoji. */
const MASTERY: readonly (readonly [string, string, string])[] = [
  ["shelf-master", "Shelf Master", "🗄️"],
  ["delivery-master", "Delivery Master", "📦"],
  ["fridge-sort-master", "Fridge Sort Master", "🧊"],
  ["sauce-master", "Sauce Master", "🥫"],
  ["freshness-master", "Freshness Master", "🌿"],
  ["parking-master", "Parking Master", "🚗"],
  ["game-master", "Game Master", "🎮"],
];

const MASTERY_MEMENTOS: Memento[] = MASTERY.flatMap(([badge, name, icon]) =>
  TIERS.map((tier, i) => ({
    id: `memento-${badge}-${i + 1}`,
    group: "mastery" as const,
    name: `${name} · ${tier}`,
    icon,
    source: { badge, tier: (i + 1) as 1 | 2 | 3 },
  })),
);

const JOURNEY_MEMENTOS: Memento[] = [
  {
    id: "memento-services-10",
    group: "journey",
    name: "Ten services",
    icon: "🍽️",
    source: { services: 10 },
  },
  {
    id: "memento-services-25",
    group: "journey",
    name: "Twenty-five services",
    icon: "🥂",
    source: { services: 25 },
  },
  {
    id: "memento-services-50",
    group: "journey",
    name: "Fifty services",
    icon: "🏆",
    source: { services: 50 },
  },
  {
    id: "memento-services-75",
    group: "journey",
    name: "Seventy-five services",
    icon: "👑",
    source: { services: 75 },
  },
  {
    id: "memento-services-91",
    group: "journey",
    name: "The last service",
    icon: "🏡",
    source: { services: 91 },
  },
];

/**
 * Festival champion mementos (Batch 5): the Burger Festival (the required one, the first) and the World Championship (the last of the fifteen). Not one for each festival:
 * the first is the milestone every player reaches, the last is the finale. Pictures: see the header.
 */
const FESTIVAL_MEMENTOS: Memento[] = [
  {
    id: "memento-champion-burger",
    group: "festival",
    name: "Burger Festival Champion",
    icon: "🍔",
    source: { champion: "burger" },
  },
  {
    id: "memento-champion-championship",
    group: "festival",
    name: "World Champion",
    icon: "🏆",
    source: { champion: "championship" },
  },
];

export const MEMENTOS: readonly Memento[] = [
  ...JOURNEY_MEMENTOS,
  ...FESTIVAL_MEMENTOS,
  ...MASTERY_MEMENTOS,
];
export const mementoOf = (id: string): Memento | undefined => MEMENTOS.find((m) => m.id === id);
