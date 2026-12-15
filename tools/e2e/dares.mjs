// Chef Pride, Phase 3b (developer 2026-11-23: optional daily dares), restaurant build:
//   1. from Level 6 the Kitchen's "View Details" carries a marker while today's dare is offered, and the details show the dare row with "Take the dare" / "Not today";
//   2. "Take the dare" saves it (business.chefRecord.challenge: accepted, today) and the row shows the ask (and the progress bar for a run dare); no money moves;
//   3. "Not today" hides the dare for the day (state declined), nothing else changes, and it stays hidden after a reload;
//   4. below Level 5 there is no dare, no marker (dares open at Level 5 since 2026-12-11; they opened at 6 before);
//   5. a taken run dare shows its line on the Knife Report (a win, or where the run ended) after a real plate, and a win is saved (daresWon);
//   6. the row fits 320x568, 390x844 and 1280x720: no sideways scroll, 48 px buttons; no console errors.
// Prints PASS/FAIL per check and exits 1 on any failure.
import {
  MOVED_IN_BUSINESS,
  launch,
  boot,
  seedSave,
  sleep,
  shot,
  readSave,
  clickButton,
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
const dismissGuide = () =>
  page.evaluate(() => {
    const g = document.querySelector('[data-testid="guide-card"]');
    [...(g?.querySelectorAll("button") ?? [])]
      .find((b) => /^Later$/.test(b.textContent.trim()))
      ?.click();
  });
const openDetails = async () => {
  await dismissGuide();
  await sleep(500);
  const open = await page.evaluate(
    () =>
      document
        .querySelector('[aria-controls="kitchen-order-details"]')
        ?.getAttribute("aria-expanded") === "true",
  );
  if (!open)
    await page.evaluate(() =>
      document.querySelector('[aria-controls="kitchen-order-details"]')?.click(),
    );
  await sleep(500);
};
const row = () =>
  page.evaluate(() => {
    const r = document.querySelector('[data-testid="kitchen-dare"]');
    const take = document
      .querySelector('[data-testid="kitchen-dare-take"]')
      ?.getBoundingClientRect();
    const no = document
      .querySelector('[data-testid="kitchen-dare-decline"]')
      ?.getBoundingClientRect();
    const box = r?.getBoundingClientRect();
    return r
      ? {
          dare: r.getAttribute("data-dare"),
          status: r.getAttribute("data-status"),
          text: r.innerText.replace(/\s+/g, " "),
          takeH: take ? Math.round(take.height) : null,
          noH: no ? Math.round(no.height) : null,
          progress: !!document.querySelector('[data-testid="kitchen-dare-progress"]'),
          inView: !!box && box.left >= 0 && box.right <= innerWidth,
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        }
      : null;
  });
const marker = () =>
  page.evaluate(() =>
    /⚔/.test(document.querySelector('[aria-controls="kitchen-order-details"]')?.textContent ?? ""),
  );

// ---- 1. offered ----
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
await boot(page, saveAt(9));
await sleep(1800);
await dismissGuide();
await sleep(500);
const mk = await marker();
await openDetails();
const offered = await row();
await shot(page, "dares-offered");
check(
  "1 Level 10: View Details carries the dare marker, and the details show the offered dare with two 48 px buttons",
  mk &&
    offered?.status === "offered" &&
    offered.takeH >= 47 &&
    offered.noH >= 47 &&
    /Take the dare/.test(offered.text) &&
    /Not today/.test(offered.text),
  { mk, offered },
);

// ---- 2. take ----
const walletBefore = (await readSave(page)).credits;
await click(page, /^Take the dare$/);
await sleep(900);
const afterTake = await row();
const saved = await readSave(page);
await shot(page, "dares-taken");
check(
  "2 'Take the dare' saves it as accepted for today, shows the ask, and moves no money",
  afterTake?.status === "accepted" &&
    saved.business.chefRecord?.challenge?.state === "accepted" &&
    saved.business.chefRecord.challenge.day === TODAY &&
    saved.credits === walletBefore &&
    !(await marker()),
  {
    afterTake,
    challenge: saved.business.chefRecord?.challenge,
    walletBefore,
    walletNow: saved.credits,
  },
);
const dareId = afterTake?.dare;

// ---- 3. not today ----
await boot(page, saveAt(9));
await sleep(1800);
await openDetails();
await click(page, /^Not today$/);
await sleep(900);
const declined = await row();
const s3 = await readSave(page);
await page.reload({ waitUntil: "networkidle0" });
await sleep(1800);
await openDetails();
const afterReload = await row();
check(
  "3 'Not today' hides the dare (state declined, today), and it stays hidden after a reload; nothing else changed",
  declined === null &&
    s3.business.chefRecord?.challenge?.state === "declined" &&
    afterReload === null &&
    s3.credits === walletBefore,
  { declined, challenge: s3.business.chefRecord?.challenge, afterReload },
);

// ---- 4. below Level 5 ----
// RULE CHANGE (developer 2026-12-11, retention Batch 2): dares open at Level 5 (was 6); saveAt(3) is a player about to play Level 4.
await boot(page, saveAt(3));
await sleep(1800);
await dismissGuide();
await openDetails();
check(
  "4 below Level 5 there is no dare and no marker",
  (await row()) === null && !(await marker()),
);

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

// the dare-won card (developer 2026-12-15, "the dare card cuts off ... as a single card"): ONE card holding the chef, the three rows, Paige's line and the button;
// nothing clipped (no inner scrolling, the button is on screen) and no separate Paige bubble or cutout stage. Run with VIEW=390x705 too (a phone's browser window).
const cardProbe = () =>
  page.evaluate(() => {
    const card = document.querySelector('[data-testid="dare-won-card"]');
    const box = card?.parentElement;
    const btn = card?.querySelector('[data-testid="dare-won-continue"]')?.getBoundingClientRect();
    const paige = card?.querySelector('[data-testid="celebration-paige"]');
    const last = document.querySelector('[data-testid="dare-won-ladder"]')?.getBoundingClientRect();
    return {
      single: !!card && !!paige && !!btn && !document.querySelector(".paige-speech"),
      noScroll: !!box && box.scrollHeight <= box.clientHeight + 1,
      onScreen: !!btn && btn.bottom <= innerHeight + 1 && !!last && last.top >= 0,
      btnH: btn ? Math.round(btn.height) : 0,
      paigeSays: /dare down/.test(paige?.textContent ?? ""),
    };
  });

// ---- 5. a taken run dare on a real plate ----
// "No Mercy Prep" at 4 of 5: the next Clean plate wins it; a weaker one breaks the run. Either way the Knife Report says so.
// (2026-11-29: it plays Level 7. Level 6's first play used to bring a planned Vegetable Avalanche (removed 2026-12-12; it now brings the Regular), after
// which this test's evenly spaced aim misses the strawberry's last slice; by hand the 12th cut and the dare line both work.)
const [VW, VH] = (process.env.VIEW ?? "390x844").split("x").map(Number);
await page.setViewport({ width: VW, height: VH, deviceScaleFactor: 1, hasTouch: true });
const RECIPE = "camp-latin-grapes-strawberry";
let report = null;
for (let attempt = 0; attempt < 2 && !report; attempt++) {
  await boot(
    page,
    saveAt(
      6,
      { chefRecord: { challenge: { day: TODAY, id: "no-mercy", state: "accepted", progress: 4 } } },
      RECIPE,
    ),
  );
  await sleep(2500);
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
  report = await page.evaluate(() => ({
    lines: [...document.querySelectorAll('[data-testid="knife-report-specials"] p')].map((p) =>
      p.textContent.trim(),
    ),
  }));
}
await shot(page, "dares-report");
const dareLine = report?.lines.find((l) => /^⚔ /.test(l)) ?? null;
check(
  "5a the Knife Report carries the dare line after a real plate (the win, or where the run ended)",
  !!dareLine && /(Dare won: No Mercy Prep!|Dare: the run ended at 4\. Try again\?)/.test(dareLine),
  report,
);
// DARE REWARD SHOWN (developer 2026-12-03, a player report: "nothing displays and no rewards are given when a dare is complete"): a win names what it pays
check(
  "5a2 a dare won names its reward on the Knife Report (+25 Reputation); a broken run says nothing of rewards",
  dareLine !== null &&
    (/^⚔ Dare won/.test(dareLine)
      ? /\+25 Reputation/.test(dareLine)
      : !/Reputation/.test(dareLine)),
  dareLine,
);
await click(page, /^(Continue|Serve|Next)/);
await sleep(1500);
const s5 = await readSave(page);
const ch = s5.business.chefRecord;
check(
  "5b the plate moved the dare in the save (won: daresWon 1; broken: back to 0 and still accepted)",
  ch?.challenge &&
    ((ch.challenge.state === "won" && ch.daresWon === 1) ||
      (ch.challenge.state === "accepted" &&
        ch.challenge.progress === 0 &&
        (ch.daresWon ?? 0) === 0)),
  ch,
);
// the dare card: when the plate won, the player is told on a card of its own after the service (what was won, what it paid; never money)
if (ch?.challenge?.state === "won") {
  let card = null;
  for (let i = 0; i < 12 && !card; i++) {
    card = await page.evaluate(
      () => document.querySelector('[data-celebration="dare"]')?.textContent ?? null,
    );
    if (!card) {
      await click(
        page,
        // "Keep going ›" is the celebration cards' own button: another card (a new chef title, a badge) can be queued ahead of the dare's card
        /^(Continue|Serve to|Next|Close|Later|Collect|Back to Kitchen|Got it|Done|OK|Keep going ›)/,
      );
      await sleep(1300);
    }
  }
  await shot(page, "dares-won-card");
  check(
    "5c a dare won shows its own card: the dare, +25 Reputation, the count of dares won, and no money",
    !!card &&
      /Dare Completed/.test(card) &&
      /No Mercy Prep/.test(card) &&
      /\+25 Reputation/.test(card) &&
      /1 dare won/.test(card) &&
      !/\$/.test(card),
    card,
  );
  const one = await cardProbe();
  // the card (developer 2026-12-07): the chef who gave the dare, the ribbon and three rows; Paige's bubble never covers a row (run with VIEW=320x568 and VIEW=1917x916 too)
  const fit = await page.evaluate(() => {
    const q = (s) => document.querySelector(s)?.getBoundingClientRect();
    const rows = q('[data-testid="celebration-lines"]');
    const bubble = q(".paige-speech");
    const chef = document.querySelector('[data-testid="dare-won-chef"] img');
    const hit =
      rows && bubble
        ? !(
            rows.right <= bubble.left ||
            bubble.right <= rows.left ||
            rows.bottom <= bubble.top ||
            bubble.bottom <= rows.top
          )
        : false;
    return {
      rows: !!rows,
      chef: !!chef && chef.naturalWidth > 0,
      ribbon: /Dare Completed/.test(
        document.querySelector('[data-testid="dare-won-heading"]')?.textContent ?? "",
      ),
      covered: hit,
      // every row is inside the card's own scroll box (nothing hidden under its edge)
      cut: (() => {
        const last = document
          .querySelector('[data-testid="dare-won-ladder"]')
          ?.getBoundingClientRect();
        const box = document
          .querySelector('[data-testid="dare-won-card"]')
          ?.parentElement?.getBoundingClientRect();
        return !last || !box || last.bottom > box.bottom + 1;
      })(),
      inside: !!rows && rows.left >= 0 && rows.right <= innerWidth && rows.top >= 0,
    };
  });
  await shot(page, `dares-won-${VW}`);
  // a small phone as well, in the same page (no reload: the touch flag stays)
  await page.setViewport({ width: 320, height: 568, deviceScaleFactor: 1, hasTouch: true });
  await sleep(800);
  const small = await page.evaluate(() => {
    const r = document.querySelector('[data-testid="celebration-lines"]')?.getBoundingClientRect();
    const b = document.querySelector(".paige-speech")?.getBoundingClientRect();
    return {
      rows: !!r,
      covered:
        !!r &&
        !!b &&
        !(r.right <= b.left || b.right <= r.left || r.bottom <= b.top || b.bottom <= r.top),
      // every row is inside the card's own scroll box (nothing hidden under its edge)
      cut: (() => {
        const last = document
          .querySelector('[data-testid="dare-won-ladder"]')
          ?.getBoundingClientRect();
        const box = document
          .querySelector('[data-testid="dare-won-card"]')
          ?.parentElement?.getBoundingClientRect();
        return !last || !box || last.bottom > box.bottom + 1;
      })(),
      inside: !!r && r.left >= 0 && r.right <= innerWidth,
    };
  });
  await shot(page, "dares-won-320");
  const smallOne = await cardProbe();
  fit.one = one;
  small.one = smallOne;
  const fits = [fit, small];
  check(
    "5d the dare-won card is ONE card (chef, ribbon, three rows, Paige's line and the Keep going button inside it), nothing clipped or scrolling, at this window size and at 320x568",
    fits.every(
      (f) =>
        f.rows &&
        (f.chef ?? true) &&
        (f.ribbon ?? true) &&
        !f.covered &&
        !f.cut &&
        f.inside &&
        f.one.single &&
        f.one.noScroll &&
        f.one.onScreen &&
        f.one.btnH >= 47 &&
        f.one.paigeSays,
    ),
    fits,
  );
} else
  console.log(
    "SKIP 5c: this run's plate did not win the dare (the card is covered by dare-reward-qa)",
  );

// ---- 6. fits ----
for (const [w, h] of [
  [320, 568],
  [360, 640],
  [390, 844],
  [430, 900],
  [768, 1024],
  [1280, 720],
]) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await boot(page, saveAt(9));
  await sleep(1800);
  await openDetails();
  const f = await row();
  await shot(page, `dares-fit-${w}`);
  check(
    `6 ${w}x${h}: the dare row is in view, 48 px buttons, no sideways scroll`,
    !!f && f.inView && f.overflow <= 0 && f.takeH >= 47 && f.noH >= 47,
    f,
  );
}
void dareId;

const errs = logs.filter((l) => /error/i.test(l) && !/favicon|Failed to load resource/i.test(l));
check("7 no console errors", errs.length === 0, errs.slice(0, 3));
await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(failed.length ? `\n${failed.length} FAILED` : "\nALL PASS");
process.exit(failed.length ? 1 : 0);
