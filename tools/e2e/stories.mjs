// CUSTOMER STORY LINES IN A REAL BROWSER (retention Batch 5, developer 2026-12-11; customerStories.ts), restaurant build.
//   S1 the first completion of Level 16 carries Sofia's line "told a neighbour about your kitchen" on the Level Complete card, in a note of 12 px or more, inside the window
//   S2 no console errors
// (Level 20 and later lines are QA-only, `champion-stories-qa`: those levels ask for more than one plate, so this one-plate player cannot reach their card)
// WHY A SPECIAL SEED (2026-12-11): from Level 12-13 the Pre-Service Check also asks for table and cleaning supplies, a Commercial fridge, today's sauce and the car park, so a plain
// seed stops at "Restock to start". This one has the shelves full (the same list dailysupplies.mjs uses), the Professional refrigerator, the inspector away, the required upgrades counted as paid, Paige quiet and the one-time
// required games, sauce and car park done for the day. The order is the grapes and strawberry cup (a fruit the harness's solver cuts reliably), set as the level's ticket.
// Run:  KC_YOUTUBE_STANDIN=1 KC_URL=http://localhost:<port> node tools/e2e/stories.mjs      Screenshots: out/story-<level>.png
import {
  MOVED_IN_BUSINESS,
  PAIGE_QUIET,
  INSPECTOR_AWAY,
  UPGRADES_AWAY,
  launch,
  boot,
  seedSave,
  sleep,
  shot,
  clickButton,
  sweepCash,
  REQUIRED_PLAYS_DONE,
} from "./harness.mjs";
import { playToReport, geometryFromCanvas } from "./solver.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const line = (units) => ({ units, costBasis: units * 10 });
const SHELVES = {
  "paper-napkins": line(4000),
  tissues: line(36),
  "toilet-paper": line(4),
  "paper-towels": line(4000),
  "hand-soap": line(4),
  "sponges-cloths": line(10),
  disinfectant: line(12),
  "floor-cleaner": line(4),
  "bin-liners": line(500),
  "dish-soap": line(4),
  "cleaning-liquid": line(4),
  "deli-sheets": line(1000),
  "food-wrap": line(1000),
  "dinner-plates": line(24),
  "dinner-forks": line(24),
  "dinner-knives": line(24),
  "side-plates": line(36),
  "soup-bowls": line(24),
  "soup-spoons": line(24),
  "water-glasses": line(24),
  "menu-stands": line(6),
  "salt-pepper": line(12),
  "napkin-holders": line(6),
  "water-jugs": line(6),
  "dessert-plates": line(24),
  teaspoons: line(24),
  whisks: line(1),
  "frying-pans": line(2),
  "sheet-pans": line(2),
  tongs: line(2),
};
const RECIPE = "camp-latin-grapes-strawberry";
const stock = (ids) =>
  Object.fromEntries(
    ids.map((id) => [id, { ingredientId: id, quantity: 14, unitCost: 100, purchaseDay: 7 }]),
  );
const saveAt = (completed) => {
  const s = seedSave({
    business: {
      ...MOVED_IN_BUSINESS,
      assistant: PAIGE_QUIET,
      healthInspector: INSPECTOR_AWAY,
      // the required kitchen tiers and machines (requiredUpgrades.ts) are not this test's subject: counted as paid
      expansion: UPGRADES_AWAY,
      sectionsSeen: ["shop", "inventory", "rack", "business"],
      staff: { hiredRoles: ["server", "cashier"] },
      calendar: { businessDay: 7 },
      inventory: stock(["grapes", "strawberry"]),
      refrigerator: { refrigeratorId: "professional-refrigerator" },
      supplies: {
        ...MOVED_IN_BUSINESS.supplies,
        stock: { ...MOVED_IN_BUSINESS.supplies.stock, ...SHELVES },
      },
      restaurantStaff: { specialists: ["mexican-chef"] },
      ...REQUIRED_PLAYS_DONE,
      sauceStation: { doneDay: 7 },
      carPark: { doneDay: 7 },
    },
    credits: 5_000_000,
    levelProgress: {
      currentLevelId: `level-${completed + 1}`,
      highestUnlockedLevelId: `level-${completed + 1}`,
      completedLevelIds: Array.from({ length: completed }, (_, i) => `level-${i + 1}`),
      campaignVersion: 4,
      tickets: { [`level-${completed + 1}`]: [RECIPE] },
    },
    story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
  });
  s.version = 3;
  return s;
};
const click = async (page, re) => {
  const r = await page.evaluate((src) => {
    const b = [...document.querySelectorAll("button")].find(
      (x) =>
        new RegExp(src, "i").test(x.textContent.trim()) &&
        !x.disabled &&
        x.getBoundingClientRect().width > 0,
    );
    if (!b) return null;
    const q = b.getBoundingClientRect();
    return { x: q.x + q.width / 2, y: q.y + q.height / 2 };
  }, re.source);
  if (r) await page.mouse.click(r.x, r.y);
  return !!r;
};
// (2026-12-03: the cuts are aimed at the scene's real guide lines, as phase2.mjs does, so a small fruit's last slice is not missed)
/**
 * Where a skilled player taps next: ON the scene's next open guide line (read-only, through
 * React's fiber tree to the Phaser scene), vertical guides right to left, then the cross cuts.
 * null for anything that isn't a guided cut (peel, smash, rings) — the solver's default.
 */
const aimAtNextGuide = (page) =>
  page.evaluate(() => {
    const root = document.getElementById("root");
    const key = Object.keys(root).find((k) => k.startsWith("__reactContainer$"));
    const stack = [root[key]];
    const seen = new Set();
    let game = null;
    while (stack.length && !game) {
      const f = stack.pop();
      if (!f || seen.has(f)) continue;
      seen.add(f);
      for (let st = f.memoizedState; st && typeof st === "object"; st = st.next) {
        const cur = st.memoizedState && st.memoizedState.current;
        if (cur && cur.game && cur.game.scene && cur.game.scene.getScene) {
          game = cur.game;
          break;
        }
      }
      if (f.child) stack.push(f.child);
      if (f.sibling) stack.push(f.sibling);
    }
    const sc = game?.scene.getScene("Preparation");
    if (!sc || sc.technique?.interactionMode !== "cut") return null;
    const done = sc.cuts.slice(sc.stepCutsAtStart);
    const open = (axis) => {
      const gs = sc.guides?.[axis] ?? [];
      const half = gs.length > 1 ? Math.abs(gs[1] - gs[0]) / 2 : 1e9;
      return gs.filter((g) => !done.some((c) => c.axis === axis && Math.abs(c.c - g) < half));
    };
    const r = game.canvas.getBoundingClientRect();
    const k = r.width / game.scale.width;
    const v = open("v");
    if (v.length) return { x: r.left + Math.max(...v) * k, y: r.top + sc.ingCy * k };
    const h = open("h");
    if (h.length) return { x: r.left + sc.ingCx * k, y: r.top + Math.max(...h) * k };
    return null;
  });

const { browser, page, logs } = await launch();
const [VW, VH] = (process.env.VIEW ?? "390x844").split("x").map(Number);
await page.setViewport({ width: VW, height: VH, deviceScaleFactor: 1, hasTouch: true });

/** Plays the level's one order and returns the Level Complete card's text, the size of its notes and whether it sits inside the window; null if it was never reached. */
async function playLevel(level, want) {
  let seen = null;
  for (let attempt = 0; attempt < 3 && !seen; attempt++) {
    await boot(page, saveAt(level - 1));
    await sleep(2500);
    for (let i = 0; i < 3; i++) if (await click(page, /^Later$/)) await sleep(900);
    await clickButton(page, /^Open for service$/);
    await sleep(1500);
    for (let i = 0; i < 6; i++) {
      const had = await click(page, /(Hire Server &|Open restaurant|Start cooking)/);
      await sleep(1800);
      if (!had) break;
    }
    await click(page, /Start cooking/);
    await sleep(2500);
    const r = await playToReport(page, {
      aim: aimAtNextGuide,
      steady: 330,
      geom: await geometryFromCanvas(page),
      maxMs: 120000,
      until: () => /KNIFE REPORT/i.test(document.body.innerText),
    });
    if (!r.stopped) continue;
    await sleep(600);
    await clickButton(page, /^Continue$/);
    await sleep(900);
    if (/ORDER READY/i.test(await page.evaluate(() => document.body.innerText))) {
      await clickButton(page, /^Serve to /);
      await sleep(900);
    }
    for (let k = 0; k < 10 && !seen; k++) {
      for (let w = 0; w < 6 && !seen; w++) {
        seen = await page.evaluate((src) => {
          const hit = (e) => new RegExp(src).test(e.textContent ?? "");
          // the notes list of the Level Complete card (the one with the line), then the card itself: the scroll box's parent
          const notes = [...document.querySelectorAll('[data-testid="banner-notes"]')].find(hit);
          if (!notes) return null;
          let box = notes.parentElement;
          while (box && getComputedStyle(box).overflowY !== "auto") box = box.parentElement;
          const card = box?.parentElement ?? notes.parentElement;
          // the smallest element that holds the whole line (it may be split into a few spans)
          const leaf = [...notes.querySelectorAll("*")].find(
            (e) => hit(e) && ![...e.children].some(hit),
          );
          // a card taller than the window scrolls INSIDE itself: scroll it to its end, then the line must be on screen
          const scrolls = !!box && box.scrollHeight > box.clientHeight + 1;
          if (box) box.scrollTop = box.scrollHeight;
          const lr = leaf?.getBoundingClientRect();
          const reachable = !!lr && lr.top >= 0 && lr.bottom <= innerHeight + 1;
          const r = card.getBoundingClientRect();
          return {
            text: notes.textContent.replace(/\s+/g, " ").slice(0, 600),
            px: leaf ? parseFloat(getComputedStyle(leaf).fontSize) : 0,
            scrolls,
            reachable,
            inside:
              r.left >= 0 &&
              r.right <= innerWidth + 1 &&
              r.top >= -1 &&
              r.bottom <= innerHeight + 1,
          };
        }, want.source);
        if (!seen) await sleep(250);
      }
      if (seen) break;
      if (await clickButton(page, /^(Next Customer|Back to Kitchen)$/)) await sleep(1500);
      else {
        await sweepCash(page);
        await sleep(600);
      }
    }
  }
  await shot(page, `story-${level}`);
  return seen;
}

const s16 = await playLevel(16, /told a neighbour about your kitchen/);
check(
  "S1 Level 16's first completion carries Sofia's line, 12 px or more, the card inside the window and the line reachable (the card scrolls inside itself when it is taller than the window)",
  !!s16 &&
    /⭐ \w+ .*told a neighbour about your kitchen/.test(s16.text) &&
    s16.px >= 12 &&
    s16.inside &&
    s16.reachable,
  s16,
);
const errs = logs.filter((l) => /error/i.test(l) && !/favicon|Failed to load resource/i.test(l));
check("S2 no console errors", errs.length === 0, errs.slice(0, 3));
await browser.close();
const failed = results.filter((r) => !r.ok).length;
console.log(failed === 0 ? "\nSTORIES E2E: ALL PASS" : `\nSTORIES E2E: ${failed} FAILED`);
process.exit(failed === 0 ? 0 : 1);
