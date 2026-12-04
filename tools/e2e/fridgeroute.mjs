// NO BUTTON LEADS TO A CLOSED OR EMPTY GAME (developer 2026-12-03, a Playgama player report with a screenshot: "Fridge Sort comes right after Check the delivery at
// Level 3, and when I tap it this happens": an empty "The fridge is tidy" screen). Restaurant build, real browser, the same seed as deliveryinspection.mjs
// (a crate of food waiting). Fridge Sort opens at Level 5; the delivery check opens at Level 3.
//   R1 Level 3: the delivery check is played to its result card; food is still waiting, but there is NO "Fridge Sort" button, only Done
//   R2 Level 3: Fridge Sort is not on the Inventory (no chip), so nothing else points at it either
//   R3 Level 5: the same result card DOES offer Fridge Sort, and it opens a real round (never the empty screen)
//   R4 no console errors
// Prints PASS/FAIL per check and exits 1 on any failure. Screenshots: out/fridgeroute-*.png.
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

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};

const CRATE = ["tomato", "carrot", "lettuce", "apple", "onion", "basil"];
const COUNTS = { tomato: 2, carrot: 2, lettuce: 1, apple: 1, onion: 1, basil: 1 };
const STOCK = Object.fromEntries(
  [...CRATE, "potato"].map((id) => [
    id,
    { ingredientId: id, quantity: 4, unitCost: 100, purchaseDay: 1 },
  ]),
);
const saveAt = (n, business = {}) =>
  seedSave({
    credits: 50_000,
    business: {
      ...MOVED_IN_BUSINESS,
      inventory: STOCK,
      fridgeSort: { crate: CRATE, counts: COUNTS, seed: 1 },
      ...business,
    },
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
const state = (page) =>
  page.evaluate(() => {
    const g = document.querySelector('[data-testid="delivery-inspection"]');
    return g
      ? {
          phase: g.dataset.phase,
          total: Number(g.dataset.total),
          found: Number(g.dataset.found),
          tier: Number(g.dataset.tier),
          practice: g.dataset.practice,
          score: document
            .querySelector('[data-testid="insp-score"]')
            ?.textContent?.replace(/\D/g, ""),
          timer: document.querySelector('[data-testid="insp-timer"]')?.textContent?.trim(),
          goal: document.querySelector('[data-testid="insp-goal"]')?.textContent?.trim(),
          items: document.querySelectorAll('[data-testid="insp-item"]').length,
        }
      : null;
  });
/** A real pointer tap at the centre of an item (so the pointer path is exercised). */
const tapItem = async (page, id) => {
  const c = await page.evaluate((i) => {
    const el = document.querySelector(`[data-testid="insp-item"][data-id="${i}"]`);
    const r = el?.getBoundingClientRect();
    if (!r) return null;
    // The middle of the item, or (when a neighbour is drawn over it in this crate's layout) the first point of it that is really on top.
    for (const [fx, fy] of [
      [0.5, 0.5],
      [0.5, 0.3],
      [0.5, 0.7],
      [0.3, 0.5],
      [0.7, 0.5],
      [0.3, 0.3],
      [0.7, 0.7],
      [0.3, 0.7],
      [0.7, 0.3],
    ]) {
      const x = r.left + r.width * fx;
      const y = r.top + r.height * fy;
      const top = document.elementFromPoint(x, y);
      if (top && (top === el || el.contains(top))) return { x, y };
    }
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }, id);
  if (!c) return false;
  await page.mouse.move(c.x, c.y);
  await page.mouse.down();
  await page.mouse.up();
  await sleep(220);
  return true;
};
const dragItem = async (page, id, dx, dy) => {
  const c = await page.evaluate((i) => {
    const el = document.querySelector(`[data-testid="insp-item"][data-id="${i}"]`);
    const r = el?.getBoundingClientRect();
    if (!r) return null;
    // The middle of the item, or (when a neighbour is drawn over it in this crate's layout) the first point of it that is really on top.
    for (const [fx, fy] of [
      [0.5, 0.5],
      [0.5, 0.3],
      [0.5, 0.7],
      [0.3, 0.5],
      [0.7, 0.5],
      [0.3, 0.3],
      [0.7, 0.7],
      [0.3, 0.7],
      [0.7, 0.3],
    ]) {
      const x = r.left + r.width * fx;
      const y = r.top + r.height * fy;
      const top = document.elementFromPoint(x, y);
      if (top && (top === el || el.contains(top))) return { x, y };
    }
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }, id);
  if (!c) return false;
  await page.mouse.move(c.x, c.y);
  await page.mouse.down();
  await page.mouse.move(c.x + dx / 2, c.y + dy / 2, { steps: 4 });
  await page.mouse.move(c.x + dx, c.y + dy, { steps: 4 });
  await page.mouse.up();
  await sleep(250);
  return true;
};
const items = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('[data-testid="insp-item"]')].map((e) => {
      const r = e.getBoundingClientRect();
      return {
        id: Number(e.dataset.id),
        defect: e.dataset.defect === "1",
        hidden: e.dataset.hidden === "1",
        found: e.dataset.found === "1",
        w: Math.round(r.width),
        x: Math.round(r.left + r.width / 2),
        y: Math.round(r.top + r.height / 2),
      };
    }),
  );
const openInventory = async (page) => {
  await openShortcut(page, "inventory");
  await sleep(1200);
};
const openGame = async (page) => {
  await tap(page, '[data-testid="delivery-inspection-chip"]');
  await sleep(900);
  const guide = await page.evaluate(() => !!document.querySelector('[data-testid="insp-guide"]'));
  if (guide) await tap(page, '[data-testid="insp-guide-ok"]');
  await sleep(200);
  return guide;
};
const start = async (page) => {
  await tap(page, '[data-testid="insp-start"]');
  await sleep(300);
};
const snapshot = (page) =>
  page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem("stub:knifecraft_save") ?? "null");
    return s
      ? { credits: s.credits, inventory: s.business?.inventory, ledger: s.economyLedger?.length }
      : null;
  });

const { browser, page, logs } = await launch();

async function playChecksToResult() {
  // every basket in turn: find each defect, then the result card (Next inspection while baskets still wait)
  for (let basket = 0; basket < 6; basket++) {
    await openGameOrNext();
    for (let k = 0; k < 10; k++) {
      const rest = (await items(page)).find((i) => i.defect && !i.found);
      if (!rest) break;
      await tapItem(page, rest.id);
    }
    await sleep(1600);
    if (!(await page.$('[data-testid="insp-next"]'))) return;
    await tap(page, '[data-testid="insp-next"]');
    await sleep(900);
    const guide = await page.$('[data-testid="insp-guide-ok"]');
    if (guide) await tap(page, '[data-testid="insp-guide-ok"]');
    await start(page);
  }
}
async function openGameOrNext() {
  if (await page.$('[data-testid="insp-start"]')) await start(page);
}

// R1
await boot(page, saveAt(3));
await openInventory(page);
await openGame(page);
await start(page);
await playChecksToResult();
const r1 = await page.evaluate(() => ({
  result: !!document.querySelector('[data-testid="insp-result"]'),
  unpack: !!document.querySelector('[data-testid="insp-unpack"]'),
  done: !!document.querySelector('[data-testid="insp-done"]'),
}));
const s1 = await readSave(page);
await shot(page, "fridgeroute-1-level3-result");
check(
  "R1 Level 3: the check ends on its result card, food is still waiting, and there is NO Fridge Sort button (only Done)",
  r1.result && r1.done && !r1.unpack && (s1?.business?.fridgeSort?.crate?.length ?? 0) > 0,
  { r1, crate: s1?.business?.fridgeSort?.crate?.length },
);

// R2
await tap(page, '[data-testid="insp-done"]');
await sleep(1000);
await openInventory(page).catch(() => null);
const chip = await page.evaluate(
  () => !!document.querySelector('[data-testid="fridge-sort-chip"]'),
);
check("R2 Level 3: the Inventory has no Fridge Sort chip either", chip === false, { chip });

// R3
await boot(page, saveAt(5));
await openInventory(page);
await openGame(page);
await start(page);
await playChecksToResult();
const r3 = await page.evaluate(() => ({
  result: !!document.querySelector('[data-testid="insp-result"]'),
  unpack: !!document.querySelector('[data-testid="insp-unpack"]'),
}));
await shot(page, "fridgeroute-2-level5-result");
let opened = null;
if (r3.unpack) {
  await tap(page, '[data-testid="insp-unpack"]');
  await sleep(1600);
  opened = await page.evaluate(() => ({
    game: !!document.querySelector('[data-testid="fridge-sort"]'),
    empty: !!document.querySelector('[data-testid="fridge-sort-empty"]'),
  }));
  await shot(page, "fridgeroute-3-level5-fridge-sort");
}
check(
  "R3 Level 5: the result card offers Fridge Sort and it opens a real round (never the empty screen)",
  r3.result && r3.unpack && opened?.game === true && opened?.empty === false,
  { r3, opened },
);

check(
  "R4 no console errors",
  logs.filter((l) => /error/i.test(l.type ?? "") && !/favicon|net::ERR/i.test(JSON.stringify(l)))
    .length === 0,
  logs.slice(0, 2),
);
await browser.close();
const bad = results.filter((r) => !r.ok);
console.log(bad.length ? `${bad.length} FAILED` : "FRIDGE ROUTE: ALL PASS");
process.exit(bad.length ? 1 : 0);
