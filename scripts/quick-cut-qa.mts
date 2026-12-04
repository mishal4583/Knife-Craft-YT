/**
 * QUICK CUT QA (YouTube build, developer 2026-12-04; growth research 7.2; docs/planning/YOUTUBE-LAUNCH-CHECKLIST-2026-12-04.md step 3).
 * Quick Cut is a mode of Prep Rush (one belt, one scoring rule, no second cutting engine): 30 s, starts at once, never ends on misses.
 *
 *  R  Rules: 30 s; a miss only resets the combo (no miss limit); Prep Rush itself is unchanged.
 *  P  Rewards (developer 2026-12-04): Reputation only (3 stars, once a game day), one optional +10 seconds ad; no money, no ledger.
 *  W  Wiring: YouTube build only; its own screen; a test hook; a one-tap restart; no intro card.
 *
 * Run: npx tsx scripts/quick-cut-qa.mts
 */
import fs from "node:fs";
import {
  EMPTY_STATS,
  PREP_RUSH,
  QUICK_CUT,
  durationOf,
  intervalAt,
  quickCutStars,
  rushOver,
  rushSequence,
  scoreCut,
  scoreMiss,
  speedAt,
} from "../src/game/prepRush.ts";

let failures = 0;
function assert(cond: boolean, msg: string, detail?: unknown) {
  console.log(
    `  ${cond ? "ok " : "FAIL"} ${msg}${cond || detail === undefined ? "" : " " + JSON.stringify(detail)}`,
  );
  if (!cond) failures++;
}
const read = (p: string) => fs.readFileSync(p, "utf8");

console.log("R. Rules");
{
  assert(
    durationOf("quick") === 30_000 && durationOf("rush") === 60_000 && durationOf() === 60_000,
    "R1: Quick Cut lasts 30 s, Prep Rush 60 s (the default)",
  );
  let s = EMPTY_STATS;
  for (let i = 0; i < 12; i++) s = scoreMiss(s);
  assert(
    !rushOver(10_000, s, "quick") && rushOver(30_000, s, "quick") && rushOver(0, s, "rush"),
    "R2: twelve misses do not end a Quick Cut; at 30 s it ends; Prep Rush still ends on its 5 misses",
    s,
  );
  const a = scoreCut(scoreCut(EMPTY_STATS, true), false);
  const b = scoreMiss(a);
  assert(
    a.score === 2 * PREP_RUSH.POINTS.PREPARED + PREP_RUSH.POINTS.CLEAN &&
      b.combo === 0 &&
      b.score === a.score,
    "R3: scoring is Prep Rush's (a clean cut pays more; a miss only resets the combo and takes nothing away)",
  );
  assert(
    speedAt(0) === PREP_RUSH.SPEED_START &&
      intervalAt(0) === PREP_RUSH.INTERVAL_START_MS &&
      speedAt(0, "quick") === QUICK_CUT.SPEED_START &&
      intervalAt(0, "quick") === QUICK_CUT.INTERVAL_START_MS &&
      intervalAt(0, "quick") < intervalAt(0, "rush"),
    "R4: Prep Rush's belt is unchanged; Quick Cut's first ingredient comes sooner (the first cut pays at once)",
  );
  let ok = true;
  for (let ms = 0; ms <= 60_000; ms += 1000) {
    ok &&=
      speedAt(ms, "quick") <= QUICK_CUT.SPEED_MAX &&
      intervalAt(ms, "quick") >= QUICK_CUT.INTERVAL_MIN_MS &&
      speedAt(ms, "quick") >= speedAt(Math.max(0, ms - 1000), "quick") &&
      intervalAt(ms, "quick") <= intervalAt(Math.max(0, ms - 1000), "quick");
  }
  assert(ok, "R5: the belt only speeds up, within its caps (never impossible by construction)");
  const x = rushSequence();
  const y = rushSequence();
  assert(
    Array.from({ length: 30 }, () => x()).join() === Array.from({ length: 30 }, () => y()).join(),
    "R6: the same seed gives the same ingredients (a fair, learnable, testable run)",
  );
}

console.log(
  "P. Rewards (RULE CHANGE, developer 2026-12-04 'do all the tasks': Reputation and one ad are in, through the app only)",
);
{
  const files = [
    "src/components/kc/prepRush/PrepRush.tsx",
    "src/game/scenes/PrepRushScene.ts",
    "src/game/PrepRushBridge.ts",
    "src/game/prepRush.ts",
  ].map((f) => [f, read(f)] as const);
  // Comments may say "no money"; only code counts.
  const code = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  const bad = files.filter(([, t]) =>
    /SaveManager|economyLedger|appendLedgerEntry|requestRewardedAd|watchRewarded|withGameReputation|notePraise|\bcredits\b/.test(
      code(t),
    ),
  );
  assert(
    bad.length === 0,
    "P1: the belt game itself never touches the save, ledger, money, Reputation or the ad API (the app does, through props)",
    bad.map(([f]) => f),
  );
  const comp = code(read("src/components/kc/prepRush/PrepRush.tsx"));
  assert(
    comp.includes('ads.watch("quick_cut_extra")') &&
      comp.includes('ads.offer("quick_cut_extra")') &&
      /adRep/.test(comp) &&
      !/AD_PLACEMENT/.test(comp),
    "P2: the only ad is the optional +10 seconds, asked through the app's game-ad API (offer / watch), with the +Reputation badge",
  );
  assert(
    /quick_cut_extra: 3/.test(read("src/game/ads/gameAds.ts")) &&
      read("src/game/PlayablesSDK.ts").includes('quickCutExtra: "quick_cut_extra"'),
    "P3: a daily cap of 3 and its own placement id",
  );
  const app = read("src/App.tsx");
  const at = app.indexOf("function quickCutDone");
  const fn = at >= 0 ? app.slice(at, at + 480) : "";
  assert(
    fn.includes('withGameReputation(current, "quick-cut", stars)') &&
      !/credits|appendLedger/.test(code(fn)),
    "P4: Quick Cut's only reward is Reputation (3 stars, once a game day); no money, no ledger",
  );
  const st = (prepared: number) => quickCutStars({ ...EMPTY_STATS, prepared });
  assert(
    st(0) === 1 &&
      st(QUICK_CUT.STARS_AT[0] - 1) === 1 &&
      st(QUICK_CUT.STARS_AT[0]) === 2 &&
      st(QUICK_CUT.STARS_AT[1]) === 3,
    "P5: 1 star for taking part, 2 and 3 for cutting 8 and 12 pieces",
  );
  const scene = read("src/game/scenes/PrepRushScene.ts");
  assert(
    QUICK_CUT.EXTRA_MS === 10_000 &&
      scene.includes('this.mode !== "quick"') &&
      scene.includes("rushOver(this.playedMs - this.extraMs"),
    "P6: the extra is 10 s, Quick Cut only, and goes on with the same score and combo",
  );
}

console.log("W. Wiring");
{
  const board = read("src/components/kc/Kitchen.tsx");
  const comp = read("src/components/kc/prepRush/PrepRush.tsx");
  const router = read("src/ScreensRouter.tsx");
  const app = read("src/App.tsx");
  assert(
    /\{YOUTUBE_OPENING \? \(\s*<button[\s\S]{0,200}go\("quick-cut"\)/.test(board),
    "W1: the Quick Cut tile exists only in the YouTube build (the Order Board)",
  );
  assert(
    /screen === "quick-cut"/.test(router) &&
      /mode=\{screen === "quick-cut" \? "quick" : "rush"\}/.test(router) &&
      /"quick-cut"/.test(read("src/components/kc/data.ts")),
    "W2: its own screen, drawn by the same belt component in quick mode",
  );
  assert(
    /YOUTUBE_OPENING &&/.test(
      app.slice(app.indexOf("?quickCut"), app.indexOf("?quickCut") + 300),
    ) &&
      app.includes("]quickCut\\b/") &&
      /setScreen\("quick-cut"\)/.test(app),
    "W3: ?quickCut opens it straight away (a test hook, YouTube build only)",
  );
  assert(
    /useState<Phase>\(quick \? "playing" : "intro"\)/.test(comp) &&
      /if \(quick\) startRun\(\)/.test(comp),
    "W4: no intro card: it starts as soon as the scene is ready, so the first tap cuts",
  );
  assert(
    /data-testid=\{quick \? "quick-again" : "rush-replay"\}/.test(comp) &&
      /Cut again/.test(comp) &&
      /go\(quick \? "kitchen" : "board"\)/.test(comp),
    "W5: a restart is one tap, and Back returns to the Kitchen",
  );
  assert(
    !/MAX_MISSES/.test(comp.slice(comp.indexOf("quick ? null"), comp.indexOf("quick ? null") + 30)),
    "W6: no hearts in Quick Cut (no fail)",
  );
}

{
  const beats = read("src/game/restaurant/assistant.ts");
  const i = beats.indexOf('id: "quick-cut-offer"');
  const beat = i >= 0 ? beats.slice(i, i + 700) : "";
  assert(
    beat.includes("YOUTUBE_OPENING && completed(save) >= 1") &&
      beat.includes('go: "quick-cut"') &&
      beat.includes("later: true"),
    "W7: Paige offers it once after the first service (YouTube build only), with Later, never required",
  );
}

console.log(failures ? `\nQUICK CUT QA: ${failures} FAILURE(S)` : "\nQUICK CUT QA: ALL PASS");
process.exit(failures ? 1 : 0);
