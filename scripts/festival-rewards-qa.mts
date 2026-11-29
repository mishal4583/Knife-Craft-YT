/**
 * WHAT A FESTIVAL PAYS (developer 2026-11-29), and the Hype of Dessert Run and Unload the Van. Money once a stage, in one ledger entry that
 * matches the wallet; nothing for a loss or an ad's pass; Hype with its limits.
 *
 *   npx tsx scripts/festival-rewards-qa.mts
 */
import { DEFAULT_SAVE, type SaveData } from "../src/game/SaveManager";
import { FESTIVAL_EVENTS } from "../src/game/festival/events";
import { festivalsOf } from "../src/game/festival/state";
import {
  CHAMPION_HYPE,
  applyFestivalResult,
  festivalPrize,
  festivalPurse,
  prizePaid,
} from "../src/game/festival/rewards";
import { secondFloorOf } from "../src/game/restaurant/secondFloor";
import { extraReputation, emptyReputation } from "../src/game/restaurant/reputation";
import { withFreePlayWin } from "../src/game/restaurant/playHype";
import { withPassedByAd } from "../src/game/ads/gameAds";
import { dollars } from "../src/game/money";

let failures = 0;
function assert(cond: boolean, msg: string, detail?: unknown): void {
  console.log(
    `  ${cond ? "ok " : "FAIL"} ${msg}${cond || detail === undefined ? "" : " " + JSON.stringify(detail)}`,
  );
  if (!cond) failures++;
}
const base: SaveData = {
  ...DEFAULT_SAVE,
  credits: dollars(100),
  economyLedger: [],
  business: { ...DEFAULT_SAVE.business, reputation: emptyReputation() },
};
const hype = (s: SaveData) => secondFloorOf(s).hype ?? 0;
const noHype = (s: SaveData): SaveData => ({
  ...s,
  business: { ...s.business, secondFloor: { ...secondFloorOf(s), hype: 0 } },
});
const nextDay = (s: SaveData): SaveData => ({
  ...s,
  business: {
    ...s.business,
    calendar: { ...s.business.calendar, businessDay: s.business.calendar.businessDay + 1 },
  },
});
const win = (stage: number, stars = 3) => ({ score: 500, stars, won: true, stage });
const burger = FESTIVAL_EVENTS[0]!.id;
const prizes = (s: SaveData) => s.economyLedger.filter((e) => e.category === "festival-prize");
const balanced = (s: SaveData) =>
  base.credits + s.economyLedger.reduce((t, e) => t + e.amount, 0) === s.credits;

console.log("A. The table");
{
  const row = (id: string) => [1, 2, 3].map((k) => festivalPrize(id, k) / 100);
  assert(
    JSON.stringify(row(FESTIVAL_EVENTS[0]!.id)) === "[100,150,250]" &&
      JSON.stringify(row(FESTIVAL_EVENTS[8]!.id)) === "[260,390,650]" &&
      JSON.stringify(row(FESTIVAL_EVENTS[14]!.id)) === "[380,570,950]",
    "A1: festival 1 pays $100 / $150 / $250, the 9th $260 / $390 / $650, the 15th $380 / $570 / $950",
    [row(FESTIVAL_EVENTS[0]!.id), row(FESTIVAL_EVENTS[14]!.id)],
  );
  const total = FESTIVAL_EVENTS.reduce(
    (t, e) => t + festivalPrize(e.id, 1) + festivalPrize(e.id, 2) + festivalPrize(e.id, 3),
    0,
  );
  assert(
    FESTIVAL_EVENTS.length === 15 &&
      total === dollars(18_000) &&
      festivalPurse(1) === dollars(500) &&
      festivalPrize("nothing", 1) === 0 &&
      festivalPrize(burger, 4) === 0,
    "A2: $18,000 over all fifteen; nothing for a festival or stage there is not",
    total,
  );
}

console.log("B. Money once a stage");
{
  const one = applyFestivalResult(base, burger, win(1));
  assert(
    one.reward.prize === dollars(100) &&
      one.save.credits === base.credits + dollars(100) &&
      prizes(one.save).length === 1 &&
      prizePaid(one.save, burger, 1) &&
      balanced(one.save),
    "B1: the first win pays the prize in ONE festival-prize entry; wallet = opening + ledger",
  );
  const again = applyFestivalResult(one.save, burger, win(1));
  const reloaded = JSON.parse(JSON.stringify(one.save)) as SaveData;
  const afterReload = applyFestivalResult(reloaded, burger, win(1));
  assert(
    again.reward.prize === 0 &&
      again.save.credits === one.save.credits &&
      afterReload.reward.prize === 0 &&
      prizes(afterReload.save).length === 1,
    "B2: a replay pays no money, also after a save and load",
  );
  const lost = applyFestivalResult(base, burger, { score: 10, stars: 0, won: false, stage: 1 });
  assert(
    lost.reward.prize === 0 &&
      lost.reward.hype === 0 &&
      lost.save.credits === base.credits &&
      festivalsOf(lost.save).record[burger]!.plays === 1,
    "B3: a lost round is counted and pays nothing",
  );
  const passed = withPassedByAd(
    { ...base, business: { ...base.business, festivals: festivalsOf(lost.save) } },
    "festival_pass",
    1,
  );
  assert(
    passed.credits === base.credits &&
      prizes(passed).length === 0 &&
      hype(passed) === 0 &&
      festivalsOf(passed).record[burger]!.cleared === 1,
    "B4: an ad's pass clears the stage and pays no money and no Hype",
  );
  const later = applyFestivalResult(passed, burger, win(1));
  assert(
    later.reward.prize === dollars(100),
    "B5: winning that stage later by playing still pays it",
  );
  let s = base;
  for (const k of [1, 2, 3]) s = applyFestivalResult(noHype(s), burger, win(k)).save;
  assert(
    s.credits === base.credits + dollars(500) && prizes(s).length === 3 && balanced(s),
    "B6: the three stages pay the whole purse",
  );
}

console.log("C. Hype");
{
  const one = applyFestivalResult(base, burger, win(1, 2));
  assert(one.reward.hype === 10 && hype(one.save) === 10, "C1: a first win pays Hype by its stars");
  const replay = applyFestivalResult(one.save, burger, win(1, 3));
  const replayTwice = applyFestivalResult(replay.save, burger, win(1, 3));
  const tomorrow = applyFestivalResult(nextDay(replayTwice.save), burger, win(1, 3));
  assert(
    replay.reward.hype === 15 && replayTwice.reward.hype === 0 && tomorrow.reward.hype === 15,
    "C2: replays pay Hype once a game day in total",
    [replay.reward.hype, replayTwice.reward.hype, tomorrow.reward.hype],
  );
  let s = base;
  for (const k of [1, 2]) s = applyFestivalResult(noHype(s), burger, win(k)).save;
  const champion = applyFestivalResult(noHype(s), burger, win(3));
  const championAgain = applyFestivalResult(nextDay(noHype(champion.save)), burger, win(3));
  assert(
    champion.reward.hype === 15 + CHAMPION_HYPE && championAgain.reward.hype === 15,
    "C3: the first third-stage win adds 20, once",
    [champion.reward.hype, championAgain.reward.hype],
  );
  assert(
    champion.reward.reputation === 30 + 50 && extraReputation(champion.save) === 30 * 3 + 50,
    "C4: three-star stages and the finished festival count for reputation",
    [champion.reward.reputation, extraReputation(champion.save)],
  );
}

console.log("D. Dessert Run and Unload the Van");
{
  const a = withFreePlayWin(base, "dessert-run", 3);
  const again = withFreePlayWin(a, "dessert-run", 3);
  const van = withFreePlayWin(again, "kitchen-dispatch", 2);
  const tomorrow = withFreePlayWin(nextDay(van), "dessert-run", 1);
  assert(
    hype(a) === 15 && hype(again) === 15 && hype(van) === 25 && hype(tomorrow) === 30,
    "D1: 5 / 10 / 15 by stars, once a game day for each of the two",
    [hype(a), hype(again), hype(van), hype(tomorrow)],
  );
  assert(
    [a, van, tomorrow].every(
      (x) => x.credits === base.credits && x.economyLedger === base.economyLedger,
    ) &&
      extraReputation(a) === 10 &&
      extraReputation(van) === 10,
    "D2: no money; three stars also count for reputation",
  );
}

console.log(failures ? `FESTIVAL REWARDS QA: ${failures} FAILED` : "FESTIVAL REWARDS QA: ALL PASS");
process.exit(failures ? 1 : 0);
