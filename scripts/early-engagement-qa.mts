/**
 * EARLY ENGAGEMENT QA (developer 2026-11-28: "we don't even know players will stay till level 10, so there should be maximum engagement", and the
 * mini-games' ads: "watch ad for extra time, or extra opportunity ... or watch ad to finish the level, plan it properly").
 *
 *  A  every level from 2 to 12 brings something besides cutting
 *  B  the planned surprises: a kitchen event never on a teaching level and always one that fits the level's dishes; no planned customer from L13;
 *     the first order of a first play only; no score, money or save
 *  C  Stock the shelves at Level 2: required, playable with nothing bought, and Paige never speaks of a delivery that is not there
 *  D  the first practice round pays Hype once, never money; a real round is never paid twice; the tutorial says nothing untrue at Level 9
 *  E  the ads: caps, a PASS only for a game still in the way and after two failed tries, what each gives, no money or stock, never needed
 *
 * Run: npx tsx scripts/early-engagement-qa.mts
 */
import { readFileSync } from "node:fs";
import { DEFAULT_SAVE, type SaveData } from "../src/game/SaveManager.ts";
import { getLevels } from "../src/game/levels/LevelManager.ts";
import { getCampaignRecipe } from "../src/game/recipes/campaignRecipes.ts";
import { taughtTechniques } from "../src/game/coaching.ts";
import {
  INGREDIENTS,
  TECHNIQUES,
  requiredCutsFor,
  resolveTechniqueFor,
} from "../src/game/definitions.ts";
import { preparationStepsForRecipe } from "../src/game/service/stepsForRecipe.ts";
import {
  EARLY_SURPRISES,
  earlySurpriseFor,
  resetSurprisesForTests,
} from "../src/game/earlySurprises.ts";
import { chaosForOrder, resetChaosForTests, type ChaosContext } from "../src/game/kitchenChaos.ts";
import {
  personalityForOrder,
  resetPersonalitiesForTests,
} from "../src/game/customers/personalities.ts";
import { MINI_GAMES } from "../src/game/business/miniGames.ts";
import {
  REQUIRED_PLAYS,
  pendingRequiredPlays,
  requiredPlayDone,
  withRequiredPlayed,
} from "../src/game/business/requiredPlays.ts";
import { flowSteps } from "../src/game/business/deliveryFlow.ts";
import { addToSupplyCrate, practiceShelf } from "../src/game/business/stockroomSort.ts";
import { withFirstPlay, firstRoundLine } from "../src/game/business/firstPlayReward.ts";
import { HYPE_BY_STARS } from "../src/game/business/fridgeSort.ts";
import { secondFloorOf } from "../src/game/restaurant/secondFloor.ts";
import { carParkDue } from "../src/game/business/carPark.ts";
import { REGULAR_FROM_LEVEL } from "../src/game/restaurant/regularGuest.ts";
import { HEALTH_INSPECTOR_FROM_LEVEL } from "../src/game/restaurant/healthInspector.ts";
import { SECOND_FLOOR_FROM_LEVEL } from "../src/game/config/earlyLevels.ts";
import {
  GAME_AD_CAP,
  PASS_AFTER_TRIES,
  VAN_EXTRA_SECONDS,
  gameAdOpen,
  gameAdsLeft,
  requiredFestivalLosses,
  withGameAdUsed,
  withPassedByAd,
  type GameAdSpot,
} from "../src/game/ads/gameAds.ts";
import { boostedPace } from "../src/game/festival/assist.ts";
import { festivalsOf, recordFestivalRound } from "../src/game/festival/state.ts";
import { FESTIVAL_EVENTS, paceOfStage } from "../src/game/festival/events.ts";
import { AD_PLACEMENT } from "../src/game/PlayablesSDK.ts";

let failures = 0;
function assert(cond: unknown, label: string, detail?: unknown) {
  if (!cond) {
    failures++;
    console.log(`FAIL: ${label}`, detail === undefined ? "" : JSON.stringify(detail));
  } else console.log(`  ok   ${label}`);
}
const read = (p: string) => readFileSync(p, "utf8");
const levels = getLevels();
const at = (n: number): SaveData => {
  const done = levels.slice(0, n - 1).map((l) => l.id);
  return {
    ...structuredClone(DEFAULT_SAVE),
    credits: 12_345,
    levelProgress: {
      ...DEFAULT_SAVE.levelProgress,
      currentLevelId: levels[n - 1]!.id,
      highestUnlockedLevelId: levels[n - 1]!.id,
      completedLevelIds: done,
    },
  };
};
const recipesOf = (n: number) =>
  (levels[n - 1]!.recipePoolIds ?? []).map((id) => getCampaignRecipe(id)!);
const teaches = (n: number, techniques: string[]) =>
  taughtTechniques(levels[n - 1]!.id, techniques as never).length > 0;
const money = (s: SaveData) => JSON.stringify([s.credits, s.economyLedger, s.business.inventory]);

console.log("A. Something besides cutting at every level from 2 to 12");
{
  const what = (n: number): string[] => {
    const out: string[] = [];
    if (MINI_GAMES.some((g) => g.firstLevel === n)) out.push("game");
    if (REQUIRED_PLAYS.some((r) => r.beforeLevel === n)) out.push("must-play");
    const s = EARLY_SURPRISES[n];
    if (s?.event) out.push("event");
    if (s?.guest) out.push("guest");
    if (n === SECOND_FLOOR_FROM_LEVEL) out.push("second-floor");
    return out;
  };
  const table = Array.from({ length: 11 }, (_, i) => [i + 2, what(i + 2)] as const);
  assert(
    table.every(([, w]) => w.length > 0),
    "A1: Levels 2-12 each bring a game, a must-play, an event or a special customer",
    table.map(([n, w]) => `${n}:${w.join("+")}`),
  );
  assert(
    HEALTH_INSPECTOR_FROM_LEVEL === 13 && !!EARLY_SURPRISES[16] && !!EARLY_SURPRISES[19],
    "A2: …and 13 (inspector, Sofia), 16, 17 and 19 have theirs",
  );
}

console.log("B. The planned surprises");
{
  const blocked: string[] = [];
  const unfit: string[] = [];
  for (const [key, s] of Object.entries(EARLY_SURPRISES)) {
    if (!s.event) continue;
    const n = Number(key);
    for (const recipe of recipesOf(n)) {
      const steps = preparationStepsForRecipe(recipe);
      if (
        teaches(
          n,
          steps.map((x) => x.technique),
        )
      )
        blocked.push(`${n} ${recipe.name}`);
      resetSurprisesForTests();
      resetChaosForTests();
      const first = steps[0]!.technique;
      const ctx: ChaosContext = {
        eligible: false,
        cleanupDue: false,
        restaurant: true,
        // counted as the cutting scene counts it (PreparationScene.decideSpecials)
        longestStepCuts: Math.max(
          0,
          ...steps.map((st) => {
            const t = resolveTechniqueFor(TECHNIQUES[st.technique], INGREDIENTS[st.ingredient]);
            return t.interactionMode === "cut" ? requiredCutsFor(t) : 0;
          }),
        ),
        giantOk: TECHNIQUES[first].interactionMode === "cut",
        planned: { id: s.event, slot: `event:${n}`, order: "a", teaching: false },
      };
      if (chaosForOrder(ctx) !== s.event) unfit.push(`${n} ${recipe.name} ${first}`);
    }
  }
  assert(
    blocked.length === 0,
    "B1: no planned kitchen event on a level that teaches a cut",
    blocked,
  );
  assert(unfit.length === 0, "B2: each fits every dish its level can serve", unfit);
  assert(
    Object.entries(EARLY_SURPRISES).every(([n, s]) => !s.guest || Number(n) < REGULAR_FROM_LEVEL),
    "B3: no planned customer from Level 13, where Sofia comes first",
  );
  resetSurprisesForTests();
  resetChaosForTests();
  const planned = (order: string, teaching = false): ChaosContext => ({
    eligible: false,
    cleanupDue: false,
    restaurant: true,
    longestStepCuts: 9,
    giantOk: true,
    planned: { id: "giant", slot: "event:9", order, teaching }, // (was the avalanche at Level 6: removed 2026-12-12; the same one-order-only rule is shown on Level 9's Giant)
  });
  assert(
    chaosForOrder(planned("t", true)) === null &&
      chaosForOrder(planned("one")) === "giant" &&
      chaosForOrder(planned("two")) === null &&
      chaosForOrder(planned("one")) === "giant",
    "B4: never while teaching; the first order only (and that one again if asked twice)",
  );
  resetSurprisesForTests();
  resetPersonalitiesForTests();
  const guest = (order: string) =>
    personalityForOrder(
      order,
      { service: true, teaching: true, levelOk: false },
      { id: "food-critic", slot: "guest:4" },
    );
  assert(
    guest("o1")?.id === "food-critic" && guest("o2") === null && guest("o1")?.id === "food-critic",
    "B5: a planned customer visits the first order, even on a teaching level",
  );
  assert(
    earlySurpriseFor(4, false) === null && earlySurpriseFor(4, true)?.guest === "food-critic",
    "B6: only on a level's first play",
  );
  assert(
    !/credits|ledger|SaveData|addHype/.test(
      read("src/game/earlySurprises.ts").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ""),
    ),
    "B7: no money, Hype or save",
  );
}

console.log("C. Stock the shelves at Level 2");
{
  const two = at(2);
  const step = flowSteps(two, 2).find((s) => s.id === "shelves");
  // RULE CHANGE (developer 2026-12-05, "the game is asking to sort the shelves without even purchasing anything"): the first play is still before Level 2, but it is REQUIRED only
  // while supplies are waiting on the crate; with nothing bought it is not asked for (the practice shelf stays, below, as a free optional round).
  assert(
    REQUIRED_PLAYS[0]!.id === "stockroom" &&
      REQUIRED_PLAYS[0]!.beforeLevel === 2 &&
      step?.required !== true,
    "C1: with nothing bought Level 2 does not require Stock the shelves",
    step,
  );
  const bought = flowSteps(addToSupplyCrate(two, [{ id: "tongs", packs: 2 }], 2), 2).find(
    (s) => s.id === "shelves",
  );
  assert(
    bought?.required === true,
    "C1b: with supplies bought and waiting on the crate it is required before Level 2",
    bought,
  );
  const before = JSON.stringify(two);
  const shelf = practiceShelf(two, 2);
  assert(
    !!shelf &&
      shelf.sets.length >= 2 &&
      shelf.solution.length > 0 &&
      JSON.stringify(two) === before,
    "C2: the practice shelf is a real, solvable board and changes nothing in the save",
    shelf?.sets.length,
  );
  assert(
    !requiredPlayDone(two, "stockroom") &&
      pendingRequiredPlays(withRequiredPlayed(two, "stockroom"), 2).length === 0,
    "C3: played once, Level 2 is free",
  );
  const tips = read("src/game/restaurant/assistant.ts");
  assert(
    ["inspect", "shelves", "sauce"].every((id) =>
      tips.includes(`x.id === "${id}" && !x.practice`),
    ) && /x\.id === "unpack" && !x\.lockedBy && !x\.practice/.test(tips),
    "C4: Paige's delivery and shelf tips come only for something really waiting",
  );
  const list = read("src/game/restaurant/paigeTasks.ts");
  assert(/PRACTICE_TEXT/.test(list), "C5: her list words a first try as a try");
}

console.log("D. The first round's Hype");
{
  const nine = at(9);
  const paid = withFirstPlay(nine, 9, "fridge-check", { stars: 2, practice: true });
  const hype = (s: SaveData) => secondFloorOf(s).hype ?? 0;
  assert(
    hype(paid) - hype(nine) === HYPE_BY_STARS[2] && money(paid) === money(nine),
    "D1: a first practice round pays the Hype of its stars; no money or stock",
    [hype(nine), hype(paid)],
  );
  assert(
    hype(withFirstPlay(paid, 9, "fridge-check", { stars: 3, practice: true })) === hype(paid),
    "D2: …once",
  );
  const real = withFirstPlay(at(3), 3, "inspection", { stars: 3, practice: false });
  assert(
    hype(real) === hype(at(3)) && requiredPlayDone(real, "inspection"),
    "D3: a real round was paid by its own game: nothing extra",
  );
  assert(
    hype(withFirstPlay(at(40), 40, "fridge-check", { stars: 3, practice: true })) === hype(at(40)),
    "D4: a save already past the game is paid nothing",
  );
  assert(
    withFirstPlay(at(40), 40, "stockroom", { stars: 3, practice: false }).business.firstPlays ===
      undefined,
    "D4b: a later round of a game nothing waits on writes nothing in the save",
  );
  assert(
    /Hype/.test(firstRoundLine(3)) && !/\+0/.test(firstRoundLine(0)),
    "D5: the card says what was won (and never '+0')",
  );
  // RULE CHANGE (developer 2026-12-26, "not just essays": the picture guides, kc/howto/GameGuide.tsx): the guide says how to play and nothing about Closing Time, so it is true before food spoils too
  const guide =
    read("src/game/howto/gameGuides.ts") +
    read("src/components/kc/restaurant/FridgeCheckShelfLife.tsx");
  assert(
    !/Closing|throws? out|thrown out/i.test(guide),
    "D6: before food spoils (Level 9) the guide does not speak of spoiled food being thrown out",
  );
}

console.log("E. The mini-games' ads");
{
  const now = new Date(2026, 10, 28, 12);
  const tomorrow = new Date(2026, 10, 29, 12);
  // RULE CHANGE (developer 2026-12-04, YouTube build): Quick Cut adds a seventh spot, `quick_cut_extra`, which exists only in this folder (YouTube has no Bridge
  // placement config); the six Playgama-era offers are still each in the app and the Bridge config.
  // RULE CHANGE (developer 2026-12-17, GAME-ADS-AND-HELPERS-PLAN): seven more app-only spots: "Time's up: +15 seconds" in Fridge Sort, Stock the shelves and
  // Check the delivery, then the festival round's helper, Dessert Run's jam help, the cut guide and the Second Floor's free polish. They are placements in the
  // app, not in the Playgama-era Bridge config, so the "six" below stay the six of that config.
  const appOnly = [
    "fridge_sort_time",
    "stockroom_time",
    "inspection_time",
    "festival_helper",
    "dessert_run_help",
    // RULE CHANGE (developer 2026-12-18, every mini game played before Level 15): Dessert Run is a required game, so it has a pass too (app-only, like the others of this list)
    "dessert_run_pass",
    "cut_guide",
    "floor_polish",
    // RULE CHANGE (developer 2026-12-19, rewarded-ads audit of the mini-games and festivals): a win-side offer, the stage's prize again (app-only, festival-double-qa)
    "festival_double",
    // RULE CHANGE (developer 2026-12-20, "watch ad to continue ... in festivals"): a used-up festival power-up bought back with an ad (app-only)
    "festival_power",
    // RULE CHANGE (developer 2026-12-24, the star saver): Patience for an ad when the third star is about to be lost and no booster is left (app-only)
    "festival_rescue",
  ] as GameAdSpot[];
  const spots = (Object.keys(GAME_AD_CAP) as GameAdSpot[]).filter((s) => !appOnly.includes(s));
  const config = read("config/playgama-bridge-config.json");
  const placements = Object.values(AD_PLACEMENT) as string[];
  assert(
    spots.length === 6 &&
      !placements.includes("quick_cut_extra") && // RULE CHANGE (developer 2026-12-18): Quick Cut and its ad are gone
      spots.every((s) => placements.includes(s) && config.includes(`"${s}"`)),
    "E1: six offers, each its own placement in the app and the Bridge config",
  );
  assert(
    // RULE CHANGE (developer 2026-12-20): a festival power-up refill may be bought six times a day (a round has three power-ups); every other spot stays at 3 or fewer
    appOnly.every(
      (s) =>
        placements.includes(s) &&
        GAME_AD_CAP[s] > 0 &&
        GAME_AD_CAP[s] <= (s === "festival_power" ? 6 : 3),
    ) &&
      gameAdOpen(at(12), 12, "fridge_sort_time", now) &&
      gameAdOpen(at(12), 12, "stockroom_time", now) &&
      gameAdOpen(at(12), 12, "inspection_time", now),
    "E1b: the three sort games' +15 seconds are their own placements, capped at 3 a day, never a PASS (always open until the cap)",
  );
  // the offer is never on a practice or first round (CLAUDE.md: no ad for the required first play), once a round, behind the "Time's up" card
  const sortSrc: Array<[string, string, string]> = [
    ["src/components/kc/inventory/FridgeSortGame.tsx", "fridge_sort_time", "firstEverRef.current"],
    ["src/components/kc/inventory/StockroomSortGame.tsx", "stockroom_time", "firstEverRef.current"],
    ["src/components/kc/inventory/DeliveryInspectionGame.tsx", "inspection_time", "!isFirst"],
  ];
  assert(
    sortSrc.every(([file, spot, first]) => {
      const src = read(file);
      const at = src.indexOf(`offer("${spot}")`);
      const guard = src.slice(Math.max(0, at - 260), at);
      return (
        at > 0 &&
        guard.includes("!practice") &&
        guard.includes(first) &&
        guard.includes("!extendedRef.current") &&
        src.includes(`spot="${spot}"`) &&
        src.includes("<TimeUpCard")
      );
    }),
    "E1c: the sort games' +15 seconds is offered only on a real, not-first round, once a round, from the Time's up card",
  );
  let used = at(13);
  for (let i = 0; i < GAME_AD_CAP.van_time; i++) used = withGameAdUsed(used, "van_time", now);
  assert(
    gameAdsLeft(used, "van_time", now) === 0 &&
      gameAdsLeft(used, "van_time", tomorrow) === GAME_AD_CAP.van_time &&
      gameAdsLeft(used, "car_park_continue", now) === GAME_AD_CAP.car_park_continue &&
      money(used) === money(at(13)),
    "E2: a daily cap per spot on the device's day; no money",
  );
  assert(
    gameAdOpen(at(12), 12, "car_park_pass", now) &&
      !gameAdOpen(withRequiredPlayed(at(12), "car-park"), 12, "car_park_pass", now) &&
      !gameAdOpen(at(40), 40, "car_park_pass", now) &&
      // RULE CHANGE (developer 2026-12-18): the festival is required before Level 6 (was 11) and the van before Level 14 (was 15)
      !gameAdOpen(at(8), 8, "festival_pass", now) &&
      gameAdOpen(at(5), 5, "festival_pass", now) &&
      gameAdOpen(at(13), 13, "van_pass", now) &&
      !gameAdOpen(at(15), 15, "van_pass", now),
    "E3: a PASS is offered only while its game still holds the player back",
  );
  assert(
    PASS_AFTER_TRIES === 2 &&
      /fails >= PASS_AFTER_TRIES/.test(read("src/components/kc/inventory/CarParkGame.tsx")) &&
      /lostRef\.current >= PASS_AFTER_TRIES/.test(
        read("src/components/kc/inventory/KitchenDispatchGame.tsx"),
      ) &&
      // RULE CHANGE 2026-12-17: the "try again with help" is now every festival's, so the PASS line also names the required festival (same two-tries rule, one more condition)
      /event\.id === REQUIRED_FESTIVAL\.id\s*&&\s*losses >= PASS_AFTER_TRIES\s*&&\s*stage === openStage/.test(
        read("src/components/kc/festival/FestivalGame.tsx"),
      ),
    "E4: …and only after two failed tries, in all three games",
  );
  const car = withPassedByAd(at(12), "car_park_pass");
  const van = withPassedByAd(at(15), "van_pass");
  assert(
    requiredPlayDone(car, "car-park") &&
      !carParkDue(car, 12) &&
      requiredPlayDone(van, "kitchen-dispatch") &&
      money(car) === money(at(12)) &&
      money(van) === money(at(15)),
    "E5: a passed lot or van counts as done: no stars, money or stock",
  );
  let fest = at(10);
  fest = recordFestivalRound(fest, "burger", { score: 0, stars: 0, won: false, stage: 1 });
  fest = recordFestivalRound(fest, "burger", { score: 0, stars: 0, won: false, stage: 1 });
  const losses = requiredFestivalLosses(fest);
  const one = withPassedByAd(fest, "festival_pass", 1);
  const all = withPassedByAd(withPassedByAd(one, "festival_pass", 2), "festival_pass", 3);
  assert(
    losses === 2 &&
      festivalsOf(one).record.burger!.cleared === 1 &&
      festivalsOf(one).record.burger!.stars === 0 &&
      requiredPlayDone(all, "festival") &&
      requiredFestivalLosses(all) === 2 &&
      money(all) === money(at(10)),
    "E6: a passed stage opens the next, with no stars or score; three finish the festival",
  );
  assert(
    withPassedByAd(at(10), "van_time") !== undefined &&
      VAN_EXTRA_SECONDS === 45 &&
      requiredPlayDone(withPassedByAd(at(15), "van_time"), "kitchen-dispatch") === false &&
      requiredPlayDone(withPassedByAd(at(12), "car_park_continue"), "car-park") === false,
    "E7: keeping going never counts a game as done by itself",
  );
  const pace = paceOfStage(FESTIVAL_EVENTS[0]!, 3);
  const boost = boostedPace(pace);
  assert(
    boost.patienceMs > pace.patienceMs && boost.rivalShare < pace.rivalShare,
    "E8: the festival's help: customers wait longer, the rival is slower",
  );
  const app = read("src/App.tsx");
  const watch = app.slice(app.indexOf("async function watchGameAd"), app.indexOf("const gameAds:"));
  assert(
    // RULE CHANGE (developer 2026-11-29): ads are watched through `watchRewarded` (it also adds the ad's Reputation; ad-bonuses-qa E2)
    watch.indexOf("await watchRewarded(") > 0 &&
      watch.indexOf('if (ad.status !== "rewarded") return "no"') < watch.indexOf("persist(") &&
      !/credits|appendLedgerEntry|debitWallet/.test(watch),
    "E9: the app grants only on `rewarded`, moves no money and writes no ledger entry",
  );
  const button = read("src/components/kc/ads/GameAdButton.tsx");
  const games = [
    "src/components/kc/inventory/CarParkGame.tsx",
    "src/components/kc/inventory/KitchenDispatchGame.tsx",
    "src/components/kc/festival/FestivalGame.tsx",
  ].map(read);
  assert(
    /Watch an ad: \{title\}/.test(button) &&
      /\{note\}/.test(button) &&
      games[0]!.includes("Try again") &&
      games[1]!.includes('"Try again"') &&
      games[2]!.includes('"Try again"'),
    "E10: each offer says what it gives, and 'Try again' stays: no ad is ever needed",
  );
}

console.log(failures === 0 ? "\nEARLY ENGAGEMENT QA: ALL PASS" : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
// RULE CHANGE (YouTube / Mediacube fork, 2026-12-04): the Playgama Bridge config moved from public/ to config/ because it does not ship in the YouTube build. The assertions that read it are unchanged.
