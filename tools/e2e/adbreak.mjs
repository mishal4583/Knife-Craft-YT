// AD BREAK FROM A WON MINI-GAME (developer 2026-12-19; ads/adBreaks.ts, ads/adPacing.ts; YouTube Monetization 2.2). Unload the Van, the second clear of a level, Leave tapped:
//   P1 a brand-new session (nothing finished long ago, session seconds old): Leave asks YouTube for NO interstitial
//   P2 a settled session (the page clock moved on 10 minutes after load, 19 services done): Leave asks for exactly ONE
//   P3 "Choose a level" after a win is a leave and asks once; P3b "Next dispatch" / "Play it again" never ask
//   P4 no console errors
// The stand-in `ytgame` (harness YT_STUB) records each requestInterstitialAd in `window.__yt.ads` as "i".
// Run: KC_YOUTUBE_STANDIN=1 KC_URL=http://localhost:4173/ node tools/e2e/adbreak.mjs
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
const LEVEL = 20;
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

const asked = () => page.evaluate(() => (window.__yt?.ads ?? []).filter((a) => a === "i").length);
const skewClock = async (ms) =>
  page.evaluate((add) => {
    if (!window.__realNow) {
      window.__realNow = Date.now.bind(Date);
      window.__skew = 0;
      Date.now = () => window.__realNow() + window.__skew;
    }
    window.__skew = add;
  }, ms);

// P1: a fresh session
await open({ [LEVEL]: 1 });
const won1 = await winIt();
await page.click(q("kd-leave")).catch(() => null);
await sleep(600);
const n1 = await asked();
check("P1 a brand-new session asks for no interstitial on Leave after a win", won1 && n1 === 0, {
  won1,
  n1,
});

// P2: a settled session
await open({ [LEVEL]: 1 });
await skewClock(10 * 60_000);
const won2 = await winIt();
const hasLeave = await has("kd-leave");
await page.click(q("kd-leave")).catch(() => null);
await sleep(600);
const n2 = await asked();
check(
  "P2 a settled session asks for exactly one interstitial on Leave after a win",
  won2 && hasLeave && n2 === 1,
  {
    won2,
    hasLeave,
    n2,
  },
);

// P3: "Choose a level" is a leave too (another screen), and "Play it again"/"Next dispatch" never ask
await open({ [LEVEL]: 1 });
await skewClock(10 * 60_000);
const won3 = await winIt();
const retryShown = await has("kd-restart");
const nextShown = await has("kd-next");
await page.click(q("kd-levels")).catch(() => null);
await sleep(500);
const n3 = await asked();
check(
  "P3 Choose a level after a win is a leave and asks once; the retry and Next buttons are not leaves",
  won3 && n3 === 1,
  {
    won3,
    n3,
    retryShown,
    nextShown,
  },
);
// P3b: a retry (Play it again / Next dispatch) after a win in a settled session asks for nothing
await open(null);
await skewClock(10 * 60_000);
const won3b = await winIt();
const retry = (await has("kd-next")) ? "kd-next" : (await has("kd-restart")) ? "kd-restart" : null;
if (retry) await page.click(q(retry)).catch(() => null);
await sleep(600);
const n3b = await asked();
check(
  "P3b Next dispatch / Play it again after a win asks for no interstitial",
  won3b && retry !== null && n3b === 0,
  {
    won3b,
    retry,
    n3b,
  },
);
check("P4 no console errors", errors.length === 0, errors.slice(0, 3));
await browser.close();
const bad = results.filter((r) => !r.ok);
console.log(bad.length ? `FAILED ${bad.length}` : "ADBREAK: ALL PASS");
process.exit(bad.length ? 1 : 0);
