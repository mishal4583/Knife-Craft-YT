// THE VAN'S FIRST PLAY (developer 2026-12-03, a Playgama player report: "I don't know how Unload the Van works, I played more than 20 rounds of level 15 and nothing
// is changing"). Restaurant build, real browser, Level 14 (was 15 until 2026-12-18) with the van still a required play:
//   V1 the van opens with a how-to card (plain words), and the clock does NOT run behind it
//   V2 a tap starts the clock; the hint stays away while the player is busy
//   V3 (2026-12-26) a crate that can leave glows as soon as a new player closes the guide, and the line says so; a move puts it away
//   V4 the first win says what comes next (Level 14 is ready, leave the van, Open for service); the save has the van as played; "Done" leaves
//   V5 a SECOND win (practice) does not repeat that, and says the level is finished (two clears a level)
//   V6 no console errors
// Prints PASS/FAIL per check and exits 1 on any failure. Screenshots: out/vanfirst-*.png.
import { execSync } from "node:child_process";
import { readSave } from "./harness.mjs";
import {
  MOVED_IN_BUSINESS,
  REQUIRED_PLAYS_DONE,
  PAIGE_QUIET,
  launch,
  seedSave,
  sleep,
  shot,
  SAVE_KEY,
} from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};

const saveAt = (n) =>
  seedSave({
    credits: 50_000,
    business: {
      ...MOVED_IN_BUSINESS,
      assistant: PAIGE_QUIET,
      // RULE CHANGE (developer 2026-12-18): the Burger Festival and the Sauce Station are played before Level 15 too
      ...REQUIRED_PLAYS_DONE,
      // the shared list has every required game since 2026-12-18: this test is the van's FIRST play, so the van is taken out of it
      firstPlays: REQUIRED_PLAYS_DONE.firstPlays.filter((id) => id !== "kitchen-dispatch"),
    },
    levelProgress: {
      currentLevelId: `level-${n}`,
      highestUnlockedLevelId: `level-${n}`,
      completedLevelIds: Array.from({ length: n - 1 }, (_, i) => `level-${i + 1}`),
      campaignVersion: 4,
    },
    story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
  });

const { browser, page, logs } = await launch({ guides: true });
const GAME = '[data-testid="kitchen-dispatch-game"]';

async function open(level, w = 390, h = 844, save = saveAt(level)) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  const base = (process.env.KC_URL || "http://localhost:4173/").split("?")[0];
  await page.goto(`${base}?kitchenDispatch=${level}`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => window.bridge, { timeout: 20000 });
  await page.evaluate(
    async (s, key) => {
      localStorage.clear();
      await window.bridge.storage.set([key], [JSON.stringify(s)]);
    },
    save,
    SAVE_KEY,
  );
  await page.reload({ waitUntil: "networkidle0" });
  await page.waitForSelector(GAME, { timeout: 20000 });
  // The Playgama loading overlay covers the screen for the first moments; taps before it goes miss.
  await page.waitForFunction(
    () => document.elementFromPoint(5, 5)?.closest("#loading-overlay") === null,
    { timeout: 20000 },
  );
  await sleep(500);
}
const data = (name) => page.$eval(GAME, (e, n) => e.dataset[n], name);
const text = (id) => page.$eval(`[data-testid="${id}"]`, (e) => e.textContent);
const crates = async () => Number(await data("crates"));
const seconds = async () => {
  const [m, s] = (await text("kd-time")).trim().split(":").map(Number);
  return m * 60 + s;
};
const num = async (id) => Number((await text(id)).trim());

/** The board as the screen shows it: crates, dark blocks and gates, in cells. */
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
/** The cells a crate goes through to reach its gate (breadth first, the others standing still), or null. */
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
      const nx = x + sx;
      const ny = y + sy;
      if (prev.has(key(nx, ny)) || !free(nx, ny)) continue;
      prev.set(key(nx, ny), key(x, y));
      queue.push([nx, ny]);
    }
  }
  return null;
}
const GRID = { x: 40 + (460 * 70) / 1080, y: 292 + (460 * 70) / 1080, size: (460 * 940) / 1080 };
/** The landscape board (K12): a 960 x 540 stage whose cells area is (271, 124) 438 x 345, so its cells are wider than tall (RULE CHANGE 2026-11-20, the developer's mock-up). */
let wideMode = false;
/** Page pixels of the middle of a grid cell. */
async function cellPoint(cols, cx, cy) {
  const box = await (await page.$('[data-testid="kd-canvas"]')).boundingBox();
  const st = wideMode
    ? { w: 960, h: 540, gx: 271, gy: 124, gw: 438, gh: 345 }
    : { w: 540, h: 960, gx: GRID.x, gy: GRID.y, gw: GRID.size, gh: GRID.size };
  return {
    x: box.x + ((st.gx + ((cx + 0.5) * st.gw) / cols) / st.w) * box.width,
    y: box.y + ((st.gy + ((cy + 0.5) * st.gh) / cols) / st.h) * box.height,
  };
}
/** Presses the crate's lower/right middle cell (its top-left cell can sit under the notice scroll on a Level 14 board) and drags the finger along `cells` (top-left cells, one after another), then lets go. */
async function dragAlong(b, brick, cells, { release = true } = {}) {
  const ox = Math.floor(brick.w / 2);
  const oy = Math.floor(brick.h / 2);
  const start = await cellPoint(b.cols, brick.x + ox, brick.y + oy);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  for (const [x, y] of cells) {
    const p = await cellPoint(b.cols, x + ox, y + oy);
    await page.mouse.move(p.x, p.y, { steps: 3 });
    await sleep(40);
  }
  if (release) await page.mouse.up();
}
/** Takes the first crate that has a way to its gate out, by dragging. Returns what happened, or null when nothing can leave. */
async function dragOneOut() {
  const b = await board();
  for (const brick of b.bricks) {
    const path = pathOut(b, brick);
    if (!path) continue;
    let cells = path.slice(1);
    if (cells.length === 0) {
      // the crate already stands at its gate (a Level 14 board): step it aside and back, which lets it go out
      const free = (x, y) => {
        if (x < 0 || y < 0 || x + brick.w > b.cols || y + brick.h > b.cols) return false;
        const hit = (o) => x < o.x + o.w && o.x < x + brick.w && y < o.y + o.h && o.y < y + brick.h;
        return !b.walls.some(hit) && !b.bricks.some((o) => o.id !== brick.id && hit(o));
      };
      const side = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].find(([sx, sy]) => free(brick.x + sx, brick.y + sy));
      if (!side) continue;
      cells = [
        [brick.x + side[0], brick.y + side[1]],
        [brick.x, brick.y],
      ];
    }
    await dragAlong(b, brick, cells);
    await sleep(250);
    return { id: brick.id, steps: path.length - 1 };
  }
  return null;
}
/** A crate and one cell next to it that it can move into without leaving, for a plain drag. */
function easyMove(b) {
  const fits = (brick, x, y) => {
    if (x < 0 || y < 0 || x + brick.w > b.cols || y + brick.h > b.cols) return false;
    const hit = (o) => x < o.x + o.w && o.x < x + brick.w && y < o.y + o.h && o.y < y + brick.h;
    return !b.walls.some(hit) && !b.bricks.some((o) => o.id !== brick.id && hit(o));
  };
  for (const brick of b.bricks)
    for (const [sx, sy] of [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ]) {
      const x = brick.x + sx;
      const y = brick.y + sy;
      if (!fits(brick, x, y)) continue;
      if (b.gates.some((g) => g.color === brick.color && touches(b, g, x, y, brick.w, brick.h)))
        continue;
      return { brick, to: [x, y] };
    }
  return null;
}

// V1
// RULE CHANGE (developer 2026-12-18): the van is required before Level 14 now (it opened at 15), so the first play is at Level 14
await open(14);
const guideUp = await page.$('[data-testid="kd-guide"]').then(Boolean);
const guideText = guideUp ? (await text("kd-guide")).replace(/\s+/g, " ") : "";
const t1 = await seconds();
await sleep(2500);
const t2 = await seconds();
check(
  "V1 the van opens with a how-to card in plain words, and the clock waits behind it",
  guideUp &&
    /Drag a crate to a door/.test(guideText) &&
    /pictures must match/.test(guideText) &&
    t1 === t2,
  { guideUp, t1, t2 },
);
await shot(page, "vanfirst-1-guide");
// RULE CHANGE (developer 2026-12-26, players did not understand the van): a player who has never emptied one is told at once, not after a quiet spell, so
// the line is watched for from the tap on
await page.evaluate((sel) => {
  window.__vanSaid = [];
  const read = () => {
    const t = document.querySelector(sel)?.textContent ?? "";
    if (/can go out right now/.test(t) && !window.__vanSaid.length)
      window.__vanSaid.push(performance.now());
  };
  new MutationObserver(read).observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
  });
  window.__vanTap = performance.now();
}, GAME);
await page.click('[data-testid="kd-guide-ok"]');
await sleep(1500);
const t3 = await seconds();
await sleep(2200);
const t4 = await seconds();
check("V2 a tap starts the clock", !(await page.$('[data-testid="kd-guide"]')) && t4 < t3, {
  t3,
  t4,
});

// V3: the first hint
const saidAfter = await page.evaluate(() =>
  window.__vanSaid.length ? Math.round(window.__vanSaid[0] - window.__vanTap) : null,
);
const notice = saidAfter !== null && saidAfter < 2000;
await shot(page, "vanfirst-2-hint");
await dragOneOut();
await sleep(400);
check("V3 a new player is told at once that a crate can go out right now", notice, { saidAfter });

// V4: win the board
for (let guard = 0; guard < 40 && (await crates()) > 0; guard++) {
  const r = await dragOneOut();
  if (!r) break;
}
await sleep(1500);
const phase = await data("phase");
const firstWin = await page.$('[data-testid="kd-first-win"]').then(Boolean);
const firstText = firstWin ? (await text("kd-first-win")).replace(/\s+/g, " ") : "";
const saved = await readSave(page);
check(
  "V4 the first win says what comes next, and the save has the van as played",
  phase === "won" &&
    firstWin &&
    /Level 14 is ready/.test(firstText) &&
    /Open for service/.test(firstText) &&
    (saved?.business?.firstPlays ?? []).includes("kitchen-dispatch"),
  { phase, firstText, firstPlays: saved?.business?.firstPlays },
);
await shot(page, "vanfirst-3-win");
const done = await page.$('[data-testid="kd-done"]').then(Boolean);
check("V4b the card has a 'Done: leave the van' button", done, done);

// V5: a second win
await page.click('[data-testid="kd-next"]');
await sleep(1500);
for (let guard = 0; guard < 40 && (await crates()) > 0; guard++) {
  const r = await dragOneOut();
  if (!r) break;
}
await sleep(1500);
const phase5 = await data("phase");
const repeat = await page.$('[data-testid="kd-first-win"]').then(Boolean);
// RULE CHANGE (van clears, 2 a level): the second clear finishes the level, so the card says it is finished (what opens the next level) instead of "more van levels open as ..."
const finishedCard = await page.$('[data-testid="kd-finished"]').then(Boolean);
check(
  "V5 a second win is practice: no 'ready' line again, and the card says the level is finished",
  phase5 === "won" && !repeat && finishedCard,
  { phase5, repeat, finishedCard },
);
await shot(page, "vanfirst-4-second-win");

check(
  "V6 no console errors",
  logs.filter((l) => /error/i.test(l.type ?? "") && !/favicon|net::ERR/i.test(JSON.stringify(l)))
    .length === 0,
  logs.slice(0, 2),
);
await browser.close();
const bad = results.filter((r) => !r.ok);
console.log(bad.length ? `${bad.length} FAILED` : "VAN FIRST PLAY: ALL PASS");
process.exit(bad.length ? 1 : 0);
