// THE REPUTATION BAR (developer 2026-12-16: "plan and design for a reputation bar to see the reputation, it is the points that determine going up in the restaurant
// ranking"; plan docs/planning/REPUTATION-BAR-PLAN-2026-12-16.md), restaurant build:
//   R1 the Kitchen's ranking card shows the bar with "have / goal" inside it and a "+N to rank up" chip, N = goal - have, at 320x568, 360x640, 390x844, 430x900,
//      768x1024, 1280x720 and the short landscapes 844x390 and 568x320: bar and number inside the card, the card inside the window, no sideways scroll, the card
//      is a button of at least 48 px, the (i) beside it (not inside it) is a touch target of at least 44 px
//   R2 the (i) opens the ways to earn reputation and does NOT open Restaurant Progress; the card itself still does
//   R3 Restaurant Progress shows the same numbers on its bigger bar (same label), "Next: pass ..." stays, the bar inside the card, no sideways scroll
//   R4 the states: close (a few points to go: "Only +N to rank up!"), the best rival with levels unfinished (no chip, full bar, says what is missing), #1 (full bar,
//      no chip)
//   R5 no console errors
// Run: KC_YOUTUBE_STANDIN=1 KC_URL=http://localhost:4173/ node tools/e2e/reputationbar.mjs   (against `npx vite preview --port 4173 --strictPort`)
import { MOVED_IN_BUSINESS, launch, boot, seedSave, sleep, shot } from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const saveAt = (completed, points = 0) =>
  seedSave({
    business: {
      ...MOVED_IN_BUSINESS,
      assistant: { hired: true, seen: [], tipsOff: true },
      sectionsSeen: ["shop", "inventory", "rack", "business"],
      reputation: {
        v: 1,
        points,
        credit: 0,
        once: [],
        games: { day: 0, ids: [] },
        ads: { day: "", n: 0 },
      },
    },
    credits: 500000,
    levelProgress: {
      currentLevelId: `level-${completed + 1}`,
      highestUnlockedLevelId: `level-${completed + 1}`,
      completedLevelIds: Array.from({ length: completed }, (_, i) => `level-${i + 1}`),
      campaignVersion: 4,
    },
    story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
  });
const SIZES = [
  [320, 568],
  [360, 640],
  [390, 844],
  [430, 900],
  [768, 1024],
  [1280, 720],
  [844, 390],
  [568, 320],
];
const num = (s) => Number(String(s).replace(/,/g, ""));
const click = (page, sel) => page.evaluate((s) => document.querySelector(s)?.click(), sel);
const { browser, page, logs } = await launch();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e).slice(0, 160)));

const dismissGuide = () =>
  page.evaluate(() => {
    const g = document.querySelector('[data-testid="guide-card"]');
    [...(g?.querySelectorAll("button") ?? [])]
      .find((b) => /^Later$/.test(b.textContent.trim()))
      ?.click();
  });

const readKitchen = () =>
  page.evaluate(() => {
    const card = document.querySelector('[data-testid="kitchen-rank"]');
    const bar = card?.querySelector('[data-testid="reputation-bar"]');
    const label = bar?.querySelector('[data-testid="reputation-label"]');
    // Under 700 px of height the card shows the short chip ("+44") and the (i) is left to the Progress card (kitchenfit: the card keeps its old width).
    const shortWin = innerHeight < 700;
    const chip = card?.querySelector(
      shortWin ? '[data-testid="rank-up-chip-short"]' : '[data-testid="rank-up-chip"]',
    );
    const info = document.querySelector('[data-testid="kitchen-rank-info"] [data-infotip]');
    const r = (e) => (e ? e.getBoundingClientRect() : null);
    const inside = (x, o, t = 1) =>
      !!x &&
      !!o &&
      x.left >= o.left - t &&
      x.right <= o.right + t &&
      x.top >= o.top - t &&
      x.bottom <= o.bottom + t;
    const c = r(card);
    const b = r(bar);
    const l = r(label);
    const i = r(info);
    return {
      has: !!card,
      state: bar?.getAttribute("data-state") ?? null,
      label: label?.textContent?.trim() ?? null,
      chip: chip?.textContent?.replace(/\s+/g, " ").trim() ?? null,
      now: bar?.querySelector('[role="progressbar"]')?.getAttribute("aria-valuenow") ?? null,
      barInCard: inside(b, c),
      rects: {
        c: c && [c.left, c.top, c.right, c.bottom].map(Math.round),
        b: b && [b.left, b.top, b.right, b.bottom].map(Math.round),
      },
      labelInBar: inside(l, b),
      chipInCard: !chip || inside(r(chip), c),
      cardInWindow: !!c && c.left >= -1 && c.right <= innerWidth + 1 && c.top >= -1,
      cardH: c ? Math.round(c.height) : 0,
      shortWin,
      noInfo: shortWin || innerWidth < 380, // the (i) column also goes under 380 px of width (fullscreen F2: the card stays >= 150 px)
      infoOutside: !!info && !card.contains(info),
      infoSize: i ? Math.round(Math.min(i.width, i.height)) : 0,
      sideways: document.documentElement.scrollWidth > innerWidth + 1,
    };
  });

// ---- R1: every size ----
const bad = [];
let sample = null;
for (const [w, h] of SIZES) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await boot(page, saveAt(11));
  await sleep(1500);
  await dismissGuide();
  await sleep(5200); // the "skill badge" toast sits over the card for a few seconds
  const k = await readKitchen();
  const m = /^([\d,]+) \/ ([\d,]+)$/.exec(k.label ?? "");
  const chipN = /^↑?\s*\+([\d,]+)( to rank up)?$/.exec(k.chip ?? "");
  const closeN = /^↑?\s*Only \+([\d,]+) to rank up!$/.exec(k.chip ?? "");
  const n = chipN ?? closeN;
  const why = [];
  if (!k.has) why.push("no card");
  if (!m) why.push(`label ${k.label}`);
  if (!n || (m && num(n[1]) !== num(m[2]) - num(m[1]))) why.push(`chip ${k.chip} vs ${k.label}`);
  if (!k.barInCard) why.push(`bar outside card ${JSON.stringify(k.rects)}`);
  if (!k.labelInBar) why.push("number outside bar");
  if (!k.chipInCard) why.push("chip outside card");
  if (!k.cardInWindow) why.push("card outside window");
  if (k.cardH < 48) why.push(`card ${k.cardH}px high`);
  if (!k.noInfo && !k.infoOutside) why.push("(i) is inside the button or missing");
  if (!k.noInfo && k.infoSize < 44) why.push(`(i) ${k.infoSize}px`);
  if (k.noInfo && k.infoSize > 0) why.push("(i) shown on a short or narrow window");
  if (k.sideways) why.push("sideways scroll");
  if (why.length) bad.push({ size: `${w}x${h}`, why });
  if (w === 390) sample = k;
  await shot(page, `repbar-kitchen-${w}x${h}`);
}
check(
  "R1 the Kitchen card shows the bar, the number and the chip at 8 sizes",
  bad.length === 0,
  bad,
);

// ---- R2: the (i) ----
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
await boot(page, saveAt(11));
await sleep(1500);
await dismissGuide();
await sleep(600);
await click(page, '[data-testid="kitchen-rank-info"] [data-infotip]');
await sleep(500);
const tip = await page.evaluate(() => ({
  bubble: document.querySelector("[data-infotip-bubble]")?.textContent ?? null,
  stillKitchen: !!document.querySelector('[data-testid="kitchen-rank"]'),
  hero: !!document.querySelector('[data-testid="city-rank-hero"]'),
}));
await shot(page, "repbar-info-390");
check(
  "R2a the (i) opens the ways to earn reputation and leaves the player in the Kitchen",
  /Finish a level/.test(tip.bubble ?? "") && tip.stillKitchen && !tip.hero,
  tip,
);

// ---- R3: Progress ----
await page.evaluate(() => document.body.click());
await sleep(300);
const kitchenLabel = (await readKitchen()).label;
await click(page, '[data-testid="kitchen-rank"]');
await sleep(1200);
for (let i = 0; i < 6; i++) {
  const collected = await page.evaluate(() => {
    const b = [...document.querySelectorAll("button")].find((x) =>
      /^Collect \$/.test(x.textContent.trim()),
    );
    b?.click();
    return !!b;
  });
  if (!collected) break;
  await sleep(500);
}
if (
  await page.evaluate(
    () =>
      !document.querySelector('[data-testid="city-rank-hero"]') &&
      !!document.querySelector('button[aria-label="Back"]'),
  )
) {
  await click(page, 'button[aria-label="Back"]');
  await sleep(900);
  await click(page, '[data-testid="kitchen-rank"]');
  await sleep(1200);
}
const heroAt = () =>
  page.evaluate(() => {
    const hero = document.querySelector('[data-testid="city-rank-hero"]');
    const bar = hero?.querySelector('[data-testid="reputation-bar"]');
    const label = bar?.querySelector('[data-testid="reputation-label"]');
    const hr = hero?.getBoundingClientRect();
    const br = bar?.getBoundingClientRect();
    return {
      has: !!hero,
      label: label?.textContent?.trim() ?? null,
      next: hero?.querySelector('[data-testid="rank-next"]')?.textContent?.trim() ?? null,
      chip: hero?.querySelector('[data-testid="rank-up-chip"]')?.textContent?.trim() ?? null,
      barInHero:
        !!hr && !!br && br.left >= hr.left - 1 && br.right <= hr.right + 1 && br.height > 0,
      sideways: document.documentElement.scrollWidth > innerWidth + 1,
    };
  });
const hero = await heroAt();
await shot(page, "repbar-progress-390");
check(
  "R3a Progress shows the same bar numbers as the Kitchen, with 'Next: pass ...' and the chip",
  hero.has &&
    hero.label === kitchenLabel &&
    /^Next: pass /.test(hero.next ?? "") &&
    /to rank up/.test(hero.chip ?? "") &&
    hero.barInHero &&
    !hero.sideways,
  { hero, kitchenLabel },
);
const heroBad = [];
for (const [w, h] of [
  [320, 568],
  [768, 1024],
  [1280, 720],
  [844, 390],
]) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await sleep(700);
  const x = await heroAt();
  if (!x.has || !x.barInHero || x.sideways || !x.label) heroBad.push({ size: `${w}x${h}`, x });
  await shot(page, `repbar-progress-${w}x${h}`);
}
check(
  "R3b the Progress card holds the bar at 320, 768, 1280 and a short landscape",
  heroBad.length === 0,
  heroBad,
);

// ---- R4: states ----
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
const goal = num(/\/ ([\d,]+)$/.exec(sample?.label ?? "")?.[1] ?? "0");
const have = num(/^([\d,]+)/.exec(sample?.label ?? "")?.[1] ?? "0");
// 4 points short of the same rival: `points` is added to the level pay, so raise it by (goal - have - 4)
await boot(page, saveAt(11, goal - have - 4));
await sleep(1500);
await dismissGuide();
await sleep(700);
const close = await readKitchen();
await shot(page, "repbar-close-390");
check(
  "R4a a few points short: 'Only +4 to rank up!' and the state says close",
  close.state === "close" && /Only \+4 to rank up!/.test(close.chip ?? ""),
  close,
);
await boot(page, saveAt(90, 99999));
await sleep(1500);
await dismissGuide();
await sleep(700);
const camp = await readKitchen();
await shot(page, "repbar-campaign-390");
check(
  "R4b the best rival with levels unfinished: full bar, no chip, says what is missing",
  camp.state === "campaign" && camp.now === "100" && camp.chip === null,
  camp,
);
const campLine = await page.evaluate(
  () => document.querySelector('[data-testid="kitchen-rank-line"]')?.textContent ?? "",
);
check(
  "R4c ... and the line says to finish all 91 levels",
  /Finish all 91 levels to take #1/.test(campLine),
  campLine,
);
await boot(page, saveAt(91, 99999));
await sleep(1500);
await dismissGuide();
await sleep(700);
const top = await readKitchen();
await shot(page, "repbar-top-390");
check(
  "R4d #1: full bar, no chip",
  top.state === "top" && top.now === "100" && top.chip === null,
  top,
);

check("R5 no console errors", errors.length === 0 && !logs.some((l) => /error/i.test(String(l))), {
  errors,
  logs: logs.filter((l) => /error/i.test(String(l))).slice(0, 3),
});

await browser.close();
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
