/**
 * SIGNATURE GLOW: each cutting board and each knife has its OWN colour of light on the cutting stage (developer 2026-12-21, after the first particle version was
 * "too much": "I just meant the glowing yellow lights on the cutting board, with unique colors"). RULE CHANGE: the glowing edge of the stage (config/cutThemes.ts,
 * scenes/cutStage.ts) is no longer the food's colour but the BOARD's; the leaf sprigs follow it too. The KNIFE colours the two sweeping swirls round the food, the light motes
 * that drift over the board and its afterimage.
 *
 * PREMIUM boards and knives (tier 2 and 3) use deep jewel colours with an antique-gold second line and glints (amethyst, emerald, garnet, sapphire; amber, ember, indigo,
 * plum), where the cheaper ones use bright colours (developer 2026-12-21: "for the premium ones use premium dark colours").
 * Premium follows the catalog price (`signatureTier`): tier 1 is one clean line of light; tier 2 adds a fine second line inside it and one slow glint gliding round the
 * edge; tier 3 adds a second glint. For a knife: tier 2 makes the motes two-toned, tier 3 makes them larger and slower.
 *
 * Looks only: nothing here is read by a cut, a grade, pay, Reputation or the save. Under Reduced motion or at the calm feel level the stage is off, so these are too.
 * The walnut board and the chef's knife (what every new player has) keep the gold light the stage always had.
 */
export type SigTier = 1 | 2 | 3;

/** Prices are in cents (catalog): under $800 is tier 1, $800 to $1,799 tier 2, $1,800 and up tier 3. */
export const TIER_AT = { fine: 80_000, premium: 180_000 } as const;

export function signatureTier(priceCents: number): SigTier {
  if (priceCents >= TIER_AT.premium) return 3;
  return priceCents >= TIER_AT.fine ? 2 : 1;
}

export type BoardGlow = {
  id: string;
  /** Name of the light. */
  name: string;
  /** The edge's light, the bright line inside it, the dark tint laid over the board (so the food stands out), and the premium second line. */
  glow: number;
  core: number;
  shade: number;
  accent: number;
};

export type KnifeGlow = {
  id: string;
  name: string;
  /** The motes' colour, and the second colour premium knives alternate with. */
  mote: number;
  accent: number;
};

export const BOARD_GLOWS: readonly BoardGlow[] = [
  {
    id: "walnut",
    name: "Amber Gold",
    glow: 0xff9d1c,
    core: 0xffe9a8,
    shade: 0x2a1604,
    accent: 0xffd36a,
  },
  {
    id: "maple",
    name: "Maple Red",
    glow: 0xff4d3a,
    core: 0xffcfbf,
    shade: 0x3a1008,
    accent: 0xffa07a,
  },
  {
    id: "herb",
    name: "Fresh Green",
    glow: 0x7ddf4f,
    core: 0xeaffc8,
    shade: 0x12260a,
    accent: 0xc6f58f,
  },
  {
    id: "marble",
    name: "Pearl Silver",
    glow: 0xd9e4ff,
    core: 0xffffff,
    shade: 0x1a2236,
    accent: 0xb9c8f0,
  },
  {
    id: "darkoak",
    name: "Deep Amethyst",
    glow: 0x7f45e8,
    core: 0xeadcff,
    shade: 0x14082e,
    accent: 0xd9b45a,
  },
  {
    id: "copper",
    name: "Deep Emerald",
    glow: 0x0e9f74,
    core: 0xd2fbe9,
    shade: 0x03201a,
    accent: 0xd9b45a,
  },
  {
    id: "butcherblock",
    name: "Garnet",
    glow: 0xc4126a,
    core: 0xffd0e2,
    shade: 0x2a0616,
    accent: 0xd9b45a,
  },
  {
    id: "seafoodslate",
    name: "Deep Sapphire",
    glow: 0x1f5fe0,
    core: 0xd6e4ff,
    shade: 0x040f2a,
    accent: 0xd9b45a,
  },
];

export const KNIFE_GLOWS: readonly KnifeGlow[] = [
  { id: "chef", name: "Warm White", mote: 0xfff1c9, accent: 0xffd98a },
  { id: "santoku", name: "Sky Blue", mote: 0x8fd0ff, accent: 0xc9e9ff },
  { id: "nakiri", name: "Jade", mote: 0x4fe3a0, accent: 0xa6f5cf },
  { id: "paring", name: "Rose", mote: 0xff7fb0, accent: 0xffc2d9 },
  { id: "bread", name: "Deep Amber", mote: 0xc8801a, accent: 0xf2cc6b },
  { id: "cleaver", name: "Deep Ember", mote: 0xd2441a, accent: 0xffa86a },
  { id: "damascus", name: "Deep Indigo Steel", mote: 0x5b6ee1, accent: 0xcfd8ff },
  { id: "obsidian", name: "Plum and Garnet", mote: 0x8a1fd0, accent: 0xe0233f },
];

const BOARD_FALLBACK = BOARD_GLOWS[0]!;
const KNIFE_FALLBACK = KNIFE_GLOWS[0]!;

export function boardGlowFor(id: string): BoardGlow {
  return BOARD_GLOWS.find((b) => b.id === id) ?? BOARD_FALLBACK;
}

export function knifeGlowFor(id: string): KnifeGlow {
  return KNIFE_GLOWS.find((k) => k.id === id) ?? KNIFE_FALLBACK;
}

/** What each premium tier adds (index = tier; one place for the numbers). */
export const PREMIUM = {
  /** A fine second line of light just inside the edge (board tier 2 and up). */
  innerLine: [false, false, true, true],
  /** Slow glints gliding round the edge, by board tier. */
  glints: [0, 0, 1, 2],
  /** Seconds for a glint to go once round the board. */
  glintLoop: 9,
  /** Motes alternate with the accent colour (knife tier 2 and up). */
  twoTone: [false, false, true, true],
  /** How big and how slow the motes are, by knife tier (tier 3: larger and a touch slower). */
  moteSize: [1, 1, 1, 1.3],
  moteSlow: [1, 1, 1, 1.25],
} as const;
