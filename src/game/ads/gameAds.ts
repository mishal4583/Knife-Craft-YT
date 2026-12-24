/**
 * THE MINI-GAMES' REWARDED ADS (developer 2026-11-28: "like watch ad for extra time, or extra opportunity or something better or watch ad to finish
 * the level, plan it properly"; plan: docs/planning/EARLY-ENGAGEMENT-AND-GAME-ADS-PLAN-2026-11-28.md).
 *
 * For the three games that can be LOST and must be passed once (business/requiredPlays.ts). Two kinds of offer:
 *  - KEEP GOING, offered at the moment of failing: the van's extra time (the board stays as it is), three more honks in the Car Park (the lot stays),
 *    and extra help on the next festival round.
 *  - PASS, only while the game still holds the player back and only after PASS_AFTER_TRIES failed tries: the van, the lot or that festival stage
 *    counts as done. No stars, score or Hype for it.
 *
 * Never needed to progress: "Try again" is always there and gets easier by itself (the festival's customers, the van's clock; the Car Park lights a
 * car that can leave after four seconds). Each button says what it gives. Granted only on the Bridge's `rewarded`. A daily cap per spot (the
 * device's day: a stuck player's business day does not move). No money, stock or ledger, with ONE exception: `festival_double` (developer 2026-12-19), a WIN-side
 * offer on the card of a stage whose prize was just paid for the first time: the same prize again, once, as one "rewarded-ad" ledger entry.
 */
import type { SaveData } from "../SaveManager";
import { dailyKeyFor } from "../daily/DailyOrderManager";
import { isRequiredNow, withRequiredPlayed, type RequiredPlayId } from "../business/requiredPlays";
import { REQUIRED_FESTIVAL } from "../business/requiredPlays";
import { autoCarPark } from "../business/carPark";
import { festivalsOf, recordFestivalRound } from "../festival/state";
import { freePolish, type StationId } from "../restaurant/secondFloor";
import { festivalPrize, prizePaid } from "../festival/rewards";
import { appendLedgerEntry } from "../economy/EconomyLedger";

export type GameAdSpot =
  | "festival_boost"
  | "festival_pass"
  | "car_park_continue"
  | "car_park_pass"
  | "van_time"
  | "van_pass"
  | "fridge_sort_time"
  | "stockroom_time"
  | "inspection_time"
  | "festival_helper"
  | "dessert_run_help"
  | "dessert_run_pass"
  | "cut_guide"
  | "floor_polish"
  | "festival_double"
  | "festival_power"
  | "festival_rescue";

/** How many of each a player may watch in a day. A festival has three stages to pass. */
export const GAME_AD_CAP: Readonly<Record<GameAdSpot, number>> = {
  festival_boost: 3,
  festival_pass: 3,
  car_park_continue: 3,
  car_park_pass: 1,
  van_time: 3,
  van_pass: 1,
  /** "Time's up: +15 seconds" in the three timed sort games (developer 2026-12-17, GAME-ADS-AND-HELPERS-PLAN): once a round, never on a practice or first-ever round. */
  fridge_sort_time: 3,
  stockroom_time: 3,
  inspection_time: 3,
  /** "Start with a helper" on a festival round's start card (developer 2026-12-17, GAME-ADS-AND-HELPERS-PLAN batch 2): that round only, once a round. */
  festival_helper: 3,
  /** Dessert Run's jam: two blocked waiters go back to the line and the kitchen moves again (once a jam). */
  dessert_run_help: 3,
  /** Dessert Run is a REQUIRED game since 2026-12-18 (before Level 15): after two jams, a pass counts the first plate as done, once a day (no stars, Hype or money), like the van's. */
  dessert_run_pass: 1,
  /** The cutting board's "retry with the cut guide": the coach's ghost shows where every cut goes for one run (it never touches a cut or the score). */
  cut_guide: 3,
  /** The Second Floor's free polish step (developer 2026-12-17): the next polish of a machine costs nothing, twice a day. */
  floor_polish: 2,
  /** The prize of a stage just won, paid again (developer 2026-12-19): a stage's prize is paid once ever, so the offer comes once per stage; the cap only bounds a day. */
  festival_double: 3,
  /** A festival power-up used up mid-round, bought back with an ad (developer 2026-12-20): once per power-up a round, six in a day. */
  festival_power: 6,
  /** The star saver (developer 2026-12-24): the round pauses as a customer about to leave would take the third star, and with no booster left an ad gives Patience, used at once; once a round. */
  festival_rescue: 3,
};

/** Failed tries before a PASS is offered: the game is tried for real first. */
export const PASS_AFTER_TRIES = 2;
/**
 * WHEN A KEEP-GOING OFFER SHOWS. RULE CHANGE (developer 2026-12-20, "watch ad to continue in dessert run and all", YouTube / Mediacube build): it shows after EVERY failed
 * try, once a try. Until then (2026-11-29) it came from the second failed try and then every other one, because Playgama's rule 2.2.4 says a recovery ad is "never
 * after every failure"; YouTube's certification (Monetization 2.1) asks only that a rewarded ad be opt-in, never automatic and never needed, which it is. The one
 * exception stays CLAUDE.md §10: a game that is still a REQUIRED first play shows none on its first failed try (`required`), only from the second. The PASS offers
 * are a level skip and keep their own rule (`PASS_AFTER_TRIES`).
 */
export const keepGoingDue = (fails: number, required = false): boolean =>
  fails >= (required ? PASS_AFTER_TRIES : 1);

/** The van's extra time. */
export const VAN_EXTRA_SECONDS = 45;
/** The extra time of the three timed sort games (Fridge Sort, Stock the shelves, Check the delivery). */
export const SORT_EXTRA_SECONDS = 15;

const PASS_GAME: Partial<Record<GameAdSpot, RequiredPlayId>> = {
  festival_pass: "festival",
  car_park_pass: "car-park",
  van_pass: "kitchen-dispatch",
  dessert_run_pass: "dessert-run",
};
export const isPassSpot = (spot: GameAdSpot): boolean => spot in PASS_GAME;

const usedToday = (save: SaveData, spot: GameAdSpot, now: Date): number => {
  const s = save.business.gameAds;
  if (!s || s.day !== dailyKeyFor(now)) return 0;
  return Math.max(0, Math.floor(Number(s.used?.[spot]) || 0));
};

export const gameAdsLeft = (save: SaveData, spot: GameAdSpot, now: Date): number =>
  Math.max(0, GAME_AD_CAP[spot] - usedToday(save, spot, now));

/** Whether the offer may be made at restaurant level `level`: ads left today, and a PASS only for a game still holding the player back. */
export function gameAdOpen(save: SaveData, level: number, spot: GameAdSpot, now: Date): boolean {
  if (gameAdsLeft(save, spot, now) === 0) return false;
  const game = PASS_GAME[spot];
  return !game || isRequiredNow(save, level + 1, game);
}

/** Counts one watched ad for today. */
export function withGameAdUsed(save: SaveData, spot: GameAdSpot, now: Date): SaveData {
  const day = dailyKeyFor(now);
  const used = save.business.gameAds?.day === day ? save.business.gameAds.used : {};
  return {
    ...save,
    business: {
      ...save.business,
      gameAds: { day, used: { ...used, [spot]: usedToday(save, spot, now) + 1 } },
    },
  };
}

/** Lost rounds of ANY festival (all its stages together, from its record): the "try again with help" offer follows `keepGoingDue` over this. */
export const festivalLosses = (save: SaveData, eventId: string): number => {
  const r = festivalsOf(save).record[eventId];
  return r ? Math.max(0, r.plays - r.wins) : 0;
};

/** Failed rounds of the festival that must be completed (all stages together, from its record). */
export const requiredFestivalLosses = (save: SaveData): number =>
  festivalLosses(save, REQUIRED_FESTIVAL.id);

/**
 * What a watched ad gives that is applied to the save: a PASS (the lot, the van or the festival stage counts as done: no stars, score, Hype or money) and
 * the Second Floor's free polish step for the machine `target` (no money moves, so no ledger entry). Every other spot gives its help inside the game.
 */
export function withPassedByAd(
  save: SaveData,
  spot: GameAdSpot,
  stage = 0,
  target?: string,
): SaveData {
  if (spot === "floor_polish" && target) {
    const r = freePolish(save, target as StationId, Date.now());
    return r.ok ? r.save : save;
  }
  if (spot === "festival_double" && target) {
    // `target` = "<festival id>:<stage>"
    const at = target.lastIndexOf(":");
    const eventId = target.slice(0, at);
    const stageNo = Number(target.slice(at + 1));
    const amount = at > 0 ? festivalDoubleAmount(save, eventId, stageNo) : 0;
    return amount > 0
      ? appendLedgerEntry(
          { ...save, credits: save.credits + amount },
          "rewarded-ad",
          amount,
          festivalDoubleId(eventId, stageNo),
        )
      : save;
  }
  if (spot === "car_park_pass") return withRequiredPlayed(autoCarPark(save), "car-park");
  if (spot === "van_pass") return withRequiredPlayed(save, "kitchen-dispatch");
  if (spot === "dessert_run_pass") return withRequiredPlayed(save, "dessert-run");
  if (spot === "festival_pass" && stage > 0)
    return recordFestivalRound(save, REQUIRED_FESTIVAL.id, {
      score: 0,
      stars: 0,
      won: true,
      stage,
    });
  return save;
}

/** The ledger description of a stage's doubled prize: one per stage, so a repeat is refused by the ledger itself. */
export const festivalDoubleId = (eventId: string, stage: number): string =>
  `knifecraft-festival-double-${eventId}-${stage}`;

/** What a doubled prize adds, in cents: the stage's prize again, only for a stage whose prize is already paid and not yet doubled (0 otherwise). */
export function festivalDoubleAmount(save: SaveData, eventId: string, stage: number): number {
  if (!prizePaid(save, eventId, stage)) return 0;
  const id = festivalDoubleId(eventId, stage);
  if (save.economyLedger.some((e) => e.category === "rewarded-ad" && e.description === id))
    return 0;
  return festivalPrize(eventId, stage);
}

/** A fresh id for one watched ad (never sent as a placement: the placement is the spot). */
export function newGameAdRewardId(spot: GameAdSpot): string {
  const id =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
          b.toString(16).padStart(2, "0"),
        ).join("");
  return `knifecraft-${spot.replaceAll("_", "-")}-${id}`;
}

/** What the games ask of the app. */
export type GameAdsApi = {
  /** Whether to show the offer now. */
  offer: (spot: GameAdSpot) => boolean;
  /** Shows the ad; "ok" only when the platform said it was rewarded. `stage`: the festival stage a PASS is for; `target`: the machine a free polish is for. */
  watch: (spot: GameAdSpot, stage?: number, target?: string) => Promise<"ok" | "no">;
};

export const NO_GAME_ADS: GameAdsApi = { offer: () => false, watch: async () => "no" };
