/**
 * FESTIVAL "DOUBLE THE PRIZE" (developer 2026-12-19, rewarded-ads audit of the mini-games and festivals; ads/gameAds.ts `festival_double`).
 * A WIN-side offer on the card of the round that just earned a stage's prize. It adds that prize once more, as ONE "rewarded-ad" ledger entry that keeps
 * opening cash + ledger = closing cash, never for a stage whose prize was not paid, never twice, never for a loss, never on a replay of a paid stage.
 *
 *   npx tsx scripts/festival-double-qa.mts
 */
import fs from "node:fs";
import path from "node:path";
import { DEFAULT_SAVE, type SaveData } from "../src/game/SaveManager";
import { FESTIVAL_EVENTS } from "../src/game/festival/events";
import { applyFestivalResult, festivalPrize, prizePaid } from "../src/game/festival/rewards";
import {
  GAME_AD_CAP,
  festivalDoubleAmount,
  festivalDoubleId,
  withGameAdUsed,
  withPassedByAd,
} from "../src/game/ads/gameAds";
import { AD_PLACEMENT } from "../src/game/PlayablesSDK";
import { emptyReputation } from "../src/game/restaurant/reputation";
import { dollars } from "../src/game/money";

let failures = 0;
function assert(cond: boolean, msg: string, detail?: unknown): void {
  console.log(
    `  ${cond ? "ok " : "FAIL"} ${msg}${cond || detail === undefined ? "" : " " + JSON.stringify(detail)}`,
  );
  if (!cond) failures++;
}
const root = path.resolve(import.meta.dirname, "..");
const read = (p: string) => fs.readFileSync(path.join(root, p), "utf8");
const base: SaveData = {
  ...DEFAULT_SAVE,
  credits: dollars(100),
  economyLedger: [],
  business: { ...DEFAULT_SAVE.business, reputation: emptyReputation() },
};
const burger = FESTIVAL_EVENTS[0]!.id;
const win = (stage: number) => ({ score: 500, stars: 3, won: true, stage });
const target = (stage: number) => `${burger}:${stage}`;
const doubles = (s: SaveData) =>
  s.economyLedger.filter(
    (e) => e.category === "rewarded-ad" && e.description?.startsWith("knifecraft-festival-double-"),
  );
const balanced = (s: SaveData) =>
  base.credits + s.economyLedger.reduce((t, e) => t + e.amount, 0) === s.credits;

console.log("A. The offer's amount");
{
  const lost = applyFestivalResult(base, burger, {
    score: 10,
    stars: 0,
    won: false,
    stage: 1,
  }).save;
  assert(
    festivalDoubleAmount(lost, burger, 1) === 0,
    "a lost round: nothing to double (the prize was never paid)",
  );
  assert(festivalDoubleAmount(base, burger, 1) === 0, "a stage never played: nothing to double");
  const won = applyFestivalResult(base, burger, win(1)).save;
  assert(prizePaid(won, burger, 1), "the first win pays the stage's prize");
  assert(
    festivalDoubleAmount(won, burger, 1) === festivalPrize(burger, 1) &&
      festivalPrize(burger, 1) > 0,
    "a paid, not yet doubled stage: the prize again",
  );
  assert(festivalDoubleAmount(won, burger, 2) === 0, "another stage (not won): 0");
}

console.log("B. The payout");
{
  const won = applyFestivalResult(base, burger, win(1)).save;
  const after = withPassedByAd(
    withGameAdUsed(won, "festival_double", new Date()),
    "festival_double",
    1,
    target(1),
  );
  const prize = festivalPrize(burger, 1);
  assert(after.credits === won.credits + prize, "the wallet gains the prize once more", {
    was: won.credits,
    now: after.credits,
  });
  assert(
    doubles(after).length === 1 && doubles(after)[0]!.amount === prize,
    "exactly ONE rewarded-ad ledger entry of the prize",
  );
  assert(
    doubles(after)[0]!.description === festivalDoubleId(burger, 1),
    "…described by the stage's own id",
  );
  assert(balanced(after), "opening cash + the signed ledger = closing cash");
  const again = withPassedByAd(after, "festival_double", 1, target(1));
  assert(
    again === after || (again.credits === after.credits && doubles(again).length === 1),
    "asking again changes nothing (once per stage)",
  );
  assert(festivalDoubleAmount(after, burger, 1) === 0, "the offer for that stage is gone");
  const w2 = applyFestivalResult(after, burger, win(2)).save;
  assert(
    festivalDoubleAmount(w2, burger, 2) === festivalPrize(burger, 2),
    "the next stage has its own offer",
  );
  const replay = applyFestivalResult(w2, burger, win(1));
  assert(
    replay.reward.prize === 0,
    "a replay of a paid stage pays no prize, so the card offers nothing (the card needs reward.prize > 0)",
  );
  const wrong = withPassedByAd(won, "festival_double", 1, undefined);
  assert(wrong === won, "without a target nothing is paid");
  const unpaid = withPassedByAd(base, "festival_double", 1, target(3));
  assert(
    unpaid.credits === base.credits && doubles(unpaid).length === 0,
    "a stage whose prize was never paid is never doubled",
  );
}

console.log("C. Wiring");
{
  assert(GAME_AD_CAP.festival_double === 3, "a daily cap of 3 (a day's three stages)");
  assert(
    (Object.values(AD_PLACEMENT) as string[]).includes("festival_double"),
    "its own placement (the platform's ad request name)",
  );
  const fest = read("src/components/kc/festival/FestivalGame.tsx");
  assert(
    /spot="festival_double"/.test(fest) && /reward\.prize > 0/.test(fest),
    "the festival's win card offers it, only when this round paid a prize",
  );
  assert(
    /result\.won && stage !== null && reward && reward\.prize > 0/.test(fest),
    "never on a loss",
  );
  assert(
    /ads left today|rewardedAdsAvailable/.test(read("src/App.tsx")),
    "the app's offer check still requires the platform's rewarded ads",
  );
  assert(
    /"rewarded-ad"/.test(read("src/game/ads/gameAds.ts")),
    "the money goes through the ledger's rewarded-ad category",
  );
}

if (failures > 0) {
  console.log(`\nFESTIVAL-DOUBLE-QA: ${failures} FAILED`);
  process.exit(1);
}
console.log("\nFESTIVAL-DOUBLE-QA: ALL PASS");
