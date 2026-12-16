/**
 * THE REPUTATION BAR (developer 2026-12-16: "plan and design for a reputation bar to see the reputation, it is the points that determine going up in the
 * restaurant ranking"; plan `docs/planning/REPUTATION-BAR-PLAN-2026-12-16.md`). ONE goal: the points that beat the next rival, because that is the only
 * thing that raises the rank. Pure presentation: it reads a `CityRanking` and changes no number, no money, no save.
 *
 * States:
 *   chase     the bar fills toward the next rival; `have / goal`, `toGo` points to go.
 *   close     the same, with `toGo` small: the card says so and the fill pulses.
 *   campaign  the next rival is the city's best and the campaign is not finished: the points are enough, the levels are not (no number to chase).
 *   top       #1: nobody left to pass.
 */
import { toPass, type CityRanking } from "./cityRanking";
import { LAST_CAMPAIGN_LEVEL } from "./restaurantProgression";

export type ReputationBarState = "chase" | "close" | "campaign" | "top";

export type ReputationBar = {
  state: ReputationBarState;
  /** 0-1 of the way from the last rival passed to the next one (the existing `fraction`); 1 when there is nothing to chase. */
  fraction: number;
  /** The player's reputation. */
  have: number;
  /** The points that beat the next rival (`next.reputation + 1`), or null when there is nothing to chase. */
  goal: number | null;
  /** Points still missing (0 when there is nothing to chase). */
  toGo: number;
  /** The rival to pass, or null at #1. */
  nextName: string | null;
  /** The number written in the bar: "2,710 / 2,715", or "2,710" when there is nothing to chase. */
  label: string;
  /** The chip beside the bar: "+5 to rank up", "Only +5 to rank up!", or "" when there is nothing to chase. */
  chip: string;
  /** The same for a short window: "+5". */
  chipShort: string;
  /** The line under the bar. */
  line: string;
};

/** A rank-up this near is "close": at most this many points, or a tenth of the gap, whichever is more. */
export const CLOSE_POINTS = 10;
export const CLOSE_SHARE = 0.1;

const fmt = (n: number) => n.toLocaleString("en-US");

export function reputationBar(c: CityRanking): ReputationBar {
  const have = c.reputation;
  if (!c.next) {
    return {
      state: "top",
      fraction: 1,
      have,
      goal: null,
      toGo: 0,
      nextName: null,
      label: fmt(have),
      chip: "",
      chipShort: "",
      line: "The city's best restaurant",
    };
  }
  const goal = c.next.reputation + 1;
  const toGo = toPass(c);
  if (c.needsCampaign && toGo === 0) {
    return {
      state: "campaign",
      fraction: 1,
      have,
      goal: null,
      toGo: 0,
      nextName: c.next.name,
      label: fmt(have),
      chip: "",
      chipShort: "",
      line: `Finish all ${LAST_CAMPAIGN_LEVEL} levels to take #1`,
    };
  }
  // The gap the bar spans: from the last rival passed (or 0) to the goal.
  const lo = c.passed?.reputation ?? 0;
  const gap = Math.max(1, goal - lo);
  const close = toGo <= Math.max(CLOSE_POINTS, Math.round(gap * CLOSE_SHARE));
  return {
    state: close ? "close" : "chase",
    fraction: Math.min(1, Math.max(0, c.fraction)),
    have,
    goal,
    toGo,
    nextName: c.next.name,
    label: `${fmt(have)} / ${fmt(goal)}`,
    chip: close ? `Only +${fmt(toGo)} to rank up!` : `+${fmt(toGo)} to rank up`,
    chipShort: `+${fmt(toGo)}`,
    line: `Next: ${c.next.name}`,
  };
}
