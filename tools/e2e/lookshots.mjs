/**
 * Pictures of the main screens for the eye (no assertions): Kitchen, Market plan, Mini-games sheet, Restaurant, Menu, Business.
 * Run: KC_YOUTUBE_STANDIN=1 KC_SIZE=1520x720 KC_LOOKS=kitchen,market,mini node tools/e2e/lookshots.mjs   -> tools/e2e/out/look-<name>-<width>.png
 */
import {
  launch,
  plant,
  seedSave,
  shot,
  sleep,
  MOVED_IN_BUSINESS,
  PAIGE_QUIET,
} from "./harness.mjs";

const base = (process.env.KC_URL || "http://localhost:4173/").split("?")[0];
const [w, h] = (process.env.KC_SIZE || "1520x720").split("x").map(Number);
const looks = (process.env.KC_LOOKS || "kitchen,mini,market,restaurant").split(",");
const level = Number(process.env.KC_LEVEL || 26);
const save = seedSave({
  credits: 3_269_319,
  business: { ...MOVED_IN_BUSINESS, assistant: PAIGE_QUIET },
  levelProgress: {
    currentLevelId: `level-${level}`,
    highestUnlockedLevelId: `level-${level}`,
    completedLevelIds: Array.from({ length: level - 1 }, (_, i) => `level-${i + 1}`),
    campaignVersion: 4,
  },
  story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
});
const { browser, page, logs } = await launch();
await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
await plant(page, save, base);
await sleep(2500);
/** Paige's card, if she has something to say. */
const later = () =>
  page.evaluate(() => {
    const el = [...document.querySelectorAll("button")].find((e) =>
      /^(Later|Not now|Close)$/.test(e.textContent.trim()),
    );
    el?.click();
  });
for (let i = 0; i < 3; i++) {
  await later();
  await sleep(700);
}
const press = (sel) =>
  page.evaluate((s) => {
    const el = [...document.querySelectorAll(s)].find((e) => e.offsetParent !== null);
    el?.click();
    return !!el;
  }, sel);
const tab = (name) =>
  page.evaluate((n) => {
    const el = [...document.querySelectorAll("nav button, button")].find(
      (e) => e.textContent.trim().replace(/\W/g, "").startsWith(n) && e.offsetParent !== null,
    );
    el?.click();
    return !!el;
  }, name);
for (const look of looks) {
  let ok = true;
  if (look === "kitchen") ok = await tab("Kitchen");
  else if (look === "mini") {
    await tab("Kitchen");
    await sleep(700);
    ok = await press(
      '[data-testid="kitchen-minigames"], [data-testid*="mini-games"], [aria-label*="Mini-games"]',
    );
  } else if (look === "plan") {
    ok = await tab("Market");
    await sleep(700);
    await press('[data-category="ingredients"]');
    await sleep(700);
    await page.evaluate(() =>
      document.querySelector('[data-testid="market-plan"]')?.scrollIntoView({ block: "start" }),
    );
  } else if (look === "business") {
    await tab("Kitchen");
    await sleep(900);
    // the shortcut opens its label on the first tap and the page on the second
    ok = await press('[aria-label^="Business"], [aria-label*="Business"]');
    await sleep(500);
    await press('[aria-label^="Business"], [aria-label*="Business"]');
  } else ok = await tab(look[0].toUpperCase() + look.slice(1));
  await sleep(900);
  await later();
  await sleep(2500); // the pictures arrive
  await shot(page, `look-${look}-${w}`);
  console.log(look, ok ? "ok" : "NO BUTTON");
  await later();
  if (look === "mini") await page.keyboard.press("Escape");
  await sleep(400);
}
const bad = logs.filter((l) => /error/i.test(l)).slice(0, 5);
if (bad.length) console.log(bad.join("\n"));
await browser.close();
