/**
 * THE PRE-SERVICE CHECK'S LOOK (developer 2026-12-26, their mock-up: "improve the preservice list properly like this"): the sheet opened for real in four states at every size.
 *   supplies  Level 22, no tableware bought: supplies block, food is short       day    Level 21 opens the day: the six status tiles, chores, tickets
 *   first     Level 10, the first tools and food to buy                          ready  Level 21 opens the day with everything bought (mid-day a ready service shows no sheet): Open restaurant
 *  P1 the card is whole in the window; its painted header, plank, day tag and every picture load; the title is on the plank, not cut
 *  P2 Back and the main button are whole, 48 px or more, and nothing lies on them
 *  P3 every list row: words not cut and not over each other, a bar with "have/need" where there is a number, then a tick or a button of 48 px or more
 *  P4 no sideways scroll; every kind of missing row's button opens the Market on its item, and the way back is one tap
 *  P5 no errors
 * Run: KC_YOUTUBE_STANDIN=1 node tools/e2e/precheckcard.mjs   (KC_SIZES=390x844,320x568  KC_CASES=supplies,ready pick)   Pictures: out/precheckcard-<size>-<case>[-end].png
 */
import fs from "node:fs";
import {
  launch,
  boot,
  seedSave,
  shot,
  sleep,
  MOVED_IN_BUSINESS,
  PAIGE_QUIET,
  REQUIRED_PLAYS_DONE,
  ROUTINE_DONE_DAY_1,
} from "./harness.mjs";

let failed = 0;
const check = (id, ok, detail) => {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const SIZES = (process.env.KC_SIZES || "390x844,320x568,360x640,768x1024,844x390,1280x720,1916x905")
  .split(",")
  .map((s) => s.split("x").map(Number));
const CASES = (process.env.KC_CASES || "supplies,day,first,ready").split(",");
const { browser, page, logs } = await launch();

const units = (ids, n) => Object.fromEntries(ids.map((id) => [id, { units: n, costBasis: 100 }]));
const EVERY_SUPPLY = fs
  .readdirSync(new URL("../../public/business/supplies/", import.meta.url))
  .map((n) => n.replace(".webp", ""));
/** What the morning of Level 21 cooks with: read from its own sheet, so a changed menu never leaves this case short. */
let foods = null;
const saveFor = (name) => {
  const n = { supplies: 22, day: 21, first: 10, ready: 21 }[name];
  const b = {
    ...MOVED_IN_BUSINESS,
    ...REQUIRED_PLAYS_DONE,
    ...ROUTINE_DONE_DAY_1,
    assistant: PAIGE_QUIET,
    staff: { hiredRoles: ["server", "cashier"] },
    restaurantStaff: { specialists: ["mexican-chef"] },
  };
  if (name === "first") b.supplies = { stock: {} };
  if (name === "supplies") {
    // the day opened at Level 21: today's sauce and car park are done
    b.sauceStation = { doneDay: 11 };
    b.carPark = { doneDay: 11 };
    b.restaurantDay = {
      day: 11,
      opened: true,
      servicesDone: 1,
      servicesPlanned: 3,
      closingDue: false,
      openingCredits: 0,
      openingLevel: 21,
    };
  }
  if (name === "ready") {
    b.supplies = { stock: units(EVERY_SUPPLY, 24) };
    b.inventory = Object.fromEntries(
      foods.map((id) => [id, { ingredientId: id, quantity: 9, unitCost: 100, purchaseDay: 1 }]),
    );
  }
  return seedSave({
    credits: 60_000,
    business: b,
    levelProgress: {
      currentLevelId: `level-${n}`,
      highestUnlockedLevelId: `level-${n}`,
      completedLevelIds: Array.from({ length: n - 1 }, (_, i) => `level-${i + 1}`),
      campaignVersion: 4,
    },
    story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
  });
};
const openCheck = async () => {
  for (let i = 0; i < 12; i++) {
    const open = await page.evaluate(() => {
      if (document.querySelector('[data-testid="pre-service-check"]')) return true;
      [...document.querySelectorAll("button")]
        .find((x) => /^Open for service$/.test((x.textContent ?? "").trim()))
        ?.click();
      return false;
    });
    if (open) return true;
    await sleep(500);
  }
  return false;
};

const faults = () =>
  page.evaluate(() => {
    const out = { card: [], foot: [], rows: [], side: [] };
    const card = document.querySelector('[data-testid="psc-card"]');
    if (!card) return { ...out, card: ["no card"] };
    const r = card.getBoundingClientRect();
    if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1)
      out.card.push(`outside ${[r.left, r.top, r.right, r.bottom].map(Math.round)}`);
    for (const s of [".psc-plank img", ".psc-title", ".psc-day"])
      if (!card.querySelector(s)) out.card.push(`no ${s}`);
    for (const i of card.querySelectorAll("img"))
      if (i.loading !== "lazy" && (!i.complete || !i.naturalWidth) && i.getClientRects().length)
        out.card.push(`picture ${i.src.split("/").at(-1)}`);
    const title = card.querySelector(".psc-title");
    const plank = card.querySelector(".psc-plank")?.getBoundingClientRect();
    if (title && plank) {
      const range = document.createRange();
      range.selectNodeContents(title);
      const t = range.getBoundingClientRect();
      if (t.left < plank.left + 4 || t.right > plank.right - 4)
        out.card.push("title off the plank");
      const day = card.querySelector(".psc-day").getBoundingClientRect();
      if (
        day.right > plank.left &&
        day.left < plank.right &&
        day.bottom > plank.top + 2 &&
        day.top < plank.bottom - 2
      )
        out.card.push("the day tag lies on the plank");
    }
    const over = (b, p) => {
      const q = b.getBoundingClientRect();
      if (q.top < p.top - 1 || q.bottom > p.bottom + 1) return null; // scrolled away
      const el = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
      return el && !b.contains(el) ? el.tagName : null;
    };
    for (const b of card.querySelectorAll(".psc-foot button")) {
      const q = b.getBoundingClientRect();
      if (q.height < 47.5 || q.width < 47.5) out.foot.push(`small ${b.textContent.trim()}`);
      if (q.bottom > r.bottom || q.right > r.right || q.left < r.left)
        out.foot.push("off the card");
      if (b.scrollWidth > b.clientWidth + 2) out.foot.push(`cut ${b.textContent.trim()}`);
      if (over(b, r)) out.foot.push(`covered ${b.textContent.trim()}`);
    }
    // a tile's words never run under its tick or ! mark
    for (const tile of card.querySelectorAll(".psc-tile")) {
      const m = tile.querySelector(".psc-tile-mark").getBoundingClientRect();
      const walk = document.createTreeWalker(tile, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        if (n.parentElement.closest(".psc-tile-mark") || !n.textContent.trim()) continue;
        const range = document.createRange();
        range.selectNodeContents(n);
        for (const t of range.getClientRects())
          if (
            t.right > m.left + 1 &&
            t.left < m.right &&
            t.bottom > m.top + 2 &&
            t.top < m.bottom - 2
          )
            out.rows.push(`tile words under the mark: ${n.textContent.trim()}`);
      }
    }
    const list = card.querySelector(".psc-scroll");
    if (list.scrollWidth > list.clientWidth + 1) out.side.push("the list scrolls sideways");
    if (document.documentElement.scrollWidth > innerWidth + 1)
      out.side.push("the page scrolls sideways");
    for (const row of card.querySelectorAll(".psc-row")) {
      if (!row.getClientRects().length) continue;
      const q = row.getBoundingClientRect();
      const id = row.querySelector(".psc-name")?.textContent.trim().slice(0, 22) ?? "?";
      const parts = [".psc-words", ".psc-bar", ".psc-end"]
        .map((s) => row.querySelector(s))
        .filter(Boolean);
      const boxes = parts
        .filter((p) => p.getClientRects().length)
        .map((p) => p.getBoundingClientRect());
      for (const [i, a] of boxes.entries()) {
        if (
          a.left < q.left - 1 ||
          a.right > q.right + 1 ||
          a.top < q.top - 1 ||
          a.bottom > q.bottom + 1
        )
          out.rows.push(`${id}: a part leaves the row`);
        for (const c of boxes.slice(i + 1))
          if (
            a.right > c.left + 1 &&
            c.right > a.left + 1 &&
            a.bottom > c.top + 1 &&
            c.bottom > a.top + 1
          )
            out.rows.push(`${id}: parts overlap`);
      }
      for (const w of row.querySelectorAll(".psc-name, .psc-sub, button"))
        // (the i button's 48 px touch area reaches 13 px past its small coin)
        if (w.scrollWidth > w.clientWidth + (w.querySelector("button") ? 14 : 2))
          out.rows.push(`${id}: cut "${w.textContent.trim().slice(0, 30)}"`);
      const b = row.querySelector(".psc-end button");
      if (b && b.getBoundingClientRect().height < 47.5) out.rows.push(`${id}: small button`);
      if (row.querySelector(".psc-bar") && !/\d/.test(row.querySelector(".psc-bar").textContent))
        out.rows.push(`${id}: a bar with no number`);
      if (!row.querySelector(".psc-end")) out.rows.push(`${id}: no tick or button`);
    }
    return out;
  });

for (const [w, h] of SIZES)
  for (const name of CASES) {
    const at = `${w}x${h} ${name}`;
    await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
    if (name === "ready" && !foods) {
      await boot(page, saveFor("day"));
      await openCheck();
      await sleep(500);
      foods = await page.evaluate(() =>
        [...document.querySelectorAll("[data-psc-ingredient]")].map((r) => r.dataset.pscIngredient),
      );
    }
    await boot(page, saveFor(name));
    if (!(await openCheck())) {
      check(`P1 ${at}`, false, "the check did not open");
      continue;
    }
    // (the pictures arrive after the sheet on a slow start; one that never comes is a fault below)
    await page
      .waitForFunction(
        () =>
          [...document.querySelectorAll('[data-testid="psc-card"] img')].every(
            (i) => i.loading === "lazy" || (i.complete && i.naturalWidth),
          ),
        { timeout: 6000 },
      )
      .catch(() => {});
    await sleep(500);
    await shot(page, `precheckcard-${w}x${h}-${name}`);
    const f = await faults();
    const rows = await page.evaluate(() => document.querySelectorAll(".psc-row").length);
    check(`P1 ${at}`, f.card.length === 0, f.card);
    check(`P2 ${at}`, f.foot.length === 0, f.foot);
    check(`P3 ${at}`, rows > 0 && f.rows.length === 0, { rows, f: f.rows.slice(0, 6) });
    const go = await page.evaluate(() => {
      const b = document.querySelector('[data-testid="psc-start"]');
      return {
        text: b?.textContent.trim(),
        waits: b?.getAttribute("aria-disabled") === "true",
        lines: Math.round((b?.getBoundingClientRect().height ?? 0) / 52),
      };
    });
    check(
      `P2 ${at} the main button says what it does, on one line`,
      go.lines === 1 &&
        (name === "ready" ? /Open restaurant$/.test(go.text) && !go.waits : go.waits),
      go,
    );
    check(`P4 ${at}`, f.side.length === 0, f.side);
    for (const [i, k] of [0.5, 1].entries()) {
      await page.evaluate((k) => {
        const s =
          document.querySelector(".psc-scroll") ??
          document.querySelector('[data-testid="pre-service-check"] .overflow-y-auto');
        s.scrollTop = (s.scrollHeight - s.clientHeight) * k;
      }, k);
      await sleep(250);
      await shot(page, `precheckcard-${w}x${h}-${name}-${i ? "end" : "mid"}`);
    }
    if (w !== SIZES[0][0]) continue;
    // every kind of buy button leads to the Market on its own item, and the pill leads back to the sheet
    const KINDS = {
      supplies: ["data-psc-ingredient", "data-psc-supply", "data-bottle"],
      first: ["data-psc-ingredient", "data-psc-tool"],
    };
    for (const kind of KINDS[name] ?? []) {
      const id = await page.evaluate((k) => {
        const row = [...document.querySelectorAll(`.psc-row[${k}]`)].find((r) =>
          r.querySelector(".psc-buy"),
        );
        row?.querySelector(".psc-buy").click();
        return row?.getAttribute(k) ?? null;
      }, kind);
      await sleep(1000);
      const market = await page.evaluate(
        (x) =>
          !!document.querySelector('[data-testid="psc-back"]') &&
          (!!document.querySelector(`[data-supply="${x}"], [data-ingredient="${x}"]`) ||
            // (money to spare: the food comes from the three-day list, stockDays.ts)
            /3 days/.test(document.body.innerText)),
        id,
      );
      await page.evaluate(() => document.querySelector('[data-testid="psc-back"]')?.click());
      await sleep(900);
      const back = await page.evaluate(() => !!document.querySelector('[data-testid="psc-card"]'));
      check(`P4 ${at} ${kind} button -> the Market -> back`, !!id && market && back, {
        id,
        market,
        back,
      });
    }
  }
const errors = logs.filter((l) => /error/i.test(l) && !/favicon|ERR_|404/.test(l));
check("P5 no errors", errors.length === 0, errors.slice(0, 3));
await browser.close();
console.log(failed ? `${failed} FAILED` : "ALL PASS");
process.exit(failed ? 1 : 0);
