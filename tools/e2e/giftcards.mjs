// The Daily Gift card and the Added card (src/components/kc/ads/GiftCard.tsx, developer 2026-12-29: "design these two cards exactly like this"), in a real browser. Day 7 of the
// gift streak at Level 40: the gift of $150 and the $300 reward, the numbers of the two mock-ups. Shots go to tools/e2e/out/giftcard-*.png.
//   G1 the Daily Gift card has the mock-up's parts, and every painted piece is loaded
//   G2 the Added card has the mock-up's parts, and every painted piece is loaded
//   G3 at every size: the whole card (picture, close button, cloth) is inside the window, every button is at least 48 px tall, no words are cut or run into the coins
//   G4 a day without a reward shows two parts, never an empty third
//   G5 no console errors
import { MOVED_IN_BUSINESS, launch, boot, seedSave, sleep, clickButton, shot } from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push(ok);
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const SIZES = [
  [390, 844],
  [320, 568],
  [844, 390],
  [1520, 760],
  [768, 1024],
];
const { browser, page, logs } = await launch();
const view = (width, height) => page.setViewport({ width, height, deviceScaleFactor: 2 });
const pad = (n) => String(n).padStart(2, "0");
const keyAt = (days) => {
  const d = new Date(Date.now() + days * 86_400_000);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const entry = (days, description, amount) => ({
  id: `seed-${description}`,
  timestamp: Date.now() + days * 86_400_000,
  category: "daily-reward",
  amount,
  description,
});
const gifts = (days) => days.map((d) => entry(d, `knifecraft-daily-gift-${keyAt(d)}`, 2000));
const save = (ledger) =>
  seedSave({
    business: { ...MOVED_IN_BUSINESS },
    credits: 5000,
    economyLedger: ledger,
    story: { introDone: true, milestoneMask: 4095, finaleSeen: false },
    levelProgress: {
      currentLevelId: "level-40",
      highestUnlockedLevelId: "level-40",
      completedLevelIds: Array.from({ length: 39 }, (_, i) => `level-${i + 1}`),
    },
  });
const card = () =>
  page.evaluate(() => {
    const el = document.querySelector(".gf-wrap");
    if (!el) return null;
    const R = (n) => n.getBoundingClientRect();
    const words = (n) => {
      const r = document.createRange();
      r.selectNodeContents(n);
      return r.getBoundingClientRect();
    };
    const out = [];
    for (const n of el.querySelectorAll(
      ".gf-card, .gf-hero, .gf-x-img, .gf-drape, .gf-leaf, .gf-ribbon",
    )) {
      const r = R(n);
      if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight)
        out.push([n.className, Math.round(r.left), Math.round(r.top), Math.round(r.right)]);
    }
    const cut = [];
    for (const n of el.querySelectorAll(
      ".gf-amount > span, .gf-paid > span, .gf-streak > span, .ab-btn > span, .gf-title",
    )) {
      const box = R(n.closest(".gf-amount, .gf-paid, .ab-btn, .gf-ribbon-img") ?? n);
      const w = words(n);
      if (w.left < box.left - 1 || w.right > box.right + 1 || w.height > box.height + 2)
        cut.push([n.textContent, Math.round(w.width), Math.round(box.width)]);
    }
    const pile = R(el.querySelector(".gf-pile"));
    const money = words(el.querySelector(".gf-amount > span"));
    if (money.left < pile.right - 2) cut.push(["money on the coins", money.left, pile.right]);
    return {
      look: el.dataset.look,
      title: el.querySelector("h2").textContent,
      text: el.innerText.replace(/\s+/g, " "),
      parts: el.querySelectorAll(".gf-streak > span").length,
      unloaded: [...el.querySelectorAll("img")].filter((i) => !i.naturalWidth).map((i) => i.src),
      buttons: [...el.querySelectorAll("button")].map((b) => ({
        t: b.textContent.trim() || b.getAttribute("aria-label"),
        h: Math.round(R(b).height * 10) / 10,
      })),
      scale: document.querySelector('[data-testid="ab-fit"]').dataset.fit,
      out,
      cut,
    };
  });
const allSizes = async (name) => {
  const seen = {};
  for (const [w, h] of SIZES) {
    await view(w, h);
    await sleep(700);
    await shot(page, `giftcard-${name}-${w}x${h}`);
    seen[`${w}x${h}`] = await card();
  }
  await view(390, 844);
  await sleep(500);
  check(
    `G3 ${name}: whole at every size, buttons at least 48 px, no words cut`,
    Object.values(seen).every(
      (c) => c && !c.out.length && !c.cut.length && c.buttons.every((b) => b.h >= 48),
    ),
    Object.fromEntries(
      Object.entries(seen).map(([k, c]) => [
        k,
        c && {
          scale: c.scale,
          out: c.out,
          cut: c.cut,
          small: c.buttons.filter((b) => b.h < 48),
        },
      ]),
    ),
  );
};
const openSheet = async (ledger) => {
  await boot(page, save(ledger));
  await page.waitForSelector(".gf-wrap", { timeout: 15000 });
  await sleep(1200);
};

try {
  await view(390, 844);
  await openSheet([
    ...gifts([-6, -5, -4, -3, -2, -1]),
    entry(-4, `knifecraft-gift-streak-day3-${keyAt(-4)}`, 10000),
  ]);
  const g = await card();
  check(
    "G1 the Daily Gift card: title, $150.00, the line, Gift Streak, Day 7 of 7, +$300.00, Take and Later",
    g?.title === "Daily Gift" &&
      /\$150\.00 A little something for today/.test(g.text) &&
      /Gift Streak/.test(g.text) &&
      /Day 7 of 7/.test(g.text) &&
      /\+\$300\.00 streak reward today/.test(g.text) &&
      g.parts === 3 &&
      g.buttons.some((b) => b.t === "Take $150.00") &&
      g.buttons.some((b) => b.t === "Later") &&
      g.unloaded.length === 0,
    g,
  );
  await allSizes("daily");
  await clickButton(page, /^Take \$/);
  await page.waitForSelector('[data-testid="ad-bonus-done"]', { timeout: 5000 });
  await sleep(900);
  const a = await card();
  check(
    "G2 the Added card: title, +$450.00 added, the Day 7 reward and Continue",
    a?.title === "Added" &&
      /\+\$450\.00 added/.test(a.text) &&
      /incl\. the Day 7 streak reward · \+\$300\.00/.test(a.text) &&
      a.buttons.some((b) => b.t === "Continue") &&
      a.unloaded.length === 0,
    a,
  );
  await allSizes("added");
  await openSheet(gifts([-1]));
  await shot(page, "giftcard-day2");
  const d2 = await card();
  check("G4 Day 2: two parts, no empty third", d2?.parts === 2 && /Day 2 of 7/.test(d2.text), d2);
  const errors = logs.filter(
    (l) => /error/i.test(l) && !/favicon|Failed to load resource/i.test(l),
  );
  check("G5 no console errors", errors.length === 0, errors.slice(0, 3));
} catch (e) {
  check("run", false, String(e).slice(0, 400));
} finally {
  await browser.close();
}
console.log(`\n${results.filter(Boolean).length}/${results.length} passed`);
process.exit(results.every(Boolean) ? 0 : 1);
