// CUT FEEL LEVELS and THE FEEL LAB (developer 2026-12-06, plan docs/planning/CUTTING-FEEL-BRAINROT-PLAN-2026-12-06.md, Step 0).
//   A the levels: four, calm to unhinged, the default is 2 (spicy); `?feel=` takes a number or a name and anything else is the default
//   B the level lives in memory and tells its listeners; `feelAtLeast` / `feelCalm` follow it
//   C presentation only: the lab and the config touch no storage, no network, no clipboard, no save, ledger or wallet (preflight rules too)
//   D the cutting scene reads calm as Reduced motion and reports its cuts and frames to the lab; the panel only exists with ?feelHud
//   E the lab's report: per level, from the frames and cuts it was given (no clock, no random)
//   F Step 1, the juicier cut: the table is neutral at calm and juicy and only grows with the level; the scene reads it as looks and sounds only, never in a rule
//   G Step 2, the ladder: three tiers of the combo (4 / 7 / 10) glow the board's edge, swell the cutting music and pop an original word; off at calm and juicy, capped, rule-free
//   H Step 3, the cast: one of the six guest-card characters peeks in with a short original line (hype on a tier-up, wow at the top; the wince at the avalanche went with the avalanche, 2026-12-12); spicy and up only, its own card as the picture, rule-free
//   I Step 4, the golden cut: a seeded surprise in the middle of a dish (a gold burst, a chime, a word, the cast's wow); one a step, never first three nor the last cut; changes nothing else
//   J Step 5, collect it: a Masterful dish earns a chest (collection-qa T). RULE CHANGE (developer 2026-12-18): the blade trails and cut-sound packs are gone
//   L Review 2026-12-06: faces only on vegetables and fruit at the special moments, perfect seam, anticipation, finish, roles, Calm cuts
//   K The cast's voices: six recorded CC0 files, credited, small, played from files at each character's own pitch
//   F Step 1, the juicier cut: the table is calm/juicy-neutral and only grows with the level; the scene reads it as looks and sounds only, never in a rule
//   M 2026-12-07, the dressed board: the colour follows the food (wine, sage, garden gold), more of it with each tier; x10 (Blade Legend) keeps the food's colour and adds a warm gold edge and the sprigs (RULE CHANGE developer 2026-12-12: it was purple); looks only
// Run: npx tsx scripts/cut-feel-qa.mts
import fs from "node:fs";
import {
  FEEL_DEFAULT,
  CUT_JUICE,
  CUT_WORDS,
  GOLDEN_WORDS,
  PERFECT_WORDS,
  ESCALATION_AT,
  anticipatedTier,
  faceAllowed,
  setCalmCuts,
  escalationTier,
  isGoldenCut,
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
import { CAST } from "../src/game/collection/cast.ts";
import {
  CUT_THEMES,
  LEGEND,
  SAGE_FOODS,
  STAGE_LOOKS,
  WINE_FOODS,
  stageNow,
  themeForFood,
} from "../src/game/config/cutThemes.ts";
import { INGREDIENTS } from "../src/game/definitions.ts";
import {
  CAST_MORE_LINES,
  CAST_REACTIONS,
  castLine,
  castArrived,
  castTrio,
  CAST_VOICE_RATE,
} from "../src/game/collection/castReactions.ts";
import { FEEL_AUDIO_FILES } from "../src/game/audio/feelAudioFiles.ts";
import { feelCut, feelFrame, feelReport } from "../src/game/feelLab.ts";
import {
  CUT_SPRITES,
  JUICE_SETS,
  juiceSetFor,
  juiceStyleFor,
} from "../src/game/config/cutSpriteList.ts";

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

console.log("G. Step 2: the ladder");
{
  assert(
    [0, 3, 4, 6, 7, 9, 10, 12].map((c) => escalationTier(c)).join() === "0,0,1,1,2,2,3,3",
    "G1: the ladder's tiers sit at 4, 7 and 10 of a step's cuts (a step has at most 12)",
  );
  assert(
    CUT_WORDS.length === 4 &&
      CUT_WORDS[0]!.length === 0 &&
      CUT_WORDS.slice(1).every((l) => l.length >= 4),
    "G2: three tiers of words, four or more each, none at tier 0",
  );
  const words = CUT_WORDS.flat();
  assert(
    words.every((w) => /^[A-Z !'.]+$/.test(w) && w.length <= 16) &&
      new Set(words).size === words.length,
    "G3: every word is a few capital letters of English, 16 characters at most, no repeats",
    words,
  );
  assert(
    !words.some((w) => /PLATE|DISH|ORDER|SERVE|MONEY|PAY|CASH|CLEAN\b|WASH|HIRE/i.test(w)),
    "G4: no word reads as a dish, an order, money or a chore (the to-do rule)",
  );
  // RULE CHANGE (developer 2026-12-15, "add more different words ... to make cutting less boring"): 12 / 12 / 14 ladder words (were 4 / 4 / 4), and the PERFECT and GOLDEN words are lists
  // (they were the single words PERFECT! and GOLDEN CUT!, which are still the first of each); every one follows G3 / G4.
  assert(
    CUT_WORDS.slice(1).every((l) => l.length >= 12) &&
      PERFECT_WORDS[0] === "PERFECT!" &&
      GOLDEN_WORDS[0] === "GOLDEN CUT!" &&
      PERFECT_WORDS.length >= 5 &&
      GOLDEN_WORDS.length >= 4 &&
      [...PERFECT_WORDS, ...GOLDEN_WORDS].every(
        (w) =>
          /^[A-Z !'.]+$/.test(w) &&
          w.length <= 16 &&
          !/PLATE|DISH|ORDER|SERVE|MONEY|PAY|CASH|CLEAN\b|WASH|HIRE/i.test(w) &&
          !words.includes(w),
      ) &&
      new Set([...PERFECT_WORDS, ...GOLDEN_WORDS]).size ===
        PERFECT_WORDS.length + GOLDEN_WORDS.length,
    "G4b: twelve or more words a ladder tier, and several words for a perfect and for a golden cut, all plain capital English with no repeats",
  );
  assert(
    CUT_JUICE.GLOW[0] === 0 &&
      CUT_JUICE.GLOW[1] === 0 &&
      CUT_JUICE.WORDS[1] === 0 &&
      CUT_JUICE.MUSIC_SWELL[1] === 0 &&
      CUT_JUICE.MUSIC_RATE[1] === 0 &&
      CUT_JUICE.GLOW[2]! > 0 &&
      CUT_JUICE.GLOW[3]! > CUT_JUICE.GLOW[2]!,
    "G5: calm and juicy have no ladder; spicy has it and unhinged has it stronger",
  );
  assert(
    STAGE_LOOKS.length === ESCALATION_AT.length + 1,
    "G6: one look of the dressed board per tier (RULE CHANGE 2026-12-07: the colour follows the food, was one colour per tier)",
  );
  const scene = read("src/game/scenes/PreparationScene.ts");
  const body = scene.slice(
    scene.indexOf("private updateEscalation"),
    scene.indexOf("private lastCutBeat") > 0
      ? scene.indexOf("Cut feel (plan Step 1): the dish's LAST cut")
      : undefined,
  );
  assert(
    body.length > 500 &&
      /escalationTier\(combo\)/.test(body) &&
      /this\.escOff/.test(body) &&
      /this\.juice\("GLOW", 0\)/.test(body) &&
      !/this\.save|credits|ledger|commitCut|Math\.random/.test(body),
    "G7: the ladder is read from the combo each frame through juice(), is off once the dish is plated, and touches no save, money, ledger, cut or random",
  );
  assert(
    /this\.escOff = true/.test(scene) &&
      (scene.match(/this\.escOff = false/g) ?? []).length >= 3 &&
      /AudioManager\.setMusicSwell\(0, 0\)/.test(scene),
    "G8: plating switches the ladder off, a new order switches it on, and the music swell is put back when the scene ends",
  );
  const audio = read("src/game/AudioManager.ts");
  assert(
    /setMusicSwell\(swell: number, rate: number\)/.test(audio) &&
      /this\.mood === "cutting" \? 1 \+ this\.musicSwell : 1/.test(audio) &&
      /Math\.min\(0\.5, swell\)/.test(audio) &&
      /Math\.min\(0\.03, rate\)/.test(audio),
    "G9: the music swell is capped (+50 % level, +3 % speed), applies to the cutting mood only and reuses the same recording",
  );
}

console.log("H. Step 3: the cast reacts");
{
  const moods = ["hype", "wow", "wince"] as const;
  assert(
    CAST.every((c) => moods.every((m) => (CAST_REACTIONS[c.id]?.[m] ?? "").length > 0)) &&
      Object.keys(CAST_REACTIONS).length === CAST.length,
    "H1: every character has a hype, a wow and a wince line",
  );
  const lines = Object.values(CAST_REACTIONS).flatMap((r) => Object.values(r));
  assert(
    lines.every((t) => t.length <= 26 && /^[A-Za-z !'.,-]+$/.test(t)),
    "H2: every line is a few words of plain English (26 characters at most)",
    lines.filter((t) => t.length > 26),
  );
  const banned =
    /\b(plate|plates|wash|washing|clean|dish|dishes|hire|buy|cash|money|coin|reward|ad|ads|kill|die|dead|blood|hate|pizza hut|disney|mario)\b|\$/i;
  assert(
    lines.every((t) => !banned.test(t)),
    "H3: no word that reads as another feature, money, a brand or anything scary (the same rule as the cast's own lines)",
    lines.filter((t) => banned.test(t)),
  );
  // RULE CHANGE (developer 2026-12-15, "make cutting less boring"): every mood of every character has two more lines (`CAST_MORE_LINES`) under the same rules, and the scene picks one of
  // the three by the cut count, so the same run says the same things
  const more = CAST.flatMap((c) => moods.flatMap((m) => CAST_MORE_LINES[c.id]?.[m] ?? []));
  assert(
    more.length === CAST.length * moods.length * 2 &&
      more.every((t) => t.length <= 26 && /^[A-Za-z !'.,-]+$/.test(t) && !banned.test(t)) &&
      new Set([...lines, ...more]).size === lines.length + more.length &&
      castLine("sir-slice", "hype", 0) === CAST_REACTIONS["sir-slice"]!.hype &&
      new Set([0, 1, 2].map((n) => castLine("toasty", "wow", n))).size === 3 &&
      castLine("toasty", "wow", 3) === castLine("toasty", "wow", 0) &&
      castLine("nobody", "wow", 1) === undefined,
    "H3b: two more lines for every mood of all 30 characters (RULE CHANGE 2026-12-15, wave 3: was 18) (plain English, 26 characters at most, nothing that reads as another feature, no repeats) and a line picked by the cut count",
    more.filter((t) => t.length > 26 || banned.test(t)),
  );
  const a = castTrio("tomato,cucumber", 20);
  assert(
    JSON.stringify(a) === JSON.stringify(castTrio("tomato,cucumber", 20)) &&
      new Set([a.hype, a.wow, a.wince]).size === 3 &&
      new Set(["a", "b", "c", "d", "e", "f", "g", "h"].map((s) => castTrio(s, 20).hype)).size >= 3,
    "H4: a dish always meets the same three guests (a hash, never a random), three different ones, and different dishes meet different ones",
  );
  assert(
    CUT_JUICE.CAST[0] === 0 &&
      CUT_JUICE.CAST[1] === 0 &&
      CUT_JUICE.CAST[2] === 1 &&
      CUT_JUICE.CAST_GAP_MS[3]! < CUT_JUICE.CAST_GAP_MS[2]! &&
      CUT_JUICE.CAST_GAP_MS[3]! >= 1500,
    "H5: only spicy and unhinged show the cast; unhinged more often, never closer than 1.5 s",
  );
  const scene = read("src/game/scenes/PreparationScene.ts");
  const i0 = scene.indexOf("private chooseCast");
  const body = scene.slice(i0, scene.indexOf("The milestone word of a tier"));
  assert(
    i0 > 0 &&
      /this\.juice\("CAST", 0\)/.test(body) &&
      /castHeadArt\(trio\[m\], m\)/.test(body) &&
      !/CAST\.flatMap/.test(body) && // only this dish's three guests are fetched (RULE CHANGE 2026-12-07, 18 characters; 30 since 2026-12-15)
      /faceArt\(n\)/.test(body) &&
      !/this\.save|credits|ledger|commitCut|Math\.random|setInteractive/.test(body),
    "H6: the cast reads the level through juice(), fetches the character's own close-up heads and the ingredient faces (RULE CHANGE 2026-12-06: the Codex art now exists, was the guest card), takes no input and touches no save, money, ledger, cut or random",
  );
  assert(
    !/this\.castReact\("wince"\)/.test(scene) &&
      /this\.castReact\(tier >= 3 \? "wow" : "hype"\)/.test(scene),
    "H7: the reactions are wired to the combo's tiers (hype, wow); the wince mood has no trigger since the Vegetable Avalanche was removed (RULE CHANGE developer 2026-12-12)",
  );
}

console.log("I. Step 4: the golden cut");
{
  const seed = "tomato,cucumber:0";
  const once = (every: number, n = 12) =>
    Array.from({ length: n + 1 }, (_, c) => c).filter((c) => isGoldenCut(seed, c, n, every));
  assert(
    JSON.stringify(once(8)) === JSON.stringify(once(8)),
    "I1: the same dish cut the same way has its golden cut on the same cut (seeded, no random)",
  );
  assert(
    [0, 1, 2].every((c) => !isGoldenCut("x", c, 12, 1)) &&
      !isGoldenCut("x", 12, 12, 1) &&
      !isGoldenCut("x", 13, 12, 1),
    "I2: never in the first three cuts and never the step's last cut (even when every cut would qualify)",
  );
  assert(
    !isGoldenCut("x", 5, 12, 0) &&
      CUT_JUICE.GOLDEN[0] === 0 &&
      CUT_JUICE.GOLDEN[1] === 0 &&
      CUT_JUICE.GOLDEN_EVERY[0] === 0,
    "I3: off at calm and juicy",
  );
  // How often a 12-cut step has one at all: a surprise, not a rule (the scene allows one a step)
  const seeds = Array.from({ length: 400 }, (_, i) => `dish${i}:0`);
  const share = (every: number) =>
    seeds.filter((s) =>
      Array.from({ length: 13 }, (_, c) => c).some((c) => isGoldenCut(s, c, 12, every)),
    ).length / seeds.length;
  const spicy = share(CUT_JUICE.GOLDEN_EVERY[2]);
  const hot = share(CUT_JUICE.GOLDEN_EVERY[3]);
  assert(
    spicy > 0.25 && spicy < 0.75 && hot > spicy && hot < 0.9,
    "I4: at spicy about half the 12-cut steps have a golden cut, at unhinged more (never every step)",
    { spicy, hot },
  );
  const scene = read("src/game/scenes/PreparationScene.ts");
  const i0 = scene.indexOf("private maybeGoldenCut");
  const body = scene.slice(i0, scene.indexOf("The milestone word of a tier"));
  assert(
    i0 > 0 &&
      /this\.juice\("GOLDEN", 0\)/.test(body) &&
      /this\.goldenStep === stepKey/.test(body) &&
      !/this\.save|credits|ledger|commitCut|Math\.random|\.perfect\s*=/.test(body) &&
      /this\.maybeGoldenCut\(combo, cutPoint\)/.test(scene),
    "I5: the golden cut runs after the cut is committed, once a step, and touches no save, money, ledger, grade or random",
  );
}

console.log("J. Step 5: the Masterful dish's chest");
{
  const scene = read("src/game/scenes/PreparationScene.ts");
  const fx = read("src/game/scenes/knifeFx.ts");
  const app = read("src/App.tsx");
  assert(
    !/trailColor|look\?\.trail|soundPack/.test(scene + fx) &&
      /glow: null,/.test(scene) &&
      /s\.glow \?\? b\.glow/.test(read("src/game/scenes/cutStage.ts")),
    "J1: no worn trail or sound pack is left: the blade and the ladder's glow take the BOARD's own light (RULE CHANGE 2026-12-18; 2026-12-21: the colour is the equipped board's, config/signatureFx.ts, was the food's)",
  );
  assert(
    /YOUTUBE_OPENING\s*\?\s*withCutChestEarned\(sharpened, qualityFor\(order\.preparationScore \?\? 0\)\)/.test(
      app,
    ) &&
      (app.match(/YOUTUBE_OPENING && save \? \{ look: cutLookOf\(save\) \}/g) ?? []).length === 2,
    "J2: only the YouTube build earns the dish chest, and both Preparation mounts are told who of the cast has arrived",
  );
}

console.log("K. Step 5b: the cast's voices (CC0 recordings)");
{
  const allFiles = Object.keys(FEEL_AUDIO_FILES);
  // RULE CHANGE developer 2026-12-22: the list also holds the stings and effects (K11); K1-K5 and K9-K10 are about the VOICES
  const files = allFiles.filter((f) => f.startsWith("voice-"));
  assert(
    files.length === 18 &&
      files.every((f) => f.startsWith("voice-")) &&
      ["hype", "wow", "wince"].every(
        (m) => files.filter((f) => f.startsWith(`voice-${m}-`)).length >= 5,
      ),
    'K1: eighteen voices (RULE CHANGE developer 2026-12-21, "add more sounds to the side characters": 6 cheers, 5 wows, 7 oops; was six, two a mood) and nothing else (RULE CHANGE 2026-12-18: the nine pack recordings and the pot\'s splash are gone)',
  );
  const missing = allFiles.filter((f) => !fs.existsSync(`public/audio/${f}.mp3`));
  assert(missing.length === 0, "K2: every file is on disk", missing);
  const bytes = files.reduce((n, f) => n + fs.statSync(`public/audio/${f}.mp3`).size, 0);
  assert(
    bytes < 220_000,
    "K3: they are small (under 220 KB in all; was 150 KB for six voices, RULE CHANGE 2026-12-21)",
    bytes,
  );
  const credits = read("docs/AUDIO-CREDITS.md");
  assert(
    files.every((f) => credits.includes("`" + f + "`")),
    "K4: docs/AUDIO-CREDITS.md credits every file with its author and licence page",
  );
  const fetchPy = read("scripts/fetch-audio-sources.py");
  const listed = (fetchPy.match(/"feel", "\d+\.mp3"[^\n]*\(Freesound, CC0\)"/g) ?? []).length;
  const wanted = 18 + 16 + 3 + 1; // + the festival's kitchen timer, one recording for its two beeps (RULE CHANGE, developer 2026-12-29); 18 voices + the 16 recordings behind the 15 stings and effects (the two bell notes are two) + the Car Park's 3 (RULE CHANGE 2026-12-27)
  assert(
    listed === wanted && (fetchPy.match(/"feel", "\d+\.mp3"/g) ?? []).length === wanted,
    "K5: every source (18 voices + 16 recordings of the stings and effects + the Car Park's 3 + the kitchen timer) is listed as Freesound CC0 in the fetch script, each with its licence page (RULE CHANGE 2026-12-21: was six; 2026-12-22: the stings)",
    listed,
  );
  const audio = read("src/game/AudioManager.ts");
  assert(
    /playCastVoice\(mood/.test(audio) &&
      /\.\.\.FEEL_AUDIO_FILES/.test(audio) &&
      !/playCutPack|playPotSplash/.test(audio),
    "K6: they are played through AudioManager from recorded files, never made in code",
  );
  const scene = read("src/game/scenes/PreparationScene.ts");
  assert(
    /AudioManager\.playCastVoice\(mood, this\.cuts\.length, CAST_VOICE_RATE\[who\] \?\? 1, who\)/.test(
      scene,
    ),
    "K7: the cast speaks with its reaction at its own pitch, and its own habit of recording (RULE CHANGE 2026-12-21: `who` is passed)",
  );
  const play = audio.slice(audio.indexOf("playCastVoice("), audio.indexOf("playPerfectThunk"));
  assert(
    /CAST_VOICES\[mood\]/.test(play) &&
      /habit/.test(play) &&
      /this\.lastCastVoice\[mood\]/.test(play) &&
      !/Math\.random/.test(play),
    "K9: a character leans to its own recording (a hash of its id, never a random), moved along by the cut count, and a mood never plays the same recording twice in a row (2026-12-21)",
  );
  for (const m of ["hype", "wow", "wince"]) {
    const n = files.filter((f) => f.startsWith(`voice-${m}-`)).length;
    const nums = files
      .filter((f) => f.startsWith(`voice-${m}-`))
      .map((f) => Number(f.split("-").pop()))
      .sort((x, y) => x - y);
    assert(
      nums.every((v, i) => v === i + 1) && n >= 5,
      `K10: the ${m} voices are numbered 1 to ${n} with no gap (the player picks by number)`,
      nums,
    );
  }
  const stings = [
    "word-1",
    "word-2",
    "word-3",
    "perfect-ting",
    "golden-jackpot",
    "slash-1",
    "slash-2",
    "slash-3",
    "impact-1",
    "impact-2",
    "impact-3",
    "fever-start",
    "fever-loop",
    "peek-in",
    "peek-out",
  ];
  // RULE CHANGE (developer 2026-12-27, the Car Park redesign): its engine, scooter and siren are cut by the same script, so they stand in this list too
  const carPark = ["car-go", "scooter-go", "siren-hello"];
  // RULE CHANGE (developer 2026-12-29, "add alert sound when the fries or patty is about to burn"): the festival's timer, slow and fast
  const timer = ["timer-beep", "timer-fast"];
  assert(
    [...stings, ...carPark, ...timer].every((n) => allFiles.includes(n)) &&
      allFiles.length === files.length + stings.length + carPark.length + timer.length &&
      [...carPark, ...timer].every((n) => credits.includes("`" + n + "`")),
    "K11: the 15 stings and effects (word, perfect, golden, slash, impact, Fever, peek) the Car Park's 3 and the kitchen timer's 2 (credited) are listed beside the voices, and nothing else (2026-12-22, 2026-12-27)",
    allFiles.filter((f) => !f.startsWith("voice-") && !stings.includes(f)),
  );
  const feelList = read("src/game/audio/feelAudioFiles.ts");
  assert(
    /"fever-loop": \{[^}]*loop: true/.test(feelList) &&
      stings
        .filter((n) => n !== "fever-loop")
        .every((n) => !new RegExp(`"${n}": \\{[^}]*loop`).test(feelList)),
    "K12: only the Fever bed loops",
  );
  const stingBytes = stings.map((n) => fs.statSync(`public/audio/${n}.mp3`).size);
  assert(
    Math.max(...stingBytes) <= 40 * 1024,
    "K13: each sting is an effect under 40 KB",
    stingBytes,
  );
  {
    const am = read("src/game/AudioManager.ts");
    const sc = read("src/game/scenes/PreparationScene.ts");
    assert(
      /playWordSting\(tier\)/.test(sc) &&
        /this\.popWord\(1, PERFECT_WORDS[^\n]*\n\s*AudioManager\.playPerfectTing\(\)/.test(sc) &&
        /AudioManager\.playGoldenJackpot\(\)/.test(sc) &&
        /AudioManager\.playSlash\(n\)/.test(sc) &&
        /AudioManager\.playImpact\(/.test(sc) &&
        /AudioManager\.playPeek\("in"\)/.test(sc) &&
        /AudioManager\.playPeek\("out"\)/.test(sc),
      "K14: a ladder word, a perfect word, a golden cut, a fast run, a burst and the character's peek in and out each play their recording",
    );
    assert(
      /AudioManager\.startFeverLoop\(\)/.test(sc) &&
        (sc.match(/AudioManager\.stopFeverLoop\(\)/g) ?? []).length >= 3 &&
        /this\.play\("fever-start"/.test(am) &&
        /this\.feverVoice && !this\.enabled\) this\.stopFeverLoop\(\)/.test(am),
      "K15: the Fever bed starts with Fever and stops on its end, a pause, leaving the scene, and whenever sound is not allowed (platform mute, the Sound toggle, an ad)",
    );
    const fns = am.slice(am.indexOf("playWordSting("), am.indexOf("playPerfectThunk"));
    assert(
      !/Math\.random/.test(fns) && !/createOscillator/.test(fns) && /private variant\(/.test(fns),
      "K16: the variants rotate by a counter (never a random), never the same one twice in a row, and nothing is made in code",
    );
  }
  const rates = Object.values(CAST_VOICE_RATE);
  assert(
    CAST.every((c) => CAST_VOICE_RATE[c.id] !== undefined) &&
      new Set(rates).size === CAST.length &&
      Math.min(...rates) >= 0.6 &&
      Math.max(...rates) <= 1.4,
    "K8: a different pitch for every character, inside a range that still sounds like a voice",
    rates,
  );
}

console.log(
  "L. Review 2026-12-06: ingredient-aware faces, perfect seam, anticipation, finish, roles, Calm cuts",
);
{
  assert(
    faceAllowed("Vegetable") &&
      faceAllowed("Fruit") &&
      faceAllowed("Aromatic") &&
      !["Protein", "Bakery", "Dairy", "Herb"].some(faceAllowed),
    "L1: only vegetables, fruit and the onion family pull a face; never meat, fish, bread, cheese or herbs",
  );
  const scene = read("src/game/scenes/PreparationScene.ts");
  assert(
    /faceAllowed\(this\.ingredient\.category\)/.test(scene) &&
      !/faceFlash\("ow"\)/.test(scene) &&
      /if \(isFinalCut\) this\.faceFlash\("dizzy"\)/.test(scene) &&
      /else if \(perfect\) this\.faceFlash\("happy"\)/.test(scene),
    "L2: the face shows only at the special moments (perfect, tier-up, golden, last cut), never on an ordinary cut",
  );
  assert(
    anticipatedTier(3) === 1 &&
      anticipatedTier(6) === 2 &&
      anticipatedTier(9) === 3 &&
      anticipatedTier(4) === 0 &&
      anticipatedTier(1) === 0 &&
      /anticipatedTier\(combo\)/.test(scene) &&
      /isGoldenCut\(\s*`\$\{this\.steps[^`]*`,\s*combo \+ 1/.test(scene),
    "L4: one cut before a tier (3, 6, 9) or before the seeded golden cut the halo starts to glow (the golden cut's odds and reward are untouched)",
  );
  assert(
    CUT_JUICE.PERFECT_SEAM.join() === "0,0,1,1" &&
      /private perfectSeam\(/.test(scene) &&
      /if \(perfect\) this\.perfectSeam\(cut\.axis, cut\.c, combo\)/.test(scene) &&
      /now - this\.perfectWordAt > 2500/.test(scene) &&
      /now - this\.tierWordAt > 900/.test(scene),
    "L5: a perfect cut draws a thin gold seam with a running sparkle and a small PERFECT! (at most every 2.5 s, never over a ladder word), spicy and up",
  );
  assert(
    CUT_JUICE.FINISH.join() === "0,0,1,1" && /if \(isFinalCut\) this\.finishPulse\(\)/.test(scene),
    "L6: the dish's last cut ends with a halo swell and a ring of sparkles (spicy and up)",
  );
  const levels = Array.from({ length: 91 }, (_, i) => i + 1);
  const seeds = ["tomato", "onion,bread", "carrot,cucumber,tomato", "salmon", "mango,coconut"];
  assert(
    levels.every((n) =>
      seeds.every((s) => {
        const t = Object.values(castTrio(s, n));
        return new Set(t).size === 3 && t.every((id) => castArrived(n).includes(id));
      }),
    ),
    "L7: at every level a dish meets three different guests, all of whom have arrived (RULE CHANGE 2026-12-07: was a fixed role list of the first six)",
  );
  assert(
    CAST.filter((c) => c.arrives > 1).every((c) =>
      seeds.every((s) => castTrio(s, c.arrives).hype === c.id),
    ),
    "L7b: on their arrival level a newcomer cheers on every dish",
  );
  const feel = read("src/game/config/cutFeel.ts");
  assert(
    /export function setCalmCuts/.test(feel) && /calmSetting \? 0 : l/.test(feel),
    "L8: Settings > Calm cuts forces the quiet cutting (level 0)",
  );
  const calmBefore = feelLevel();
  setCalmCuts(true);
  const calmOn = feelLevel();
  setCalmCuts(false);
  assert(
    calmOn === 0 && feelLevel() === calmBefore,
    "L9: Calm cuts on reads as calm and off gives the level back",
    { calmBefore, calmOn },
  );
  const app = read("src/App.tsx");
  const journal = read("src/components/kc/Journal.tsx");
  const save = read("src/game/SaveManager.ts");
  assert(
    /setCalmCuts\(settings\.calmCuts === true\)/.test(app) &&
      /setCalmCuts\(loaded\.settings\.calmCuts === true\)/.test(app) &&
      /label="Calm cuts"/.test(journal) &&
      /calmCuts\?: boolean/.test(save),
    "L10: the switch is in Settings, is read when a save loads, and lives inside the existing settings object (absent = off)",
  );
}

console.log("M. 2026-12-07: the dressed board's colours (plan CUTTING-STAGE-THEMES)");
{
  const all = Object.values(INGREDIENTS);
  const unknown = [...SAGE_FOODS, ...WINE_FOODS].filter((id) => !all.some((i) => i.id === id));
  assert(
    unknown.length === 0 && !SAGE_FOODS.some((id) => WINE_FOODS.includes(id)),
    "M1: every named food is a real ingredient and has one colour",
    unknown,
  );
  assert(
    all.filter((i) => i.category === "Protein").every((i) => themeForFood(i.id) === "wine") &&
      all.filter((i) => i.category === "Herb").every((i) => themeForFood(i.id) === "sage") &&
      all
        .filter((i) => i.category === "Bakery" || i.category === "Dairy")
        .every((i) => themeForFood(i.id) === "garden") &&
      all.every((i) => ["wine", "sage", "garden"].includes(themeForFood(i.id))),
    "M2: meat and fish are wine, herbs sage, bread and dairy garden gold; no food is purple",
  );
  assert(
    stageNow(0, "bread").tier === 0 &&
      stageNow(2, "steak").theme === "wine" &&
      stageNow(2, "cucumber").theme === "sage" &&
      // RULE CHANGE (developer 2026-12-12, the developer's picture of a Blade Legend fennel board): x10 is no longer purple; it keeps the food's own colour (swirls, sprigs) on LEGEND's gold edge
      stageNow(3, "steak").theme === "wine" &&
      stageNow(3, "cucumber").theme === "sage" &&
      stageNow(3, "bread").theme === "garden" &&
      LEGEND.glow === 0xff9d1c,
    "M3: nothing before x4; the food's own colour at every tier; x10 (Blade Legend) adds the gold edge, never purple",
  );
  assert(
    STAGE_LOOKS.every((l, i) => !i || (l.shade > STAGE_LOOKS[i - 1]!.shade && l.shade <= 0.5)) &&
      STAGE_LOOKS.map((l) => l.leaves).join() === "false,false,true,true",
    "M4: more with each tier, leaves from x7 (x10 keeps them, RULE CHANGE 2026-12-12), and the board is never more than half shaded",
  );
  const scene = read("src/game/scenes/PreparationScene.ts");
  assert(
    !/ribbon|stageHat|chef.s hat/i.test(
      read("src/game/scenes/cutStage.ts").replace(/peelRibbon/g, ""),
    ) &&
      /const free = Math\.max\(0, this\.boardQuad\.yt - room\.y0\);/.test(scene) &&
      /this\.boardQuad\.yt - free \* 0\.1 - \(tall \* fit\) \/ 2/.test(scene),
    "M4b: RULE CHANGE 2026-12-07 - the milestone word is plain lettering with no ribbon or hat, placed above the board's far edge",
  );
  assert(
    Object.keys(CUT_THEMES).length === 3,
    "M5: three themes (Neon Night, the old x10 purple, was removed 2026-12-12)",
  );
  const code = (p: string) =>
    read(p)
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/\/\/.*$/gm, "");
  assert(
    ["src/game/config/cutThemes.ts", "src/game/scenes/cutStage.ts"].every(
      (f) =>
        !/localStorage|SaveManager|economyLedger|credits|wallet|Math\.random|fetch\(|setInteractive/.test(
          code(f),
        ),
    ),
    "M6: looks only: no save, money, random, network or input",
  );
}

console.log(
  'N. 2026-12-15: the painted effect sprites (developer: "add more effects if possible")',
);
{
  const dir = "public/cut-fx";
  const files = fs.existsSync(dir) ? fs.readdirSync(dir) : [];
  const need = Object.entries(CUT_SPRITES).flatMap(([set, n]) =>
    Array.from({ length: n }, (_, i) => `${set}-${i + 1}.webp`),
  );
  assert(
    need.length === 57 && need.every((f) => files.includes(f)) && files.length === need.length,
    "N1: all 57 frames of the 18 effects are in public/cut-fx, and nothing else (the list in cutSprites.ts and the folder agree)",
    need.filter((f) => !files.includes(f)).concat(files.filter((f) => !need.includes(f))),
  );
  const bytes = files.map((f) => fs.statSync(`${dir}/${f}`).size);
  assert(
    bytes.every((b) => b < 60 * 1024) && bytes.reduce((a, b) => a + b, 0) < 1024 * 1024,
    "N2: every frame is a WebP under 60 KB and the whole pack under 1 MB (fetched in the background, a set at a time, only where the effects are on)",
    Math.round(bytes.reduce((a, b) => a + b, 0) / 1024),
  );
  assert(
    JUICE_SETS.length === 6 &&
      juiceSetFor(0xd8232a) === "juice-splat-red" &&
      juiceSetFor(0x77c040) === "juice-splat-green" &&
      juiceSetFor(0xf6f0e0) === "juice-splat-white" &&
      JUICE_SETS.every((j) => j.set in CUT_SPRITES),
    "N3: a food's own juice colour picks the nearest of the six splash colours",
  );
  // developer 2026-12-15 (a phone screenshot of a mushroom cut): the white crescent beside the blade read as a bent knife, the spark burst covered the splash, and the
  // mushroom splashed bright green (green was only the nearest of six colours; its juice is brown).
  {
    const mushroom = juiceStyleFor(0x8a6a4a);
    const tomato = juiceStyleFor(0xc4301e);
    const cucumber = juiceStyleFor(0x77c040);
    assert(
      mushroom.set === "juice-splat-white" &&
        mushroom.tint === 0x8a6a4a &&
        tomato.set === "juice-splat-red" &&
        tomato.tint === undefined &&
        cucumber.set === "juice-splat-green" &&
        cucumber.tint === undefined,
      "N3b a juice colour with no painted match (a mushroom's brown) uses the white splash tinted to it; a close one keeps its own painted colour",
      { mushroom, tomato, cucumber },
    );
    const sceneSrc = read("src/game/scenes/PreparationScene.ts");
    const at = sceneSrc.indexOf("private cutSpriteFx(");
    const body = sceneSrc.slice(at, sceneSrc.indexOf("private tierSpriteFx(", at));
    assert(
      !/fx\.play\(\s*"slash-(white|gold)"/.test(sceneSrc) && !/"impact-(star|boom)"/.test(body),
      "N3c an ordinary cut plays no swipe crescent (it read as a bent knife) and no impact spark (it covered the splash); a golden cut has no crescent either",
    );
  }
  assert(
    CUT_JUICE.SPRITES[0] === 0 &&
      CUT_JUICE.SPRITES[1] === 0 &&
      CUT_JUICE.SPRITES[2] === 1 &&
      CUT_JUICE.SPRITES[3] === 1,
    "N4: the effects are off at calm and juicy and on at spicy and unhinged (the same levels as the words)",
  );
  const scene = read("src/game/scenes/PreparationScene.ts");
  const at = scene.indexOf("private cutFx()");
  const gate = scene.slice(at, at + 400);
  assert(
    at > 0 &&
      /this\.escOff \|\| this\.reducedMotion\(\) \|\| !this\.juice\("SPRITES", 0\)/.test(gate) &&
      (scene.match(/this\.cutFx\(\)/g) ?? []).length >= 6 &&
      !/\.play\(/.test(scene.replace(/(?:fx|peekFx)\.play\(/g, "")),
    "N5: every effect goes through cutFx(), which is off for calm, Reduced motion, a plated dish and the juicy level",
  );
  const code = read("src/game/scenes/cutSprites.ts")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/.*$/gm, "");
  assert(
    !/localStorage|SaveManager|economyLedger|credits|wallet|Math\.random|Phaser\.Math\.(Between|FloatBetween)|setInteractive|fetch\(/.test(
      code,
    ) && /MAX_LIVE/.test(code),
    "N6: looks only (no save, money, random, input or network) and a hard ceiling on how many show at once",
  );
}

console.log(failures ? `\nCUT FEEL QA: ${failures} FAILURE(S)` : "\nCUT FEEL QA: ALL PASS");
process.exit(failures ? 1 : 0);
