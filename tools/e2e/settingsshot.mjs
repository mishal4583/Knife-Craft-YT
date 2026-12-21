// SETTINGS PAGE LOOK (developer 2026-12-20, the Settings mock-up): opens Settings at phone and wide sizes and takes screenshots (out/settings-*.png). It checks the page is reachable,
// every setting is still there, and nothing scrolls sideways; the eye does the rest.
// Run: KC_YOUTUBE_STANDIN=1 KC_URL=http://localhost:4173/ node tools/e2e/settingsshot.mjs
import { MOVED_IN_BUSINESS, launch, boot, seedSave, sleep, shot } from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const save = seedSave({
  credits: 4265.42,
  business: { ...MOVED_IN_BUSINESS },
  levelProgress: {
    currentLevelId: "level-12",
    highestUnlockedLevelId: "level-12",
    completedLevelIds: Array.from({ length: 11 }, (_, i) => `level-${i + 1}`),
    campaignVersion: 4,
  },
  story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
});
const { browser, page } = await launch();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e).slice(0, 160)));
const sizes = [
  ["phone", 390, 844],
  ["small", 320, 568],
  ["wide", 1280, 720],
  ["ultrawide", 1917, 912],
  ["tablet", 768, 1024],
  ["tall", 1280, 1500],
];
try {
  for (const [name, w, h] of sizes) {
    await page.setViewport({ width: w, height: h, deviceScaleFactor: 1, hasTouch: w < 800 });
    await boot(page, save);
    await sleep(2000);
    await page.evaluate(() => document.querySelector('[aria-label="Settings"]')?.click());
    await page.waitForSelector('[data-testid="restaurant-name-setting"]', { timeout: 10000 });
    await sleep(900);
    await shot(page, `settings-${name}`);
    await page.evaluate(() => {
      const el = document.querySelector(".stg-scroll");
      if (el) el.scrollTop = el.scrollHeight;
    });
    await sleep(300);
    await shot(page, `settings-${name}-end`);
    await page.evaluate(() => {
      const el = document.querySelector(".stg-scroll");
      if (el) el.scrollTop = 0;
    });
    const m = await page.evaluate(() => ({
      sw: document.documentElement.scrollWidth,
      iw: innerWidth,
      toggles: document.querySelectorAll("[aria-pressed]").length,
      range: !!document.querySelector('input[type="range"]'),
      measure: !!document.querySelector('[data-testid="measure-setting"]'),
      name: !!document.querySelector('[data-testid="restaurant-name-setting"]'),
      reset: [...document.querySelectorAll("button")].some((b) =>
        /Reset Progress/.test(b.textContent),
      ),
      back: !!document.querySelector('[aria-label="Back"]'),
      textInputs: document.querySelectorAll('input[type="text"],textarea').length,
    }));
    // The page hides sideways overflow, so scrollWidth cannot see a card or a switch pushed past the window's edge: measure the painted parts themselves.
    const past = await page.evaluate(() => {
      const out = [];
      for (const el of document.querySelectorAll(
        ".stg-head *, .stg-card, .stg-card *, .stg-foot *",
      )) {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.right > innerWidth + 1 && !el.closest(".stg-ornament"))
          out.push(`${el.className || el.tagName}:${Math.round(r.right)}`);
      }
      return out.slice(0, 6);
    });
    check(
      `S-${name} nothing in the page reaches past the window's right edge`,
      past.length === 0,
      past,
    );
    check(
      `S-${name} Settings: every setting is there, no text field, no sideways scroll`,
      m.sw <= m.iw &&
        m.toggles >= 4 &&
        m.range &&
        m.measure &&
        m.name &&
        m.reset &&
        m.back &&
        m.textInputs === 0,
      m,
    );
  }
  check("S-end no page errors", errors.length === 0, errors.slice(0, 3));
} finally {
  await browser.close();
}
const bad = results.filter((r) => !r.ok);
console.log(bad.length ? `FAILED ${bad.length}` : "SETTINGSSHOT: ALL PASS");
process.exit(bad.length ? 1 : 0);
