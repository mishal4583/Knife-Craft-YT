/**
 * QUICK CUT PROPER QA (YouTube build, developer 2026-12-12: "a proper Quick Cut", answered "Quick Cut first").
 * Plan: docs/planning/QUICK-CUT-PROPER-PLAN-2026-12-12.md. Code: src/game/quickCut/progress.ts.
 *
 *  S  Saved progress: best, stars, runs, today's challenge best, day streak in ONE optional nested field; an old or odd save loads; no money, ledger or Reputation.
 *  D  The daily challenge: one seed a day, the same all day, different on another day, never the plain run's fixed seed; seeded, never Math.random.
 *  T  The taster (front door): a brand-new player only; paid nothing; leaving it is remembered.
 *  W  Wiring: the screen, the app and the config say the same thing.
 *
 * Run: npx tsx scripts/quick-cut-proper-qa.mts
 */
import fs from "node:fs";
import { DEFAULT_SAVE, type SaveData } from "../src/game/SaveManager.ts";
import {
  EMPTY_STATS,
  PREP_RUSH,
  QUICK_CHAOS,
  QUICK_CUT,
  QUICK_TASTER,
  quickCutStars,
  rushSequence,
  scoreCut,
  starsAtFor,
} from "../src/game/prepRush.ts";
import {
  dailyBestToday,
  dailySeedFor,
  emptyQuickCut,
  needsTaster,
  piecesToNextStar,
  playedToday,
  quickCutOf,
  quickInfoOf,
  quickTileLine,
  streakToday,
  withQuickRun,
  withTasterDone,
} from "../src/game/quickCut/progress.ts";

let failures = 0;
function assert(cond: boolean, msg: string, detail?: unknown) {
  console.log(
    `  ${cond ? "ok " : "FAIL"} ${msg}${cond || detail === undefined ? "" : " " + JSON.stringify(detail)}`,
  );
  if (!cond) failures++;
}
const read = (p: string) => fs.readFileSync(p, "utf8");
const fresh = (): SaveData => structuredClone(DEFAULT_SAVE);
const day = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12, 0, 0);

console.log("S. Saved progress");
{
  const s0 = fresh();
  assert(
    s0.business.quickCut === undefined,
    "S1: a new save has no Quick Cut field (optional, nested under business)",
  );
  assert(
    JSON.stringify(quickCutOf(s0)) === JSON.stringify(emptyQuickCut()),
    "S2: no field reads as empty progress",
  );
  const odd = {
    ...s0,
    business: {
      ...s0.business,
      quickCut: {
        best: -5,
        bestStars: 9,
        runs: "x",
        daily: { day: "bad", best: 3 },
        lastDay: 7,
        streak: 2.9,
      },
    },
  } as unknown as SaveData;
  const o = quickCutOf(odd);
  assert(
    o.best === 0 &&
      o.bestStars === 3 &&
      o.runs === 0 &&
      !o.daily &&
      o.lastDay === "" &&
      o.streak === 2,
    "S3: an odd saved value is cleaned (never negative, stars at most 3, a bad day dropped)",
    o,
  );

  const mon = day(2026, 12, 14);
  const a = withQuickRun(s0, { score: 100, stars: 2, daily: false }, mon);
  const q1 = quickCutOf(a);
  assert(
    q1.best === 100 && q1.bestStars === 2 && q1.runs === 1 && q1.streak === 1 && !q1.daily,
    "S4: a first run saves the best, its stars, one run and a streak of 1",
    q1,
  );
  const b = withQuickRun(a, { score: 60, stars: 1, daily: false }, mon);
  const q2 = quickCutOf(b);
  assert(
    q2.best === 100 && q2.bestStars === 2 && q2.runs === 2 && q2.streak === 1,
    "S5: a lower run keeps the best and its stars, adds a run, the same day does not raise the streak",
    q2,
  );
  const c = withQuickRun(b, { score: 150, stars: 3, daily: false }, mon);
  assert(
    quickCutOf(c).best === 150 && quickCutOf(c).bestStars === 3,
    "S6: a higher run replaces the best",
  );

  const tue = day(2026, 12, 15);
  const d = withQuickRun(c, { score: 40, stars: 1, daily: false }, tue);
  assert(quickCutOf(d).streak === 2, "S7: a run the next day continues the streak", quickCutOf(d));
  const fri = day(2026, 12, 18);
  const e = withQuickRun(d, { score: 40, stars: 1, daily: false }, fri);
  assert(
    quickCutOf(e).streak === 1,
    "S8: a missed day starts the streak again at 1 (nothing is taken away)",
    quickCutOf(e),
  );
  assert(
    streakToday(d, tue) === 2 &&
      streakToday(d, day(2026, 12, 16)) === 2 &&
      streakToday(d, day(2026, 12, 17)) === 0,
    "S9: the streak still shows the day after the last run, and is 0 after a longer gap",
  );
  assert(
    playedToday(d, tue) && !playedToday(d, day(2026, 12, 16)),
    "S10: 'played today' follows the device's day",
  );

  // the daily challenge
  const g = withQuickRun(s0, { score: 80, stars: 2, daily: true }, mon);
  assert(
    dailyBestToday(g, mon).best === 80 &&
      dailyBestToday(g, mon).stars === 2 &&
      quickCutOf(g).best === 80,
    "S11: a challenge run saves today's best (and counts as a run for the all-time best too)",
  );
  const h = withQuickRun(g, { score: 50, stars: 1, daily: true }, mon);
  assert(dailyBestToday(h, mon).best === 80, "S12: a worse challenge run keeps today's best");
  assert(dailyBestToday(h, tue).best === 0, "S13: another day's challenge starts again from 0");
  const k = withQuickRun(h, { score: 30, stars: 1, daily: false }, mon);
  assert(
    dailyBestToday(k, mon).best === 80,
    "S14: a plain run does not touch today's challenge best",
  );

  // no money, ledger or Reputation
  assert(
    a.credits === s0.credits &&
      a.economyLedger.length === s0.economyLedger.length &&
      JSON.stringify(a.business.reputation) === JSON.stringify(s0.business.reputation),
    "S15: a run moves no money, no ledger entry and no Reputation",
  );
  assert(
    JSON.stringify({ ...a, business: { ...a.business, quickCut: undefined } }) ===
      JSON.stringify({ ...s0, business: { ...s0.business, quickCut: undefined } }),
    "S16: only business.quickCut changes (no other field, no new top-level field)",
  );
  const info = quickInfoOf(d, tue);
  assert(
    info.best === 150 && info.streak === 2 && info.playedToday && info.seed === dailySeedFor(tue),
    "S17: the screen's info comes from the save and today's seed",
    info,
  );
}

console.log("K. The Kitchen tile");
{
  const mon = day(2026, 12, 14);
  const s0 = fresh();
  const none = quickTileLine(quickInfoOf(s0, mon));
  assert(/30 seconds/.test(none), "K1: a player who never played sees what the mode is", none);
  const ran = withQuickRun(s0, { score: 50, stars: 1, daily: false }, mon);
  assert(
    /🔥 1 day in a row/.test(quickTileLine(quickInfoOf(ran, mon))),
    "K2: after today's run the tile shows the streak",
    quickTileLine(quickInfoOf(ran, mon)),
  );
  const next = day(2026, 12, 15);
  assert(
    /🔥 1-day streak · today's challenge is open/.test(quickTileLine(quickInfoOf(ran, next))),
    "K3: the next day it says today's challenge is open and keeps the streak",
    quickTileLine(quickInfoOf(ran, next)),
  );
  const later = day(2026, 12, 20);
  assert(
    /a new daily challenge is open/.test(quickTileLine(quickInfoOf(ran, later))) &&
      !/🔥/.test(quickTileLine(quickInfoOf(ran, later))),
    "K4: after a longer gap the streak is gone and nothing else is lost",
    quickTileLine(quickInfoOf(ran, later)),
  );
  assert(
    [
      none,
      quickTileLine(quickInfoOf(ran, mon)),
      quickTileLine(quickInfoOf(ran, next)),
      quickTileLine(quickInfoOf(ran, later)),
    ].every((t) => t.length <= 48),
    "K5: every line is short (48 characters or fewer)",
  );
}

console.log("G. Gate 4: the taster's assist");
{
  const run = (n: number) => {
    let st = EMPTY_STATS;
    for (let i = 0; i < n; i++) st = scoreCut(st, false);
    return st;
  };
  assert(
    JSON.stringify(starsAtFor(true)) === JSON.stringify([4, 8]) &&
      JSON.stringify(starsAtFor(false)) === JSON.stringify([...QUICK_CUT.STARS_AT]) &&
      JSON.stringify(starsAtFor()) === JSON.stringify([...QUICK_CUT.STARS_AT]),
    "G1: the taster counts 4 and 8 pieces for 2 and 3 stars; everything else keeps 8 and 12 (the default is the normal table)",
  );
  assert(
    quickCutStars(run(4), true) === 2 &&
      quickCutStars(run(3), true) === 1 &&
      quickCutStars(run(8), true) === 3,
    "G2: 4 pieces are 2 stars and 8 pieces 3 stars in the taster (3 pieces taking part is still 1 star)",
  );
  assert(
    quickCutStars(run(4)) === 1 && quickCutStars(run(8)) === 2 && quickCutStars(run(12)) === 3,
    "G3: outside the taster nothing changed (8 pieces 2 stars, 12 pieces 3 stars)",
  );
  assert(
    QUICK_TASTER.STARS_AT[0] < QUICK_CUT.STARS_AT[0] &&
      QUICK_TASTER.STARS_AT[1] < QUICK_CUT.STARS_AT[1],
    "G4: the taster's table is lighter than the normal one at both stars",
  );
  assert(
    QUICK_TASTER.ASSIST_MS <= QUICK_CHAOS.FIRST_MS &&
      QUICK_TASTER.SCALE > 1 &&
      QUICK_TASTER.SCALE <= 1.5,
    "G5: the larger ingredients end when the first chaos moment begins (the two ranges never overlap) and stay smaller than the giant fruit",
  );
  assert(
    piecesToNextStar(0, true) === 4 &&
      piecesToNextStar(4, true) === 4 &&
      piecesToNextStar(8, true) === 0 &&
      piecesToNextStar(0) === 8,
    "G6: 'pieces to the next star' follows the taster's table",
  );
  const scene = read("src/game/scenes/PrepRushScene.ts");
  assert(
    /this\.assist = this\.mode === "quick" && cfg\?\.assist === true/.test(scene) &&
      /this\.assist && this\.playedMs < QUICK_TASTER\.ASSIST_MS/.test(scene),
    "G7: only Quick Cut with the assist asked for, only before the first chaos moment",
  );
  const ui = read("src/components/kc/prepRush/PrepRush.tsx");
  assert(
    /bridge\.start\(\s*mode,\s*look,\s*asDaily \? infoRef\.current\?\.seed : undefined,\s*frontDoorRef\.current,?\s*\)/.test(
      ui,
    ) && /quickCutStars\(run, frontDoorRef\.current\)/.test(ui),
    "G8: the screen asks for the assist and counts stars by the taster's table only on the front door",
  );
  assert(
    /data-testid="quick-meter"/.test(ui) &&
      /data-testid="quick-next-guest"/.test(ui) &&
      /kc-star-pop/.test(ui),
    "G9: the star meter and the next-guest card are on the screen",
  );
  const css = read("src/styles.css");
  assert(
    /html\.kc-reduced-motion \.kc-star-pop/.test(css) &&
      /prefers-reduced-motion: reduce\) \{\s*\.kc-star-pop/.test(css),
    "G10: the star pop is still under Reduced motion",
  );
  const app = read("src/App.tsx");
  assert(
    /const tasterFirst =\s*RESTAURANT_MODE/.test(app) && /if \(tasterFirst\) \{/.test(app),
    "G11: a brand-new player's loading screen does not wait for the Kitchen's pictures",
  );
}

console.log("D. The daily challenge");
{
  const mon = day(2026, 12, 14);
  const monLate = new Date(2026, 11, 14, 23, 59, 0);
  const tue = day(2026, 12, 15);
  assert(dailySeedFor(mon) === dailySeedFor(monLate), "D1: the whole day has one seed");
  assert(dailySeedFor(mon) !== dailySeedFor(tue), "D2: another day has another seed");
  assert(
    dailySeedFor(mon) > 0 && dailySeedFor(mon) !== PREP_RUSH.SEED,
    "D3: never zero, never the plain run's fixed seed",
  );
  const seq = (seed?: number) => {
    const n = rushSequence(seed);
    return Array.from({ length: 24 }, () => n()).join(",");
  };
  assert(
    seq(dailySeedFor(mon)) === seq(dailySeedFor(mon)),
    "D4: the same seed gives the same order every time",
  );
  assert(
    seq(dailySeedFor(mon)) !== seq(dailySeedFor(tue)),
    "D5: two days give two different orders",
  );
  assert(seq(dailySeedFor(mon)) !== seq(), "D6: the challenge differs from the plain run");
  const src = read("src/game/quickCut/progress.ts");
  const code = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  assert(!/Math\.random/.test(code), "D7: seeded, never Math.random");
  assert(
    !/credits|economyLedger|withGameReputation|withChestEarned/.test(code),
    "D8: the progress code has no money, ledger, Reputation or chest",
  );
  assert(
    piecesToNextStar(0) === QUICK_CUT.STARS_AT[0] &&
      piecesToNextStar(QUICK_CUT.STARS_AT[0]) === QUICK_CUT.STARS_AT[1] - QUICK_CUT.STARS_AT[0] &&
      piecesToNextStar(QUICK_CUT.STARS_AT[1]) === 0 &&
      piecesToNextStar(99) === 0,
    "D9: 'pieces to the next star' follows the star table (0 once all three are earned)",
  );
}

console.log("T. The taster (front door)");
{
  const s0 = fresh();
  assert(needsTaster(s0), "T1: a brand-new save needs the taster");
  assert(!needsTaster(withTasterDone(s0)), "T2: once it is done it is never shown again");
  assert(
    JSON.stringify(withTasterDone(withTasterDone(s0))) === JSON.stringify(withTasterDone(s0)),
    "T3: leaving twice is harmless",
  );
  const named = { ...s0, settings: { ...s0.settings, restaurantName: "Rosa's" } } as SaveData;
  assert(!needsTaster(named), "T4: a save that already named its restaurant never sees it");
  const played = {
    ...s0,
    levelProgress: { ...s0.levelProgress, completedLevelIds: ["level-1"] },
  } as SaveData;
  assert(!needsTaster(played), "T5: a save that finished a level never sees it");
  const ran = withQuickRun(s0, { score: 10, stars: 1, daily: false }, day(2026, 12, 14));
  assert(
    needsTaster(ran),
    "T6: playing the taster does not end it: only 'Open your restaurant' does",
  );
  assert(
    quickCutOf(withTasterDone(ran)).tasterDone && quickCutOf(withTasterDone(ran)).best === 10,
    "T7: leaving keeps the saved best",
  );
}

console.log("W. Wiring");
{
  const cfg = read("src/game/config/youtubeOpening.ts");
  assert(
    /YOUTUBE_FRONT_DOOR: boolean =\s*YOUTUBE_OPENING && import\.meta\.env\.VITE_YT_FRONTDOOR !== "0"/.test(
      cfg,
    ),
    "W1: the front door needs the short opening and VITE_YT_FRONTDOOR=0 switches it off",
  );
  const app = read("src/App.tsx");
  assert(
    /isFreshSave && needsTaster\(loaded\)/.test(app) && /YOUTUBE_FRONT_DOOR/.test(app),
    "W2: only a fresh save opens on Quick Cut",
  );
  assert(
    /needsRestaurantName\(save\) &&\s*!tasterActive/.test(app) && /!tasterActive &&/.test(app),
    "W3: the name card (and the prompts behind it) wait for the taster",
  );
  assert(
    /isFreshSave && needsTaster\(loaded\)\)\s*\{?\s*void loadPrepRush\(\)/.test(
      app,
    ) /* (2026-12-17: the loading commit put the call in braces; same rule) */ &&
      /if \(frontDoorRef\.current\) gameReady\(\)/.test(
        read("src/components/kc/prepRush/PrepRush.tsx"),
      ) &&
      /<TasterShell \/>/.test(read("src/ScreensRouter.tsx")),
    "W4: the belt's code starts loading at once, a shell paints meanwhile, and gameReady is sent only when the belt can be touched",
  );
  assert(
    /persist\(withQuickRun\(current, run, new Date\(\)\)\)/.test(app) &&
      /persist\(withTasterDone\(current\)\);\s*setScreen\("kitchen"\)/.test(app),
    "W5: a run is saved, and leaving the taster goes to the Kitchen (then the name card)",
  );
  const ui = read("src/components/kc/prepRush/PrepRush.tsx");
  assert(
    /if \(!frontDoorRef\.current\) onQuickDoneRef\.current\?\.\(stars\)/.test(ui),
    "W6: the taster gives no Reputation and no chest (onQuickDone is not called)",
  );
  assert(
    /data-testid="quick-coach"/.test(ui) &&
      /stats\.prepared === 0/.test(ui) &&
      /kc-coach-swipe/.test(ui),
    "W7: a coach hand shows until the first cut",
  );
  assert(
    /data-testid="quick-open-restaurant"/.test(ui) &&
      /data-testid="quick-daily"/.test(ui) &&
      /quick-next-star/.test(ui),
    "W8: the result card has 'Open your restaurant' (taster), the Daily challenge button and the next-star line",
  );
  const css = read("src/styles.css");
  assert(
    /html\.kc-reduced-motion \.kc-coach-swipe/.test(css) &&
      /prefers-reduced-motion: reduce\) \{\s*\.kc-coach-swipe/.test(css),
    "W9: the coach hand is still under Reduced motion",
  );
  const scene = read("src/game/scenes/PrepRushScene.ts");
  assert(
    /this\.mode === "quick" && cfg\?\.seed \? cfg\.seed : undefined/.test(scene),
    "W10: only Quick Cut takes a seed; Prep Rush keeps its fixed one",
  );
}

console.log(
  failures ? `\nQUICK CUT PROPER QA: ${failures} FAILURE(S)` : "\nQUICK CUT PROPER QA: ALL PASS",
);
process.exit(failures ? 1 : 0);
