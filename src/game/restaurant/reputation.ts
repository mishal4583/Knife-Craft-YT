/**
 * CITY REPUTATION (developer 2026-11-29: "design another hype that also increases when customers are served and happy, scores three stars in
 * festival and other mini games, completes dares successfully, and other things that increase the restaurant's reputation ... to outrank each
 * restaurant there needs a certain amount"). The points that climb the city ranking (`cityRanking.ts`), on top of 40 for each campaign level and 5
 * for each Endless star. Called "Reputation", never a second "Hype": Hype fills and is SPENT on Rush Hour; Reputation is never spent and never
 * falls. No money, no stock, no ledger.
 *
 * DECISIONS (developer 2026-11-29): a rewarded ad watched to the end GIVES Reputation ("unless they wont watch ad's"), a few a day; the Prep
 * Cook's work gives none ("if prepcook hiring is possible let the reputation be cut off"): it has no stars, and nothing here is awarded for it.
 *
 * Two kinds of source. DERIVED, read from what the save already keeps (so nothing can be counted twice): dares won and bought upgrades (kitchens
 * and Second Floor branches). AWARDED, added to `points` once by the function for that source, each with its own limit.
 */
import type { SaveData } from "../SaveManager";
import { dailyKeyFor } from "../daily/DailyOrderManager";
import { playDayOf } from "../business/playDay";
import { chefRecordOf } from "./chefRecord";
import { secondFloorOf } from "./secondFloor";

export const REPUTATION = {
  /** A level's service report on its first clear, by its stars (1-5): unhappy guests add nothing. */
  HAPPY: { 3: 5, 4: 10, 5: 15 } as Readonly<Record<number, number>>,
  /** A three-star mini-game round: once a game day for each game. */
  GAME_3_STARS: 10,
  /** A festival stage won with three stars (once a stage) and a whole festival finished (once). */
  FESTIVAL_STAGE: 30,
  FESTIVAL_DONE: 50,
  DARE: 25,
  INSPECTION_A: 20,
  /** A bought kitchen, or a Second Floor branch. */
  UPGRADE: 50,
  /** A rewarded ad watched to the end, and how many count in a calendar day. */
  AD: 10,
  ADS_PER_DAY: 5,
  /** The daily gift (its streak's Day 3 and Day 7 give more, instead of the everyday amount). */
  GIFT: 5,
  GIFT_DAY: { 3: 10, 7: 25 } as Readonly<Record<number, number>>,
} as const;

/** The ways to earn it, a few words each (the (i) on the ranking card). */
export const REPUTATION_WAYS: readonly string[] = [
  `Finish a level: 40, plus up to ${REPUTATION.HAPPY[5]} for happy guests`,
  `3 stars in a mini-game: ${REPUTATION.GAME_3_STARS} (once a day each)`,
  `3 stars on a festival stage: ${REPUTATION.FESTIVAL_STAGE}; whole festival: ${REPUTATION.FESTIVAL_DONE}`,
  `Win a dare: ${REPUTATION.DARE}`,
  `Grade A inspection: ${REPUTATION.INSPECTION_A}`,
  `New kitchen or Second Floor branch: ${REPUTATION.UPGRADE}`,
  `Watch a rewarded ad: ${REPUTATION.AD} (${REPUTATION.ADS_PER_DAY} a day)`,
  `Daily gift: ${REPUTATION.GIFT} or more`,
  "Skill badges: up to 15 a tier",
];

/** The games whose three-star rounds count. */
export type ReputationGame =
  | "fridge-sort"
  | "stockroom"
  | "inspection"
  | "fridge-check"
  | "sauce"
  | "car-park"
  | "dessert-run"
  | "kitchen-dispatch"
  | "quick-cut";

export type ReputationState = {
  v: 1;
  /** Everything awarded so far (not the derived sources, not the campaign's own). */
  points: number;
  /** Set once, for a save from before 2026-11-29: what keeps its rank under the new rival totals. */
  credit: number;
  /** Once-only awards already given: "svc:<level>", "fest:<event>:<stage>", "festdone:<event>". */
  once: string[];
  /** The games that already counted on this game day. */
  games: { day: number; ids: string[] };
  /** The rewarded ads counted on this calendar day. */
  ads: { day: string; n: number };
};

/** More than every once-only award there is; a clamp, not a rule. */
const MOST_ONCE = 600;

export const emptyReputation = (): ReputationState => ({
  v: 1,
  points: 0,
  credit: 0,
  once: [],
  games: { day: 0, ids: [] },
  ads: { day: "", n: 0 },
});

const whole = (v: unknown): number => Math.max(0, Math.floor(Number(v) || 0));
const strings = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];

export function reputationStateOf(save: SaveData): ReputationState {
  const r = save.business.reputation;
  if (!r) return emptyReputation();
  return {
    v: 1,
    points: whole(r.points),
    credit: whole(r.credit),
    once: strings(r.once).slice(-MOST_ONCE),
    games: { day: whole(r.games?.day), ids: strings(r.games?.ids) },
    ads: { day: typeof r.ads?.day === "string" ? r.ads.day : "", n: whole(r.ads?.n) },
  };
}

export const withReputation = (save: SaveData, state: ReputationState): SaveData => ({
  ...save,
  business: { ...save.business, reputation: state },
});

/** Bought kitchens (the first one is free) and Second Floor branches. */
export const upgradesBought = (save: SaveData): number =>
  Math.max(0, new Set(save.ownedKitchenUpgradeIds ?? []).size - 1) +
  whole(secondFloorOf(save).branch);

/** What the save's own records are worth. */
export const derivedReputation = (save: SaveData): number =>
  whole(chefRecordOf(save).daresWon) * REPUTATION.DARE + upgradesBought(save) * REPUTATION.UPGRADE;

/** Everything on top of the campaign levels and Endless stars. */
export function extraReputation(save: SaveData): number {
  const r = reputationStateOf(save);
  return r.points + r.credit + derivedReputation(save);
}

const add = (save: SaveData, state: ReputationState, points: number): SaveData =>
  withReputation(save, { ...state, points: state.points + points });

/** Gives `points` for `marker` the first time only. */
function once(save: SaveData, marker: string, points: number): SaveData {
  const state = reputationStateOf(save);
  if (points <= 0 || state.once.includes(marker)) return save;
  return add(save, { ...state, once: [...state.once, marker] }, points);
}

/** Happy guests: a level's service report, on its first one. Three, four or five stars of five. */
export const withServiceReputation = (save: SaveData, level: number, stars: number): SaveData =>
  once(save, `svc:${level}`, REPUTATION.HAPPY[Math.floor(stars)] ?? 0);

/** A mini-game round the player finished with three stars (the Prep Cook's work has no stars and never comes here). */
export function withGameReputation(save: SaveData, game: ReputationGame, stars: number): SaveData {
  if (stars < 3) return save;
  const state = reputationStateOf(save);
  const day = playDayOf(save);
  const ids = state.games.day === day ? state.games.ids : [];
  if (ids.includes(game)) return save;
  return add(save, { ...state, games: { day, ids: [...ids, game] } }, REPUTATION.GAME_3_STARS);
}

/** A festival round the player WON (an ad's pass never comes here): its stage with three stars, and the festival finished. */
export function withFestivalReputation(
  save: SaveData,
  round: { eventId: string; stage: number; stars: number; finished: boolean },
): SaveData {
  let out = save;
  if (round.stars >= 3)
    out = once(out, `fest:${round.eventId}:${round.stage}`, REPUTATION.FESTIVAL_STAGE);
  if (round.finished) out = once(out, `festdone:${round.eventId}`, REPUTATION.FESTIVAL_DONE);
  return out;
}

/** A skill badge's new tier (progression/skillBadges.ts), once for each. */
export const withBadgeReputation = (save: SaveData, marker: string, points: number): SaveData =>
  once(save, marker, points);

/** A Grade A from the health inspector (called once, where the visit is applied). */
export const withInspectionReputation = (save: SaveData): SaveData =>
  add(save, reputationStateOf(save), REPUTATION.INSPECTION_A);

/** How many more rewarded ads count today. */
export function adReputationLeft(save: SaveData, now: Date): number {
  const state = reputationStateOf(save);
  const used = state.ads.day === dailyKeyFor(now) ? state.ads.n : 0;
  return Math.max(0, REPUTATION.ADS_PER_DAY - used);
}

/** A rewarded ad watched to the end. */
export function withAdReputation(save: SaveData, now: Date): SaveData {
  if (adReputationLeft(save, now) <= 0) return save;
  const state = reputationStateOf(save);
  const day = dailyKeyFor(now);
  const n = state.ads.day === day ? state.ads.n : 0;
  return add(save, { ...state, ads: { day, n: n + 1 } }, REPUTATION.AD);
}

/** What the daily gift of streak day `day` gives. */
export const giftReputation = (day: number): number => REPUTATION.GIFT_DAY[day] ?? REPUTATION.GIFT;

/** The daily gift taken (the caller takes it once a day). */
export const withGiftReputation = (save: SaveData, day: number): SaveData =>
  add(save, reputationStateOf(save), giftReputation(day));
