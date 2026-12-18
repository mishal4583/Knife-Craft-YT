/**
 * COLLECTION (YouTube build, developer 2026-12-04; cut down 2026-12-18). A Masterful dish in the normal cutting earns a chest, once a game day; opening one
 * reveals a NEW guest card (a silly character and their absurd order, see cast.ts). The book also holds the mementos (mementos.ts: given, never in a chest).
 * Never money, stock, Reputation or any advantage: no ledger entry, no ad, and no `economy-v2-final-qa` figure moves.
 * RULE CHANGE (developer 2026-12-18, "remove the quick cut from the entire game and all these collection shits"): the juice splashes, belt themes, blade
 * trails, cut-sound packs and Quick Cut's own chest are gone. A save that owned one of them keeps loading; the id is simply no longer read.
 *
 * Save: the optional nested `business.collection` (no top-level field). An old save has none and reads as empty. Chests are not random: the next
 * card is picked by a small seeded rule from how many chests were opened, so a replay of a save gives the same cards, and a chest never repeats a
 * card (it is only earned while one is still missing).
 */
import type { SaveData } from "../SaveManager";
import { playDayOf } from "../business/playDay";
import { CAST } from "./cast";
import { MEMENTOS } from "./mementoList";
import { levelNumber } from "../levels/levelMastery";

export type CollectionKind = "card";

export type CollectionItem = {
  id: string;
  kind: CollectionKind;
  name: string;
  /** The guest's id (cast.ts). */
  cast: string;
};

/** Every collectible, in the order the book shows them: one card a guest. */
export const COLLECTION_ITEMS: readonly CollectionItem[] = CAST.map((c) => ({
  id: `card-${c.id}`,
  kind: "card" as const,
  name: c.name,
  cast: c.id,
}));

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
  /** The game day a chest was last earned by a Masterful dish: one a day. */
  cutDay: number;
};

export const emptyCollection = (): CollectionState => ({
  v: 1,
  owned: [],
  chests: 0,
  opened: 0,
  cutDay: 0,
});

const whole = (v: unknown): number => Math.max(0, Math.floor(Number(v) || 0));
/** A guest card or a memento (mementoList.ts: given, never found in a chest). */
const known = (id: unknown): id is string =>
  typeof id === "string" &&
  (COLLECTION_ITEMS.some((i) => i.id === id) || MEMENTOS.some((m) => m.id === id));

/** The save's collection, read defensively (an old or odd save gives an empty or a cleaned one). */
export function collectionOf(save: SaveData): CollectionState {
  const c = save.business.collection;
  if (!c) return emptyCollection();
  const owned = Array.isArray(c.owned) ? [...new Set(c.owned.filter(known))] : [];
  return {
    v: 1,
    owned,
    chests: Math.min(CHESTS_KEPT, whole(c.chests)),
    opened: whole(c.opened),
    cutDay: whole(c.cutDay),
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

/** A guest card can be found only once its guest has arrived. */
export const canTurnUp = (item: CollectionItem, reach: number): boolean =>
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

/**
 * A Masterful dish in the normal cutting (cut feel, plan Step 5): a chest, once a game day, while a card is still missing and the stash has room. Never
 * money; the dish's own pay, grade and Reputation are untouched.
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

/** Opens a chest: its card is owned and the chest is used up. */
export function withChestOpened(save: SaveData): { save: SaveData; item: CollectionItem | null } {
  const item = nextChestItem(save);
  if (!item) return { save, item: null };
  const c = collectionOf(save);
  return {
    save: withCollection(save, {
      ...c,
      owned: [...c.owned, item.id],
      chests: c.chests - 1,
      opened: c.opened + 1,
    }),
    item,
  };
}

/** Who of the cast may peek in while cutting: the guests who have arrived (castReactions.ts). */
export function cutLookOf(save: SaveData): { reach: number } {
  return { reach: castReachOf(save) };
}
