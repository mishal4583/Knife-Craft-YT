import type { SaveData } from "../SaveManager";
import { dailyKeyFor, hashString, previousDayKey } from "../daily/DailyOrderManager";
import { starsAtFor } from "../prepRush";

/**
 * QUICK CUT PROGRESS (YouTube build, developer 2026-12-12: "a proper Quick Cut"; plan docs/planning/QUICK-CUT-PROPER-PLAN-2026-12-12.md).
 * What a play-again loop needs to remember, in ONE optional nested field `business.quickCut` (never a new top-level field):
 * the best score and stars, how many runs, whether the first-screen taster is done, today's challenge best and a day streak.
 *
 * NO MONEY, no ledger entry, no Reputation (those stay in reputation.ts / collection.ts through `quickCutDone`).
 * DAYS are the device's calendar day (`dailyKeyFor`, the same day the daily gift uses), not the game day.
 * THE DAILY CHALLENGE is the same ingredient order for the whole day (a seed hashed from the day's key, never Math.random). A miss never blocks
 * anything: a player can run as many times as they like, only the best of the day is kept.
 * THE STREAK counts days in a row with at least one run. A missed day starts again at 1; nothing is taken away and nothing is locked.
 */
export type QuickCutProgress = {
  v: 1;
  /** The best score ever, and the stars of that run. */
  best: number;
  bestStars: number;
  /** Finished runs (the first-screen taster counts). */
  runs: number;
  /** The first-screen taster has been played and left (a brand-new player sees it once). */
  tasterDone: boolean;
  /** Today's challenge: the day it belongs to and the best of that day. */
  daily?: { day: string; best: number; stars: number };
  /** Days in a row with a run, and the last such day. */
  streak: number;
  lastDay: string;
};

export const emptyQuickCut = (): QuickCutProgress => ({
  v: 1,
  best: 0,
  bestStars: 0,
  runs: 0,
  tasterDone: false,
  streak: 0,
  lastDay: "",
});

const whole = (v: unknown): number => Math.max(0, Math.floor(Number(v) || 0));
const dayKey = (v: unknown): string =>
  typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "";

/** The save's Quick Cut progress, read defensively (an old or odd save gives an empty or a cleaned one). */
export function quickCutOf(save: SaveData): QuickCutProgress {
  const q = save.business.quickCut;
  if (!q || typeof q !== "object") return emptyQuickCut();
  const dailyDay = dayKey(q.daily?.day);
  return {
    v: 1,
    best: whole(q.best),
    bestStars: Math.min(3, whole(q.bestStars)),
    runs: whole(q.runs),
    tasterDone: q.tasterDone === true,
    ...(dailyDay
      ? {
          daily: {
            day: dailyDay,
            best: whole(q.daily?.best),
            stars: Math.min(3, whole(q.daily?.stars)),
          },
        }
      : {}),
    streak: whole(q.streak),
    lastDay: dayKey(q.lastDay),
  };
}

const withQuickCut = (save: SaveData, q: QuickCutProgress): SaveData => ({
  ...save,
  business: { ...save.business, quickCut: q },
});

/** The day's challenge seed: the same for everyone on the same day (a hash of "YYYY-MM-DD"), and never the plain run's fixed seed. */
export const dailySeedFor = (now: Date): number =>
  hashString(`quick-cut-${dailyKeyFor(now)}`) >>> 0 || 1;

/** Today's best in the challenge (0 when none yet today). */
export function dailyBestToday(save: SaveData, now: Date): { best: number; stars: number } {
  const d = quickCutOf(save).daily;
  return d && d.day === dailyKeyFor(now) ? { best: d.best, stars: d.stars } : { best: 0, stars: 0 };
}

/** The streak as the player should see it today: it still counts if the last run was today or yesterday, and is 0 after a longer gap. */
export function streakToday(save: SaveData, now: Date): number {
  const q = quickCutOf(save);
  const today = dailyKeyFor(now);
  return q.lastDay === today || q.lastDay === previousDayKey(today) ? q.streak : 0;
}

/** True when today still has no run (the "come back" nudge: today's run keeps the streak going). */
export const playedToday = (save: SaveData, now: Date): boolean =>
  quickCutOf(save).lastDay === dailyKeyFor(now);

export type QuickRun = { score: number; stars: number; daily: boolean };

/** A finished run: the saved best, the run count, today's challenge best and the streak. Pure; the caller persists it. */
export function withQuickRun(save: SaveData, run: QuickRun, now: Date): SaveData {
  const q = quickCutOf(save);
  const today = dailyKeyFor(now);
  const stars = Math.max(0, Math.min(3, Math.floor(run.stars)));
  const score = whole(run.score);
  const isBest = score > q.best;
  const streak =
    q.lastDay === today
      ? Math.max(1, q.streak)
      : q.lastDay === previousDayKey(today)
        ? q.streak + 1
        : 1;
  const todaysDaily = q.daily && q.daily.day === today ? q.daily : undefined;
  const daily = run.daily
    ? {
        day: today,
        best: Math.max(todaysDaily?.best ?? 0, score),
        stars: Math.max(todaysDaily?.stars ?? 0, stars),
      }
    : q.daily;
  return withQuickCut(save, {
    v: 1,
    best: isBest ? score : q.best,
    bestStars: isBest ? stars : q.bestStars,
    runs: q.runs + 1,
    tasterDone: q.tasterDone,
    ...(daily ? { daily } : {}),
    streak,
    lastDay: today,
  });
}

/** The first-screen taster is over (the player went on to the restaurant): never shown again. */
export function withTasterDone(save: SaveData): SaveData {
  const q = quickCutOf(save);
  return q.tasterDone ? save : withQuickCut(save, { ...q, tasterDone: true });
}

/** Whether this save should open on the Quick Cut taster: a brand-new player, who has not seen it and has named nothing yet. */
export const needsTaster = (save: SaveData): boolean =>
  !quickCutOf(save).tasterDone &&
  save.levelProgress.completedLevelIds.length === 0 &&
  save.settings.restaurantName === undefined;

/** Pieces still to cut for the next star, from the run's prepared count (stars are by pieces cut: a miss costs nothing). 0 when all three are earned. */
export function piecesToNextStar(prepared: number, taster = false): number {
  const [two, three] = starsAtFor(taster);
  if (prepared < two) return two - prepared;
  if (prepared < three) return three - prepared;
  return 0;
}

/** What the Quick Cut screen shows and needs, read from the save once a render (the save changes after every run). */
export type QuickInfo = {
  best: number;
  dailyBest: number;
  /** Days in a row, as it stands today (0 when the last run was before yesterday). */
  streak: number;
  playedToday: boolean;
  /** Today's challenge seed (dailySeedFor). */
  seed: number;
};

export function quickInfoOf(save: SaveData, now: Date): QuickInfo {
  return {
    best: quickCutOf(save).best,
    dailyBest: dailyBestToday(save, now).best,
    streak: streakToday(save, now),
    playedToday: playedToday(save, now),
    seed: dailySeedFor(now),
  };
}

/**
 * The Kitchen tile's second line (retention plan 2026-12-12, phase B): what Quick Cut offers TODAY, in a few words. A new player sees what the mode is; one who has played sees
 * today's challenge and the streak. Short copy by design (`ui-copy-qa`); a missed day only drops the streak number (never a loss of anything else).
 */
export function quickTileLine(info: QuickInfo): string {
  if (info.streak > 0 && info.playedToday)
    return `🔥 ${info.streak} day${info.streak > 1 ? "s" : ""} in a row`;
  if (info.streak > 0) return `🔥 ${info.streak}-day streak · today's challenge is open`;
  if (info.best > 0) return "a new daily challenge is open";
  return "30 seconds · swipe the belt · no fail";
}
