// UNLOAD THE VAN: A LEVEL CAN BE CLEARED TWICE (developer 2026-12-15: "dont let players repeat levels more than twice ... let them know that this level is finished and in
// order to play next level complete the next service"). business/vanClears.ts, `business.vanClears` (level as text -> clears), components/kc/inventory/KitchenDispatchGame.tsx.
//   V1 a first clear of a level counts one and still offers "Next dispatch" (one more clear is allowed)
//   V2 the SECOND clear counts two, saves it, and the win card says the level is finished and what opens the next ("Finish your next service to unlock the next level"; reworded 2026-12-16: unlock copy never names a level, service-loop-qa U1):
//      no "Next dispatch", no "Play it again"; the wallet and the ledger do not move
//   V3 opening a finished level shows the Level-N-finished card in front of the board, the clock waits, and "Choose a level" works from it
//   V4 the picker marks a finished level "Done" and still opens an unfinished one, whose board plays (the limit is per level)
//   V5 a reload keeps it (the finished card is there again)
//   V6 a level next door with its own count is not affected
//   V7 no console errors
// Run: KC_YOUTUBE_STANDIN=1 KC_URL=http://localhost:4173/ node tools/e2e/vanclears.mjs   (against `npx vite preview --port 4173 --strictPort`)
import {
  MOVED_IN_BUSINESS,
  PAIGE_QUIET,
  launch,
  seedSave,
  sleep,
  plant,
  readSave,
} from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const LEVEL = 18;
const saveWith = (vanClears) =>
  seedSave({
    credits: 50_000,
    business: { ...MOVED_IN_BUSINESS, assistant: PAIGE_QUIET, ...(vanClears ? { vanClears } : {}) },
    levelProgress: {
      currentLevelId: `level-${LEVEL}`,
      highestUnlockedLevelId: `level-${LEVEL}`,
      completedLevelIds: Array.from({ length: LEVEL - 1 }, (_, i) => `level-${i + 1}`),
      campaignVersion: 4,
    },
    story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
  });
const { browser, page } = await launch();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e).slice(0, 160)));
const GAME = '[data-testid="kitchen-dispatch-game"]';
const q = (id) => `[data-testid="${id}"]`;
const base = (process.env.KC_URL || "http://localhost:4173/").split("?")[0];
async function open(vanClears) {
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
  await plant(page, saveWith(vanClears), `${base}?kitchenDispatch=${LEVEL}`);
  await page.waitForSelector(GAME, { timeout: 20000 });
  await page.waitForFunction(
    () => document.elementFromPoint(5, 5)?.closest("#loading-overlay") === null,
    { timeout: 20000 },
  );
  await sleep(800);
}
const data = (name) => page.$eval(GAME, (e, n) => e.dataset[n], name);
const text = (id) => page.$eval(q(id), (e) => e.textContent);
const clock = async () => {
  const t = await page.$(q("kd-time"));
  if (!t) return null;
  const [m, s] = (await t.evaluate((e) => e.textContent)).trim().split(":").map(Number);
  return m * 60 + s;
};
// the board and a way to win it by real drags (the same helpers as kitchendispatch.mjs K7)
const board = async () => {
  const b = JSON.parse(await data("board"));
  return {
    cols: b.cols,
    bricks: b.bricks.map(([id, x, y, w, h, color]) => ({ id, x, y, w, h, color })),
    walls: b.walls.map(([id, x, y, w, h]) => ({ id, x, y, w, h })),
    gates: b.gates.map(([id, side, at, span, color]) => ({ id, side, at, span, color })),
  };
};
const touches = (b, g, x, y, w, h) => {
  const horizontal = g.side === "left" || g.side === "right";
  const from = horizontal ? y : x;
  const to = from + (horizontal ? h : w);
  if (from < g.at || to > g.at + g.span) return false;
  return g.side === "left"
    ? x === 0
    : g.side === "right"
      ? x + w === b.cols
      : g.side === "top"
        ? y === 0
        : y + h === b.cols;
};
function pathOut(b, brick) {
  const free = (x, y) => {
    if (x < 0 || y < 0 || x + brick.w > b.cols || y + brick.h > b.cols) return false;
    const hit = (o) => x < o.x + o.w && o.x < x + brick.w && y < o.y + o.h && o.y < y + brick.h;
    return !b.walls.some(hit) && !b.bricks.some((o) => o.id !== brick.id && hit(o));
  };
  const key = (x, y) => `${x},${y}`;
  const prev = new Map([[key(brick.x, brick.y), null]]);
  const queue = [[brick.x, brick.y]];
  for (let head = 0; head < queue.length; head++) {
    const [x, y] = queue[head];
    if (b.gates.some((g) => g.color === brick.color && touches(b, g, x, y, brick.w, brick.h))) {
      const path = [];
      for (let k = key(x, y); k; k = prev.get(k)) path.unshift(k.split(",").map(Number));
      return path;
    }
    for (const [sx, sy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nx = x + sx,
        ny = y + sy;
      if (prev.has(key(nx, ny)) || !free(nx, ny)) continue;
      prev.set(key(nx, ny), key(x, y));
      queue.push([nx, ny]);
    }
  }
  return null;
}
const VAN = { x0: 0.1881, y0: 0.1726, x1: 0.81, y1: 0.7193 };
const GRID = {
  x: 0 + 540 * VAN.x0,
  y: 270 + 580 * VAN.y0,
  w: 540 * (VAN.x1 - VAN.x0),
  h: 580 * (VAN.y1 - VAN.y0),
};
async function cellPoint(cols, cx, cy) {
  const box = await (await page.$(q("kd-canvas"))).boundingBox();
  return {
    x: box.x + ((GRID.x + ((cx + 0.5) * GRID.w) / cols) / 540) * box.width,
    y: box.y + ((GRID.y + ((cy + 0.5) * GRID.h) / cols) / 960) * box.height,
  };
}
async function dragOneOut() {
  const b = await board();
  for (const brick of b.bricks) {
    const path = pathOut(b, brick);
    if (!path) continue;
    const start = await cellPoint(b.cols, brick.x, brick.y);
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    for (const [x, y] of path.slice(1)) {
      const p = await cellPoint(b.cols, x, y);
      await page.mouse.move(p.x, p.y, { steps: 3 });
      await sleep(40);
    }
    await page.mouse.up();
    await sleep(250);
    return true;
  }
  return false;
}
async function winIt() {
  for (let guard = 0; guard < 40 && Number(await data("crates")) > 0; guard++)
    if (!(await dragOneOut())) break;
  for (let i = 0; i < 12 && (await data("phase")) !== "won"; i++) await sleep(300);
  await sleep(500);
  return (await data("phase")) === "won";
}
const has = async (id) => !!(await page.$(q(id)));

// V1: a first clear counts one, and one more is allowed
await open(null);
const before = await readSave(page);
const won1 = await winIt();
const s1 = await readSave(page);
check(
  "V1 a first clear counts one and still offers Next dispatch (one more is allowed)",
  won1 &&
    s1.business.vanClears?.[String(LEVEL)] === 1 &&
    (await has("kd-next")) &&
    !(await has("kd-finished")),
  { won1, vanClears: s1.business.vanClears },
);

// V2: the second clear
await open({ [LEVEL]: 1 });
const credits0 = (await readSave(page)).credits;
const ledger0 = JSON.stringify((await readSave(page)).economyLedger);
const won2 = await winIt();
const s2 = await readSave(page);
const note2 = (await has("kd-finished"))
  ? (await text("kd-finished")).replace(/\s+/g, " ").trim()
  : null;
// RULE CHANGE (result card, 2026-12-19): a hidden result button is no longer in the DOM at all
const restartHidden = !(await has("kd-restart"));
check(
  "V2 the second clear counts two, is saved, and the card says the level is finished and what opens the next; no Next dispatch, no Play it again; no money moves",
  won2 &&
    s2.business.vanClears?.[String(LEVEL)] === 2 &&
    // RULE CHANGE (developer 2026-12-21, "dont lock the levels of unload the van"): every van level 13-91 is open from the first day, so a finished level says "Choose a level you have not finished yet." and no level waits for a service.
    note2 === `Level ${LEVEL} is finished. Choose a level you have not finished yet.` &&
    !(await has("kd-next")) &&
    restartHidden &&
    s2.credits === credits0 &&
    JSON.stringify(s2.economyLedger) === ledger0,
  { won2, note2, vanClears: s2.business.vanClears, restartHidden, credits: [credits0, s2.credits] },
);

// V3: opening a finished level
await open({ [LEVEL]: 2 });
const card = (await has("kd-level-finished"))
  ? (await text("kd-level-finished-note")).replace(/\s+/g, " ").trim()
  : null;
const c1 = await clock();
await sleep(2600);
const c2 = await clock();
check(
  "V3 opening a finished level shows the Level-N-finished card in front, saying what opens the next, and the clock waits",
  card === "Choose a level you have not finished yet." && c1 !== null && c1 === c2,
  { card, c1, c2 },
);

// V4: the picker marks it and opens an unfinished level whose board plays
await page.click(q("kd-finished-choose"));
await page.waitForSelector(q("kd-picker"), { timeout: 5000 });
await sleep(400);
const sub = await page.$eval(q(`kd-picker-tile-${LEVEL}`), (e) =>
  e.textContent.replace(/\s+/g, " ").trim(),
);
const tag = await page
  .$eval(q(`kd-picker-tag-${LEVEL - 0}`), (e) => e.textContent.trim())
  .catch(() => null);
await page.click(q(`kd-picker-tile-${LEVEL - 1}`));
await sleep(900);
const playing = !(await has("kd-level-finished"));
const k1 = await clock();
await sleep(2300);
const k2 = await clock();
check(
  "V4 the picker marks a finished level Done and an unfinished one plays (its clock runs)",
  /Finished/.test(sub) && playing && k1 !== null && k2 !== null && k2 < k1,
  { sub, tag, playing, k1, k2 },
);

// V5: a reload keeps it
await page.reload({ waitUntil: "networkidle0" });
await page.waitForSelector(GAME, { timeout: 20000 }).catch(() => {});
await sleep(1500);
const reloaded = await readSave(page);
// the preview link opens the player's own level again
check(
  "V5 a reload keeps the count (saved), and the finished card is there again",
  reloaded.business.vanClears?.[String(LEVEL)] === 2 && (await has("kd-level-finished")),
  { vanClears: reloaded.business.vanClears },
);

// V6: another level's count does not touch this one
await open({ [LEVEL - 1]: 2 });
check(
  "V6 a level next door with its own count does not finish this one",
  !(await has("kd-level-finished")) && (await clock()) !== null,
  {},
);

check("V7 no console errors", errors.length === 0, errors.slice(0, 3));
await browser.close();
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
