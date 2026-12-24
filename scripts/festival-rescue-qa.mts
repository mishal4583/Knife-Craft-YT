/**
 * THE STAR SAVER AND THE ORDER HELP (developer 2026-12-24; docs/planning/FESTIVAL-DIFFICULTY-PLAN-2026-12-24.md, parts A, D and E).
 *  A  the round pauses exactly when the next customer to leave would take the third star, and offers only power-ups the player has
 *  B  the ad: its own spot, 3 a day, once a round, never the coached round or the required festival's first try; "Keep cooking" is always there
 *  C  which plate is for whom, what it still needs, and a wrong topping taken off with a tap
 *  D  the final rush and the close call
 * Run: npx tsx scripts/festival-rescue-qa.mts
 */
import { readFileSync } from "node:fs";
import { FESTIVAL_EVENTS, paceOfStage } from "../src/game/festival/events.ts";
import {
  act,
  addPowerCharge,
  buildingFor,
  isRush,
  missingFrom,
  orderScore,
  startState,
  tick,
} from "../src/game/festival/kitchen.ts";
import { nextAction } from "../src/game/festival/bot.ts";
import { KEEPERS, rescueNeeded } from "../src/game/festival/rescue.ts";
import { GAME_AD_CAP, isPassSpot } from "../src/game/ads/gameAds.ts";
import { AD_PLACEMENT } from "../src/game/PlayablesSDK.ts";
import type { FoodId, RoundConfig, RoundState } from "../src/game/festival/types.ts";

let failures = 0;
const assert = (ok: unknown, label: string, detail?: unknown) => {
  if (!ok) failures++;
  console.log(
    ok ? `  ok   ${label}` : `FAIL: ${label} ${detail === undefined ? "" : JSON.stringify(detail)}`,
  );
};
const roundOf = (e: number, s: number, seed = 7): RoundConfig => {
  const event = FESTIVAL_EVENTS[e - 1]!;
  return event.round!(paceOfStage(event, s), seed);
};
const until = (round: RoundConfig, stop: (s: RoundState) => boolean, from = startState(round)) => {
  let s = from;
  while (!s.done && !stop(s)) s = tick(round, s, 100).state;
  return s;
};

console.log("A. When it pauses");
{
  const strict = roundOf(5, 2);
  const s = until(strict, (x) => !!rescueNeeded(strict, x));
  const need = rescueNeeded(strict, s)!;
  assert(
    s.lost === 0 && need && need.place >= 1,
    "A1: from festival 5 before the first customer leaves",
    need,
  );
  assert(need.powers.join() === KEEPERS.join(), "A2: it offers Patience, then Freeze");
  const saved = act(strict, s, { kind: "power", power: "patience" }).state;
  assert(rescueNeeded(strict, saved) === null, "A3: Patience really saves them");
  const frozen = act(strict, s, { kind: "power", power: "freeze" }).state;
  assert(rescueNeeded(strict, frozen) === null, "A4: nor does it nag while time is frozen");
  const empty = { ...s, powers: { patience: 0, instant: 1, freeze: 0 } };
  assert(
    rescueNeeded(strict, empty)?.powers.length === 0,
    "A5: with neither left it offers none (the ad's case)",
  );
  assert(
    rescueNeeded(
      strict,
      act(strict, addPowerCharge(empty, "patience"), { kind: "power", power: "patience" }).state,
    ) === null,
    "A6: the ad's Patience, used at once, saves them",
  );
  assert(
    rescueNeeded(strict, { ...s, lost: 1 }) === null,
    "A7: no pause once the third star is gone",
  );
  assert(
    rescueNeeded(strict, { ...s, cooked: 10, perfect: 1 }) === null,
    "A7b: nor when the cooking has already lost it (the card would promise a star that is gone)",
  );
  const kind = roundOf(2, 2);
  assert(
    until(kind, (x) => !!rescueNeeded(kind, x)).lost === 1,
    "A8: where one may leave, only before the second",
  );
}

console.log("B. The ad");
{
  const game = readFileSync("src/components/kc/festival/FestivalGame.tsx", "utf8");
  assert(
    GAME_AD_CAP.festival_rescue === 3 &&
      AD_PLACEMENT.festivalRescue === "festival_rescue" &&
      !isPassSpot("festival_rescue"),
    "B1: its own placement, three a day, never a pass",
  );
  const block = game.slice(game.indexOf("const saveStar ="), game.indexOf("const spendPower"));
  assert(
    /!coach/.test(block) &&
      /event\.id !== REQUIRED_FESTIVAL\.id \|\| losses > 0/.test(block) &&
      /past\.adShown/.test(block) &&
      /ads\.offer\("festival_rescue"\)/.test(block) &&
      /need\.powers\.length === 0/.test(block),
    "B2: only with no booster left, once a round, never coached nor on the required festival's first try",
  );
  assert(
    /testId="fest-saver-close"[\s\S]{0,40}Keep cooking/.test(game),
    "B3: 'Keep cooking' is always on the card",
  );
}

console.log("C. The order help");
{
  const round = roundOf(1, 3);
  let s = until(round, (x) => x.customers.length > 0);
  let steps = 0;
  while (!buildingFor(round.kitchen, s).length && steps++ < 400) {
    const a = nextAction(round, s);
    s = a ? act(round, s, a).state : tick(round, s, 200).state;
  }
  const b = buildingFor(round.kitchen, s)[0]!;
  const left = missingFrom(s.plates[b.plate]!, b.parts);
  assert(
    b.customer.id === Math.min(...s.customers.map((c) => c.id)) &&
      left.length === b.parts.length - s.plates[b.plate]!.length,
    "C1: a started plate belongs to the longest waiting customer it fits, and only the rest is still needed",
  );
  const unfinished = act(round, { ...s, selected: b.plate }, { kind: "plate", plate: b.plate });
  assert(
    unfinished.events[0]?.type === "hint" &&
      unfinished.state.plates[b.plate]!.length === s.plates[b.plate]!.length,
    "C2: tapping a plate somebody waits for never takes food off it",
  );
  const raw = (item: string) =>
    round.kitchen.cookers.some((c) => Object.keys(c.cookMs).includes(item));
  const loose = round.kitchen.trays
    .map((x) => x.item)
    .filter((x) => x !== round.kitchen.base && !raw(x));
  const bad = {
    ...s,
    selected: 0,
    plates: s.plates.map((p, i) =>
      i === 0
        ? [
            { item: round.kitchen.base, quality: "good" as const },
            ...[loose[0]!, loose[0]!, loose[0]!].map((item) => ({
              item,
              quality: "good" as const,
            })),
          ]
        : p,
    ),
  };
  const off = act(round, bad, { kind: "plate", plate: 0 });
  assert(
    off.state.plates[0]!.length === 3 && off.state.wasted === bad.wasted,
    "C3: a plate nobody wants gives a topping back for a tap, nothing wasted",
    off.events,
  );
  const good = (items: readonly FoodId[]) =>
    items.map((item) => ({ item, quality: "good" as const }));
  const topped = [round.kitchen.base, ...loose.slice(0, 2)];
  const wants = [{ item: { kind: "dish" as const, parts: [...topped] }, done: false }];
  const twice = {
    ...s,
    selected: 1,
    customers: [{ ...s.customers[0]!, wants }],
    plates: s.plates.map((p, i) => (i < 2 ? good(topped.slice(0, 2)) : p)),
  };
  const spare = act(round, twice, { kind: "plate", plate: 1 });
  assert(
    spare.state.plates[1]!.length === 2,
    "C4: a spare plate that fits an order keeps its food",
    spare.events,
  );
  const early = act(round, { ...twice, customers: [] }, { kind: "plate", plate: 1 });
  assert(
    early.state.plates[1]!.length === 2,
    "C5: so does one built before anyone has ordered",
    early.events,
  );
}

console.log("D. The shape of a round");
{
  const long = roundOf(1, 3);
  const n = long.orders.length;
  const short = roundOf(1, 1);
  assert(
    isRush(long, n - 1) &&
      isRush(long, n - 3) &&
      !isRush(long, n - 4) &&
      !short.orders.some((_, i) => isRush(short, i)),
    "D1: the last three customers are the final rush, never in a short round",
    { long: n, short: short.orders.length },
  );
  const s = until(long, (x) => x.customers.length > 0);
  const c = s.customers[0]!;
  assert(
    orderScore(long.kitchen, c, 4, true) > orderScore(long.kitchen, c, 4) &&
      orderScore(long.kitchen, c, 1, true) === orderScore(long.kitchen, c, 1),
    "D2: a combo counts double there, a single serve the same",
  );
}
console.log(
  failures ? `\nFESTIVAL RESCUE QA: ${failures} FAILED` : "\nFESTIVAL RESCUE QA: ALL PASS",
);
process.exit(failures ? 1 : 0);
