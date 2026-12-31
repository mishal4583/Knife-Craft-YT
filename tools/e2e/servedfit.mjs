// THE SERVED CARD FITS EVERY FRAME (developer 2026-12-16, a YouTube test-suite screenshot at about 890 x 500: the Served card scrolled, with a bar, and its last line
// was cut off). Restaurant build, real browser, YouTube stand-in. After Serve the card is opened at each size below (the window is resized with the card up) and:
//   V1 the card (and the chef's hat on top of it) is inside the window, whole
//   V2 the card does not scroll (scrollHeight <= clientHeight) and nothing inside it is cut off at the bottom, EXCEPT on a window too short for the card at 85 % (a phone on its side),
//      where it keeps a tappable size and scrolls inside the frame (no bar is drawn)
//   V3 every button in it is inside the window and at least 40 px on its shorter side (the aspect test's A3; 48 px at natural size, 85 % at the most a card is shrunk)
//   V4 no scrollbar is drawn anywhere (scrollbar-width none), no sideways scroll
//   V5 no console errors
//   V6 nothing in the card lies over anything else in it: each word, picture and button is what a tap on its middle meets, the buttons come after the money lines, and the room's
//      "Tap or swipe the cash" line is clear of the card (developer 2026-12-25, a 1916 x 905 screenshot: the buttons stood on the dish)
// Run: KC_YOUTUBE_STANDIN=1 KC_URL=http://localhost:4173/ node tools/e2e/servedfit.mjs   (against `npx vite preview --port 4173 --strictPort`)
import fs from "node:fs";
import { launch, boot, seedSave, MOVED_IN_BUSINESS, clickButton, sleep, shot } from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const { browser, page, logs } = await launch();
const ledgerSum = (s) => s.economyLedger.reduce((t, e) => t + e.amount, 0);

const ingredientIds = [
  ...fs
    .readFileSync(new URL("../../src/game/definitions.ts", import.meta.url), "utf8")
    .matchAll(/^\s{2}"?([a-z][a-z-]*)"?: \{\s*$/gm),
].map((m) => m[1]);
const FOOD = Object.fromEntries(
  ingredientIds.map((id) => [id, { ingredientId: id, quantity: 12, unitCost: 0, purchaseDay: 1 }]),
);
const SUPPLY_IDS = [
  ...fs
    .readFileSync(new URL("../../src/game/business/businessSupplies.ts", import.meta.url), "utf8")
    .split("export type SupplyId =")[1]
    .split(";")[0]
    .matchAll(/\|\s*"([a-z-]+)"/g),
].map((m) => m[1]);
const saveAt = (seedLevel, { supplies = SUPPLY_IDS, cleanliness } = {}) =>
  seedSave({
    business: {
      ...MOVED_IN_BUSINESS,
      inventory: FOOD,
      supplies: {
        stock: Object.fromEntries(supplies.map((id) => [id, { units: 60, costBasis: 100 }])),
      },
      restaurantStaff: {
        specialists: ["mexican-chef", "indian-chef", "mediterranean-chef", "asian-chef"],
      },
      staff: {
        hiredRoles: ["prep-cook", "server", "cashier", "line-cook", "head-chef", "manager"],
      },
      ...(cleanliness ? { cleanliness } : {}),
    },
    credits: 50_000,
    levelProgress: {
      currentLevelId: `level-${seedLevel}`,
      highestUnlockedLevelId: `level-${seedLevel}`,
      completedLevelIds: Array.from({ length: seedLevel - 1 }, (_, i) => `level-${i + 1}`),
    },
    story: { introDone: true, milestoneMask: 4095, finaleSeen: false },
  });
async function openForService(pass = true) {
  await page.evaluate(() =>
    [...document.querySelectorAll("nav button")]
      .find((x) => x.textContent.includes("Kitchen"))
      ?.click(),
  );
  await sleep(500);
  await clickButton(page, /^Open for service$/);
  await sleep(900);
  // Repaired 2026-12-05: the Kitchen's Open can lead on through the gate card's chores ("Prep Cook does ..."), the sheet's start button, a Buy line or the dare card, so press
  // whatever leads on until the cutting offers "Prep Cook cuts it" (as dining.mjs does).
  for (let i = 0; i < 16; i++) {
    // pass = false (K3): stop at the Pre-Service Check itself, whose opening chores are what is measured
    const ready = await page.evaluate(
      (pass) =>
        pass
          ? [...document.querySelectorAll("button")].some((x) =>
              /Prep Cook cuts it/.test(x.textContent),
            )
          : !!document.querySelector('[data-testid="pre-service-check"]'),
      pass,
    );
    if (ready) break;
    await page.evaluate((pass) => {
      const all = [...document.querySelectorAll("button")];
      for (const re of [
        /^Later$/i, // Paige's "Achievement rewards are waiting" on a deep seed
        /Prep Cook does/i,
        ...(pass ? [/(Open restaurant|Start service)$/i, /^Buy · \$/i] : []),
        /^Not today$/i,
        /^Open for service$/i,
      ]) {
        const b = all.find((x) => re.test(x.textContent.trim()) && !x.disabled);
        if (b) return b.click();
      }
    }, pass);
    await sleep(700);
  }
}
async function startService() {
  if (await page.evaluate(() => !!document.querySelector('[data-testid="pre-service-check"]'))) {
    await clickButton(
      page,
      /^((?:OPEN THE RESTAURANT|🚪 Open restaurant)|(?:START SERVICE|🔥 Start service))$/,
    );
    await sleep(800);
  }
}
const q = (sel) => page.evaluate((s) => !!document.querySelector(s), sel);
const SIZES = [
  [890, 500],
  [844, 390],
  [740, 360],
  [640, 360],
  [568, 320],
  [1024, 600],
  [1280, 720],
  [1920, 540],
  [1366, 768],
  [1916, 905],
  [1440, 900],
];
try {
  await boot(page, saveAt(32));
  await openForService();
  await startService();
  await sleep(3500);
  await clickButton(page, /Prep Cook cuts it/);
  await sleep(3200);
  await clickButton(page, /^Serve to /);
  for (let i = 0; i < 50; i++) {
    await sleep(250);
    if (
      (await q('[data-testid="dining-cash-view"] [data-testid="table-cash-pile"]')) &&
      !(await q('[data-testid="service-floor"]'))
    )
      break;
  }
  await sleep(500);
  const bad = [];
  // With the menu guest's button, then without it, as on a day with no menu guest: the shorter card is the one whose buttons climbed over the dish
  for (const [w, h, two] of [...SIZES, ...SIZES.map(([w, h]) => [w, h, true])]) {
    await page.evaluate((two) => {
      const b = [...document.querySelectorAll('[data-testid="served-actions"] > button')].find(
        (x) => /Menu guest/.test(x.textContent),
      );
      if (b) b.style.display = two ? "none" : "";
    }, !!two);
    await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
    await sleep(900);
    const m = await page.evaluate(() => {
      const card = document.querySelector(".sv-card");
      if (!card) return { none: true };
      const r = (card.closest(".sv-wrap") ?? card).getBoundingClientRect(); // (the frame; only what is inside it scrolls)
      const hat = document.querySelector(".sv-wrap .cd-hat")?.getBoundingClientRect();
      const top = Math.min(r.top, hat ? hat.top : r.top);
      const wrap = card.closest(".sv-wrap") ?? card;
      // what a closed "Settlement breakdown" holds is not drawn, though it still has a box
      const folded = (el) => !!el.closest("details:not([open])") && !el.closest("summary");
      const btns = [...card.querySelectorAll("button")]
        .map((b) => b.getBoundingClientRect())
        .filter((x) => x.width > 0 && x.height > 0);
      const closeBtn = document
        .querySelector('[data-testid="served-close"]')
        ?.getBoundingClientRect();
      const inside = (x) =>
        x.left >= -1 && x.right <= innerWidth + 1 && x.top >= -1 && x.bottom <= innerHeight + 1;
      // a child cut off at the card's own bottom edge
      const cut =
        !wrap.hasAttribute("data-fit-scroll") &&
        [...card.querySelectorAll("*")].some((el) => {
          const e = el.getBoundingClientRect();
          return !folded(el) && e.height > 0 && e.bottom > r.bottom + 2;
        });
      return {
        fit: wrap.style.getPropertyValue("--fit") || "1",
        card: [r.left, top, r.right, r.bottom].map(Math.round),
        cardInWindow:
          r.left >= -1 && r.right <= innerWidth + 1 && top >= -1 && r.bottom <= innerHeight + 1,
        scrolls: card.scrollHeight > card.clientHeight + 1 && !wrap.hasAttribute("data-fit-scroll"),
        cut,
        // in the scrolling floor mode the lower buttons are reached by scrolling inside the card: judged sideways only
        btnsInside:
          (wrap.hasAttribute("data-fit-scroll")
            ? btns.every((x) => x.left >= -1 && x.right <= innerWidth + 1)
            : btns.every(inside)) &&
          (!closeBtn || inside(closeBtn)),
        minBtn: Math.round(Math.min(...btns.map((x) => Math.min(x.width, x.height)))),
        covered: (() => {
          const out = [];
          const hint = document
            .querySelector('[data-testid="dining-cash-hint"]')
            ?.getBoundingClientRect();
          if (
            hint?.height &&
            hint.right > r.left &&
            hint.left < r.right &&
            hint.bottom > r.top &&
            hint.top < r.bottom
          )
            out.push("the room's hint line");
          // (a card that scrolls has its bar pinned over what scrolls past, on purpose)
          if (wrap.hasAttribute("data-fit-scroll")) return out;
          const b = card.querySelector('[data-testid="served-actions"]').getBoundingClientRect();
          for (const el of card.querySelectorAll(
            "p, img.sv-img, [data-testid=wallet-pill], summary",
          )) {
            const e = el.getBoundingClientRect();
            if (
              !folded(el) &&
              !el.closest('[data-testid="served-actions"]') &&
              e.height > 0 &&
              e.bottom > b.top + 2
            )
              out.push(el.getAttribute("data-testid") ?? el.className.toString().slice(0, 24));
          }
          return out;
        })(),
        sideways: document.documentElement.scrollWidth > innerWidth + 1,
      };
    });
    if (m.none) {
      bad.push({ w, h, why: "no Served card" });
      continue;
    }
    const why = [];
    if (!m.cardInWindow) why.push(`card outside window ${JSON.stringify(m.card)}`);
    if (m.scrolls) why.push("card scrolls");
    if (m.cut) why.push("something cut off at the bottom");
    if (!m.btnsInside) why.push("a button outside the window");
    if (m.minBtn < 40) why.push(`a button only ${m.minBtn}px (scale ${m.fit})`);
    if (m.covered.length) why.push(`covered: ${m.covered.join(", ")}`);
    if (m.sideways) why.push("sideways scroll");
    if (why.length) bad.push({ w, h, two: !!two, fit: m.fit, why });
    if ([890, 844, 1916, 1024].includes(w))
      await shot(page, `servedfit-${w}x${h}${two ? "-two" : ""}`);
  }
  check(
    "V1-V4, V6 the Served card fits whole, unscrolled, nothing over anything, at every size",
    bad.length === 0,
    bad,
  );
  const bars = await page.evaluate(() => {
    const hasBar = (e) => {
      const cs = getComputedStyle(e);
      return (
        cs.scrollbarWidth !== "none" &&
        /(auto|scroll)/.test(cs.overflowY) &&
        e.scrollHeight > e.clientHeight + 1 &&
        e.offsetWidth - e.clientWidth > 0
      );
    };
    return [...document.querySelectorAll("*")].filter(hasBar).length;
  });
  check("V4b no element draws a scrollbar", bars === 0, { bars });
} catch (e) {
  check("V0 ran to the end", false, String(e).slice(0, 200));
}
check(
  "V5 no console errors",
  !logs.some((l) => /^\[?error/i.test(l)),
  logs.filter((l) => /error/i.test(l)).slice(0, 3),
);
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${failed ? failed + " FAILED" : "ALL PASS"}`);
await browser.close();
process.exit(failed ? 1 : 0);
