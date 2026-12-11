/**
 * SKILL BADGES (developer 2026-11-29, with a reference picture; plan docs/planning/SKILL-BADGES-PLAN-2026-11-29.md). Twenty-six badges in six groups:
 * Apprentice, Sous Chef, Master Chef; three hidden ones with a single level.
 *
 *  - ONE source: where the game already keeps a record the badge READS it; only the missing counts are new (`business.badges`, nested).
 *  - A tier once earned is KEPT (an inspector streak that breaks takes nothing back).
 *  - NO PERKS: a badge changes no score, price or rule. It gives Reputation once a tier (+5 / +10 / +15, hidden +10), no money.
 *  - THE PREP COOK's work counts for no skill badge. His own badge (a manager's) gives no Reputation.
 *  - NEVER ASK FOR WHAT IS LOCKED: each badge says the level its feature opens, and shows only that until then.
 *  - A save from before badges is read once: what its records already show is earned, without a card for each.
 *
 * Pure: no clock, no random, no wallet, no ledger.
 */
import type { SaveData } from "../SaveManager";
import { playDayOf } from "../business/playDay";
import { CLEANING_FROM_LEVEL } from "../config/cleaningStart";
import { FRIDGE_SORT_FIRST_LEVEL } from "../business/fridgeSort";
import { HEALTH_INSPECTOR_FROM_LEVEL, healthInspectorOf } from "../restaurant/healthInspector";
import { restaurantSystem } from "../restaurant/restaurantProgression";
import { staffHireFrom } from "../restaurant/staffRequirements";
import { restaurantRecordOf } from "../restaurant/serviceReport";
import { chefRecordOf, CLEAN_FROM } from "../restaurant/chefRecord";
import { cityRanking, RIVALS } from "../restaurant/cityRanking";
import { upgradesBought, withBadgeReputation } from "../restaurant/reputation";
import { RANKING_NEWS_FROM_LEVEL, STOCKROOM_FROM_LEVEL } from "../config/earlyLevels";
import {
  ALL_GAMES_FROM_LEVEL,
  MASTERY_GAMES,
  gamesMastered,
  type MasteryGameId,
} from "./miniGameMastery";

export type BadgeGroupId = "cutting" | "cleaning" | "sorting" | "rush" | "fun" | "owner";

export const BADGE_GROUPS: readonly { id: BadgeGroupId; name: string }[] = [
  { id: "cutting", name: "Cutting & Prep" },
  { id: "cleaning", name: "Cleaning & Hygiene" },
  { id: "sorting", name: "Sorting & Organization" },
  { id: "rush", name: "Rush Hour & Multi-Tasking" },
  { id: "fun", name: "Fun & Quirky" },
  { id: "owner", name: "Owner & Kitchen Mastery" },
];

export const TIER_NAMES: readonly string[] = ["Apprentice", "Sous Chef", "Master Chef"];
/** Reputation for reaching tier 1, 2 and 3; a hidden badge's one level; the Prep Cook's badge gives none. */
export const TIER_REPUTATION: readonly number[] = [5, 10, 15];
export const HIDDEN_REPUTATION = 10;

/** A won round of a timed game with this much clock left (or less) earns the Five-Second Rule. */
export const FIVE_SECONDS_MS = 5_000;
/** Dishwasher's Nightmare: this many dirty pieces waiting when the washing starts (an estimate of a big service's pile: what is left is washed by
 * itself when the next service starts, so it cannot grow for ever; check it in real play). */
export const NIGHTMARE_PIECES = 20;
/** Oops, All Onions: the same food on this many different wrong places in one round. */
export const ONION_PLACES = 3;

export type BadgeCounter =
  | "blade"
  | "mise"
  | "inventory"
  | "flow"
  | "cool"
  | "closer"
  | "five"
  | "onions"
  | "dishes"
  | "prepcook"
  | "streak";

export type BadgeState = {
  v: 1;
  /** The highest tier reached by each badge (1-3; a hidden one: 1). Never lowered. */
  got: Record<string, number>;
  /** The counts the game did not already keep. */
  n: Partial<Record<BadgeCounter, number>>;
  /** Flow State: which of the three kinds of work this game day has had. */
  flow: { day: number; cut: boolean; sort: boolean; clean: boolean; counted: boolean };
  /** Service Streak: good services in a row now. */
  run: number;
  /** The Wall of Fame as the player set it: up to three badge ids. Read the wall through `wallOf`. */
  pins: string[];
  /** The player has pinned or taken down a badge: from then on the wall is theirs (absent: the game hangs the best three). */
  chosen?: boolean;
  /** How many badges a save from before them already held at its first reading, until the player has been told (BadgeNews). */
  welcome?: number;
};

export const WALL_SIZE = 3;

export const emptyBadges = (): BadgeState => ({
  v: 1,
  got: {},
  n: {},
  flow: { day: 0, cut: false, sort: false, clean: false, counted: false },
  run: 0,
  pins: [],
});

const whole = (v: unknown): number => Math.max(0, Math.floor(Number(v) || 0));

export function badgesOf(save: SaveData): BadgeState {
  const raw = save.business.badges;
  if (!raw) return emptyBadges();
  const got: Record<string, number> = {};
  for (const [id, tier] of Object.entries(raw.got ?? {})) got[id] = Math.min(3, whole(tier));
  const n: Partial<Record<BadgeCounter, number>> = {};
  for (const [id, count] of Object.entries(raw.n ?? {})) n[id as BadgeCounter] = whole(count);
  return {
    v: 1,
    got,
    n,
    flow: {
      day: whole(raw.flow?.day),
      cut: raw.flow?.cut === true,
      sort: raw.flow?.sort === true,
      clean: raw.flow?.clean === true,
      counted: raw.flow?.counted === true,
    },
    run: whole(raw.run),
    pins: Array.isArray(raw.pins)
      ? raw.pins.filter((p): p is string => typeof p === "string").slice(0, WALL_SIZE)
      : [],
    ...(raw.chosen === true ? { chosen: true } : {}),
    ...(whole(raw.welcome) > 0 ? { welcome: whole(raw.welcome) } : {}),
  };
}

const withBadges = (save: SaveData, badges: BadgeState): SaveData => ({
  ...save,
  business: { ...save.business, badges },
});

export type Badge = {
  id: string;
  group: BadgeGroupId;
  name: string;
  /** public/badges/emblem-<emblem>.webp */
  emblem: string;
  /** The value each tier asks for (a hidden badge has one). Higher is always better. */
  tiers: readonly number[];
  /** What to do for the asked value, a few words. */
  ask: (target: number) => string;
  value: (save: SaveData) => number;
  /** The level from which the player has what it asks for. */
  opensAt: number;
  hidden?: boolean;
  /** No Reputation (the Prep Cook's own badge). */
  noReputation?: boolean;
  /** How a value reads on its bar ("3 / 10" unless said otherwise). */
  progress?: (value: number, target: number) => string;
};

const count =
  (key: BadgeCounter) =>
  (save: SaveData): number =>
    badgesOf(save).n[key] ?? 0;

const s = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`;

/** The restaurant's own earnings in all, in dollars (ads, gifts and prizes are not earnings). */
const EARNINGS = [
  "campaign-settlement",
  "completion-reward",
  "service-revenue",
  "business-revenue",
  "endless-revenue",
  "customer-tip",
  "automation-income",
] as const;
const earnedDollars = (save: SaveData): number =>
  Math.floor(
    EARNINGS.reduce((t, k) => t + Math.max(0, Number(save.economy?.lifetime?.[k]) || 0), 0) / 100,
  );

/** Places climbed that stand for the top 25, the top 10 and #1 of the 50. */
const MOGUL = [RIVALS.length + 1 - 25, RIVALS.length + 1 - 10, RIVALS.length + 1 - 1];
const MOGUL_ASK = ["Reach the city's top 25.", "Reach the city's top 10.", "Be #1 in the city."];

const dineIn = restaurantSystem("dine-in").firstLevel;

/**
 * MINI-GAME MASTERY BADGES (retention Batch 3, developer 2026-12-11): one badge per mini-game that keeps a record, and the "Game Master". They READ the games' own
 * three-star counts (`miniGameMastery.ts`), so nothing is counted twice and no field is added. The pictures borrow an existing emblem each until new art is
 * approved (`emblem` is the only thing to change then).
 */
const MASTERY_LOOK: Record<MasteryGameId, { group: BadgeGroupId; emblem: string }> = {
  stockroom: { group: "sorting", emblem: "shelf-master" },
  inspection: { group: "sorting", emblem: "delivery-master" },
  "fridge-sort": { group: "sorting", emblem: "fridge-sort-master" },
  sauce: { group: "cutting", emblem: "sauce-master" },
  "fridge-check": { group: "cleaning", emblem: "freshness-master" },
  "car-park": { group: "fun", emblem: "parking-master" },
};

const MASTERY_BADGES: readonly Badge[] = [
  ...MASTERY_GAMES.map((g): Badge => ({
    id: g.badgeId,
    group: MASTERY_LOOK[g.id].group,
    name: g.name,
    emblem: MASTERY_LOOK[g.id].emblem,
    tiers: g.tiers,
    ask: g.ask,
    value: g.value,
    opensAt: g.firstLevel,
    ...(g.id === "car-park" ? { progress: (v: number, t: number) => `${v} / ${t} stars` } : {}),
  })),
  {
    id: "game-master",
    group: "owner",
    name: "Game Master",
    emblem: "game-master",
    tiers: [2, 4, 6],
    ask: (t) => `Win 3 stars in ${t} different mini-games.`,
    value: gamesMastered,
    // every game it counts is open from this level on, so it never asks for one that is locked
    opensAt: ALL_GAMES_FROM_LEVEL,
    progress: (v, t) => `${v} / ${t} games`,
  },
];

export const BADGES: readonly Badge[] = [
  // ── Cutting & Prep
  {
    id: "blade-runner",
    group: "cutting",
    name: "Blade Runner",
    emblem: "blade-runner",
    tiers: [5, 10, 15],
    ask: (t) => `${t} Perfect cuts in a row in one dish.`,
    value: count("blade"),
    opensAt: 1,
  },
  {
    id: "speed-slicer",
    group: "cutting",
    name: "Speed Slicer",
    emblem: "speed-slicer",
    tiers: [1, 10, 30],
    ask: (t) => `Cut ${s(t, "dish", "dishes")} in under 30 s, “Clean” or better.`,
    value: (save) => chefRecordOf(save).quickClean,
    opensAt: 1,
  },
  {
    id: "prep-pro",
    group: "cutting",
    name: "Prep Pro",
    emblem: "prep-pro",
    tiers: [5, 25, 100],
    ask: (t) => `Cut ${t} dishes with a “Masterful” grade.`,
    value: (save) => chefRecordOf(save).masterful,
    opensAt: 1,
  },
  // ── Cleaning & Hygiene
  {
    id: "spotless",
    group: "cleaning",
    name: "Spotless",
    emblem: "spotless",
    tiers: [1, 10, 30],
    ask: (t) => `Finish ${s(t, "level")} spotless.`,
    value: (save) => restaurantRecordOf(save).spotless,
    opensAt: dineIn,
  },
  {
    id: "inspector-favorite",
    group: "cleaning",
    name: "Health Inspector's Favorite",
    emblem: "inspector-favorite",
    tiers: [2, 3, 5],
    ask: (t) => `Get ${t} Grade A inspections in a row.`,
    value: (save) => healthInspectorOf(save).streak,
    opensAt: HEALTH_INSPECTOR_FROM_LEVEL,
  },
  // ── Sorting & Organization
  {
    id: "mise-en-place",
    group: "sorting",
    name: "Mise en Place",
    emblem: "mise-en-place",
    tiers: [1, 10, 30],
    ask: (t) => `Finish ${s(t, "Fridge Sort round")} with no mistake.`,
    value: count("mise"),
    opensAt: FRIDGE_SORT_FIRST_LEVEL,
  },
  {
    id: "inventory-master",
    group: "sorting",
    name: "Inventory Master",
    emblem: "inventory-master",
    tiers: [1, 5, 20],
    ask: (t) => `Stock all the shelves with half the time left, ${s(t, "time")}.`,
    value: count("inventory"),
    opensAt: STOCKROOM_FROM_LEVEL,
  },
  // ── Rush Hour & Multi-Tasking
  {
    id: "flow-state",
    group: "rush",
    name: "Flow State",
    emblem: "flow-state",
    tiers: [1, 5, 15],
    ask: (t) => `Cut “Clean”, win a sorting game and clean in one day, ${s(t, "day")}.`,
    value: count("flow"),
    opensAt: Math.max(CLEANING_FROM_LEVEL, FRIDGE_SORT_FIRST_LEVEL),
  },
  {
    id: "cool-under-pressure",
    group: "rush",
    name: "Cool Under Pressure",
    emblem: "cool-under-pressure",
    tiers: [1, 10, 30],
    ask: (t) => `${s(t, "busy service")}: nobody leaves, every dish “Clean” or better.`,
    value: count("cool"),
    opensAt: dineIn,
  },
  {
    id: "the-closer",
    group: "rush",
    name: "The Closer",
    emblem: "the-closer",
    tiers: [1, 5, 15],
    ask: (t) => `Close ${s(t, "day")}: serve the last service with nobody leaving.`,
    value: count("closer"),
    opensAt: restaurantSystem("restaurant-day").firstLevel,
  },
  // ── Fun & Quirky (hidden)
  {
    id: "five-second-rule",
    group: "fun",
    name: "Five-Second Rule",
    emblem: "five-second-rule",
    tiers: [1],
    ask: () => "Win a timed game with 5 seconds or less left.",
    value: count("five"),
    opensAt: STOCKROOM_FROM_LEVEL,
    hidden: true,
  },
  {
    id: "oops-all-onions",
    group: "fun",
    name: "Oops, All Onions!",
    emblem: "oops-all-onions",
    tiers: [1],
    ask: () => "Try one food in three wrong places in one Fridge Sort round.",
    value: count("onions"),
    opensAt: FRIDGE_SORT_FIRST_LEVEL,
    hidden: true,
  },
  {
    id: "dishwasher-nightmare",
    group: "fun",
    name: "Dishwasher's Nightmare",
    emblem: "dishwasher-nightmare",
    tiers: [1],
    ask: () => `Start washing with ${NIGHTMARE_PIECES} or more dirty pieces waiting.`,
    value: count("dishes"),
    opensAt: dineIn,
    hidden: true,
  },
  // ── Owner & Kitchen Mastery
  {
    id: "prepcook-extraordinaire",
    group: "owner",
    name: "Prep Cook Extraordinaire",
    emblem: "prepcook-extraordinaire",
    tiers: [10, 50, 150],
    ask: (t) => `Have the Prep Cook do ${t} jobs.`,
    value: count("prepcook"),
    opensAt: staffHireFrom("prep-cook"),
    noReputation: true,
  },
  {
    id: "busy-owner",
    group: "owner",
    name: "Busy Owner",
    emblem: "busy-owner",
    tiers: [25, 75, 200],
    ask: (t) => `Run ${t} services.`,
    value: (save) => restaurantRecordOf(save).services,
    opensAt: 1,
  },
  {
    id: "kitchen-optimizer",
    group: "owner",
    name: "Kitchen Optimizer",
    emblem: "kitchen-optimizer",
    tiers: [1, 3, 6],
    ask: (t) => `Buy ${s(t, "kitchen or floor branch", "kitchens or floor branches")}.`,
    value: upgradesBought,
    opensAt: 1,
  },
  {
    id: "profit-booster",
    group: "owner",
    name: "Profit Booster",
    emblem: "profit-booster",
    tiers: [10_000, 100_000, 500_000],
    ask: (t) => `Earn $${t.toLocaleString("en-US")} with the restaurant.`,
    value: earnedDollars,
    opensAt: 1,
    progress: (v, t) => `$${v.toLocaleString("en-US")} / $${t.toLocaleString("en-US")}`,
  },
  {
    id: "service-streak",
    group: "owner",
    name: "Service Streak",
    emblem: "service-streak",
    tiers: [3, 10, 20],
    ask: (t) => `${t} services in a row with four stars or more.`,
    value: count("streak"),
    opensAt: dineIn,
  },
  {
    id: "kitchen-mogul",
    group: "owner",
    name: "Kitchen Mogul",
    emblem: "kitchen-mogul",
    tiers: MOGUL,
    ask: (t) => MOGUL_ASK[Math.max(0, MOGUL.indexOf(t))]!,
    value: (save) => {
      const c = cityRanking(save);
      return c.total - c.rank;
    },
    opensAt: RANKING_NEWS_FROM_LEVEL,
    progress: (v) => `#${RIVALS.length + 1 - v} now`,
  },
  ...MASTERY_BADGES,
];

export const badgeById = (id: string): Badge | undefined => BADGES.find((b) => b.id === id);

/** The tier a value reaches (0 none). */
export const tierFor = (badge: Badge, value: number): number =>
  badge.tiers.filter((t) => value >= t).length;

export const tierReputation = (badge: Badge, tier: number): number =>
  badge.noReputation ? 0 : badge.hidden ? HIDDEN_REPUTATION : (TIER_REPUTATION[tier - 1] ?? 0);

export type EarnedBadge = { id: string; tier: number };

/**
 * Reads every badge against the save and keeps what it now reaches, each new tier paying its Reputation once. Called on every save write
 * (App `persist`), so an award is always in the same save as what earned it. Returns the same save when nothing changed.
 */
export function settleBadges(save: SaveData): { save: SaveData; earned: EarnedBadge[] } {
  const state = badgesOf(save);
  const earned: EarnedBadge[] = [];
  const got = { ...state.got };
  let out = save;
  for (const badge of BADGES) {
    const had = got[badge.id] ?? 0;
    const now = tierFor(badge, badge.value(out));
    if (now <= had) continue;
    got[badge.id] = now;
    for (let tier = had + 1; tier <= now; tier++) {
      earned.push({ id: badge.id, tier });
      out = withBadgeReputation(out, `badge:${badge.id}:${tier}`, tierReputation(badge, tier));
    }
  }
  if (earned.length === 0 && save.business.badges) return { save, earned };
  // the first reading of an older save: no card for each, one message with how many it holds
  const firstRead = !save.business.badges;
  const held = new Set(earned.map((e) => e.id)).size;
  return {
    save: withBadges(out, {
      ...badgesOf(out),
      got,
      ...(firstRead && held > 0 ? { welcome: held } : {}),
    }),
    earned: firstRead ? [] : earned,
  };
}

/** The player has been told what their older save already held. */
export function withoutBadgeWelcome(save: SaveData): SaveData {
  if (!save.business.badges?.welcome) return save;
  const { welcome: _told, ...rest } = badgesOf(save);
  return withBadges(save, rest);
}

/* ── what happens in the game, for the counts nothing else keeps ── */

export type BadgeEvent =
  /** A dish the player (or the Prep Cook) cut, with its longest run of Perfect cuts. */
  | { kind: "dish"; score: number; perfectRun: number; byCook?: boolean }
  /** A finished Fridge Sort round. */
  | {
      kind: "fridge-sort";
      stars: number;
      allRight: boolean;
      /** The most different wrong places one food was tried in. */
      wrongPlaces: number;
      done: boolean;
      msLeft: number;
    }
  /** A finished Stock the shelves round. */
  | { kind: "stockroom"; stars: number; done: boolean; msLeft: number; timeMs: number }
  /** A won round of another timed game (Check the delivery, Unload the Van). */
  | { kind: "timed-win"; msLeft: number }
  /** The player did a cleaning job; `dirtyBefore`: the pieces waiting when a washing started. */
  | { kind: "clean"; dirtyBefore?: number }
  /** A level's service finished. */
  | {
      kind: "service";
      stars: number | null;
      doorGuests: number;
      walkedOut: number;
      allClean: boolean;
      byCook: boolean;
      lastOfDay: boolean;
    }
  /** A routine job the Prep Cook did. */
  | { kind: "prep-cook-job" };

export function withBadgeEvent(save: SaveData, event: BadgeEvent): SaveData {
  const state = badgesOf(save);
  const n = { ...state.n };
  const add = (key: BadgeCounter) => {
    n[key] = (n[key] ?? 0) + 1;
  };
  const best = (key: BadgeCounter, value: number) => {
    if (value > (n[key] ?? 0)) n[key] = value;
  };
  const day = playDayOf(save);
  let flow =
    state.flow.day === day
      ? { ...state.flow }
      : { day, cut: false, sort: false, clean: false, counted: false };
  let run = state.run;
  const fiveSeconds = (won: boolean, msLeft: number) => {
    if (won && msLeft > 0 && msLeft <= FIVE_SECONDS_MS) add("five");
  };

  switch (event.kind) {
    case "dish":
      if (event.byCook) return save;
      best("blade", whole(event.perfectRun));
      if (event.score >= CLEAN_FROM) flow.cut = true;
      break;
    case "fridge-sort":
      if (event.done && event.allRight) add("mise");
      if (event.wrongPlaces >= ONION_PLACES) add("onions");
      if (event.done && event.stars > 0) flow.sort = true;
      fiveSeconds(event.done && event.stars > 0, event.msLeft);
      break;
    case "stockroom":
      if (event.done && event.timeMs > 0 && event.msLeft >= event.timeMs / 2) add("inventory");
      if (event.done && event.stars > 0) flow.sort = true;
      fiveSeconds(event.done && event.stars > 0, event.msLeft);
      break;
    case "timed-win":
      fiveSeconds(true, event.msLeft);
      break;
    case "clean":
      flow.clean = true;
      if ((event.dirtyBefore ?? 0) >= NIGHTMARE_PIECES) add("dishes");
      break;
    case "service": {
      const calm = event.doorGuests > 0 && event.walkedOut === 0;
      if (calm && event.allClean && !event.byCook) add("cool");
      if (event.lastOfDay && event.walkedOut === 0) add("closer");
      if (event.stars !== null) {
        run = event.stars >= 4 ? run + 1 : 0;
        best("streak", run);
      }
      break;
    }
    case "prep-cook-job":
      add("prepcook");
      break;
  }
  if (flow.cut && flow.sort && flow.clean && !flow.counted) {
    add("flow");
    flow = { ...flow, counted: true };
  }
  const next: BadgeState = { ...state, n, flow, run };
  return JSON.stringify(next) === JSON.stringify(state) ? save : withBadges(save, next);
}

/* ── the screen ── */

export type BadgeView = {
  badge: Badge;
  /** 0 none, 1-3 earned. */
  tier: number;
  value: number;
  /** The next tier's target, or null when the last is held. */
  next: number | null;
  /** Its feature is not open yet at this level. */
  locked: boolean;
  /** A hidden badge not earned yet: it tells nothing. */
  secret: boolean;
};

export function badgeViews(save: SaveData, level: number): BadgeView[] {
  const state = badgesOf(save);
  return BADGES.map((badge) => {
    const tier = Math.min(badge.tiers.length, state.got[badge.id] ?? 0);
    return {
      badge,
      tier,
      value: badge.value(save),
      next: badge.tiers[tier] ?? null,
      locked: tier === 0 && level < badge.opensAt,
      secret: !!badge.hidden && tier === 0,
    };
  });
}

/** How fine a medal is for the automatic wall: gold, then a hidden badge, silver, bronze; the Prep Cook's own badge last among its equals. */
const worth = (badge: Badge, tier: number): number =>
  (badge.hidden ? 2.5 : tier) - (badge.noReputation ? 0.1 : 0);

/** The three best badges held, finest first (equals keep the catalogue's order). */
export function bestBadges(state: BadgeState): string[] {
  return BADGES.filter((b) => (state.got[b.id] ?? 0) > 0)
    .sort((a, b) => worth(b, state.got[b.id]!) - worth(a, state.got[a.id]!))
    .slice(0, WALL_SIZE)
    .map((b) => b.id);
}

/** The wall is the player's own once they have touched it (an older save with pins already had). */
export const wallIsChosen = (state: BadgeState): boolean => !!state.chosen || state.pins.length > 0;

/** What hangs on the Wall of Fame now: the player's choice, or until then the best three (developer 2026-12-07). */
export const wallOf = (state: BadgeState): string[] =>
  wallIsChosen(state) ? state.pins : bestBadges(state);

/**
 * Pins a badge on the Wall of Fame, or takes it down: only an earned one, and the wall holds three. The first change starts from what is hanging,
 * and while the game still fills the wall a new pin takes the place of the least fine one (so the player never has to take one down first).
 */
export function togglePin(save: SaveData, id: string): SaveData {
  const state = badgesOf(save);
  const wall = wallOf(state);
  const set = (pins: string[]) => withBadges(save, { ...state, pins, chosen: true });
  if (wall.includes(id)) return set(wall.filter((p) => p !== id));
  if (!(state.got[id] ?? 0)) return save;
  if (wall.length < WALL_SIZE) return set([...wall, id]);
  return wallIsChosen(state) ? save : set([...wall.slice(0, WALL_SIZE - 1), id]);
}

/** The frame a held tier wears (a hidden badge wears the gold one). */
export const frameFor = (badge: Badge, tier: number): string =>
  tier <= 0 ? "frame-locked" : badge.hidden ? "frame-3" : `frame-${Math.min(3, tier)}`;
