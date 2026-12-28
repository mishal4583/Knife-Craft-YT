/**
 * REQUIRED GAMES QA (developer 2026-11-28: "check the delivery before level 3 and make it mandatory; fridge sort before level 5; fridge check at
 * level 9, mandatory; festival at 10, completed before level 11; car park at 12, mandatory before 13; unload the van at 15, mandatory; dessert run
 * at 18"). business/requiredPlays.ts.
 *
 *  A  the levels: what opens where, and each required game is open by the time it is asked for
 *  B  the gate: the routine marks each as required, even with nothing waiting; not before its level
 *  C  what counts: only a round the player finished (never a Prep Cook's or an ad's step); the festival needs all three stages
 *  D  a save already past a game's level is never sent back
 *  E  no way round it: no ad and no Prep Cook for a required step (rules and screens)
 *  F  playable at the new, earlier levels: a practice crate moves nothing; Fridge Check, car park lots and van boards work and can be won
 *  G  the Burger Festival's safety net: nothing changes until a round is lost; a player tapping every 4 s still completes it
 *
 * Run: npx tsx scripts/required-plays-qa.mts
 */
import { readFileSync } from "node:fs";
import { DEFAULT_SAVE, type SaveData } from "../src/game/SaveManager.ts";
import { getLevels } from "../src/game/levels/LevelManager.ts";
import {
  REQUIRED_PLAYS,
  pendingRequiredPlays,
  requiredPlayDone,
  withRequiredPlayed,
  type RequiredPlayId,
} from "../src/game/business/requiredPlays.ts";
import { flowSteps, isRequiredStep, serviceGate } from "../src/game/business/deliveryFlow.ts";
import { gameAdOpen, withPassedByAd } from "../src/game/ads/gameAds.ts";
import { MINI_GAMES, miniGameViews } from "../src/game/business/miniGames.ts";
import { SAUCE_FIRST_LEVEL } from "../src/game/business/sauceStation.ts";
import { INSPECTION_FIRST_LEVEL, autoInspect } from "../src/game/business/deliveryInspection.ts";
import {
  FRIDGE_SORT_FIRST_LEVEL,
  addToCrate,
  autoPutAway,
  practiceRound,
} from "../src/game/business/fridgeSort.ts";
import { addToSupplyCrate } from "../src/game/business/stockroomSort.ts";
import {
  CAR_PARK_FIRST_LEVEL,
  autoCarPark,
  generateLot,
  solve,
} from "../src/game/business/carPark.ts";
import {
  CRATE_FIRST_LEVEL,
  crateProofFor,
  solveBoard,
} from "../src/game/business/crateDispatch.ts";
import { DESSERT_RUN_FIRST_LEVEL } from "../src/game/business/dessertRun.ts";
import {
  FRIDGE_CHECK_FIRST_LEVEL,
  MIN_CARDS,
  checkCards,
  isFridgeCheckOpen,
  isPracticeOpen,
} from "../src/game/restaurant/fridgeCheck.ts";
import { FESTIVAL_FIRST_LEVEL, FESTIVAL_EVENTS, paceOfStage } from "../src/game/festival/events.ts";
import { festivalsOf, recordFestivalRound, stageToPlay } from "../src/game/festival/state.ts";
import { ASSIST_MAX, assistSteps, assistedPace } from "../src/game/festival/assist.ts";
import { playRound } from "../src/game/festival/bot.ts";
import { resultOf } from "../src/game/festival/kitchen.ts";
import { rivalPlan } from "../src/game/festival/rival.ts";

let failures = 0;
function assert(cond: unknown, label: string, detail?: unknown) {
  if (!cond) {
    failures++;
    console.log(`FAIL: ${label}`, detail === undefined ? "" : JSON.stringify(detail));
  } else console.log(`  ok   ${label}`);
}
const read = (p: string) => readFileSync(p, "utf8");
const levels = getLevels();

/** A save about to play level `n` for the first time (levels 1..n-1 done), having played none of the games. */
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
const winBurger = (save: SaveData, stage: number): SaveData =>
  recordFestivalRound(save, "burger", { score: 100, stars: 2, won: true, stage });
const played = (save: SaveData, id: RequiredPlayId): SaveData =>
  id === "festival" ? [1, 2, 3].reduce(winBurger, save) : withRequiredPlayed(save, id);
/** …and every required game asked for before level `n` played. */
const playedBefore = (save: SaveData, n: number): SaveData =>
  REQUIRED_PLAYS.filter((r) => r.beforeLevel < n).reduce((s, r) => played(s, r.id), save);
const stepOf: Record<RequiredPlayId, string> = {
  stockroom: "shelves",
  inspection: "inspect",
  "fridge-sort": "unpack",
  "fridge-check": "fridge-trial",
  festival: "festival",
  "car-park": "carpark",
  "kitchen-dispatch": "van",
  sauce: "sauce",
  "dessert-run": "dessert",
};
const money = (s: SaveData) => JSON.stringify([s.credits, s.economyLedger, s.business.inventory]);

console.log("A. The levels");
{
  assert(
    JSON.stringify(REQUIRED_PLAYS.map((r) => `${r.id}:${r.beforeLevel}`)) ===
      JSON.stringify([
        "stockroom:2",
        "inspection:3",
        "fridge-sort:5",
        "festival:6",
        "sauce:8",
        "fridge-check:9",
        "car-park:13",
        "kitchen-dispatch:14",
        "dessert-run:15",
      ]),
    "A1: RULE CHANGE (developer 2026-12-18, every mini game played before Level 15 and the Burger Festival mandatory at Level 6; docs/planning/MINIGAMES-BEFORE-L15-PLAN-2026-12-18.md): Stock the shelves before Level 2, then the games before 3, 5, 6 (the Burger Festival, was 11), 8 (the Sauce Station, new), 9, 13, 14 (the van, was 15) and 15 (Dessert Run, new)",
    REQUIRED_PLAYS,
  );
  assert(
    INSPECTION_FIRST_LEVEL === 3 &&
      FRIDGE_SORT_FIRST_LEVEL === 5 &&
      FRIDGE_CHECK_FIRST_LEVEL === 9 &&
      FESTIVAL_FIRST_LEVEL === 5 &&
      CAR_PARK_FIRST_LEVEL === 12 &&
      SAUCE_FIRST_LEVEL === 7 &&
      CRATE_FIRST_LEVEL === 13 &&
      DESSERT_RUN_FIRST_LEVEL === 14,
    "A2: they open at Levels 3, 5, 5 (the festival, RULE CHANGE developer 2026-12-13: was 10), 7 (the Sauce Station), 9, 12, 13 (the van, was 15) and 14 (Dessert Run, was 18)",
  );
  const shelf: Partial<Record<RequiredPlayId, string>> = {
    stockroom: "stockroom",
    inspection: "inspection",
    "fridge-sort": "fridge-sort",
    "fridge-check": "fridge-check",
    "car-park": "car-park",
    "kitchen-dispatch": "kitchen-dispatch",
    sauce: "sauce",
    "dessert-run": "dessert-run",
  };
  const shut = REQUIRED_PLAYS.filter((r) => {
    const id = shelf[r.id];
    if (!id) return r.beforeLevel <= FESTIVAL_FIRST_LEVEL; // shut when asked for at or before the level it opens (festival: opens at 5, asked for before 6)
    return !MINI_GAMES.find((g) => g.id === id)!.open(at(r.beforeLevel), r.beforeLevel);
  });
  assert(shut.length === 0, "A3: every required game is open by the level that asks for it", shut);
  assert(
    REQUIRED_PLAYS.every((r) => r.beforeLevel <= 15) &&
      [
        "stockroom",
        "inspection",
        "fridge-sort",
        "festival",
        "sauce",
        "fridge-check",
        "car-park",
        "kitchen-dispatch",
        "dessert-run",
      ].every((id) => REQUIRED_PLAYS.some((r) => r.id === id)),
    "A4: every mini-game is required, and every one of them is asked for by Level 15 (the first play of Level 15 is the last)",
    REQUIRED_PLAYS,
  );
  assert(
    MINI_GAMES.every((g) => g.firstLevel <= 14),
    "A5: every mini-game is open by Level 14",
    MINI_GAMES.map((g) => `${g.id}:${g.firstLevel}`),
  );
}

console.log("B. The gate");
{
  for (const r of REQUIRED_PLAYS) {
    const n = r.beforeLevel;
    // RULE CHANGE (developer 2026-12-05, "the game is asking to sort the shelves without even purchasing anything"): Stock the shelves is required only while a delivery
    // waits on the crate; with nothing bought it is not asked for (B1b). Every other game is required even with nothing waiting.
    const base = playedBefore(at(n), n);
    const save =
      r.id === "stockroom" ? addToSupplyCrate(base, [{ id: "tongs", packs: 2 }], n) : base;
    const gate = serviceGate(save, n);
    const step = gate.steps.find((s) => s.id === stepOf[r.id]);
    assert(
      !gate.open && step?.required === true && gate.steps.some((s) => s.id === gate.next?.id),
      `B1 ${r.id}: Level ${n} cannot start until it is played (${r.id === "stockroom" ? "with a delivery on the crate" : "even with nothing waiting"})`,
      gate.steps,
    );
    if (r.id === "stockroom") {
      const bare = serviceGate(base, n);
      assert(
        !bare.steps.some((s) => s.id === stepOf[r.id] && s.required),
        "B1b stockroom: with nothing bought (an empty crate) Level 2 does NOT ask to sort the shelves",
        bare.steps,
      );
    }
    const earlier = at(n - 1);
    assert(
      !flowSteps(playedBefore(earlier, n - 1), n - 1).some(
        (s) => s.required && s.id === stepOf[r.id],
      ),
      `B2 ${r.id}: not asked for before Level ${n - 1}`,
    );
  }
  assert(
    flowSteps(at(1), 1).every((s) => !s.required),
    "B3: Level 1 asks for nothing",
  );
  const stocked = addToCrate(playedBefore(at(5), 5), ["tomato", "carrot"], 5);
  const steps = flowSteps(stocked, 5);
  const sort = steps.find((s) => s.id === "unpack");
  assert(
    sort?.required === true && sort.lockedBy === "Check the delivery first",
    "B4: with a real delivery waiting, it is checked first and the sort is still required",
    steps,
  );
  assert(
    steps.map((s) => s.n).join() === steps.map((_, i) => i + 1).join(),
    "B5: the list is numbered in order",
    steps,
  );
  const atCar = playedBefore(at(12), 12);
  assert(
    flowSteps(atCar, 12).some((s) => s.id === "carpark" && !s.required),
    "B6: at Level 12 the car park is a daily step; it is required before Level 13",
  );
  const view = miniGameViews(playedBefore(at(12), 13), 12).find(
    (v) => v.entry.id === "kitchen-dispatch",
  );
  assert(view?.state === "locked", "B7: the van is locked at Level 12 (it opens at 13)", view);
  const now = miniGameViews(playedBefore(at(10), 11), 10);
  assert(
    miniGameViews(playedBefore(at(8), 9), 8).find((v) => v.entry.id === "fridge-check")?.state ===
      "locked" && now.length > 0,
    "B8: the Fridge Check is locked at Level 8",
  );
}

console.log("C. What counts as played");
{
  const three = at(3);
  const crate = addToCrate(three, ["tomato"], 3);
  assert(
    !requiredPlayDone(autoInspect(crate), "inspection") &&
      !requiredPlayDone(autoPutAway(addToCrate(at(5), ["tomato"], 5)), "fridge-sort") &&
      !requiredPlayDone(autoCarPark(at(13)), "car-park"),
    "C1: a step done by the Prep Cook (or an ad skip) is never a play",
  );
  for (const r of REQUIRED_PLAYS) {
    const n = r.beforeLevel;
    const after = played(playedBefore(at(n), n), r.id);
    assert(
      requiredPlayDone(after, r.id) &&
        !pendingRequiredPlays(after, n).some((x) => x.id === r.id) &&
        money(after) === money(at(n)),
      `C2 ${r.id}: once played it is not asked for again; no money or stock moves`,
    );
  }
  const two = [1, 2].reduce(winBurger, at(11));
  const lost = recordFestivalRound(two, "burger", { score: 1, stars: 0, won: false, stage: 3 });
  assert(
    !requiredPlayDone(two, "festival") && !requiredPlayDone(lost, "festival"),
    "C3: two stages, or a lost third, do not complete the festival",
  );
  const once = withRequiredPlayed(at(3), "inspection");
  assert(
    withRequiredPlayed(once, "inspection") === once &&
      JSON.stringify(once.business.firstPlays) === '["inspection"]' &&
      !("firstPlays" in DEFAULT_SAVE.business) &&
      /\.\.\.partial\.business,/.test(read("src/game/SaveManager.ts")),
    "C4: one optional list in the business, kept by the loader; an old save needs nothing",
  );
}

console.log("D. A save already past a game");
{
  assert(pendingRequiredPlays(at(41), 41).length === 0, "D1: a Level 41 save is asked for nothing");
  assert(
    JSON.stringify(pendingRequiredPlays(at(9), 9).map((r) => r.id)) === '["fridge-check"]',
    "D2: a save that had played Level 8 is asked only for what comes after",
    pendingRequiredPlays(at(9), 9),
  );
  assert(
    JSON.stringify(pendingRequiredPlays(at(3), 3).map((r) => r.id)) === '["inspection"]',
    "D3: a save at Level 3 that never reached it is asked for the delivery check",
  );
}

console.log("E. No way round it");
{
  const save = playedBefore(at(3), 3);
  assert(
    isRequiredStep(save, 3, "inspect") &&
      !isRequiredStep(withRequiredPlayed(save, "inspection"), 3, "inspect"),
    "E1: the step is required only until it is played",
  );
  const app = read("src/App.tsx");
  const skip = app.slice(app.indexOf("async function skipRoutineStep"));
  assert(
    skip.indexOf("isRequiredStep(") > 0 &&
      skip.indexOf("isRequiredStep(") < skip.indexOf("requestRewardedAd"),
    "E2: the app refuses before any ad is asked for",
  );
  const cook = app.slice(
    app.indexOf("function prepCookDoesStep"),
    app.indexOf("async function skipRoutineStep"),
  );
  assert(/isRequiredStep\(/.test(cook), "E3: the Prep Cook is refused too");
  const sheet = read("src/components/kc/business/DeliveryRoutine.tsx");
  assert(
    /step\.lockedBy \|\| step\.required\) return null/.test(sheet) &&
      /!gate\.next\.required &&\s*onPrepCookStep/.test(sheet) &&
      // RULE CHANGE (developer 2026-12-27, $40 a job): one paid button instead of "hire" and "does it"; it is the one guarded above
      (sheet.match(/onPrepCookStep\(/g) ?? []).length === 1 &&
      !/onHirePrepCook/.test(sheet) &&
      /gate-required/.test(sheet),
    "E4: the sheet shows no skip and no Prep Cook for it, and says why",
  );
  const router = read("src/ScreensRouter.tsx");
  assert(
    ["stockroom", "inspection", "fridge-sort", "fridge-check", "kitchen-dispatch"].every((id) =>
      router.includes(`requiredGamePlayed("${id}"`),
    ) && /trial=\{isRequiredNow\(/.test(router),
    "E5: each game reports a finished round, and the sort can be tried with nothing waiting",
  );
}

console.log("F. Playable at the new levels");
{
  const empty = playedBefore(at(5), 5);
  const before = JSON.stringify(empty);
  const round = practiceRound(empty, 5);
  assert(
    !!round && round.tokens.length >= 4 && JSON.stringify(empty) === before,
    "F1: the practice crate is a real round and changes nothing in the save",
    round?.tokens,
  );
  const decks = Array.from({ length: 30 }, (_, k) => checkCards(at(9), 9, k));
  assert(
    decks.every(
      (d) =>
        d.length >= Math.max(MIN_CARDS, 6) &&
        d.some((c) => c.verdict === "bin") &&
        d.some((c) => c.verdict !== "bin"),
    ),
    "F2: the Level 9 Fridge Check always has cards to keep and to bin",
    decks.map((d) => d.length),
  );
  assert(
    isPracticeOpen(at(9), 9) &&
      !isPracticeOpen(at(8), 8) &&
      !isFridgeCheckOpen(at(9), 9, "spoiled-out") &&
      isFridgeCheckOpen(at(10), 10, "spoiled-out"),
    "F3: the game opens at 9; the closing chore that uses it still waits for spoiled food (10)",
  );
  const lots: string[] = [];
  for (let level = CAR_PARK_FIRST_LEVEL; level <= 14; level++)
    for (let seed = 1; seed <= 150; seed++) {
      const lot = generateLot(level, seed);
      if (solve(lot)?.length !== lot.vehicles.length) lots.push(`${level}/${seed}`);
    }
  assert(
    lots.length === 0,
    "F4: every car park lot of Levels 12-14 can be cleared",
    lots.slice(0, 5),
  );
  const vans: string[] = [];
  for (let level = CRATE_FIRST_LEVEL; level <= 17; level++)
    for (let seed = 1; seed <= 150; seed++)
      if (!solveBoard(crateProofFor(level, seed).base).solvable) vans.push(`${level}/${seed}`);
  assert(vans.length === 0, "F5: every van of Levels 13-17 can be emptied", vans.slice(0, 5));
}

console.log("G. The Burger Festival's safety net");
{
  const burger = FESTIVAL_EVENTS[0]!;
  const fresh = at(11);
  const lose = (s: SaveData, stage: number) =>
    recordFestivalRound(s, "burger", { score: 0, stars: 0, won: false, stage });
  assert(
    assistSteps(fresh, "burger", 1) === 0 &&
      assistedPace(fresh, "burger", 1, paceOfStage(burger, 1)).patienceMs ===
        paceOfStage(burger, 1).patienceMs &&
      assistSteps(winBurger(fresh, 1), "burger", 2) === 0,
    "G1: nothing changes until a round is lost",
  );
  let many = fresh;
  for (let i = 0; i < 9; i++) many = lose(many, 1);
  assert(
    assistSteps(lose(fresh, 1), "burger", 1) === 1 &&
      assistSteps(many, "burger", 1) === ASSIST_MAX &&
      assistSteps(many, "pizza", 1) === 0 &&
      assistSteps(winBurger(many, 1), "burger", 1) === 0,
    "G2: a step a lost round, capped; no other festival, and never a stage already won",
  );
  // RULE CHANGE (developer 2026-12-24): every other festival helps too, two steps at most, for the losses of that stage only
  const pizza = (s: SaveData, won: boolean, stage: number) =>
    recordFestivalRound(s, "pizza", { score: 0, stars: won ? 1 : 0, won, stage });
  const two = pizza(pizza(pizza(fresh, false, 1), false, 1), false, 1);
  const on = pizza(two, true, 1);
  assert(
    assistSteps(pizza(fresh, false, 1), "pizza", 1) === 1 &&
      assistSteps(two, "pizza", 1) === 2 &&
      assistSteps(on, "pizza", 1) === 0 &&
      assistSteps(on, "pizza", 2) === 0 &&
      assistSteps(pizza(on, false, 1), "pizza", 2) === 0 &&
      assistSteps(pizza(on, false, 2), "pizza", 2) === 1,
    "G2b: another festival eases only the stage that was lost, and winning it ends the help",
  );
  const run = (reaction: number, seed: number) => {
    let save = fresh;
    let tries = 0;
    while (!requiredPlayDone(save, "festival") && tries < 40) {
      const stage = stageToPlay(save, "burger", 3);
      const round = burger.round!(
        assistedPace(save, "burger", stage, paceOfStage(burger, stage)),
        seed + tries,
      );
      const result = resultOf(
        round,
        playRound(round, reaction).state,
        rivalPlan(round, seed + tries).final,
      );
      save = recordFestivalRound(save, "burger", {
        score: result.score,
        stars: result.stars,
        won: result.won,
        stage,
      });
      tries++;
    }
    return { done: requiredPlayDone(save, "festival"), tries, plays: festivalsOf(save) };
  };
  for (const reaction of [800, 2000, 3000, 4000]) {
    const runs = Array.from({ length: 25 }, (_, k) => run(reaction, 100 * (k + 1)));
    const worst = Math.max(...runs.map((r) => r.tries));
    assert(
      runs.every((r) => r.done) && worst <= (reaction === 800 ? 3 : 14),
      `G3: a tap every ${reaction / 1000} s completes it (most rounds needed: ${worst})`,
      runs.filter((r) => !r.done).length,
    );
  }
}

console.log("H. Before Level 15 (RULE CHANGE developer 2026-12-18)");
{
  const burgerAt6 = playedBefore(at(6), 6);
  assert(
    !serviceGate(burgerAt6, 6).open &&
      isRequiredStep(burgerAt6, 6, "festival") &&
      !isRequiredStep(playedBefore(at(5), 5), 5, "festival") &&
      serviceGate(played(burgerAt6, "festival"), 6).steps.every((s) => s.id !== "festival"),
    "H1: the Burger Festival is a required step of Level 6 (not of Level 5) and winning it clears it",
  );
  const noSauce = playedBefore(at(8), 8);
  const sauced = { ...noSauce, business: { ...noSauce.business, sauceStation: { rounds: 1 } } };
  assert(
    isRequiredStep(noSauce, 8, "sauce") &&
      !requiredPlayDone(noSauce, "sauce") &&
      requiredPlayDone(sauced, "sauce") &&
      !isRequiredStep(sauced, 8, "sauce") &&
      !flowSteps(playedBefore(at(7), 7), 7).some((s) => s.id === "sauce"),
    "H2: the Sauce Station's first round is required at Level 8 (a finished round clears it; Level 7 is its free discovery)",
  );
  const run = playedBefore(at(15), 15);
  assert(
    !serviceGate(run, 15).open &&
      isRequiredStep(run, 15, "dessert") &&
      !isRequiredStep(playedBefore(at(14), 14), 14, "dessert") &&
      !requiredPlayDone(run, "dessert-run") &&
      requiredPlayDone(withRequiredPlayed(run, "dessert-run"), "dessert-run"),
    "H3: Dessert Run's first plate is required at Level 15 (not before) and a won plate clears it",
  );
  const at14 = at(14);
  const now = new Date();
  assert(
    gameAdOpen(at14, 14, "dessert_run_pass", now) &&
      !gameAdOpen(withRequiredPlayed(at14, "dessert-run"), 14, "dessert_run_pass", now) &&
      requiredPlayDone(withPassedByAd(at14, "dessert_run_pass"), "dessert-run"),
    "H4: the Dessert Run pass is offered only while the plate is still required and counts it as done",
  );
  const all = playedBefore(at(15), 16);
  assert(
    pendingRequiredPlays(all, 16).length === 0 &&
      serviceGate(all, 15).steps.every((s) => !s.required),
    "H5: once every game is played, Level 15 and later ask for nothing more",
  );
  const first = playedBefore(at(15), 15);
  assert(
    pendingRequiredPlays(first, 15)
      .map((r) => r.id)
      .join() === "dessert-run",
    "H6: at the first play of Level 15 only Dessert Run is left; all the others were played before it",
    pendingRequiredPlays(first, 15),
  );
}

console.log(failures === 0 ? "\nREQUIRED PLAYS QA: ALL PASS" : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
