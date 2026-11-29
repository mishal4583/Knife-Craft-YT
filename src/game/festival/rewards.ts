/**
 * WHAT A FESTIVAL PAYS (developer 2026-11-29: "in festival hype and money"; the prize table approved the same day). Until then a festival paid
 * nothing. In-game dollars only (Playgama 2.5.1).
 *
 *  - PRIZE MONEY, once for each stage, ever: festival k (1-15) has a purse of $500 + $100 x (k - 1), paid 20 / 30 / 50 % over its three stages
 *    ($18,000 over all fifteen). One "festival-prize" ledger entry, written in the same save as the stage's `paid` mark.
 *  - HYPE for a round WON: 5 / 10 / 15 by its stars, and 20 more the first time the third stage is won. A stage's first win always pays it;
 *    replays of paid stages pay Hype once a game day in total.
 *  - REPUTATION (restaurant/reputation.ts): a stage with three stars, and the whole festival.
 * A lost or left round pays nothing. An ad's pass never comes here, so it pays nothing either.
 */
import type { SaveData } from "../SaveManager";
import { dollars } from "../money";
import { appendLedgerEntry } from "../economy/EconomyLedger";
import { HYPE_BY_STARS } from "../business/fridgeSort";
import { playDayOf } from "../business/playDay";
import { addHype } from "../restaurant/secondFloor";
import { extraReputation, withFestivalReputation } from "../restaurant/reputation";
import { FESTIVAL_EVENTS, FESTIVAL_STAGES } from "./events";
import { festivalsOf, recordFestivalRound, withFestivals } from "./state";

/** Each stage's share of the festival's purse, in percent. */
export const STAGE_SHARE: readonly number[] = [20, 30, 50];
export const CHAMPION_HYPE = 20;

/** The purse of the n-th festival (1-based), in cents. */
export const festivalPurse = (n: number): number => dollars(500 + 100 * (n - 1));

/** The prize of one stage of a festival, in cents (0 for a festival or stage there is not). */
export function festivalPrize(eventId: string, stage: number): number {
  const index = FESTIVAL_EVENTS.findIndex((e) => e.id === eventId);
  const share = STAGE_SHARE[stage - 1];
  return index < 0 || share === undefined
    ? 0
    : Math.round((festivalPurse(index + 1) * share) / 100);
}

const bit = (stage: number): number => 1 << (stage - 1);

/** Whether a stage's prize has been paid already. */
export const prizePaid = (save: SaveData, eventId: string, stage: number): boolean =>
  ((festivalsOf(save).record[eventId]?.paid ?? 0) & bit(stage)) !== 0;

/** What a finished round gave, for the result card. */
export type FestivalReward = { prize: number; hype: number; reputation: number };

export const NO_REWARD: FestivalReward = { prize: 0, hype: 0, reputation: 0 };

/** A finished round: recorded, and, when it was won, paid. */
export function applyFestivalResult(
  save: SaveData,
  eventId: string,
  round: { score: number; stars: number; won: boolean; stage?: number },
): { save: SaveData; reward: FestivalReward } {
  const championBefore = (festivalsOf(save).record[eventId]?.cleared ?? 0) >= FESTIVAL_STAGES;
  let out = recordFestivalRound(save, eventId, round);
  const stage = Math.floor(round.stage ?? 1);
  if (!round.won || festivalPrize(eventId, stage) <= 0) return { save: out, reward: NO_REWARD };

  const state = festivalsOf(out);
  const record = state.record[eventId]!;
  const firstWin = !prizePaid(out, eventId, stage);
  let prize = 0;
  if (firstWin) {
    prize = festivalPrize(eventId, stage);
    out = withFestivals(out, {
      ...state,
      record: { ...state.record, [eventId]: { ...record, paid: (record.paid ?? 0) | bit(stage) } },
    });
    out = appendLedgerEntry(
      { ...out, credits: out.credits + prize },
      "festival-prize",
      prize,
      `festival-prize:${eventId}:${stage}`,
    );
  }

  const day = playDayOf(out);
  const champion = !championBefore && record.cleared >= FESTIVAL_STAGES;
  let hype = champion ? CHAMPION_HYPE : 0;
  if (firstWin) hype += HYPE_BY_STARS[round.stars as 0 | 1 | 2 | 3] ?? 0;
  else if (festivalsOf(out).hypeDay !== day) {
    hype += HYPE_BY_STARS[round.stars as 0 | 1 | 2 | 3] ?? 0;
    out = withFestivals(out, { ...festivalsOf(out), hypeDay: day });
  }
  if (hype > 0) out = addHype(out, hype);

  const reputationBefore = extraReputation(out);
  out = withFestivalReputation(out, {
    eventId,
    stage,
    stars: round.stars,
    finished: record.cleared >= FESTIVAL_STAGES,
  });
  return {
    save: out,
    reward: { prize, hype, reputation: extraReputation(out) - reputationBefore },
  };
}
