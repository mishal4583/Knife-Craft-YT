/**
 * CITY REPUTATION (developer 2026-11-29). What must hold:
 *  A  every way of earning has its limit, moves no money and never lowers anything;
 *  B  an old save keeps its rank (never worse), and the credit is given once;
 *  C  three kinds of player: levels only ends short of the top and above #1; a typical player climbs at the old pace and is #1 at the last level;
 *     one who does everything still cannot be #1 before the last level;
 *  D  rewarded ads give Reputation (a few a day); the Prep Cook's work gives none.
 *
 *   npx tsx scripts/reputation-qa.mts
 */
import fs from "node:fs";
import { DEFAULT_SAVE, type SaveData } from "../src/game/SaveManager";
import {
  RIVALS,
  REPUTATION_PER_LEVEL,
  cityRanking,
  cityRankingAt,
  rankChange,
  toPass,
  typicalExtraAt,
  withLegacyReputation,
} from "../src/game/restaurant/cityRanking";
import {
  REPUTATION,
  adReputationLeft,
  derivedReputation,
  emptyReputation,
  extraReputation,
  giftReputation,
  reputationStateOf,
  withAdReputation,
  withFestivalReputation,
  withGameReputation,
  withGiftReputation,
  withInspectionReputation,
  withServiceReputation,
} from "../src/game/restaurant/reputation";
import { DEFAULT_CHEF_RECORD } from "../src/game/restaurant/chefRecord";

let failures = 0;
function assert(cond: boolean, msg: string, detail?: unknown): void {
  console.log(
    `  ${cond ? "ok " : "FAIL"} ${msg}${cond || detail === undefined ? "" : " " + JSON.stringify(detail)}`,
  );
  if (!cond) failures++;
}

const done = (n: number) => Array.from({ length: n }, (_, i) => `level-${i + 1}`);
const at = (n: number, business: Partial<SaveData["business"]> = {}): SaveData => ({
  ...DEFAULT_SAVE,
  levelProgress: {
    currentLevelId: `level-${Math.min(n + 1, 91)}`,
    highestUnlockedLevelId: `level-${Math.min(n + 1, 91)}`,
    completedLevelIds: done(n),
  },
  business: { ...DEFAULT_SAVE.business, reputation: emptyReputation(), ...business },
});
const points = (s: SaveData) => reputationStateOf(s).points;
const noMoney = (a: SaveData, b: SaveData) =>
  a.credits === b.credits && a.economyLedger === b.economyLedger;

console.log("A. The ways to earn, each with its limit");
{
  const s = at(20);
  const happy = withServiceReputation(s, 20, 5);
  assert(
    points(happy) === 15 &&
      points(withServiceReputation(happy, 20, 5)) === 15 &&
      points(withServiceReputation(happy, 21, 4)) === 25 &&
      points(withServiceReputation(s, 20, 3)) === 5 &&
      withServiceReputation(s, 20, 2) === s &&
      withServiceReputation(s, 20, 1) === s,
    "A1: happy guests: 5 / 10 / 15 for 3 / 4 / 5 stars, each level once; unhappy guests add nothing",
  );
  const game = withGameReputation(s, "sauce", 3);
  const nextDay: SaveData = {
    ...game,
    business: {
      ...game.business,
      calendar: { ...game.business.calendar, businessDay: game.business.calendar.businessDay + 1 },
    },
  };
  assert(
    points(game) === 10 &&
      withGameReputation(game, "sauce", 3) === game &&
      points(withGameReputation(game, "car-park", 3)) === 20 &&
      points(withGameReputation(nextDay, "sauce", 3)) === 20 &&
      withGameReputation(s, "sauce", 2) === s,
    "A2: a three-star round: 10, once a game day for each game; two stars add nothing",
  );
  // YouTube build (developer 2026-12-04): Quick Cut's 3-star run is one more game on the same limit (10, once a game day; a repeat adds nothing).
  const quick = withGameReputation(s, "quick-cut", 3);
  assert(
    points(quick) === 10 &&
      withGameReputation(quick, "quick-cut", 3) === quick &&
      withGameReputation(s, "quick-cut", 2) === s &&
      points(withGameReputation(nextDay, "quick-cut", 3)) === 20 && // (nextDay already holds the sauce game's 10)
      points(withGameReputation(game, "quick-cut", 3)) === 20,
    "A2b: Quick Cut (YouTube build): a 3-star run gives 10, once a game day, on its own limit",
  );
  const fest = withFestivalReputation(s, {
    eventId: "burger",
    stage: 1,
    stars: 3,
    finished: false,
  });
  const champion = withFestivalReputation(fest, {
    eventId: "burger",
    stage: 3,
    stars: 3,
    finished: true,
  });
  assert(
    points(fest) === 30 &&
      withFestivalReputation(fest, { eventId: "burger", stage: 1, stars: 3, finished: false }) ===
        fest &&
      points(champion) === 30 + 30 + 50 &&
      points(
        withFestivalReputation(champion, { eventId: "burger", stage: 3, stars: 3, finished: true }),
      ) === 110 &&
      withFestivalReputation(s, { eventId: "burger", stage: 2, stars: 2, finished: false }) === s,
    "A3: a festival stage with three stars 30 (once), the whole festival 50 (once)",
  );
  assert(
    points(withInspectionReputation(s)) === REPUTATION.INSPECTION_A &&
      giftReputation(1) === 5 &&
      giftReputation(3) === 10 &&
      giftReputation(7) === 25 &&
      points(withGiftReputation(s, 7)) === 25,
    "A4: a Grade A 20; the daily gift 5, on the streak's Day 3 10 and Day 7 25",
  );
  const rich: SaveData = {
    ...at(20, { chefRecord: { ...DEFAULT_CHEF_RECORD, daresWon: 3 } }),
    ownedKitchenUpgradeIds: ["humble-kitchen", "a", "b"],
  };
  assert(
    derivedReputation(at(20)) === 0 && derivedReputation(rich) === 3 * 25 + 2 * 50,
    "A5: dares won and bought kitchens are read from the save (25 and 50 each)",
    derivedReputation(rich),
  );
  const all = [happy, game, champion, withInspectionReputation(s), withGiftReputation(s, 1)];
  assert(
    all.every((x) => noMoney(s, x) && extraReputation(x) > extraReputation(s)),
    "A6: no source moves money; each only adds",
  );
  const garbage = at(5, {
    reputation: { v: 1, points: -50, credit: NaN, once: 7, games: null, ads: 3 } as never,
  });
  assert(
    reputationStateOf(garbage).points === 0 &&
      reputationStateOf(garbage).credit === 0 &&
      Array.isArray(reputationStateOf(garbage).once),
    "A7: a damaged record reads as empty, never negative",
  );
}

console.log("B. A save from before Reputation keeps its rank");
{
  // the rank levels alone gave before: a rival was passed at its level's 40-a-level figure
  const oldRank = (n: number, stars: number) => {
    const rep = n * REPUTATION_PER_LEVEL + stars * 5;
    return (
      1 +
      RIVALS.filter((r, k) => r.passedAtLevel * REPUTATION_PER_LEVEL - 10 - (k % 3) * 5 >= rep)
        .length
    );
  };
  const worse: unknown[] = [];
  const better: unknown[] = [];
  for (let n = 0; n <= 91; n++)
    for (const stars of n === 91 ? [0, 30] : [0]) {
      const old = at(n, stars ? { endlessStars: { total: stars, days: 1, bestDay: 3 } } : {});
      const moved = withLegacyReputation(old);
      const rank = cityRanking(moved).rank;
      if (rank > oldRank(n, stars)) worse.push([n, stars, oldRank(n, stars), rank]);
      if (rank < oldRank(n, stars)) better.push([n, stars, oldRank(n, stars), rank]);
      if (!noMoney(old, moved)) worse.push(["money", n]);
    }
  assert(
    worse.length === 0,
    "B1: at every point of the campaign the rank is never worse",
    worse.slice(0, 5),
  );
  assert(better.length === 0, "B2: and it is not a free climb either", better.slice(0, 5));
  assert(
    reputationStateOf(withLegacyReputation(at(0))).credit === 0,
    "B3: a new game gets no credit",
  );
  const sm = fs.readFileSync("src/game/SaveManager.ts", "utf8");
  assert(
    JSON.stringify(DEFAULT_SAVE.business.reputation) === JSON.stringify(emptyReputation()) &&
      /partial\.business\?\.reputation \? migrated : withLegacyReputation\(migrated\)/.test(sm),
    "B4: the credit is given only to a stored save without the record; a new game starts its own",
  );
}

console.log("C. Three kinds of player");
{
  const typical = Array.from({ length: 92 }, (_, n) => cityRankingAt(n, 0, typicalExtraAt(n)).rank);
  assert(
    typical[90] === 2 && typical[91] === 1,
    "C1: the typical player is #2 before the last level and #1 on finishing it",
    [typical[90], typical[91]],
  );
  // levels only, with four-star service: what a player who skips every extra still earns
  const levelsOnly = cityRankingAt(91, 0, 91 * REPUTATION.HAPPY[4]!);
  const bare = cityRankingAt(91);
  assert(
    levelsOnly.rank >= 4 && levelsOnly.rank <= 15 && bare.rank > levelsOnly.rank && bare.rank <= 25,
    "C2: levels only ends short of the top (about the top ten with happy guests), and the games and dares close the gap",
    [levelsOnly.rank, bare.rank],
  );
  const keen = Array.from({ length: 91 }, (_, n) => cityRankingAt(n, 0, n * 120).rank);
  const firstSecond = keen.findIndex((r) => r === 2);
  assert(
    keen.every((r) => r >= 2) &&
      firstSecond > 0 &&
      firstSecond < 91 &&
      cityRankingAt(91, 0, 91 * 120).rank === 1,
    `C3: a player who does everything reaches #2 early (Level ${firstSecond}) and #1 only on finishing`,
  );
  const locked = cityRankingAt(60, 0, 100_000);
  assert(
    locked.rank === 2 &&
      locked.needsCampaign &&
      toPass(locked) === 0 &&
      locked.next === RIVALS[RIVALS.length - 1] &&
      locked.table.findIndex((r) => r.player) === 1,
    "C4: with all the points but levels left, the player stands second, told the campaign comes first",
  );
  let monotone = true;
  let last = 50;
  for (let extra = 0; extra <= 8000; extra += 25) {
    const r = cityRankingAt(40, 0, extra).rank;
    if (r > last) monotone = false;
    last = r;
  }
  assert(monotone, "C5: more reputation never lowers the rank");
  const a = at(30, { reputation: emptyReputation() });
  const b = at(30, { reputation: { ...emptyReputation(), points: 600 } });
  const rise = rankChange(a, b);
  assert(
    rise !== null &&
      rise.from === cityRanking(a).rank &&
      rise.to === cityRanking(b).rank &&
      rise.passed.length === rise.from - rise.to &&
      rankChange(b, a) === null,
    "C6: a climb from any source is reported with every rival passed",
    rise && [rise.from, rise.to, rise.passed.length],
  );
}

console.log("D. Ads give it, the Prep Cook does not");
{
  const now = new Date(2026, 10, 29, 12);
  let s = at(20);
  for (let i = 0; i < 8; i++) s = withAdReputation(s, now);
  assert(
    points(s) === REPUTATION.AD * REPUTATION.ADS_PER_DAY &&
      adReputationLeft(s, now) === 0 &&
      adReputationLeft(s, new Date(2026, 10, 30, 12)) === REPUTATION.ADS_PER_DAY,
    "D1: a watched ad gives 10, five a day, and the next day again",
    points(s),
  );
  const app = fs.readFileSync("src/App.tsx", "utf8");
  assert(
    (app.match(/requestRewardedAd\(/g) ?? []).length === 1 &&
      /ad\.status === "rewarded" &&[\s\S]{0,200}withAdReputation\(/.test(app),
    "D2: every rewarded ad goes through the one place, which gives it only after `rewarded`",
  );
  assert(
    /stats\.byCook && campaignServiceSession/.test(app) &&
      /isFirstCompletion && cookServedLevelRef\.current !== level\.id/.test(app),
    "D3: a level with a plate the Prep Cook cut gives no happy-guest reputation",
  );
  const routine = app.slice(
    app.indexOf("function prepCookDoesStep"),
    app.indexOf("function prepCookDoesStep") + 2500,
  );
  assert(
    routine.length > 100 && !/notePraise\(|withGameReputation\(/.test(routine),
    "D4: a mini-game step the Prep Cook does gives none",
  );
  assert(
    /adRep/.test(fs.readFileSync("src/components/kc/ads/AdBonusSheet.tsx", "utf8")) &&
      /data-ad-rep/.test(fs.readFileSync("src/components/kc/ads/GameAdButton.tsx", "utf8")) &&
      /\[data-ad-rep\]::after/.test(fs.readFileSync("src/styles.css", "utf8")),
    "D5: the ad buttons say the reputation they also give",
  );
  {
    // The badge is a flex item that takes the whole row: on a step row (not an ad) it squeezed the game's name to zero width (found 2026-12-04).
    const gate = fs.readFileSync("src/components/kc/business/DeliveryRoutine.tsx", "utf8");
    // (the row moved to RoutineCard.tsx when the card was redrawn, 2026-12-26)
    const look = fs.readFileSync("src/components/kc/business/RoutineCard.tsx", "utf8");
    const stepRow = look.slice(
      look.indexOf("export function StepRow"),
      look.indexOf("/** The games in order"),
    );
    assert(stepRow.includes("flow-step-"), "D6a: the step row is where this check reads it");
    const skip = gate.slice(gate.indexOf("function SkipButton"));
    assert(
      !stepRow.includes("data-ad-rep") && skip.includes("adRep"),
      "D6: the service gate's step rows carry no reputation badge (they are not ads); only the 'Skip with an ad' button does",
    );
  }
}

console.log("E. The platform's leaderboard");
{
  const sdk = fs.readFileSync("src/game/PlayablesSDK.ts", "utf8");
  const config = JSON.parse(fs.readFileSync("config/playgama-bridge-config.json", "utf8")) as {
    leaderboards?: { id: string; isMain?: boolean }[];
  };
  assert(
    config.leaderboards?.length === 1 &&
      config.leaderboards[0]!.id === "reputation" &&
      config.leaderboards[0]!.isMain === true &&
      /LEADERBOARD_ID = "reputation"/.test(sdk),
    "E1: one main leaderboard, the same id in the config and the code",
  );
  // RULE CHANGE (developer 2026-12-04, "prepare it for every platform"): the sending moved from `sendScore` into `flushScore`, which waits for the platform to start and retries a failure;
  // the three properties below are the same, read from both functions.
  const fn = sdk.slice(
    sdk.indexOf("export function sendScore"),
    sdk.indexOf("/** Sends the current score again"),
  );
  assert(
    /boards\.type === "not_available"\) return;/.test(fn) &&
      /score === sentScore\) return;/.test(fn) &&
      /catch\(failed\)/.test(fn) &&
      /platformReady\(\)\.then\(flushScore\)/.test(fn),
    "E2: sent only where there is a leaderboard (after the platform started), only when the number changes, and a failure never reaches the game",
  );
  assert(
    /RESTAURANT_MODE\s*\? cityRanking\(save\)\.reputation/.test(
      fs.readFileSync("src/App.tsx", "utf8"),
    ),
    "E3: the score is the Reputation total, read from the save",
  );
}

console.log(failures ? `REPUTATION QA: ${failures} FAILURE(S)` : "REPUTATION QA: ALL PASS");
process.exit(failures ? 1 : 0);
// RULE CHANGE (YouTube / Mediacube fork, 2026-12-04): the Playgama Bridge config moved from public/ to config/ because it does not ship in the YouTube build. The assertions that read it are unchanged.
