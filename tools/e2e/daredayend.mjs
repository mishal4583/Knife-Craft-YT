// DARE SHOWN WHEN THE LEVEL IS OVER (developer 2026-12-10: "when a dare is completed make sure it is properly shown when the level is over"), restaurant build:
//   a one-order level whose plate wins a taken dare ends the level; the Level Complete card must carry "Dare won: <title> · +25 Reputation"
//   as the FIRST line of its notes, and the dare's own card must follow it. Prints PASS/FAIL per check and exits 1 on any failure.
import {
  MOVED_IN_BUSINESS,
  launch,
  boot,
  seedSave,
  sleep,
  shot,
  readSave,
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
const now = new Date();
const TODAY = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
const stock = (ids) =>
  Object.fromEntries(
    ids.map((id) => [id, { ingredientId: id, quantity: 14, unitCost: 100, purchaseDay: 7 }]),
  );
const saveAt = (completed, extra = {}, recipe = null) => {
  const s = seedSave({
    business: {
      ...MOVED_IN_BUSINESS,
      assistant: { hired: true, seen: [], tipsOff: true },
      sectionsSeen: ["shop", "inventory", "rack", "business"],
      staff: { hiredRoles: ["server", "cashier"] },
      calendar: { businessDay: 7 },
      ...(recipe ? { inventory: stock(["grapes", "strawberry"]) } : {}),
      restaurantStaff: { specialists: ["mexican-chef"] },
      // (2026-12-11: Level 11 asks for the one-time required plays and the day's sauce first; this test is about the dare card, so they are already done)
      ...REQUIRED_PLAYS_DONE,
      // (the sauce and the car park come back every business day: this seed's calendar is on day 7)
      sauceStation: { doneDay: 7 },
      carPark: { doneDay: 7 },
      ...extra,
    },
    credits: 5_000_000,
    levelProgress: {
      currentLevelId: `level-${completed + 1}`,
      highestUnlockedLevelId: `level-${completed + 1}`,
      completedLevelIds: Array.from({ length: completed }, (_, i) => `level-${i + 1}`),
      campaignVersion: 4,
      ...(recipe ? { tickets: { [`level-${completed + 1}`]: [recipe] } } : {}),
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
const { browser, page, logs } = await launch();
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

const [VW, VH] = (process.env.VIEW ?? "390x844").split("x").map(Number);
await page.setViewport({ width: VW, height: VH, deviceScaleFactor: 1, hasTouch: true });
const RECIPE = "camp-latin-grapes-strawberry";
const LEVEL = Number(process.env.DARE_LEVEL ?? 11); // a one-order level above the gentle opening
let seen = null;
for (let attempt = 0; attempt < 3 && !seen; attempt++) {
  await boot(
    page,
    saveAt(
      LEVEL - 1,
      { chefRecord: { challenge: { day: TODAY, id: "no-mercy", state: "accepted", progress: 4 } } },
      RECIPE,
    ),
  );
  await sleep(2500);
  for (let i = 0; i < 3; i++) {
    // Paige's and the guide's cards wait for "Later"
    if (await click(page, /^Later$/)) await sleep(900);
  }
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
  const won = await page.evaluate(() => /Dare won: No Mercy Prep/.test(document.body.innerText));
  if (!won) continue; // the plate was not Clean enough: try again
  // the plate is cooked: take it to the table, collect the cash, and let the customer go: the level is over after its one order
  await clickButton(page, /^Continue$/);
  await sleep(900);
  if (/ORDER READY/i.test(await page.evaluate(() => document.body.innerText))) {
    await clickButton(page, /^Serve to /);
    await sleep(900);
  }
  for (let k = 0; k < 10 && !seen; k++) {
    // the Level Complete card shows for a few seconds by itself: look for it every moment
    for (let w = 0; w < 6 && !seen; w++) {
      seen = await page.evaluate(() => {
        const card = [...document.querySelectorAll("[data-testid], [role=dialog]")].find(
          (e) =>
            /Dare won: No Mercy Prep · \+25 Reputation/.test(e.textContent ?? "") &&
            !/Dare Completed/.test(e.textContent ?? ""),
        );
        if (!card) return null;
        // the size of every note line on the card (each leaf holding text): the project's rule is 12 px or more for secondary lines
        const sizes = [...card.querySelectorAll("*")]
          .filter((e) => e.children.length === 0 && (e.textContent ?? "").trim().length > 12)
          .map((e) => ({
            t: e.textContent.trim().slice(0, 28),
            px: parseFloat(getComputedStyle(e).fontSize),
          }));
        return { text: card.textContent.replace(/\s+/g, " ").slice(0, 500), sizes };
      });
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
await shot(page, "dare-day-end");
check(
  "1 the level-over card says the dare won with what it paid (+25 Reputation)",
  !!seen && /Dare won: No Mercy Prep · \+25 Reputation/.test(seen.text),
  seen,
);
// the notes are in the card's existing note style (the story lines of Batch 5 use the same list): none below the project's 12 px for secondary lines
check(
  "1b every note line on the Level Complete card is 12 px or larger",
  !!seen && seen.sizes.length >= 2 && seen.sizes.every((z) => z.px >= 12),
  seen?.sizes,
);
// (the card's own notes, read while it was up: the dare is the first)
check(
  "2 the dare line comes first among the card's notes",
  !!seen && /^⚔️ Dare won: No Mercy Prep · \+25 Reputation/.test(seen.text),
  seen?.text.slice(0, 120),
);
// after the level card, the dare's own card follows
await page.evaluate(() => {
  window.__cel = [];
  new MutationObserver(() => {
    for (const e of document.querySelectorAll("[data-celebration]")) {
      const k = e.getAttribute("data-celebration");
      if (!window.__cel.includes(k)) window.__cel.push(k);
    }
  }).observe(document.body, { childList: true, subtree: true });
});
let card = null;
for (let i = 0; i < 16 && !card; i++) {
  card = await page.evaluate(
    () => document.querySelector('[data-celebration="dare"]')?.textContent ?? null,
  );
  if (card) break;
  // a card of another kind (a title, a rank) comes first: close it with its own button
  const other = await page.evaluate(() => {
    const c = document.querySelector("[data-celebration]");
    const b = c ? [...c.querySelectorAll("button")].find((x) => !x.disabled) : null;
    if (!b) return null;
    b.click();
    return `${c.getAttribute("data-celebration")}:${b.textContent.trim()}`;
  });
  if (other) {
    console.log("closed card", other);
    await sleep(1300);
    continue;
  }
  // (leave the service floor the way a player does: collect, wipe, Next Customer / Back to Kitchen, then close what comes)
  if (!(await clickButton(page, /^(Next Customer|Back to Kitchen)$/)))
    if (!(await click(page, /^(Continue|Close|Later|Collect|Got it|Done|OK)/)))
      await sweepCash(page);
  await sleep(1300);
}
console.log("celebrations seen:", await page.evaluate(() => window.__cel));
if (!card)
  console.log(
    "END TEXT:",
    (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, " ").slice(0, 400),
  );
check(
  "3 the dare's own card follows the level card",
  !!card && /Dare Completed/.test(card) && /No Mercy Prep/.test(card),
  card,
);
const errs = logs.filter((l) => /error/i.test(l) && !/favicon|Failed to load resource/i.test(l));
check("4 no console errors", errs.length === 0, errs.slice(0, 3));
await browser.close();
const bad = results.filter((r) => !r.ok);
console.log(bad.length ? `FAILED: ${bad.map((b) => b.id).join(", ")}` : "ALL PASS");
process.exit(bad.length ? 1 : 0);
