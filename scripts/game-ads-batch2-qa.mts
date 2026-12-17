/**
 * THE SECOND BATCH OF REWARDED HELPERS (developer 2026-12-17: "build these 4"; plan docs/planning/GAME-ADS-AND-HELPERS-PLAN-2026-12-17.md):
 *  A  the festival round's "start with a helper"        B  Dessert Run's jam help (the rules are proved in dessert-run-qa D4b)
 *  C  the cutting board's "prepare again with the cut guide"   D  the Second Floor's free polish step
 * Every one is optional, capped per day, gives no money and no stars or score of its own, and is never on a required first play.
 */
import { readFileSync } from "node:fs";
import { DEFAULT_SAVE, type SaveData } from "../src/game/SaveManager.ts";
import {
  GAME_AD_CAP,
  gameAdOpen,
  gameAdsLeft,
  withGameAdUsed,
  withPassedByAd,
} from "../src/game/ads/gameAds.ts";
import { boostedPace } from "../src/game/festival/assist.ts";
import { AD_PLACEMENT } from "../src/game/PlayablesSDK.ts";
import {
  MAX_POLISH,
  buyStation,
  freePolish,
  secondFloorOf,
} from "../src/game/restaurant/secondFloor.ts";

let failures = 0;
const assert = (ok: boolean, name: string) => {
  console.log(`${ok ? "  ok  " : "FAIL: "} ${name}`);
  if (!ok) failures++;
};
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const fresh = (credits: number): SaveData => ({ ...structuredClone(DEFAULT_SAVE), credits });
const now = new Date(2026, 11, 17, 12);
const tomorrow = new Date(2026, 11, 18, 12);
const SPOTS = ["festival_helper", "dessert_run_help", "cut_guide", "floor_polish"] as const;

console.log("A. The four new spots");
assert(
  SPOTS.every(
    (s) =>
      GAME_AD_CAP[s] >= 1 &&
      GAME_AD_CAP[s] <= 3 &&
      Object.values(AD_PLACEMENT).includes(s) &&
      gameAdOpen(fresh(0), 12, s, now),
  ),
  "A1: each is its own placement, capped at 3 a day or fewer, never a PASS",
);
{
  let used = fresh(0);
  for (let i = 0; i < GAME_AD_CAP.floor_polish; i++)
    used = withGameAdUsed(used, "floor_polish", now);
  assert(
    gameAdsLeft(used, "floor_polish", now) === 0 &&
      gameAdsLeft(used, "floor_polish", tomorrow) === GAME_AD_CAP.floor_polish &&
      used.credits === 0 &&
      used.economyLedger.length === 0,
    "A2: the cap is per device day, and an ad writes no money or ledger entry",
  );
}

console.log("B. Festival start-card helper");
{
  const pace = {
    tier: 1,
    patienceMs: 20000,
    overMs: 8000,
    rivalShare: 0.5,
  } as unknown as Parameters<typeof boostedPace>[0];
  const p = boostedPace(pace);
  assert(
    p.patienceMs === 30000 && p.overMs === 12000 && Math.abs(p.rivalShare - 0.35) < 1e-9,
    "B1: the helper is the same one the 'try again with help' gives: customers wait 50 % longer, the rival 30 % slower",
  );
  const game = read("src/components/kc/festival/FestivalGame.tsx");
  assert(
    /spot="festival_helper"/.test(game) &&
      /stage !== null\s*&&\s*!coach\s*&&\s*onHelp/.test(game) &&
      /event\.id !== REQUIRED_FESTIVAL\.id\s*\|\|\s*losses > 0/.test(game),
    "B2: shown on a real stage, never on the coached first round, and never on the required festival's first try",
  );
  const screen = read("src/components/kc/festival/FestivalScreen.tsx");
  assert(
    /helped: true/.test(screen) && /boostedPace\(playing\.pace\)/.test(screen),
    "B3: taking it makes THIS round the boosted one, once (the card then says the helper is on)",
  );
}

console.log("C. The cut guide");
{
  const prep = read("src/components/kc/game/Preparation.tsx");
  assert(
    /function restart\(\) \{\s*restartRun\(false\);/.test(prep) &&
      /restartRun\(true\)/.test(prep) &&
      /!coachLevelId && result\.qualityLabel !== "Masterful"/.test(prep),
    "C1: a plain retry is unchanged (a click's event is never read as 'guide'); the offer is for a plate that was not Masterful on a level not already teaching",
  );
  assert(
    /bridge\.setCoach\(guide \? /.test(prep) && /baseTeach\(\)/.test(prep),
    "C2: the next plain retry goes back to the level's own teaching",
  );
  const scene = read("src/game/scenes/PreparationScene.ts");
  const guideCode = scene.slice(
    scene.indexOf("CMD.SET_COACH"),
    scene.indexOf("CMD.SET_COACH") + 200,
  );
  assert(
    /coachTeach = new Set\(techniques\)/.test(guideCode) && !/score|cut\(|commit/i.test(guideCode),
    "C3: the guide only changes which techniques the ghost shows; it never touches a cut or the score",
  );
}

console.log("D. The Second Floor's free polish");
{
  let s = fresh(2_000_000_000);
  const bought = buyStation(s, "coffee", 99, 1_000_000);
  if (!bought.ok) throw new Error("setup: coffee not bought");
  s = bought.save;
  const t0 = 1_000_000;
  const before = s.credits;
  const ledgerBefore = s.economyLedger.length;
  const r = freePolish(s, "coffee", t0);
  assert(
    r.ok &&
      r.amount === 0 &&
      secondFloorOf(r.save).stations.coffee!.polish === 1 &&
      r.save.credits === before &&
      r.save.economyLedger.length === ledgerBefore,
    "D1: the step is added, no money moves, no ledger entry",
  );
  const viaAd = withPassedByAd(s, "floor_polish", 0, "coffee");
  assert(
    secondFloorOf(viaAd).stations.coffee!.polish === 1,
    "D2: the ad's grant applies it, to the machine chosen",
  );
  let maxed = s;
  for (let i = 0; i < MAX_POLISH; i++) {
    const m = freePolish(maxed, "coffee", t0);
    if (m.ok) maxed = m.save;
  }
  assert(
    secondFloorOf(maxed).stations.coffee!.polish === MAX_POLISH &&
      !freePolish(maxed, "coffee", t0).ok &&
      withPassedByAd(maxed, "floor_polish", 0, "coffee") === maxed,
    "D3: ten steps at most; a fully polished machine takes no more",
  );
  assert(
    !freePolish(s, "pizza", t0).ok && withPassedByAd(s, "floor_polish", 0, "pizza") === s,
    "D4: a machine not owned is refused and nothing changes",
  );
  const view = read("src/components/kc/restaurantMap/SecondFloorView.tsx");
  assert(
    /spot="floor_polish"/.test(view) && /polish < MAX_POLISH/.test(view),
    "D5: the button is on an owned machine's panel, only while it can still be polished",
  );
}

console.log(failures ? `\n${failures} FAILURE(S)` : "\nGAME ADS BATCH 2 QA: ALL PASS");
process.exit(failures ? 1 : 0);
