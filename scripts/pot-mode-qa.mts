/**
 * POT MODE QA (developer 2026-12-16: "we will go with the pot version", "carrot"; src/game/config/potMode.ts, scenes/PrepRushScene.ts):
 *   A  the flag: off by default outside Vite and without `?pot`; `?pot` turns it on, `?pot=0` and `?potato` do not;
 *   B  the plain game is untouched: Prep Rush and the plain Quick Cut keep `PREP_RUSH.KINDS` and the EXACT sequences they had before the pot
 *      existed (golden lists recorded from the code of 2026-12-15, so a change to rushSequence cannot move them silently);
 *   C  the pot's foods: tomato, onion, potato and carrot (no orange), seeded, never three of a kind in a row, all four come up;
 *   D  looks only: scoring, stars and chaos are the Quick Cut ones (the pot code never writes stats, money, Reputation or the save), the pot is Quick Cut
 *      only, the plain version has the plate and its labels and the pot version none, a carrot is cut across, the reduced-motion path still fills the pot.
 *
 * Run: npx tsx scripts/pot-mode-qa.mts
 */
import fs from "node:fs";
import path from "node:path";

let failed = 0;
function check(id: string, ok: boolean, detail?: unknown) {
  if (!ok) failed++;
  console.log(
    `${ok ? "PASS" : "FAIL"} ${id}`,
    ok || detail === undefined ? "" : JSON.stringify(detail),
  );
}
const read = (p: string) =>
  fs.readFileSync(path.join(process.cwd(), p), "utf8").replace(/\r\n/g, "\n");

const { potOn, YOUTUBE_POT_BUILD } = await import("../src/game/config/potMode.ts");
const { rushSequence, POT_KINDS, PREP_RUSH, scoreCut, EMPTY_STATS } =
  await import("../src/game/prepRush.ts");

console.log("A. The flag");
{
  check(
    "A1 off outside Vite and with no address",
    YOUTUBE_POT_BUILD === false && potOn() === false,
  );
  const g = globalThis as unknown as { location?: { search: string } };
  const was = g.location;
  const on = (q: string) => {
    g.location = { search: q };
    return potOn();
  };
  check(
    "A2 `?pot` and `?quickCut&pot` turn it on; `?pot=0`, `?potato` and `?spot` do not",
    on("?pot") && on("?quickCut&pot") && !on("?pot=0") && !on("?potato") && !on("?spot") && !on(""),
  );
  if (was) g.location = was;
  else delete g.location;
  check(
    "A3 ON by default in a Vite build (VITE_YT_POT !== '0': RULE CHANGE developer 2026-12-17: the plain belt and plate were still what the live page showed), and the address can still ask for the plain version with ?pot=0",
    /import\.meta\.env\.VITE_YT_POT !== "0"/.test(read("src/game/config/potMode.ts")) &&
      /pot=0/.test(read("src/game/config/potMode.ts")),
  );
}

console.log("B. The plain game is untouched");
{
  const seq = (seed?: number) => {
    const n = rushSequence(seed);
    return Array.from({ length: 24 }, () => n());
  };
  // Recorded from rushSequence() as it was on 2026-12-15, before the pot version existed.
  const GOLDEN: Record<string, string[]> = {
    plain:
      "orange,tomato,onion,potato,onion,potato,onion,onion,orange,onion,tomato,potato,tomato,onion,orange,orange,onion,potato,onion,onion,orange,orange,potato,onion".split(
        ",",
      ),
    s777: "orange,tomato,tomato,onion,orange,onion,onion,orange,orange,potato,orange,potato,tomato,orange,orange,potato,orange,tomato,potato,orange,potato,tomato,onion,tomato".split(
      ",",
    ),
    s20261212:
      "tomato,potato,potato,onion,onion,orange,tomato,orange,potato,orange,orange,tomato,orange,potato,orange,orange,onion,tomato,tomato,onion,orange,potato,onion,orange".split(
        ",",
      ),
  };
  check(
    "B1 the fixed seed's sequence is exactly the old one",
    seq().join() === GOLDEN.plain!.join(),
  );
  check(
    "B2 a daily-style seed (777) is exactly the old one",
    seq(777).join() === GOLDEN.s777!.join(),
  );
  check(
    "B3 another seed (20261212) is exactly the old one",
    seq(20261212).join() === GOLDEN.s20261212!.join(),
  );
  check(
    "B4 PREP_RUSH.KINDS is still tomato, onion, orange, potato (no carrot in Prep Rush)",
    PREP_RUSH.KINDS.join() === "tomato,onion,orange,potato",
  );
}

console.log("C. The pot's foods");
{
  const seq = (seed: number) => {
    const n = rushSequence(seed, POT_KINDS);
    return Array.from({ length: 200 }, () => n());
  };
  const a = seq(20261021);
  const b = seq(20261021);
  const c = seq(777);
  check(
    "C1 the pot's foods are tomato, onion, potato, carrot",
    POT_KINDS.join() === "tomato,onion,potato,carrot",
  );
  check("C2 no orange ever falls into the soup", ![...a, ...c].includes("orange"));
  check(
    "C3 seeded: the same seed, the same order; another seed, another",
    a.join() === b.join() && a.join() !== c.join(),
  );
  let triple = false;
  for (let i = 2; i < a.length; i++) if (a[i] === a[i - 1] && a[i] === a[i - 2]) triple = true;
  check("C4 never three of a kind in a row", !triple);
  check(
    "C5 all four foods come up, the carrot included",
    POT_KINDS.every((k) => a.includes(k)),
  );
}

console.log("D. Looks only (source)");
{
  const scene = read("src/game/scenes/PrepRushScene.ts");
  const cfg = read("src/game/config/potMode.ts");
  const pot = scene.slice(
    scene.indexOf("// ── the pot version"),
    scene.indexOf("// ── run lifecycle"),
  );
  check(
    "D1 the pot is Quick Cut only: this.pot = quick && potOn()",
    /this\.pot = this\.mode === "quick" && potOn\(\);/.test(scene),
  );
  check(
    "D2 the pot version draws the pot's foods: the sequence takes POT_KINDS only when the pot is on",
    /this\.pot \? POT_KINDS : undefined/.test(scene),
  );
  check(
    "D3 the pot code never touches the score, money, Reputation, the ledger or the save",
    pot.length > 500 &&
      !/this\.stats\s*=|scoreCut|scoreMiss|credits|ledger|SaveManager|reputation|localStorage|Math\.random/i.test(
        pot,
      ),
  );
  check(
    "D4 the plate and its labels are drawn only without the pot (the pot version returns before them)",
    /this\.drawPot\(\);\n\s*this\.drawBelt\(\);\n\s*if \(this\.pot\) return;/.test(scene) && // (2026-12-16: the painted belt is redrawn after the pot)
      /"PREPARED"/.test(scene) &&
      /"MISSED"/.test(scene),
  );
  check(
    "D5 a carrot is cut across, never turned to the swipe",
    /it\.kind === "carrot" \? 0 : angle - Math\.PI \/ 2/.test(scene),
  );
  check(
    "D6 Reduced motion: no steam, bubbles or flame flicker, and the pot still fills (a piece 'lands' at once)",
    /const quiet = this\.reduced\(\)/.test(scene) &&
      // (RULE CHANGE developer 2026-12-17, the slicing: the pieces are `Piece`s now, so the reduced path destroys the piece and lands the first one)
      /if \(i === 0\) this\.potLanded\(/.test(scene) &&
      /this\.destroyPiece\(pc\);\s*if \(i === 0\)/.test(scene),
  );
  check(
    "D7 the broth and the stars read the landed pieces and the SAME star counts as Quick Cut (starsAtFor)",
    /starsAtFor\(this\.assist\)\[1\]/.test(scene) && /starsAtFor\(this\.assist\)/.test(pot),
  );
  check(
    "D8 steam stops below the belt (it never covers the foods): its top is kept under the belt's bottom edge",
    /Math\.max\(y - pw \* 0\.42, beltBottom \+ 10\)/.test(pot),
  );
  check(
    "D9 the flag is a build flag plus an address hook, never a setting (the default is ON since 2026-12-17; VITE_YT_POT=0 or ?pot=0 gives the plate)",
    /VITE_YT_POT !== "0"/.test(cfg) && !/localStorage|SaveManager/.test(cfg),
  );
  const s = scoreCut(EMPTY_STATS, true);
  check(
    "D10 scoring is Quick Cut's: a clean first cut is 15 points",
    s.score === 15 && s.combo === 1,
    s,
  );
}

console.log("E. The painted art (public/quick-cut-pot)");
{
  const { POT_ART_FILES, POT_SPLASH_FRAMES, POT_UI_FILES } =
    await import("../src/game/config/potMode.ts");
  const dir = path.join(process.cwd(), "public", "quick-cut-pot");
  const onDisk = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".webp"))
    .map((f) => f.slice(0, -5));
  // the scene's pieces (Phaser) and the screen's interface pieces (DOM) are two lists over one folder
  const listed: string[] = [...POT_ART_FILES, ...POT_UI_FILES];
  check(
    "E1 the list in potMode.ts and the folder are the same set (no missing file, no file the game never loads)",
    listed.slice().sort().join() === onDisk.slice().sort().join(),
    {
      missing: listed.filter((n) => !onDisk.includes(n)),
      extra: onDisk.filter((n) => !listed.includes(n)),
    },
  );
  const sizes = onDisk.map((n) => [n, fs.statSync(path.join(dir, n + ".webp")).size] as const);
  const pieces = sizes.filter(([n]) => !n.startsWith("backdrop") && !n.startsWith("ui-"));
  const uiPieces = sizes.filter(([n]) => n.startsWith("ui-"));
  const kb = (b: number) => Math.round(b / 1024);
  check(
    "E2 the budget: every piece under 60 KB, the scene pieces 450 KB in all, the interface pieces 80 KB in all, each backdrop under 100 KB",
    pieces.every(([, b]) => b < 60 * 1024) &&
      pieces.every(([, b]) => b < 60 * 1024) &&
      uiPieces.reduce((t, [, b]) => t + b, 0) < 80 * 1024 &&
      pieces.reduce((t, [, b]) => t + b, 0) < 450 * 1024 &&
      sizes.filter(([n]) => n.startsWith("backdrop")).every(([, b]) => b < 100 * 1024),
    {
      piecesKb: kb(pieces.reduce((t, [, b]) => t + b, 0)),
      biggest: sizes
        .map(([n, b]) => `${n} ${kb(b)}`)
        .sort()
        .slice(-3),
    },
  );
  check(
    "E3 the splash has all its frames",
    Array.from({ length: POT_SPLASH_FRAMES }, (_, i) => `splash-${i + 1}`).every((n) =>
      onDisk.includes(n),
    ),
  );
  const scene = read("src/game/scenes/PrepRushScene.ts");
  const pre = scene.slice(scene.indexOf("preload(): void"), scene.indexOf("create(): void"));
  check(
    "E4 the first touch never waits for the art: preload() does not ask for it, requestArt() runs from start() and only for the pot",
    !/quick-cut-pot|POT_ART_FILES|qcp-/.test(pre) &&
      /if \(this\.pot\) this\.requestArt\(\);/.test(scene),
  );
  check(
    "E5 the plain shapes stay as the fallback: the art is drawn only when every essential piece arrived (artOn), else drawPot paints its own",
    /private artOn\(\): boolean \{[\s\S]{0,200}this\.artReady[\s\S]{0,200}"star-lit"/.test(scene) &&
      /if \(this\.artOn\(\)\) \{\s*this\.drawPotArt\(/.test(scene) &&
      /g\.fillEllipse\(x, y, pw, ry \* 2\)/.test(scene),
  );
  check(
    "E6 the foods keep their hit size, and are the level's cartoon foods, peeled, in every version (RULE CHANGE developer 2026-12-17: not the realistic painted ones; the painted food and half pictures are removed)",
    /const rx = this\.radiusOf\(kind\);\s*const ry = GEOMETRY\[kind\]\.RY_FRAC \* this\.u \* PREP_RUSH\.SIZE_FRAC;/.test(
      scene,
    ) &&
      /onion: \(ctx, rx, ry, m\) => paintOnionTexture\(ctx, rx, ry, m, true\)/.test(scene) &&
      /potato: \(ctx, rx, ry, m\) => paintPotatoTexture\(ctx, rx, ry, m, true\)/.test(scene) &&
      !/artImage|qcp-\$\{it\.kind\}-half/.test(scene),
  );
  const screen = read("src/components/kc/prepRush/PrepRush.tsx");
  check(
    "E7 only the pot version fills the screen (the plain Quick Cut and Prep Rush keep their 13% / 80% canvas) and its pause button is the cream one",
    /quick && potOn\(\) \? "top-0 h-full" : "top-\[13%\] h-\[80%\]"/.test(screen) &&
      /tone=\{quick && potOn\(\) \? "cream" : "dark"\}/.test(screen),
  );
  const script = read("scripts/make-pot-assets.py");
  check(
    "E8 every listed piece is made by scripts/make-pot-assets.py",
    listed
      .filter(
        (n) =>
          !n.startsWith("backdrop") &&
          !n.startsWith("splash-") &&
          !n.startsWith("steam-") &&
          n !== "bubble-2",
      )
      .every((n) => script.includes(`"${n}"`)) &&
      /"splash-1"/.test(script) &&
      /"backdrop-wide"/.test(script),
  );
  check(
    "E9 no painted words: the art files are pictures only (the screen draws every word)",
    !/\.text\(|Text\(/.test(script),
  );
}

console.log("F. Landscape, the splash, the painted interface and the Skip button");
{
  const scene = read("src/game/scenes/PrepRushScene.ts");
  const audio = read("src/game/AudioManager.ts");
  const feel = read("scripts/make-feel-audio.py");
  const credits = read("docs/AUDIO-CREDITS.md");
  const fetchPy = read("scripts/fetch-audio-sources.py");
  check(
    "F1 landscape: only the pot version on a wide window (aspect 1.15 and over) lifts the belt (0.34 of the height) and slims it (0.2); every other run keeps 0.42 and the old height",
    /private wide\(\): boolean \{\s*return this\.pot && this\.w >= this\.h \* 1\.15;/.test(scene) &&
      /this\.h \* \(this\.wide\(\) \? 0\.34 : 0\.42\)/.test(scene) &&
      /if \(this\.wide\(\)\) return Math\.max\(56, this\.h \* 0\.2\);\s*return Math\.max\(56, this\.h \* 0\.17, this\.u \* 0\.24\);/.test(
        scene,
      ),
  );
  check(
    "F2 the splash is a RECORDED file: pot-splash-1 is built from the CC0 recording by make-feel-audio.py, fetched by fetch-audio-sources.py, credited with author and licence page, and played through AudioManager (which honours the platform's audio state)",
    fs.existsSync(path.join(process.cwd(), "public/audio/pot-splash-1.mp3")) &&
      /"pot-splash-1": \(829677,/.test(feel) &&
      /829677_\d+-hq\.mp3", "[^"]*\(Freesound, CC0\)"/.test(fetchPy) &&
      /pot-splash-1[\s\S]{0,400}AardsReal[\s\S]{0,200}freesound\.org\/people\/AardsReal\/sounds\/829677/.test(
        credits,
      ) &&
      /playPotSplash\(combo = 0\): void \{\s*if \(!this\.enabled\) return;/.test(audio) &&
      !/oscillator|createOscillator/i.test(
        audio.slice(audio.indexOf("playPotSplash"), audio.indexOf("playPotSplash") + 500),
      ),
  );
  check(
    "F3 one splash a cut, never closer than 90 ms to the last, (a sound is not motion: it plays under Reduced motion too, while the splash picture does not)",
    /if \(first\) \{[\s\S]{0,260}this\.time\.now - this\.lastSplashAt > 90[\s\S]{0,120}AudioManager\.playPotSplash\(/.test(
      scene,
    ),
  );
  const ui = read("src/components/kc/prepRush/PotInterface.tsx");
  const uiHook = read("src/components/kc/prepRush/usePotUi.ts");
  const screen = read("src/components/kc/prepRush/PrepRush.tsx");
  check(
    "F4 the painted interface keeps every test hook of the plain chips (rush-score, rush-time, rush-combo, quick-meter with data-lit, aria-label Pause, quick-coach)",
    [
      "rush-score",
      "rush-time",
      "rush-combo",
      "quick-meter",
      "data-lit={lit}",
      'aria-label="Pause"',
      "quick-coach",
    ].every((t) => ui.includes(t)),
  );
  check(
    "F5 the painted interface is preloaded behind an invisible HUD and gives way to the plain chips if a piece fails or 4 s pass (usePotUi 'plain'); the plain chips are still in PrepRush.tsx",
    /window\.setTimeout\(\(\) => \{\s*if \(live\) setState\(\(s\) => \(s === "wait" \? "plain" : s\)\);\s*\}, 4000\)/.test(
      uiHook,
    ) && // (the hook lives in usePotUi.ts since 2026-12-17: a file that exports a hook beside components trips react-refresh)
      /potUi === "wait" \? "opacity-0"/.test(screen) &&
      screen.includes("⏱ {seconds}s") &&
      screen.includes("⭐ {stats.score}"),
  );
  check(
    "F6 Skip (the taster only): shown after the first cut or 8 s, from the front door only, never while paused, 52 px tall and 104 px reach, and it leaves through the same exit as 'Open your restaurant'",
    /frontDoor &&\s*phase === "playing" &&\s*!paused &&\s*potUi !== "wait" &&\s*\(stats\.prepared >= 1 \|\| seconds <= Math\.ceil\(durationOf\(mode\) \/ 1000\) - 8\) \? \(\s*<SkipPill painted=\{potUi === "art"\} onClick=\{exit\} \/>/.test(
      screen,
    ) &&
      /h-\[52px\] min-w-\[104px\]/.test(ui) &&
      /h-\[52px\] min-w-\[96px\]/.test(ui),
  );
  check(
    "F7 the pause button is 52 px (over the 48 px minimum) and every painted piece is drawn without words (the screen draws 'Skip', the numbers and the coach line)",
    /h-\[52px\] w-\[52px\]/.test(ui) &&
      /Swipe through the food!/.test(ui) &&
      />\s*Skip\s*</.test(ui),
  );
}

console.log(
  "G. Slicing (developer 2026-12-17: cut many times, sliced and diced to different sizes)",
);
{
  const sl = await import("../src/game/quickCut/slice.ts");
  const whole = sl.ellipsePolygon(40, 30);
  const wa = sl.polygonArea(whole);
  const halves = sl.sliceOf(whole, { x: 0, y: 0 }, { x: 0, y: 1 }, wa);
  check(
    "G1 a cut through the middle gives two near-equal halves that add up to the whole",
    !!halves &&
      Math.abs(sl.polygonArea(halves[0]) - sl.polygonArea(halves[1])) < wa * 0.02 &&
      Math.abs(sl.polygonArea(halves[0]) + sl.polygonArea(halves[1]) - wa) < wa * 0.001,
  );
  const off = sl.sliceOf(whole, { x: 22, y: 0 }, { x: 0, y: 1 }, wa);
  check(
    "G2 a cut off the middle gives pieces of DIFFERENT sizes (a thin slice and the rest)",
    !!off &&
      Math.min(...off.map(sl.polygonArea)) < wa * 0.3 &&
      Math.max(...off.map(sl.polygonArea)) > wa * 0.6,
  );
  check(
    "G3 a cut that would leave a sliver, or misses the piece, is not a cut",
    sl.sliceOf(whole, { x: 39, y: 0 }, { x: 0, y: 1 }, wa) === null &&
      sl.sliceOf(whole, { x: 90, y: 0 }, { x: 0, y: 1 }, wa) === null,
  );
  // dicing: cut the pieces again and again
  let pieces = [whole];
  for (const [at, dir] of [
    [
      { x: 0, y: 0 },
      { x: 0, y: 1 },
    ],
    [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
    ],
    [
      { x: -20, y: 0 },
      { x: 0, y: 1 },
    ],
    [
      { x: 20, y: 0 },
      { x: 0, y: 1 },
    ],
  ] as const) {
    pieces = pieces.flatMap((p) => sl.sliceOf(p, at, dir, wa) ?? [p]);
  }
  const total = pieces.reduce((a, p) => a + sl.polygonArea(p), 0);
  check(
    "G4 cut again and again (diced): many pieces, none under the sliver limit, the area is never lost",
    pieces.length >= 6 &&
      pieces.every((p) => sl.polygonArea(p) >= sl.MIN_PIECE_FRAC * wa * 0.999) &&
      Math.abs(total - wa) < wa * 0.002,
    { n: pieces.length },
  );
  const carrot = sl.rectPolygon(50, 12);
  const ca = sl.polygonArea(carrot);
  const cs = sl.sliceOf(carrot, { x: -20, y: 0 }, { x: 0, y: 1 }, ca);
  check(
    "G5 a carrot is sliced across into a short coin and a long piece",
    !!cs && Math.min(...cs.map(sl.polygonArea)) < ca * 0.35,
  );
  const scene = read("src/game/scenes/PrepRushScene.ts");
  check(
    "G6 the slicing is bounded: at most MAX_PIECES pieces alive, MAX_DEPTH cuts a food, a piece cannot be cut twice by one swipe (RECUT_MS), each piece's small texture is removed with it",
    /const MAX_PIECES = \d+;/.test(scene) &&
      /const MAX_DEPTH = \d+;/.test(scene) &&
      /const RECUT_MS = \d+;/.test(scene) &&
      /pc\.depth >= MAX_DEPTH \|\| this\.pieces\.length >= MAX_PIECES/.test(scene) &&
      /this\.textures\.remove\(pc\.key\)/.test(scene) &&
      /this\.clearPieces\(\);/.test(scene),
  );
  const sliceFn = scene.slice(
    scene.indexOf("private sliceFlying("),
    scene.indexOf("private flyPieces("),
  );
  check(
    "G7 slicing a flying piece is looks only: it never scores (a food is scored once, on its first cut) and the pot fills once a food, not once a piece",
    sliceFn.length > 300 &&
      !/scoreCut|scoreMiss|this\.stats\s*=|this\.landed\+\+/.test(sliceFn) &&
      /const first = !pc\.group\.landed;/.test(scene),
  );
  check(
    "G8 swipes and taps slice the flying pieces in the pot version only",
    /if \(this\.pot\) for \(const pc of \[\.\.\.this\.pieces\]\) this\.sliceFlying\(/.test(scene) &&
      /if \(this\.pieces\.length\) this\.flyPieces\(dt\);/.test(scene),
  );
}

console.log(failed ? `\nPOT MODE QA: ${failed} FAILURE(S)` : "\nPOT MODE QA: ALL PASS");
process.exit(failed ? 1 : 0);
