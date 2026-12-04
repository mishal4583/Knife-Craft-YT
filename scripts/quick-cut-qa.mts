/**
 * QUICK CUT QA (YouTube build, developer 2026-12-04; growth research 7.2; docs/planning/YOUTUBE-LAUNCH-CHECKLIST-2026-12-04.md step 3).
 * Quick Cut is a mode of Prep Rush (one belt, one scoring rule, no second cutting engine): 30 s, starts at once, never ends on misses.
 *
 *  R  Rules: 30 s; a miss only resets the combo (no miss limit); Prep Rush itself is unchanged.
 *  P  Production rules: plain art, no rewards, ads, Reputation, money or save (the developer has not played it on a phone yet).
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

console.log("P. Production rules (no rewards or ads until the developer has played it)");
{
  const files = [
    "src/components/kc/prepRush/PrepRush.tsx",
    "src/game/scenes/PrepRushScene.ts",
    "src/game/PrepRushBridge.ts",
    "src/game/prepRush.ts",
  ].map((f) => [f, read(f)] as const);
  // Comments may say "credits no money"; only code counts.
  const code = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  const bad = files.filter(([, t]) =>
    /SaveManager|economyLedger|appendLedgerEntry|requestRewardedAd|watchRewarded|withGameReputation|notePraise|\bcredits\b/.test(
      code(t),
    ),
  );
  assert(
    bad.length === 0,
    "P1: no save, ledger, money, ad or Reputation in the belt game (Prep Rush or Quick Cut)",
    bad.map(([f]) => f),
  );
  assert(
    !/AD_PLACEMENT|rewarded/i.test(read("src/components/kc/prepRush/PrepRush.tsx")),
    "P2: no ad offer on its screens",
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

console.log(failures ? `\nQUICK CUT QA: ${failures} FAILURE(S)` : "\nQUICK CUT QA: ALL PASS");
process.exit(failures ? 1 : 0);
