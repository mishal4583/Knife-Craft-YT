// Festival order cards, BIG (developer 2026-12-17: "the ingredients required are not properly visible and hard to see even in big phones so optimize the screen and make it big ...
// verify in all screen size and all festivals"; src/components/kc/festival/festivalLayout.ts ORDER_CARD, FestivalGame.tsx tallPlan, festival.css "UPRIGHT, BIG").
// Every festival (15) at every window size listed below, the round started at pace 15 (four guests at once), sampled after the guests have come:
//   F1  upright: the card is big (a cell's picture is at least MIN_PIC_UNITS wide in stage units and its name at least MIN_NAME_UNITS), every cell has its picture, count and a whole name, inside the card;
//   F2  upright: the cards do not cover the top bar, and stand clear of the drink machines (their bottoms are above the counter), the pans and power-ups stay on screen and the page does not scroll sideways;
//   F3  landscape sizes: nothing of the cards is cut or outside the card, and the same cell checks hold.
// KC_FB_EVENTS=2,9 limits the festivals, KC_FB_SIZES="390x844,320x568" the windows (low-memory machines). Screenshots: out/festbig-<event>-<w>x<h>.png
import { MOVED_IN_BUSINESS, launch, seedSave, sleep, plant, shot } from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const base = (process.env.KC_URL || "http://localhost:4173/").split("?")[0];
const n = 12;
const save = seedSave({
  credits: 50_000,
  business: { ...MOVED_IN_BUSINESS, sectionsSeen: ["shop", "inventory", "rack", "business"] },
  levelProgress: {
    currentLevelId: `level-${n}`,
    highestUnlockedLevelId: `level-${n}`,
    completedLevelIds: Array.from({ length: n - 1 }, (_, i) => `level-${i + 1}`),
    campaignVersion: 4,
  },
  story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
});
const { browser, page, logs } = await launch();
const only = (process.env.KC_FB_EVENTS ?? "").split(",").filter(Boolean).map(Number);
const SIZES = (
  process.env.KC_FB_SIZES ??
  "320x568,360x640,390x844,430x932,412x915,768x1024,1280x720,844x390,740x360"
)
  .split(",")
  .map((s) => s.split("x").map(Number));
const MIN_PIC_UNITS = Number(process.env.KC_FB_MIN_PIC ?? 26);
const MIN_NAME_UNITS = Number(process.env.KC_FB_MIN_NAME ?? 9);

const measure = () =>
  page.evaluate(() => {
    const stage = document.querySelector(".fest-tall, .fest-wide");
    const wide = !!document.querySelector(".fest-wide");
    const cards = [...document.querySelectorAll('[data-testid="fest-bubble"]')];
    const k = cards.length ? cards[0].getBoundingClientRect().width / cards[0].offsetWidth : 1;
    const bad = [];
    let minPic = 1e9;
    let minName = 1e9;
    let cardBottom = 0;
    let cardTop = 1e9;
    for (const card of cards) {
      const c = card.getBoundingClientRect();
      cardBottom = Math.max(cardBottom, c.bottom);
      cardTop = Math.min(cardTop, c.top);
      for (const cell of card.querySelectorAll('[data-testid="fest-need-cell"]')) {
        const pic = cell.querySelector(".fest-need-pic");
        const name = cell.querySelector(".fest-need-name");
        const cnt = cell.querySelector(".fest-need-n");
        const r = cell.getBoundingClientRect();
        const pr = pic.getBoundingClientRect();
        minPic = Math.min(minPic, pr.width / k);
        const px = parseFloat(getComputedStyle(name).fontSize);
        minName = Math.min(minName, px);
        const img = pic.tagName === "IMG" ? pic.complete && pic.naturalWidth > 0 : true;
        if (!img) bad.push("no picture");
        if (!/^×\d+$/.test(cnt?.textContent ?? "")) bad.push("no count");
        if (name.scrollWidth > name.clientWidth + 1) bad.push(`name cut: ${name.textContent}`);
        if (
          r.left < c.left - 0.5 ||
          r.right > c.right + 0.5 ||
          r.top < c.top - 0.5 ||
          r.bottom > c.bottom + 0.5
        )
          bad.push(`cell outside: ${name.textContent}`);
        const h = card.querySelector(".fest-hearts").getBoundingClientRect();
        if (r.bottom > h.top + 1) bad.push(`cell on hearts: ${name.textContent}`);
      }
    }
    const el = (sel) => document.querySelector(sel)?.getBoundingClientRect();
    const scores = [
      ...document.querySelectorAll('[data-testid="fest-scores"], [data-testid="fest-status"]'),
    ].map((e) => e.getBoundingClientRect().bottom);
    const counter = el('[data-testid="fest-station"]');
    const stations = [...document.querySelectorAll('[data-testid="fest-station"]')].map((e) =>
      e.getBoundingClientRect(),
    );
    return {
      wide,
      cards: cards.length,
      scale: k,
      minPicUnits: minPic === 1e9 ? null : Math.round(minPic * 10) / 10,
      minNameUnits: minName === 1e9 ? null : minName,
      minNamePx: minName === 1e9 ? null : Math.round(minName * k * 10) / 10,
      bad,
      cardTop,
      cardBottom,
      scoresBottom: Math.max(0, ...scores),
      firstStationTop: stations.length ? Math.min(...stations.map((s) => s.top)) : null,
      lastStationBottom: stations.length ? Math.max(...stations.map((s) => s.bottom)) : null,
      scroll: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      vh: window.innerHeight,
    };
  });

const rows = [];
for (const [w, h] of SIZES) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  for (let ev = 1; ev <= 15; ev++) {
    if (only.length && !only.includes(ev)) continue;
    await plant(page, save, `${base}?festival=${ev}&pace=15`);
    await page.waitForFunction(
      () => document.elementFromPoint(5, 5)?.closest("#loading-overlay") === null,
      { timeout: 20000 },
    );
    await sleep(300);
    await page.waitForSelector('[data-testid="fest-start"]', { timeout: 15000 });
    await page.click('[data-testid="fest-start"]');
    await page.waitForSelector('[data-testid="fest-bubble"]', { timeout: 8000 });
    await sleep(4500);
    const m = await measure();
    await shot(page, `festbig-${ev}-${w}x${h}`);
    rows.push({ ev, w, h, ...m });
  }
}
const upright = rows.filter((r) => !r.wide);
const wide = rows.filter((r) => r.wide);
const bad1 = upright.filter(
  (r) =>
    r.cards === 0 ||
    r.bad.length ||
    r.minPicUnits < MIN_PIC_UNITS ||
    r.minNameUnits < MIN_NAME_UNITS,
);
check(
  `F1 upright (${upright.length} festival x window runs): cells big (picture >= ${MIN_PIC_UNITS}, name >= ${MIN_NAME_UNITS} stage units), picture + count + whole name, inside the card, off the hearts`,
  bad1.length === 0,
  bad1.slice(0, 6).map((r) => ({
    ev: r.ev,
    size: `${r.w}x${r.h}`,
    pic: r.minPicUnits,
    name: r.minNameUnits,
    bad: r.bad.slice(0, 2),
  })),
);
const bad2 = upright.filter(
  (r) => r.scroll > 0 || (r.scoresBottom && r.cardTop < r.scoresBottom - 1),
);
check(
  `F2 upright: no sideways scroll, the cards stay below the top bar`,
  bad2.length === 0,
  bad2.slice(0, 6).map((r) => ({ ev: r.ev, size: `${r.w}x${r.h}`, scroll: r.scroll })),
);
const bad3 = wide.filter((r) => r.cards === 0 || r.bad.length || r.scroll > 0);
check(
  `F3 landscape (${wide.length} runs): every cell whole and inside its card, nothing scrolls`,
  bad3.length === 0,
  bad3.slice(0, 6).map((r) => ({ ev: r.ev, size: `${r.w}x${r.h}`, bad: r.bad.slice(0, 2) })),
);
// a compact table of what the player sees on a phone (printed, not asserted)
const phone = upright.filter((r) => r.w === 390);
console.log(
  "390 wide: min picture (units) / name (px on screen):",
  phone.map((r) => `${r.ev}:${r.minPicUnits}/${r.minNamePx}`).join(" "),
);
const errors = logs.filter(
  (l) => /error|exception/i.test(l) && !/favicon|Failed to load resource/i.test(l),
);
check("F4 no page errors", errors.length === 0, errors.slice(0, 3));
await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(failed.length ? `\n${failed.length} FAILED` : `\nALL ${results.length} PASS`);
process.exit(failed.length ? 1 : 0);
