/**
 * COLLECTION (YouTube build, developer 2026-12-04, plan section 6: "chests ... just cosmetics only"). A 3-star Quick Cut run earns a chest, once a game day;
 * opening one reveals a NEW cosmetic: a juice splash colour or a belt theme (both change how Quick Cut looks) or a cast card (a character and their
 * absurd order, see cast.ts). Never money, stock, Reputation or any advantage: no ledger entry, no ad, and no `economy-v2-final-qa` figure moves.
 *
 * Save: the optional nested `business.collection` (no top-level field). An old save has none and reads as empty. Chests are not random: the next
 * item is picked by a small seeded rule from how many chests were opened, so a replay of a save gives the same items, and a chest never repeats an
 * item (it is only earned while something is still missing).
 */
import type { SaveData } from "../SaveManager";
import { playDayOf } from "../business/playDay";
import { CAST } from "./cast";
import { MEMENTOS } from "./mementoList";
import { levelNumber } from "../levels/levelMastery";

export type CollectionKind = "splash" | "belt" | "card" | "trail" | "sound";

export type CollectionItem = {
  id: string;
  kind: CollectionKind;
  name: string;
  /** splash: the juice dots' colour. belt: the belt, its slats and the page behind it. card: a cast id. */
  look?: {
    dot?: number;
    belt?: number;
    slat?: number;
    bgTop?: string;
    bgBottom?: string;
    /** trail: the colour of the blade's motion trail and of the combo's edge glow in the normal cutting. */
    trail?: number;
    /** sound: which cut-sound pack plays under every cut in the normal cutting. */
    pack?: "bonk" | "pop" | "crunch";
  };
  cast?: string;
};

const SPLASHES: CollectionItem[] = [
  { id: "splash-tomato", kind: "splash", name: "Tomato splash", look: { dot: 0xd9442b } },
  { id: "splash-lime", kind: "splash", name: "Lime splash", look: { dot: 0x8cc63f } },
  { id: "splash-berry", kind: "splash", name: "Berry splash", look: { dot: 0x8a3fa0 } },
  { id: "splash-sun", kind: "splash", name: "Sunny splash", look: { dot: 0xf2b632 } },
  { id: "splash-rose", kind: "splash", name: "Rose splash", look: { dot: 0xf06fa0 } },
];

const BELTS: CollectionItem[] = [
  {
    id: "belt-copper",
    kind: "belt",
    name: "Copper belt",
    look: { belt: 0x7a4a2b, slat: 0xa86a3f, bgTop: "#f6dfc0", bgBottom: "#e9c28f" },
  },
  {
    id: "belt-mint",
    kind: "belt",
    name: "Mint belt",
    look: { belt: 0x2d5a4f, slat: 0x4f8a79, bgTop: "#e3f1e4", bgBottom: "#bfdcc6" },
  },
  {
    id: "belt-berry",
    kind: "belt",
    name: "Berry belt",
    look: { belt: 0x58305e, slat: 0x86508e, bgTop: "#f1e0f0", bgBottom: "#d7b5d6" },
  },
  {
    id: "belt-midnight",
    kind: "belt",
    name: "Midnight belt",
    look: { belt: 0x1d2538, slat: 0x39466a, bgTop: "#dfe3f0", bgBottom: "#b3bad4" },
  },
];

/** Blade trails (cut feel, plan Step 5, developer 2026-12-06): recolour the knife's motion trail and the edge glow of the combo ladder in the normal cutting. Cosmetic only. */
const TRAILS: CollectionItem[] = [
  { id: "trail-ember", kind: "trail", name: "Ember trail", look: { trail: 0xff7a3d } },
  { id: "trail-mint", kind: "trail", name: "Mint trail", look: { trail: 0x4fd6a0 } },
  { id: "trail-ice", kind: "trail", name: "Ice trail", look: { trail: 0x6fc8ff } },
  { id: "trail-rose", kind: "trail", name: "Rose trail", look: { trail: 0xff6fb0 } },
];

/** Cut-sound packs (cut feel, 2026-12-06): a recorded sound laid under every cut of the normal cutting. Three recordings each (public/audio/pack-*), credits in docs/AUDIO-CREDITS.md. */
const SOUNDS: CollectionItem[] = [
  { id: "sound-bonk", kind: "sound", name: "Bonk cuts", look: { pack: "bonk" } },
  { id: "sound-pop", kind: "sound", name: "Pop cuts", look: { pack: "pop" } },
  { id: "sound-crunch", kind: "sound", name: "Crunch cuts", look: { pack: "crunch" } },
];

const CARDS: CollectionItem[] = CAST.map((c) => ({
  id: `card-${c.id}`,
  kind: "card" as const,
  name: c.name,
  cast: c.id,
}));

/** Every collectible, in the order the book shows them. */
export const COLLECTION_ITEMS: readonly CollectionItem[] = [
  ...SPLASHES,
  ...BELTS,
  ...TRAILS,
  ...SOUNDS,
  ...CARDS,
];

/** At most this many unopened chests are kept (a stash, not a pile). */
export const CHESTS_KEPT = 3;

export type CollectionState = {
  v: 1;
  /** Item ids owned, in the order they were found. */
  owned: string[];
  /** Unopened chests. */
  chests: number;
  /** Chests opened so far (the seed of the next pick). */
  opened: number;
  /** The game day a chest was last earned on: one a day. */
  earnedDay: number;
  /** The game day a chest was last earned by a Masterful dish in the normal cutting: one a day, apart from Quick Cut's own. */
  cutDay: number;
  /** What is switched on: one splash, one belt and one blade trail (absent = the plain look). */
  equipped: { splash?: string; belt?: string; trail?: string; sound?: string };
};

export const emptyCollection = (): CollectionState => ({
  v: 1,
  owned: [],
  chests: 0,
  opened: 0,
  earnedDay: 0,
  cutDay: 0,
  equipped: {},
});

const whole = (v: unknown): number => Math.max(0, Math.floor(Number(v) || 0));
/** A chest item or a memento (mementoList.ts: given, never found in a chest). */
const known = (id: unknown): id is string =>
  typeof id === "string" &&
  (COLLECTION_ITEMS.some((i) => i.id === id) || MEMENTOS.some((m) => m.id === id));

/** The save's collection, read defensively (an old or odd save gives an empty or a cleaned one). */
export function collectionOf(save: SaveData): CollectionState {
  const c = save.business.collection;
  if (!c) return emptyCollection();
  const owned = Array.isArray(c.owned) ? [...new Set(c.owned.filter(known))] : [];
  const pick = (id: unknown, kind: CollectionKind): string | undefined =>
    known(id) && owned.includes(id) && COLLECTION_ITEMS.find((i) => i.id === id)?.kind === kind
      ? id
      : undefined;
  const splash = pick(c.equipped?.splash, "splash");
  const belt = pick(c.equipped?.belt, "belt");
  const trail = pick(c.equipped?.trail, "trail");
  const sound = pick(c.equipped?.sound, "sound");
  return {
    v: 1,
    owned,
    chests: Math.min(CHESTS_KEPT, whole(c.chests)),
    opened: whole(c.opened),
    earnedDay: whole(c.earnedDay),
    cutDay: whole(c.cutDay),
    equipped: {
      ...(splash ? { splash } : {}),
      ...(belt ? { belt } : {}),
      ...(trail ? { trail } : {}),
      ...(sound ? { sound } : {}),
    },
  };
}

const withCollection = (save: SaveData, c: CollectionState): SaveData => ({
  ...save,
  business: { ...save.business, collection: c },
});

export const itemOf = (id: string): CollectionItem | undefined =>
  COLLECTION_ITEMS.find((i) => i.id === id);

/** The highest campaign level reached: who of the cast has arrived. */
export const castReachOf = (save: SaveData): number =>
  levelNumber(save.levelProgress.highestUnlockedLevelId);

/** A guest card can be found only once its guest has arrived; everything else any time. */
export const canTurnUp = (item: CollectionItem, reach: number): boolean =>
  item.kind !== "card" ||
  (CAST.find((c) => c.id === item.cast)?.arrives ?? 1) <= Math.max(1, reach);

/** What is still missing and can be found now. */
export const missingItems = (c: CollectionState, reach: number): CollectionItem[] =>
  COLLECTION_ITEMS.filter((i) => !c.owned.includes(i.id) && canTurnUp(i, reach));

/**
 * The chests that can be OPENED now: never more than there is left to find (2026-12-07: with nothing left to find, "Open a chest" was a button that did nothing; it happens
 * with several chests stashed and little missing, and now also while the next guest has not arrived). The others stay in the save and open later.
 */
export const openableChests = (save: SaveData): number => {
  const c = collectionOf(save);
  return Math.min(c.chests, missingItems(c, castReachOf(save)).length);
};

/** A 3-star Quick Cut run: one chest a game day, while something is still missing and the stash has room. */
export function withChestEarned(save: SaveData): SaveData {
  const c = collectionOf(save);
  const day = playDayOf(save);
  if (c.earnedDay === day || c.chests >= CHESTS_KEPT) return save;
  if (missingItems(c, castReachOf(save)).length === 0) return save;
  return withCollection(save, { ...c, chests: c.chests + 1, earnedDay: day });
}

/**
 * A Masterful dish in the normal cutting (cut feel, plan Step 5): the same chest as Quick Cut's, once a game day of its own (so a player who does both can earn two), while something is still
 * missing and the stash has room. Never money; the dish's own pay, grade and Reputation are untouched.
 */
export function withCutChestEarned(save: SaveData, quality: string): SaveData {
  if (quality !== "Masterful") return save;
  const c = collectionOf(save);
  const day = playDayOf(save);
  if (c.cutDay === day || c.chests >= CHESTS_KEPT) return save;
  if (missingItems(c, castReachOf(save)).length === 0) return save;
  return withCollection(save, { ...c, chests: c.chests + 1, cutDay: day });
}

/** The small seeded generator behind the picks (mulberry32 on the chest count), so a chest is never a coin toss that differs between devices. */
function seeded(seed: number): number {
  let t = (seed + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** The item the next chest holds (never one already owned), or null when there is nothing left or no chest. */
export function nextChestItem(save: SaveData): CollectionItem | null {
  const c = collectionOf(save);
  const left = missingItems(c, castReachOf(save));
  if (c.chests <= 0 || left.length === 0) return null;
  // the seed counts the CHEST items owned only: a memento (given, not found) never changes which item the next chest holds
  const found = c.owned.filter((id) => COLLECTION_ITEMS.some((i) => i.id === id)).length;
  return left[Math.floor(seeded(c.opened * 7919 + found) * left.length)] ?? null;
}

/** Opens a chest: its item is owned, a splash or belt is switched on when none is, and the chest is used up. */
export function withChestOpened(save: SaveData): { save: SaveData; item: CollectionItem | null } {
  const item = nextChestItem(save);
  if (!item) return { save, item: null };
  const c = collectionOf(save);
  const equipped = { ...c.equipped };
  if (item.kind === "splash" && !equipped.splash) equipped.splash = item.id;
  if (item.kind === "belt" && !equipped.belt) equipped.belt = item.id;
  if (item.kind === "trail" && !equipped.trail) equipped.trail = item.id;
  if (item.kind === "sound" && !equipped.sound) equipped.sound = item.id;
  return {
    save: withCollection(save, {
      ...c,
      owned: [...c.owned, item.id],
      chests: c.chests - 1,
      opened: c.opened + 1,
      equipped,
    }),
    item,
  };
}

/** Switches a splash or belt on (or back to the plain look with `null`). Only what is owned. */
export function withEquipped(
  save: SaveData,
  kind: "splash" | "belt" | "trail" | "sound",
  id: string | null,
): SaveData {
  const c = collectionOf(save);
  const equipped = { ...c.equipped };
  if (id === null) delete equipped[kind];
  else {
    const item = itemOf(id);
    if (!item || item.kind !== kind || !c.owned.includes(id)) return save;
    equipped[kind] = id;
  }
  return withCollection(save, { ...c, equipped });
}

/** How Quick Cut looks for this save (plain colours when nothing is switched on). */
export type QuickLook = {
  dot?: number;
  belt?: number;
  slat?: number;
  bgTop?: string;
  bgBottom?: string;
};
export function quickLookOf(save: SaveData): QuickLook {
  const c = collectionOf(save);
  const splash = c.equipped.splash ? itemOf(c.equipped.splash)?.look : undefined;
  const belt = c.equipped.belt ? itemOf(c.equipped.belt)?.look : undefined;
  return { ...(splash ?? {}), ...(belt ?? {}) };
}

/** How the normal cutting looks and sounds for this save: the blade trail's colour and the cut-sound pack, when switched on. */
export function cutLookOf(save: SaveData): {
  trail?: number;
  sound?: "bonk" | "pop" | "crunch";
  reach: number;
} {
  const c = collectionOf(save);
  const trail = c.equipped.trail ? itemOf(c.equipped.trail)?.look?.trail : undefined;
  const sound = c.equipped.sound ? itemOf(c.equipped.sound)?.look?.pack : undefined;
  return {
    ...(trail === undefined ? {} : { trail }),
    ...(sound ? { sound } : {}),
    reach: castReachOf(save),
  };
}
