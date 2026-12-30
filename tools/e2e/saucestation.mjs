// Sauce Station (developer 2026-11-08/09), restaurant build, in a real browser: "Mix it, whisk it, bottle it" (business/sauceStation.ts).
//   S1 below Level 7 there is no chip; from Level 7 the Inventory shows "Sauce Station · 3/3"
//   S2 the chip opens the game: the how-to shows the first time (saved as seen); the clock waits for Start; Back before Start leaves and saves nothing
//   S3 the mixing stage: the target and live swatches, the pantry tiles (every recipe item among them), the gauges
//   S4 a pantry tap adds a scoop (count badge, volume up), Undo takes it back, the bowl stops at its cap
//   S5 circling the whisk with the pointer in the green zone raises the blend (the dial and the tube follow)
//   S6 the reference recipe + Auto blend = a near-perfect match (the live match is high and the sauce is blended)
//   S7 "Bottle it" opens the bottling stage; holding Pour fills the bottle; letting go at the line scores; all bottles then end the round
//   S8 the result: stars, a score, Hype, today's round count 1, the Saucier counters; money, stock and the ledger never move
//   S9 the Sauce Shelf lists the 24 sauces (locked ones are marked, no level number) and its count matches the save
//   S10 Done returns to the Inventory and the chip is gone: the level's one sauce is made (developer 2026-11-29)
//   S11 a hired Prep Cook: his button makes a batch for you, counts nothing and leaves
//   S12 at 320 x 568 nothing scrolls sideways and every pantry tile is at least 48 px tall
//   S15 the level's sauce made (RULE CHANGE 2026-11-29: one per level, no ad rounds): no chip, and the station says so with no ad button
//   S16 the next level opens a new sauce
//   S3c at every tier (Level 7, 40, 55, 75) the recipe is listed (a chip per ingredient), those tiles glow and the step says Pour: ... (never hidden)
//   S3d (audit 2026-11-17) an empty bowl cannot be bottled; pouring past a count says "too much" (never a tick); only poured items float as pieces
//   S13 without any painted art the game still plays (CSS stand-ins)
//   S14 no console errors
// Prints PASS/FAIL per check and exits 1 on any failure.
import {
  MOVED_IN_BUSINESS,
  launch,
  boot,
  seedSave,
  sleep,
  readSave,
  openShortcut,
  shot,
} from "./harness.mjs";
import { contrast, measure } from "./designmeasure.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};

const saveAt = (n, business = {}) =>
  seedSave({
    credits: 50_000,
    business: { ...MOVED_IN_BUSINESS, ...business },
    levelProgress: {
      currentLevelId: `level-${n}`,
      highestUnlockedLevelId: `level-${n}`,
      completedLevelIds: Array.from({ length: n - 1 }, (_, i) => `level-${i + 1}`),
      campaignVersion: 4,
    },
    story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
  });

const tap = async (page, sel) => {
  await page.evaluate((s) => document.querySelector(s)?.click(), sel);
  await sleep(250);
};
const rect = (page, sel) =>
  page.evaluate((s) => {
    const r = document.querySelector(s)?.getBoundingClientRect();
    return r ? { x: r.left, y: r.top, w: r.width, h: r.height } : null;
  }, sel);
/** A real pointer tap in the middle of an element. */
const press = async (page, sel, hold = 60) => {
  const r = await rect(page, sel);
  if (!r) return false;
  await page.mouse.move(r.x + r.w / 2, r.y + r.h / 2);
  await page.mouse.down();
  await sleep(hold);
  await page.mouse.up();
  await sleep(80);
  return true;
};
const root = (page) =>
  page.evaluate(() => {
    const g = document.querySelector('[data-testid="sauce-station"]');
    return g
      ? {
          phase: g.dataset.phase,
          sauce: g.dataset.sauce,
          tier: Number(g.dataset.tier),
          volume: Number(g.dataset.volume),
          blend: Number(g.dataset.blend),
          match: Number(g.dataset.match),
          bottle: Number(g.dataset.bottle),
          practice: g.dataset.practice,
          recipe: g.dataset.recipe,
          timer: document.querySelector('[data-testid="sauce-timer"]')?.textContent?.trim(),
          tiles: document.querySelectorAll('[data-testid^="sauce-pantry-"]').length,
        }
      : null;
  });
const openInventory = async (page) => {
  await openShortcut(page, "inventory");
  await sleep(1200);
};
const openGame = async (page) => {
  await tap(page, '[data-testid="sauce-station-chip"]');
  await sleep(1000);
  const guide = await page.evaluate(() => !!document.querySelector('[data-testid="sauce-guide"]'));
  if (guide) await tap(page, '[data-testid="sauce-guide-ok"]');
  await sleep(200);
  return guide;
};
const start = async (page) => {
  await tap(page, '[data-testid="sauce-start"]');
  await sleep(300);
};
const snapshot = (page) =>
  page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem("stub:knifecraft_save") ?? "null");
    return s
      ? { credits: s.credits, inventory: s.business?.inventory, ledger: s.economyLedger?.length }
      : null;
  });
/** Puts the reference recipe in the bowl with real taps: slow for oil (so it never splits), after switching on Auto blend. */
const pourRecipe = async (page, recipe) => {
  const parts = recipe.split(",").map((p) => p.split(":"));
  const SCOOP = (id) =>
    [
      "salt",
      "pepper",
      "paprika",
      "turmeric",
      "cumin",
      "curry-powder",
      "chilli-flakes",
      "sugar",
    ].includes(id)
      ? 0.25
      : id === "stock-cube"
        ? 1
        : 1;
  const oils = parts.filter(([id]) => /oil$/.test(id));
  const rest = parts.filter(([id]) => !/oil$/.test(id));
  for (const [id, n] of rest) {
    const taps = Math.round(Number(n) / SCOOP(id));
    for (let i = 0; i < taps; i++) await press(page, `[data-testid="sauce-pantry-${id}"]`, 30);
  }
  await tap(page, '[data-testid="sauce-auto"]');
  await sleep(2200);
  for (const [id, n] of oils) {
    const taps = Math.round(Number(n) / SCOOP(id));
    for (let i = 0; i < taps; i++) {
      await press(page, `[data-testid="sauce-pantry-${id}"]`, 30);
      await sleep(650);
    }
  }
  await sleep(4200);
};

const { browser, page, logs } = await launch({ guides: true });

// Rewarded ads stubbed from inside initialize() (as tools/e2e/adbonuses.mjs does): showRewarded -> opened -> rewarded -> closed, or opened -> closed when __adSkip.
await page.evaluateOnNewDocument(() => {
  window.__rewarded = [];
  let real;
  Object.defineProperty(window, "bridge", {
    configurable: true,
    get() {
      return real;
    },
    set(b) {
      real = b;
      const init = b.initialize.bind(b);
      b.initialize = (...args) =>
        init(...args).then((r) => {
          const adv = b.advertisement;
          const handlers = {};
          Object.defineProperty(adv, "isRewardedSupported", {
            get: () => true,
            configurable: true,
          });
          adv.on = (e, cb) => (handlers[e] ??= []).push(cb);
          adv.off = (e, cb) => (handlers[e] = (handlers[e] ?? []).filter((x) => x !== cb));
          const emit = (e, st) => (handlers[e] ?? []).slice().forEach((h) => h(st));
          adv.showRewarded = (placement) => {
            window.__rewarded.push(placement);
            const states = window.__adSkip
              ? ["opened", "closed"]
              : ["opened", "rewarded", "closed"];
            states.forEach((st, i) =>
              setTimeout(() => emit(b.EVENT_NAME.REWARDED_STATE_CHANGED, st), 80 * (i + 1)),
            );
          };
          return r;
        });
    },
  });
});

// S1: the chip
await boot(page, saveAt(6));
await openInventory(page);
const chip22 = await page.evaluate(
  () => !!document.querySelector('[data-testid="sauce-station-chip"]'),
);
check("S1 below Level 7 there is no Sauce Station chip", chip22 === false);
await boot(page, saveAt(7));
await openInventory(page);
const chip23 = await page.evaluate(
  () => document.querySelector('[data-testid="sauce-station-chip"]')?.textContent?.trim() ?? null,
);
check(
  "S1b from Level 7 the chip shows 'Sauce Station · make 1 sauce'",
  !!chip23 && /Sauce Station · make 1 sauce/.test(chip23),
  chip23,
);
await shot(page, "sauce-1-chip");

// S2: the guide, Start, Back
const before = await snapshot(page);
const guideShown = await openGame(page);
const s0 = await root(page);
const saved = await readSave(page);
check(
  "S2 the how-to shows the first time and is saved as seen; the clock waits for Start",
  guideShown && s0?.phase === "ready" && saved?.business?.sauceStation?.howto === 1,
  { guideShown, phase: s0?.phase, howto: saved?.business?.sauceStation?.howto },
);
await shot(page, "sauce-2-ready");
await tap(page, '[data-testid="sauce-pause"]'); // Back before Start
await sleep(900);
const afterBack = await page.evaluate(
  () => !!document.querySelector('[data-testid="sauce-station"]'),
);
const savedBack = await readSave(page);
check(
  "S2b Back before Start leaves the game and counts no round",
  afterBack === false && (savedBack?.business?.sauceStation?.rounds ?? 0) === 0,
  { afterBack, rounds: savedBack?.business?.sauceStation?.rounds },
);
await openGame(page);
await start(page);

// S2c (developer 2026-11-14: no restart button in the pause card): the same sauce again from the top, no round counted
await tap(page, '[data-testid="sauce-pause"]');
await sleep(300);
const hasRestartSa = await page.evaluate(
  () => !!document.querySelector('[data-testid="sauce-restart"]'),
);
await tap(page, '[data-testid="sauce-restart"]');
await sleep(600);
const afterRsa = await root(page);
const savedRsa = await readSave(page);
check(
  "S2c Restart in the pause card: the same sauce from the top (ready, Start is back); no round counted",
  hasRestartSa &&
    afterRsa?.phase === "ready" &&
    (savedRsa?.business?.sauceStation?.rounds ?? 0) === 0,
  { hasRestartSa, phase: afterRsa?.phase },
);
await start(page);

// S3: the mixing stage
const s1 = await root(page);
const tiles = s1?.recipe?.split(",").map((p) => p.split(":")[0]) ?? [];
const haveAll = await page.evaluate(
  (ids) => ids.every((id) => !!document.querySelector(`[data-testid="sauce-pantry-${id}"]`)),
  tiles,
);
check(
  "S3 the mixing stage is up: swatches, a pantry with every recipe item, gauges",
  s1?.phase === "mix" &&
    s1.tiles >= 9 &&
    haveAll &&
    (await page.evaluate(() =>
      [
        "sauce-target",
        "sauce-live",
        "sauce-dial",
        "sauce-emulsion",
        "sauce-thickness",
        "sauce-vessel",
      ].every((t) => !!document.querySelector(`[data-testid="${t}"]`)),
    )),
  { phase: s1?.phase, tiles: s1?.tiles, haveAll },
);
await shot(page, "sauce-3-mix");
// S3b (developer 2026-11-13): confused for a few seconds, the game lights up WHAT to pour: one recipe item glows with a pointing hand.
const hintBefore = await page.evaluate(() => document.querySelectorAll('[data-hint="1"]').length);
await sleep(4800);
const hintOn = await page.evaluate(() => ({
  ids: [...document.querySelectorAll('[data-testid^="sauce-pantry-"][data-hint="1"]')].map((e) =>
    e.dataset.testid.replace("sauce-pantry-", ""),
  ),
  hand: !!document.querySelector('[data-testid="sauce-hint-hand"]'),
}));
await shot(page, "sauce-3b-hint");
check(
  "S3b nothing done for 4 s: exactly one wanted ingredient glows with the pointing hand (none before)",
  hintBefore === 0 && hintOn.ids.length === 1 && tiles.includes(hintOn.ids[0]) && hintOn.hand,
  { hintBefore, hintOn, tiles },
);

// S4: scoops, undo, cap
const first = tiles[0];
await press(page, `[data-testid="sauce-pantry-${first}"]`);
const a1 = await root(page);
const badge = await page.evaluate(
  (id) => document.querySelector(`[data-testid="sauce-count-${id}"]`)?.textContent,
  first,
);
await tap(page, '[data-testid="sauce-undo"]');
const a2 = await root(page);
for (let i = 0; i < 16; i++) await press(page, `[data-testid="sauce-pantry-${first}"]`, 20);
const a3 = await root(page);
check(
  "S4 a tap adds a scoop (badge, volume), Undo takes it back, the bowl stops at its cap",
  a1.volume > a2.volume && a2.volume === 0 && badge === "1" && a3.volume <= 12 && a3.volume >= 8,
  { v1: a1.volume, v2: a2.volume, v3: a3.volume, badge },
);
while ((await root(page)).volume > 0) await tap(page, '[data-testid="sauce-undo"]');

// S5: circle the whisk
await press(page, `[data-testid="sauce-pantry-${first}"]`, 20);
await press(page, `[data-testid="sauce-pantry-${first}"]`, 20);
const blend0 = (await root(page)).blend;
const circled = await page.evaluate(async () => {
  const stage = document.querySelector('[data-testid="sauce-stage"]');
  const r = stage.getBoundingClientRect();
  const cx = r.left + r.width / 2;
  // The bowl's own middle and ellipse (SauceParts TOOL_BOWL: centre 0.5 / 0.5, radii 0.3 w / 0.15 h): circle what you see (2026-11-11).
  const cy = r.top + r.height * 0.5;
  const RX = r.width * 0.3 * 0.6;
  const RY = r.height * 0.15 * 0.6;
  const fire = (type, x, y) =>
    stage.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        clientX: x,
        clientY: y,
        pointerId: 1,
        pointerType: "mouse",
        isPrimary: true,
      }),
    );
  fire("pointerdown", cx + RX, cy);
  let ang = 0;
  let max = 0;
  const t0 = performance.now();
  while (performance.now() - t0 < 3000) {
    ang += (2 * Math.PI * 1.9 * 16) / 1000; // 1.9 turns a second
    fire("pointermove", cx + RX * Math.cos(ang), cy + RY * Math.sin(ang));
    max = Math.max(
      max,
      Number(document.querySelector('[data-testid="sauce-dial"]')?.dataset.omega ?? 0),
    );
    await new Promise((res) => setTimeout(res, 16));
  }
  fire("pointerup", cx, cy);
  return { max };
});
const blend1 = (await root(page)).blend;
check(
  "S5 circling the whisk in the green zone blends (the dial shows the speed, the blend rises)",
  blend1 > blend0 + 0.3 && circled.max > 1 && circled.max < 3.2,
  { blend0, blend1, omega: circled.max },
);
await shot(page, "sauce-5-whisk");
while ((await root(page)).volume > 0) await tap(page, '[data-testid="sauce-undo"]');

// S6: the reference recipe, auto-blended
const s2 = await root(page);
await pourRecipe(page, s2.recipe);
const s3 = await root(page);
check(
  "S6 the reference recipe and Auto blend = a near-perfect match, fully blended",
  s3.match >= 94 && s3.blend >= 0.9,
  { match: s3.match, blend: s3.blend, sauce: s3.sauce },
);
await shot(page, "sauce-6-mixed");

// S7: bottling
await tap(page, '[data-testid="sauce-bottle-it"]');
await sleep(500);
const b0 = await root(page);
const bottlesTotal = await page.evaluate(
  () =>
    document.querySelector('[data-testid="sauce-timer"]')?.textContent?.match(/\/\s*(\d+)/)?.[1],
);
check("S7 'Bottle it' opens the bottling stage", b0.phase === "bottle" && !!bottlesTotal, {
  phase: b0.phase,
  bottlesTotal,
});
await shot(page, "sauce-7-bottling");
let poured = 0;
for (let i = 0; i < Number(bottlesTotal); i++) {
  const r = await rect(page, '[data-testid="sauce-pour"]');
  await page.mouse.move(r.x + r.w / 2, r.y + r.h / 2);
  await page.mouse.down();
  const t0 = Date.now();
  let f = 0;
  while (Date.now() - t0 < 6000) {
    f = await page.evaluate(() =>
      Number(document.querySelector('[data-testid="sauce-bottle"]')?.dataset.fill ?? 0),
    );
    if (f >= 0.88) break;
    await sleep(20);
  }
  await page.mouse.up();
  if (f >= 0.5) poured++;
  if (i === 0) await shot(page, "sauce-7-poured");
  await sleep(1000);
}
check(
  "S7b every bottle was filled by holding Pour and letting go at the line",
  poured === Number(bottlesTotal),
  { poured },
);
await sleep(900);

// S8: the result
const res = await page.evaluate(() => {
  const r = document.querySelector('[data-testid="sauce-result"]');
  return r
    ? {
        stars: Number(r.dataset.stars),
        score: document.querySelector('[data-testid="sauce-final-score"]')?.textContent,
        reward: document.querySelector('[data-testid="sauce-reward"]')?.textContent,
      }
    : null;
});
const after = await snapshot(page);
const sv = await readSave(page);
check(
  "S8 the result shows stars, a score and Hype; the round is counted",
  !!res &&
    res.stars >= 2 &&
    /\d/.test(res.score ?? "") &&
    /Hype/.test(res.reward ?? "") &&
    sv?.business?.sauceStation?.rounds === 1 &&
    sv?.business?.sauceStation?.today === 1,
  { res, st: sv?.business?.sauceStation },
);
check(
  "S8b money, stock and the ledger never move",
  JSON.stringify(after) === JSON.stringify(before),
  { before, after },
);
await shot(page, "sauce-8-result");

// S9: the shelf
await tap(page, '[data-testid="sauce-shelf-btn"]');
await sleep(900);
const shelf = await page.evaluate(() => ({
  slots: document.querySelectorAll('[data-testid^="sauce-slot-"]').length,
  locked: document.querySelectorAll('[data-testid^="sauce-slot-"][data-state="locked"]').length,
  mastered: document.querySelectorAll('[data-testid^="sauce-slot-"][data-state="mastered"]').length,
  made: document.querySelectorAll('[data-testid^="sauce-slot-"][data-state="made"]').length,
  count: document.querySelector('[data-testid="sauce-shelf-count"]')?.textContent?.trim(),
}));
// The shelf stands every sauce MADE in colour (developer 2026-11-17; it used to wait for three stars): the count is the sauces made, a gold medal marks the mastered ones.
const ones = (n) => n.toString(2).split("1").length - 1;
const bitCount = ones(sv?.business?.sauceStation?.mastered ?? 0);
const madeCount = ones(
  (sv?.business?.sauceStation?.made ?? 0) | (sv?.business?.sauceStation?.mastered ?? 0),
);
check(
  "S9 the Sauce Shelf lists 24 sauces, the locked ones are marked, every sauce made is in colour and the count matches the save",
  shelf.slots === 24 &&
    shelf.locked >= 10 &&
    madeCount >= 1 &&
    shelf.mastered === bitCount &&
    shelf.mastered + shelf.made === madeCount &&
    new RegExp(`${madeCount}/24`).test(shelf.count ?? ""),
  { shelf, bitCount, madeCount },
);
await shot(page, "sauce-9-shelf");
await page.setViewport({ width: 1366, height: 700, deviceScaleFactor: 1 });
await sleep(900);
await shot(page, "sauce-9-shelf-wide");
await page.setViewport({ width: 430, height: 900, deviceScaleFactor: 1 });
await sleep(500);

// S9c (developer 2026-12-30, "place it properly in the floor"): at every size the floor begins just behind the cabinet's feet, the room fills the window, and no cubby hides behind the buttons
const stands = [];
for (const [w, h] of [
  [430, 900],
  [390, 844],
  [360, 640],
  [320, 568],
  [270, 960],
  [768, 1024],
  [844, 390],
  [1366, 700],
  [1024, 768],
  [1920, 1080],
  [1920, 540],
]) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await sleep(700);
  const m = await page.evaluate(() => {
    const box = (id) => document.querySelector(`[data-testid="${id}"]`).getBoundingClientRect();
    const [all, room, cab, info] = [
      "sauce-shelf",
      "sauce-shelf-room",
      "sauce-shelf-board",
      "sauce-shelf-info",
    ].map(box);
    const share = Number(
      document.querySelector('[data-testid="sauce-shelf-room"]').getAttribute("data-floor"),
    );
    const slots = [...document.querySelectorAll('[data-testid^="sauce-slot-"]')].map((b) =>
      b.getBoundingClientRect(),
    );
    const floor = room.top + room.height * share;
    return {
      behind: (cab.bottom - floor) / cab.height, // the share of the cabinet that stands in front of the floor's edge
      fills:
        room.left <= all.left + 1 &&
        room.right >= all.right - 1 &&
        room.top <= all.top + 1 &&
        room.bottom >= all.bottom - 1,
      cubbies: Math.max(...slots.map((b) => b.bottom)) <= info.top + 1,
      feet: Math.round(info.top - cab.bottom), // above 0: the feet are seen on the floor
      tap: Math.round(Math.min(...slots.map((b) => Math.min(b.width, b.height)))),
    };
  });
  stands.push({ size: `${w}x${h}`, ...m });
  await shot(page, `sauce-9-stand-${w}x${h}`);
}
check(
  "S9c the Sauce Shelf stands on the floor at 11 sizes: the floor begins behind its feet, the room fills the window, every cubby is clear of the buttons",
  stands.every((m) => m.behind > 0.01 && m.behind < 0.06 && m.fills && m.cubbies),
  stands,
);
// S9d: the design audit's own measuring (pale, cut, covered or cramped words, touching cards); designaudit.mjs cannot come here, the shelf opens only after a round
const faults = {};
for (const [w, h] of [
  [1520, 760],
  [844, 390],
  [390, 844],
  [320, 568],
]) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await sleep(1500);
  const m = await page.evaluate(measure);
  const list = [...m.out, ...(await contrast(page, m.texts))];
  if (list.length) faults[`${w}x${h}`] = list;
}
check(
  "S9d the Sauce Shelf passes the design audit's measures at its four sizes",
  !Object.keys(faults).length,
  faults,
);
await page.setViewport({ width: 430, height: 900, deviceScaleFactor: 1 });
await sleep(500);

// S9b (RULE CHANGE, developer 2026-12-29: "it shows make a sauce button again there is no done button"): with this level's sauce made the shelf offers Done and nothing to make
const shelfButtons = await page.evaluate(() => ({
  play: !!document.querySelector('[data-testid="sauce-shelf-play"]'),
  done:
    document.querySelector('[data-testid="sauce-shelf-done"]')?.getBoundingClientRect().height ?? 0,
  info: document.querySelector('[data-testid="sauce-shelf-info"]')?.textContent ?? "",
}));
check(
  "S9b with this level's sauce made the shelf has a Done button and no 'Make a sauce', and says when the next one comes",
  !shelfButtons.play && shelfButtons.done >= 47 && /after your next level/.test(shelfButtons.info),
  shelfButtons,
);

// S10: Done -> back where the player came from (here the Inventory), no chip (the level's one sauce is made)
await tap(page, '[data-testid="sauce-shelf-done"]');
await sleep(1000);
const chip2 = await page.evaluate(
  () => document.querySelector('[data-testid="sauce-station-chip"]')?.textContent?.trim() ?? null,
);
check(
  "S10 back in the Inventory the chip is gone: this level's sauce is made",
  chip2 === null,
  chip2,
);

// S11: the Prep Cook
// RULE CHANGE (developer 2026-12-27, "pay 40 per work, in order to do another work he has to be hired again")
await boot(page, saveAt(23, {}));
await openInventory(page);
await openGame(page);
const cookBtn = await page.evaluate(
  () => !!document.querySelector('[data-testid="sauce-auto-cook"]'),
);
const beforeCook = await readSave(page);
if (cookBtn) await tap(page, '[data-testid="sauce-auto-cook"]');
await sleep(900);
const cookSave = await readSave(page);
check(
  "S11 a Prep Cook paid $40 makes a batch for you, counts nothing and leaves",
  cookBtn &&
    cookSave.credits === beforeCook.credits - 4000 &&
    (cookSave?.business?.sauceStation?.rounds ?? 0) === 0 &&
    !(await page.evaluate(() => !!document.querySelector('[data-testid="sauce-station"]'))),
  { cookBtn, rounds: cookSave?.business?.sauceStation?.rounds },
);

// S12: small phone
await page.setViewport({ width: 320, height: 568, deviceScaleFactor: 1 });
await boot(page, saveAt(23));
await openInventory(page);
await openGame(page);
await start(page);
await sleep(300);
const small = await page.evaluate(() => {
  const g = document.querySelector('[data-testid="sauce-station"]');
  const tiles = [...document.querySelectorAll('[data-testid^="sauce-pantry-"]')].map((t) =>
    t.getBoundingClientRect(),
  );
  return {
    sideways:
      document.documentElement.scrollWidth > window.innerWidth + 1 ||
      (g?.scrollWidth ?? 0) > (g?.clientWidth ?? 0) + 1,
    minH: Math.round(Math.min(...tiles.map((r) => r.height))),
    minW: Math.round(Math.min(...tiles.map((r) => r.width))),
    pour: !!document.querySelector('[data-testid="sauce-bottle-it"]'),
  };
});
check(
  "S12 at 320 x 568 nothing scrolls sideways and every pantry tile is at least 48 px tall",
  !small.sideways && small.minH >= 48 && small.minW >= 48 && small.pour,
  small,
);
await shot(page, "sauce-12-small");

// S3c (developer 2026-11-17, third report: "why is the sauce station still not showing proper steps"): at EVERY tier (Level 7, 40, 55, 75) the
// screen lists the recipe (a chip per ingredient with its count), says "Pour: ..." for the first step and glows the wanted tiles. At 320 x 568.
for (const n of [7, 40, 55, 75]) {
  await boot(page, saveAt(n));
  await openInventory(page);
  await openGame(page);
  await start(page);
  await sleep(300);
  const view = await page.evaluate(() => {
    const g = document.querySelector('[data-testid="sauce-station"]');
    const ids = (g?.dataset.recipe ?? "").split(",").map((p) => p.split(":")[0]);
    const chips = [...document.querySelectorAll('[data-testid^="sauce-need-"]')].map((e) =>
      e.dataset.testid.replace("sauce-need-", ""),
    );
    const glowing = [...document.querySelectorAll('[data-testid^="sauce-pantry-"][data-need]')]
      .filter((e) => Number(e.dataset.need) > 0)
      .map((e) => e.dataset.testid.replace("sauce-pantry-", ""));
    const r = document.querySelector('[data-testid="sauce-help"]')?.getBoundingClientRect();
    return {
      tier: Number(g?.dataset.tier),
      ids,
      chips,
      glowing,
      step: document.querySelector('[data-testid="sauce-step"]')?.textContent?.trim() ?? "",
      chipsInside: !!r && r.left >= 0 && r.right <= window.innerWidth + 1,
      sideways: document.documentElement.scrollWidth > window.innerWidth + 1,
    };
  });
  await shot(page, `sauce-3c-tier-${n}`);
  check(
    `S3c Level ${n} (tier ${view.tier}): a chip for every recipe item, those tiles glow, the step says Pour: ..., nothing sideways`,
    view.ids.length > 0 &&
      view.ids.every((id) => view.chips.includes(id)) &&
      view.chips.length === view.ids.length &&
      view.ids.every((id) => view.glowing.includes(id)) &&
      /Pour:/.test(view.step) &&
      view.chipsInside &&
      !view.sideways,
    view,
  );
}
// S3d (audit 2026-11-17): the screen says what really happened. At Level 40, 320 x 568.
await boot(page, saveAt(40));
await openInventory(page);
await openGame(page);
await start(page);
await sleep(300);
const emptyPieces = await page.evaluate(() => document.querySelectorAll(".sauce-chunk").length);
await tap(page, '[data-testid="sauce-bottle-it"]');
await sleep(300);
const stillMixing = await page.evaluate(
  () =>
    !document.querySelector('[data-testid="sauce-pour"]') &&
    !!document.querySelector('[data-testid="sauce-stage"]'),
);
const firstIng = await page.evaluate(() => {
  const parts = (document.querySelector('[data-testid="sauce-station"]')?.dataset.recipe ?? "")
    .split(",")
    .map((p) => p.split(":"));
  const [id, n] = parts.find(([x]) => !/oil$/.test(x)) ?? parts[0];
  return { id, n: Number(n) };
});
const firstId = firstIng.id;
const wantN = firstIng.n;
for (let i = 0; i < Math.ceil(wantN / (wantN < 1 ? 0.25 : 1)) + 2; i++)
  await press(page, `[data-testid="sauce-pantry-${firstId}"]`, 30);
await sleep(2900); // (a note such as "Nice!" covers the step line for 2.6 s)
const over = await page.evaluate((id) => {
  const chip = document.querySelector(`[data-testid="sauce-need-${id}"]`);
  return {
    chip: chip?.textContent?.trim() ?? "",
    step: document.querySelector('[data-testid="sauce-step"]')?.textContent?.trim() ?? "",
    pieces: document.querySelectorAll(".sauce-chunk").length,
  };
}, firstId);
await shot(page, "sauce-3d-over");
check(
  "S3d an empty bowl cannot be bottled; past the count the chip says 'over' and the step too; at most one ingredient's pieces float",
  emptyPieces === 0 &&
    stillMixing &&
    /over/.test(over.chip) &&
    /Too much/.test(over.step) &&
    over.pieces <= 3,
  { emptyPieces, stillMixing, firstId, wantN, over },
);
await page.setViewport({ width: 430, height: 900, deviceScaleFactor: 1 });

// S15 (RULE CHANGE, developer 2026-11-29: one sauce per level; no extra rounds, no ad): made at Level 12, the station says so.
const usedUp = { sauceStation: { day: 1, today: 1, bottledLevel: 12, bottledDay: 1, howto: 1 } };
await boot(page, saveAt(12, usedUp));
await openInventory(page);
const noChip = await page.evaluate(
  () => !document.querySelector('[data-testid="sauce-station-chip"]'),
);
const beforeMade = await readSave(page);
await openShortcut(page, "minigames");
await sleep(600);
const shelfCard = () =>
  page.evaluate(() => ({
    status: document.querySelector('[data-testid="mg-status-sauce"]')?.textContent?.trim() ?? null,
    round: !!document.querySelector('[data-testid="sauce-station"]'),
  }));
await page.evaluate(() => {
  const c = document.querySelector('[data-testid="minigame-sauce"]');
  (c?.matches("button") ? c : (c?.querySelector("button") ?? c))?.click();
});
await sleep(1000);
const made = await shelfCard();
await shot(page, "sauce-15-made");
const afterMade = await readSave(page);
check(
  "S15 this level's sauce made: no chip; the Mini-games card says the next one comes at the next level and opens no round; the save is unchanged",
  noChip &&
    made.status === "Next level: a new sauce" &&
    !made.round &&
    JSON.stringify(afterMade.business.sauceStation) ===
      JSON.stringify(beforeMade.business.sauceStation),
  { noChip, made },
);

// S16: the next level brings a new sauce
await boot(page, saveAt(13, usedUp));
await openInventory(page);
const nextChip = await page.evaluate(
  () => document.querySelector('[data-testid="sauce-station-chip"]')?.textContent?.trim() ?? null,
);
await openGame(page);
const fresh = await page.evaluate(
  () => document.querySelector('[data-testid="sauce-station"]')?.dataset.practice ?? null,
);
check(
  "S16 at the next level there is a new sauce to make, a real round",
  /make 1 sauce/.test(nextChip ?? "") && fresh === "0",
  { nextChip, fresh },
);

// S17 (bug report 2026-11-29: the developer's mock-up, "make sure the pot is sitting properly on the table"): the shelf over the pot at 7 sizes,
// with the longest shelf (Level 75). The pot keeps its room, stands on the table upright, every ingredient is on screen, nothing overlaps.
const layouts = {};
await boot(page, saveAt(75));
await openInventory(page);
await openGame(page);
await start(page);
for (const [w, h] of [
  [320, 568],
  [360, 640],
  [390, 844],
  // (a real iPhone's shown area under Safari's bars: the size of the 2026-11-29 report)
  [393, 710],
  [430, 900],
  [768, 1024],
  [740, 360],
  [1280, 720],
]) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  // (what the player sees: a resize right after the start can still be behind the loading curtain; it must lift within 10 s)
  await sleep(300);
  await page
    .waitForFunction(() => !document.querySelector(".kc-curtain"), { timeout: 10000 })
    .catch(() => {});
  await sleep(700);
  layouts[`${w}x${h}`] = await page.evaluate(() => {
    const q = (s) => document.querySelector(s)?.getBoundingClientRect() ?? null;
    const pot = q('[data-testid="sauce-vessel"]');
    const table = q('[data-testid="sauce-table"]');
    const shelf = q('[data-testid="sauce-pantry"]');
    const tools = q('[data-testid="sauce-auto"]');
    const tiles = [...document.querySelectorAll('[data-testid^="sauce-pantry-"]')].map((t) =>
      t.getBoundingClientRect(),
    );
    const recipe = (document.querySelector('[data-testid="sauce-station"]')?.dataset.recipe ?? "")
      .split(",")
      .map((p) => p.split(":")[0]);
    return {
      pot: pot ? [Math.round(pot.width), Math.round(pot.height)] : null,
      // upright: the pot's foot (about nine tenths down its picture) stands below the table's back edge
      onTable: table && pot ? Math.round(pot.top + pot.height * 0.9 - table.top) : null,
      // where the table's back edge crosses the pot, as a part of the pot's own height
      edgeAt: table && pot ? Math.round(((table.top - pot.top) / pot.height) * 100) / 100 : null,
      potClearOfShelf: !!(
        pot &&
        shelf &&
        (pot.top + pot.height * 0.12 >= shelf.bottom || pot.right <= shelf.left + 1)
      ),
      seen: !document.querySelector(".kc-curtain"),
      tiles: tiles.length,
      tilesOk: tiles.every(
        (r) =>
          r.width >= 47.5 && r.height >= 47.5 && r.bottom <= innerHeight && r.right <= innerWidth,
      ),
      tilesBad: tiles
        .filter((r) => r.width < 47.5 || r.height < 47.5 || r.bottom > innerHeight)
        .map((r) => [r.width, r.height, r.bottom].map(Math.round)),
      recipeShown: recipe.every((id) =>
        document.querySelector(`[data-testid="sauce-pantry-${id}"]`),
      ),
      toolsOn: !!tools && tools.bottom <= innerHeight,
      bottle: (q('[data-testid="sauce-bottle-it"]')?.bottom ?? 9999) <= innerHeight + 0.5,
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
  await shot(page, `sauce-17-${w}x${h}`);
}
check(
  "S17 at 7 sizes with the longest shelf: the pot is at least 96 px wide and clear of the shelf, upright it stands on the table, every ingredient (48 px) and both rows of buttons are on screen",
  Object.entries(layouts).every(
    ([, m]) =>
      m.pot &&
      m.pot[0] >= 96 &&
      m.potClearOfShelf &&
      (m.onTable === null || m.onTable >= 10) &&
      m.seen &&
      m.tiles > 5 &&
      m.tilesOk &&
      m.recipeShown &&
      m.toolsOn &&
      m.bottle &&
      m.overflow <= 0,
  ),
  layouts,
);
// NEW (bug report 2026-11-29, a real iPhone: "the pot is very small and not correctly placed in the table"; the old 96 px floor let it through).
const phones = ["390x844", "393x710", "430x900"];
check(
  "S17b on a phone the pot is at least 200 px wide, and the table's edge crosses its upper half: the base stands on the wood",
  phones.every(
    (k) => layouts[k]?.pot?.[0] >= 200 && layouts[k].edgeAt >= 0.2 && layouts[k].edgeAt <= 0.55,
  ),
  Object.fromEntries(phones.map((k) => [k, { pot: layouts[k]?.pot, edgeAt: layouts[k]?.edgeAt }])),
);
await page.setViewport({ width: 430, height: 900, deviceScaleFactor: 1 });
await sleep(500);
// S18: the tabs narrow the shelf; the first one is the whole shelf again
const shelfCount = () =>
  page.evaluate(() => ({
    tab: document.querySelector('[data-testid="sauce-pantry"]')?.dataset.tab,
    n: document.querySelectorAll('[data-testid="sauce-pantry"] [data-testid^="sauce-pantry-"]')
      .length,
  }));
const whole = await shelfCount();
await tap(page, '[data-testid="sauce-tab-bases"]');
await sleep(150);
const bases = await shelfCount();
await tap(page, '[data-testid="sauce-tab-all"]');
await sleep(150);
const back = await shelfCount();
check(
  "S18 'Bases' narrows the shelf; 'Main ingredients' shows all of it again",
  whole.tab === "all" &&
    bases.tab === "bases" &&
    bases.n > 0 &&
    bases.n < whole.n &&
    back.n === whole.n,
  { whole, bases, back },
);

// S13: no art at all
await page.evaluateOnNewDocument(() => {
  const d = Object.getOwnPropertyDescriptor(Image.prototype, "src");
  Object.defineProperty(Image.prototype, "src", {
    set(v) {
      if (/business\/sauce\//.test(String(v))) {
        setTimeout(() => this.onerror && this.onerror(new Event("error")), 0);
        return;
      }
      d.set.call(this, v);
    },
    get: d.get,
  });
});
await boot(page, saveAt(23));
await openInventory(page);
await openGame(page);
await start(page);
await press(page, '[data-testid^="sauce-pantry-"]');
const bare = await root(page);
check(
  "S13 with no painted art the game still opens and pours (CSS stand-ins)",
  bare?.phase === "mix" && bare.volume > 0,
  bare,
);

check(
  "S14 no console errors",
  logs.filter((l) => /^(error|pageerror)/.test(l)).length === 0,
  logs.slice(0, 4),
);
await browser.close();
const failed = results.filter((r) => !r.ok).length;
console.log(failed ? `\n${failed} FAILED` : "\nALL PASS");
process.exit(failed ? 1 : 0);
