/**
 * A HUMAN-LIKE FESTIVAL PLAYER for the tests (developer 2026-12-24). `game/festival/bot.ts` never reads, never forgets and never taps wrong, so two earlier tunings that were
 * proved with it were still too hard for people. This one plays the same rules but needs time to tap, more time to look an order up before each food, is slower with more
 * customers in front of it, and sometimes taps the wrong tray. It uses no power-ups. The three profiles are a MODEL, not measured people.
 */
import { nextAction } from "../src/game/festival/bot.ts";
import { act, resultOf, startState, tick, type RoundResult } from "../src/game/festival/kitchen.ts";
import { rivalPlan } from "../src/game/festival/rival.ts";
import type { FestivalEvent } from "../src/game/festival/events.ts";
import type { Pace, RoundConfig } from "../src/game/festival/types.ts";

export type Human = { tap: number; look: number; wrong: number };
export const HUMANS = {
  newcomer: { tap: 900, look: 900, wrong: 0.08 },
  average: { tap: 700, look: 600, wrong: 0.05 },
  skilled: { tap: 500, look: 300, wrong: 0.02 },
} as const satisfies Record<string, Human>;

export const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export function playHuman(
  round: RoundConfig,
  h: Human,
  rand: () => number,
  rival: number,
): RoundResult {
  let state = startState(round);
  let wait = 400;
  while (!state.done && state.now < 15 * 60_000) {
    state = tick(round, state, 100).state;
    wait -= 100;
    if (wait > 0 || state.done) continue;
    let action = nextAction(round, state);
    if (!action) {
      wait = 200;
      continue;
    }
    wait = h.tap * (0.7 + 0.6 * rand()) * (1 + 0.15 * Math.max(0, state.customers.length - 1));
    if (action.kind === "tray") {
      wait += h.look * (0.6 + 0.8 * rand());
      if (rand() < h.wrong) {
        const trays = round.kitchen.trays;
        action = { kind: "tray", item: trays[Math.floor(rand() * trays.length)]!.item };
      }
    }
    state = act(round, state, action).state;
  }
  return resultOf(round, state, rival);
}

export type Rates = { win: number; three: number };
/** Win and three-star rates (0-1) of each profile over `n` seeded rounds of a stage. */
export function humanRates<K extends keyof typeof HUMANS>(
  event: FestivalEvent,
  stage: number,
  pace: Pace,
  n: number,
  who: readonly K[],
): Record<K, Rates> {
  const out = Object.fromEntries(who.map((w) => [w, { win: 0, three: 0 }])) as Record<K, Rates>;
  for (let k = 1; k <= n; k++) {
    const round = event.round!(pace, k * 101);
    const rival = rivalPlan(round, k * 101).final;
    for (const w of who) {
      const r = playHuman(round, HUMANS[w], seeded(k * 7919 + event.number * 31 + stage), rival);
      if (r.won) out[w].win += 1 / n;
      if (r.stars === 3) out[w].three += 1 / n;
    }
  }
  return out;
}
