// CUT FEEL LEVELS and THE FEEL LAB (developer 2026-12-06, plan docs/planning/CUTTING-FEEL-BRAINROT-PLAN-2026-12-06.md, Step 0).
//   A the levels: four, calm to unhinged, the default is 2 (spicy); `?feel=` takes a number or a name and anything else is the default
//   B the level lives in memory and tells its listeners; `feelAtLeast` / `feelCalm` follow it
//   C presentation only: the lab and the config touch no storage, no network, no clipboard, no save, ledger or wallet (preflight rules too)
//   D the cutting scene reads calm as Reduced motion and reports its cuts and frames to the lab; the panel only exists with ?feelHud
//   E the lab's report: per level, from the frames and cuts it was given (no clock, no random)
//   F Step 1, the juicier cut: the table is neutral at calm and juicy and only grows with the level; the scene reads it as looks and sounds only, never in a rule
//   F Step 1, the juicier cut: the table is calm/juicy-neutral and only grows with the level; the scene reads it as looks and sounds only, never in a rule
// Run: npx tsx scripts/cut-feel-qa.mts
import fs from "node:fs";
import {
  FEEL_DEFAULT,
  CUT_JUICE,
  cutJuice,
  CUT_JUICE,
  cutJuice,
  FEEL_LEVELS,
  feelAtLeast,
  feelCalm,
  feelFromSearch,
  feelLevel,
  onFeelLevel,
  setFeelLevel,
} from "../src/game/config/cutFeel.ts";
import { feelCut, feelFrame, feelReport } from "../src/game/feelLab.ts";

let failures = 0;
function assert(cond: unknown, msg: string, detail?: unknown) {
  if (cond) console.log(`  ok  ${msg}`);
  else {
    failures++;
    console.log(`  FAIL ${msg}`, detail ?? "");
  }
}
const read = (p: string) => fs.readFileSync(p, "utf8");

console.log("A. the levels");
assert(
  FEEL_LEVELS.map((l) => l.name).join() === "calm,juicy,spicy,unhinged" &&
    FEEL_LEVELS.map((l) => l.level).join() === "0,1,2,3",
  "A1: four levels, calm to unhinged",
);
assert(
  FEEL_DEFAULT === 2,
  "A2: the default is 2 (spicy), the developer's 'go with your recommendations'",
);
assert(
  feelFromSearch("?feel=0") === 0 &&
    feelFromSearch("?feel=3") === 3 &&
    feelFromSearch("?a=1&feel=Calm") === 0 &&
    feelFromSearch("?feel=unhinged") === 3 &&
    feelFromSearch("?feel=9") === FEEL_DEFAULT &&
    feelFromSearch("?feel=x") === FEEL_DEFAULT &&
    feelFromSearch("") === FEEL_DEFAULT,
  "A3: ?feel= takes a number or a name, anything else is the default",
);

console.log("B. the level in memory");
{
  assert(feelLevel() === FEEL_DEFAULT, "B1: with no address (a script) the level is the default");
  const seen: number[] = [];
  const off = onFeelLevel((l) => seen.push(l));
  setFeelLevel(0);
  setFeelLevel(0);
  assert(
    seen.join() === "0" && feelCalm() && !feelAtLeast(1),
    "B2: a change tells its listeners once; calm is on, juicy features are off",
    seen,
  );
  setFeelLevel(3);
  assert(
    !feelCalm() && feelAtLeast(2) && feelAtLeast(3),
    "B3: unhinged has every level's features",
  );
  off();
  setFeelLevel(FEEL_DEFAULT);
  assert(seen.join() === "0,3", "B4: a removed listener hears nothing more", seen);
}

console.log("C. presentation only");
{
  const files = ["src/game/config/cutFeel.ts", "src/game/feelLab.ts"];
  const bad =
    /localStorage|sessionStorage|document\.cookie|navigator\.clipboard|fetch\(|XMLHttpRequest|SaveManager|economyLedger|credits|wallet|Math\.random|sendAnalyticsEvent|window\.open/;
  const code = (p: string) =>
    read(p)
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/\/\/.*$/gm, "");
  const hits = files.filter((f) => bad.test(code(f)));
  assert(
    hits.length === 0,
    "C1: the config and the lab touch no storage, network, clipboard, save, money, random or analytics",
    hits,
  );
  const ys = read("src/game/feelLab.ts");
  assert(/min-width:48px;min-height:48px/.test(ys), "C2: the panel's buttons are 48 px");
}

console.log("D. the cutting scene");
{
  const scene = read("src/game/scenes/PreparationScene.ts");
  assert(
    /private reducedMotion\(\): boolean \{[\s\S]{0,200}if \(feelCalm\(\)\) return true;/.test(
      scene,
    ),
    "D1: calm is read as Reduced motion by the scene",
  );
  assert(
    /feelCut\(perfect, combo\);/.test(scene) &&
      /feelFrame\(delta\);/.test(scene) &&
      /feelHudShow\(\);/.test(scene),
    "D2: the scene reports its cuts and frames to the lab and shows the panel",
  );
  assert(
    (scene.match(/feelHudHide\(\);/g) ?? []).length === 2,
    "D3: the panel is hidden when the scene shuts down or is destroyed",
  );
  const lab = read("src/game/feelLab.ts");
  assert(
    /\[\?&\]feelHud\b/.test(lab) && /if \(!feelHudWanted\(\)/.test(lab),
    "D4: the panel only exists with ?feelHud",
  );
}

console.log("E. the report");
{
  setFeelLevel(1);
  for (let i = 0; i < 100; i++) feelFrame(16);
  feelFrame(5000); // a pause is not a slow frame
  feelFrame(0);
  for (let i = 0; i < 10; i++) feelCut(i % 2 === 0, i + 1);
  const r = feelReport().find((x) => x.level === 1)!;
  assert(
    r.cuts === 10 &&
      r.perfectPct === 50 &&
      r.maxCombo === 10 &&
      r.fps === 63 &&
      r.p95 === 16 &&
      r.seconds === 2,
    "E1: frames, cuts, perfect share and best combo are counted per level; a pause is skipped",
    r,
  );
  const other = feelReport().find((x) => x.level === 3)!;
  assert(other.cuts === 0 && other.fps === 0, "E2: another level's row is untouched", other);
  setFeelLevel(FEEL_DEFAULT);
}

console.log("F. Step 1: the juicier cut");
{
  const neutral = {
    PARTING: 1,
    HOP: 0,
    LAYER_GAIN: 0,
    THUNK_GAIN: 0,
    HITSTOP: 1,
    SLOW_MS: 0,
    SLOW_FACTOR: 1,
    FLASH_ALPHA: 0,
  } as const;
  const keys = Object.keys(neutral) as (keyof typeof neutral)[];
  assert(
    keys.every((k) => CUT_JUICE[k][0] === neutral[k] && CUT_JUICE[k][1] === neutral[k]),
    "F1: calm and juicy are neutral (juicy is the cutting as it was)",
  );
  const grows = (k: keyof typeof neutral) => {
    const v = CUT_JUICE[k] as readonly number[];
    return k === "SLOW_FACTOR" ? v[1]! >= v[2]! && v[2]! > v[3]! : v[1]! <= v[2]! && v[2]! < v[3]!;
  };
  assert(
    keys.every(grows),
    "F2: every effect is stronger at spicy than juicy and strongest at unhinged",
  );
  setFeelLevel(3);
  assert(
    cutJuice("HOP") === 0.024 && cutJuice("SLOW_FACTOR") === 0.25,
    "F3: cutJuice reads the level now",
  );
  setFeelLevel(0);
  assert(cutJuice("HOP") === 0 && cutJuice("SLOW_MS") === 0, "F4: calm reads neutral");
  setFeelLevel(FEEL_DEFAULT);
  assert(
    CUT_JUICE.SLOW_MS[3]! <= 400 && CUT_JUICE.HITSTOP[3]! * 50 <= 120 && CUT_JUICE.HOP[3]! <= 0.03,
    "F5: nothing is long enough to read as lag (slow beat <= 400 ms, hit-stop <= 120 ms, hop <= 3 % of the width)",
  );
  const scene = read("src/game/scenes/PreparationScene.ts");
  assert(
    /lastCutBeat\(\): void/.test(scene) &&
      /this\.slowLeftMs = Math\.max\(0, this\.slowLeftMs - delta\)/.test(scene) &&
      /this\.tweens\.timeScale = 1/.test(scene),
    "F6: the slow beat counts real milliseconds down in update and always hands time back",
  );
  assert(
    /private juice\(/.test(scene) &&
      /this\.reducedMotion\(\) \? neutral : cutJuice\(key\)/.test(scene),
    "F7: every cut-feel number goes through juice(), which is neutral under Reduced motion and at calm",
  );
  const body = scene.slice(
    scene.indexOf("private lastCutBeat"),
    scene.indexOf("How far pieces part as they settle"),
  );
  assert(
    body.length > 100 && !/this\.save|credits|ledger|commitCut|\.perfect\s*=/.test(body),
    "F8: the last-cut beat touches no save, money, ledger or cut",
  );
}

console.log(failures ? `\nCUT FEEL QA: ${failures} FAILURE(S)` : "\nCUT FEEL QA: ALL PASS");
process.exit(failures ? 1 : 0);
