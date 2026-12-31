// The "Before You Open" card (developer 2026-12-26, their mock-up "design these cards exactly like this and when there are multiple minigames, make space for it"),
// restaurant build, real browser: one game, a delivery (one locked), five games with the Prep Cook, one required game, and every required game at once, in four windows.
//   GC1 the ribbon, clipboard, laurels, close button, big picture and every game's own picture are there and loaded; no picture is a typed emoji
//   GC2 all the words are whole: nothing cut in a row, a button or the ribbon
//   GC3 every button is at least 48 px (the ⓘ too), no sideways scroll, nothing lies over anything else
//   GC4 the card is on one screen when it can be, else it scrolls from the clipboard down to "Not Now"
//   GC5 one game is one row; more games stand in columns on a wide window and one under the other upright
//   GC6 the red button closes it; no console errors
// One size: KC_SIZE=390x844. Screenshots: out/gatecard-<case>-<size>.png. Exits 1 on any failure.
import {
  MOVED_IN_BUSINESS,
  REQUIRED_PLAYS_DONE,
  ROUTINE_DONE_DAY_1,
  launch,
  boot,
  seedSave,
  sleep,
  openShortcut,
  shot,
} from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push(ok);
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, ok ? "" : JSON.stringify(detail));
};
const FOOD = ["tomato", "carrot", "lettuce", "apple", "onion", "basil"];
const food = {
  fridgeSort: {
    crate: FOOD,
    counts: { tomato: 2, carrot: 2, lettuce: 1, apple: 1, onion: 1, basil: 1 },
    seed: 1,
  },
};
const supplies = {
  stockroomSort: { crate: ["tongs", "ladles", "whisks"].map((id) => ({ id, sets: 1 })), seed: 1 },
};
const saveAt = (n, business) =>
  seedSave({
    credits: 500_000,
    business: {
      ...MOVED_IN_BUSINESS,
      inventory: Object.fromEntries(
        FOOD.map((id) => [id, { ingredientId: id, quantity: 8, unitCost: 100, purchaseDay: 1 }]),
      ),
      staff: { hiredRoles: ["server", "cashier", "line-cook", "head-chef", "manager"] },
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
const done = { ...REQUIRED_PLAYS_DONE, ...ROUTINE_DONE_DAY_1 };
const CASES = {
  one: [saveAt(10, { ...done, ...supplies }), "Finish the delivery first"],
  delivery: [saveAt(10, { ...done, ...food }), "Finish the delivery first"],
  many: [saveAt(32, { ...REQUIRED_PLAYS_DONE, ...food, ...supplies }), "Finish the delivery first"],
  mustone: [
    saveAt(14, {
      ...done,
      firstPlays: REQUIRED_PLAYS_DONE.firstPlays.filter((x) => x !== "kitchen-dispatch"),
    }),
    "Play this first",
  ],
  // (its first step is the day's delivery, a game this save has played, so the card does not say "Play this first")
  mustall: [saveAt(15, { ...food, ...supplies, firstPlays: [] }), "Finish these first"],
};
const SIZES = (
  process.env.KC_SIZE ? [process.env.KC_SIZE] : ["390x844", "320x568", "844x390", "1520x760"]
).map((s) => s.split("x").map(Number));

const { browser, page, logs } = await launch();
for (const [w, h] of SIZES)
  for (const [name, [save, title]] of Object.entries(CASES)) {
    const at = `${name} ${w}x${h}`;
    await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
    await boot(page, save);
    await openShortcut(page, "kitchen");
    await sleep(900);
    await page.evaluate(() =>
      [...document.querySelectorAll("button")]
        .find((x) => /^Open for service$/.test((x.textContent ?? "").trim()))
        ?.click(),
    );
    await page.waitForSelector('[data-testid="service-gate"]', { timeout: 6000 }).catch(() => {});
    await sleep(700);
    const m = await page.evaluate(() => {
      const gate = document.querySelector('[data-testid="service-gate"]');
      if (!gate) return null;
      const box = (el) => el.getBoundingClientRect();
      const rows = [...gate.querySelectorAll('[data-testid^="flow-step-"]')];
      const imgs = [...gate.querySelectorAll(".rt-card img")];
      const cut = (el) => el.scrollWidth > el.clientWidth + 1;
      const boxes = [
        ...gate.querySelectorAll(
          ".rt-head, .rt-hero, .rt-row, .rt-help button, .rt-buttons button",
        ),
      ];
      const over = [];
      boxes.forEach((a, i) =>
        boxes.slice(i + 1).forEach((b) => {
          const p = box(a),
            q = box(b);
          if (
            p.left < q.right - 1 &&
            q.left < p.right - 1 &&
            p.top < q.bottom - 1 &&
            q.top < p.bottom - 1
          )
            over.push(`${a.className.slice(-24)} / ${b.className.slice(-24)}`);
        }),
      );
      gate.scrollTop = 0;
      const top = box(gate.querySelector(".rt-clip")).top;
      const fits = gate.scrollHeight <= gate.clientHeight + 1;
      gate.scrollTop = gate.scrollHeight;
      const bottom = box(gate.querySelector('[data-testid="gate-close"]')).bottom;
      gate.scrollTop = 0;
      const scale = box(gate).width / gate.offsetWidth;
      return {
        title: gate.querySelector('[data-testid="gate-title"]')?.textContent.trim(),
        rows: rows.length,
        columns: new Set(rows.map((r) => Math.round(box(r).left))).size,
        pics: rows.filter((r) => r.querySelector("img[data-step-pic]")).length,
        dress: ["rt-clip", "rt-laurel", "rt-ribbon", "rt-close", "rt-hero-pic"].filter(
          (c) => !gate.querySelector(`.${c}`),
        ),
        broken: imgs.filter((i) => !i.naturalWidth).map((i) => i.src),
        cut: [
          ...gate.querySelectorAll(
            ".rt-title, .rt-name, .rt-detail, .rt-hero-title, .rt-hero-sub, .rt-card button",
          ),
        ]
          .filter(cut)
          .map((e) => e.textContent.trim().slice(0, 40)),
        small: [...gate.querySelectorAll("button")]
          .filter((b) => box(b).height < 47.5 * Math.min(1, scale))
          .map((b) => `${b.dataset.testid ?? b.ariaLabel} ${Math.round(box(b).height)}`),
        sideways: document.documentElement.scrollWidth > innerWidth + 1,
        over,
        top,
        bottom,
        fits,
      };
    });
    await shot(page, `gatecard-${name}-${w}x${h}`);
    if (!m) {
      check(`GC0 ${at}: the card opens`, false, null);
      continue;
    }
    check(
      `GC1 ${at}: "${title}", all its pictures`,
      m.title === title && !m.dress.length && !m.broken.length && m.pics === m.rows && m.rows > 0,
      m,
    );
    check(`GC2 ${at}: whole words`, !m.cut.length, m.cut);
    check(
      `GC3 ${at}: 48 px, no sideways scroll, no overlap`,
      !m.small.length && !m.sideways && !m.over.length,
      m,
    );
    check(
      `GC4 ${at}: ${m.fits ? "on one screen" : "scrolls to its end"}`,
      m.top >= -1 && m.bottom <= h + 1,
      m,
    );
    check(
      `GC5 ${at}: ${m.rows} row(s) in ${m.columns} column(s)`,
      w > h
        ? m.rows === 1
          ? m.columns === 1
          : h < 520 && m.rows !== 2 && m.rows !== 4
            ? m.columns === 3
            : m.columns === (m.rows % 2 ? 3 : 2) // (an odd last one stands in the middle)
        : m.columns === 1,
      m,
    );
    await page.evaluate(() => document.querySelector('[data-testid="gate-x"]')?.click());
    await sleep(300);
    if (await page.evaluate(() => !!document.querySelector('[data-testid="service-gate"]')))
      check(`GC6 ${at}: the red button closes it`, false, null);
  }
const errors = logs.filter((l) => /^(error|pageerror)/.test(l));
check("GC6 it closes, no console errors", errors.length === 0, errors.slice(0, 3));
await browser.close();
const failed = results.filter((ok) => !ok).length;
console.log(failed ? `\n${failed} FAILED` : "\nALL PASS");
process.exit(failed ? 1 : 0);
