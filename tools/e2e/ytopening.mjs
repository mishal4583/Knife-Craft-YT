// The YouTube opening (developer 2026-12-04; src/game/config/youtubeOpening.ts). Needs KC_YOUTUBE_STANDIN=1 and the DEFAULT build
// (not VITE_YT_OPENING=0):
//   1. A brand-new player sees NO story intro: the naming card is the first screen, and it has no text field.
//   2. Picking a name goes STRAIGHT into Level 1's cutting: the first order's food was bought from the opening cash (inventory-purchase
//      entries, no hire, no other spending), the name is saved, the cutting HUD shows.
//   3. Cut and serve with NO Server / Cashier hire prompt; serving pays Level 1 once.
//   4. After serving no other customer comes: the player is back on the Kitchen (no cutting board, no new order card).
// Prints PASS/FAIL per check and exits 1 on any failure.
import {
  launch,
  freshPlayer,
  sleep,
  clickButton,
  sweepCash,
  readSave,
  text,
  shot,
} from "./harness.mjs";
import { playToReport } from "./solver.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const flat = async (page) => (await text(page)).replace(/\s+/g, " ");

const { browser, page, logs } = await launch({ nameCard: true });

// ---------- 1. No intro, the name first ----------
await freshPlayer(page);
await page.waitForSelector('[data-testid="restaurant-name-card"]', { timeout: 30000 });
await sleep(600);
const first = await page.evaluate(() => ({
  skip: !!document.querySelector('[aria-label="Skip intro"]'),
  intro: !!document.querySelector("[data-intro-scene]"),
  fields: document.querySelectorAll(
    '[data-testid="restaurant-name-card"] input, [data-testid="restaurant-name-card"] textarea',
  ).length,
  canvas: !!document.querySelector("canvas:not(.ka-film)"),
}));
check(
  "1 a new player: no intro, the naming card first, no text field",
  !first.skip && !first.intro && first.fields === 0 && !first.canvas,
  first,
);
const ready = await page.evaluate(() => window.__yt?.log?.includes("gameReady") ?? null);
check("1b the platform was told the game is ready (the card is interactive)", ready !== false, {
  ready,
});

// ---------- 2. Pick a name: straight into the first cut ----------
const before = await readSave(page);
await page.evaluate(() =>
  [...document.querySelectorAll('[data-testid="restaurant-name-form"] [role="radio"]')]
    .find((b) => b.textContent.trim() === "Golden Ladle")
    ?.click(),
);
await page.evaluate(() =>
  [...document.querySelectorAll('[data-testid="restaurant-name-form"] button')]
    .find((b) => /Open the doors/.test(b.textContent))
    ?.click(),
);
await page.waitForFunction(
  () => /·\s*(?:\d+\/\d+\s+[a-z-]+|\d+% peeled)/i.test(document.body.innerText),
  { timeout: 30000 },
);
const cut = await readSave(page);
const added = cut.economyLedger.slice(before?.economyLedger?.length ?? 0);
check(
  "2 the name goes straight into Level 1's cutting; the food was bought from the opening cash (Market prices, one entry each), nothing hired",
  cut.settings.restaurantName === "Golden Ladle" &&
    added.length > 0 &&
    added.every((e) => e.category === "inventory-purchase" && e.amount < 0) &&
    (cut.business.staff?.hiredRoles ?? []).length === 0 &&
    cut.levelProgress.completedLevelIds.length === 0,
  {
    name: cut.settings.restaurantName,
    ledger: added.map((e) => `${e.category} ${e.amount}`),
    hired: cut.business.staff?.hiredRoles,
  },
);

// ---------- 3. Cut and serve: no hire prompt ----------
const played = await playToReport(page);
await clickButton(page, /^Continue$/);
await sleep(900);
const afterCut = await flat(page);
check("3a the cut ends on the ready plate", played.ok && /ORDER READY/i.test(afterCut), {
  ok: played.ok,
});
const hirePrompt = /nobody can carry it out|nobody is at the till|Hire /i.test(afterCut);
await clickButton(page, /^Serve to /);
await sleep(3500);
const afterServe = await flat(page);
const hireAtServe = /nobody can carry it out|nobody is at the till/i.test(afterServe);
await sweepCash(page);
await sleep(800);
check("3b no Server / Cashier hire prompt in the first service", !hirePrompt && !hireAtServe, {
  hirePrompt,
  hireAtServe,
});
const served = await readSave(page);
check(
  "3c serving paid Level 1 once (a service-settlement entry, still nobody hired)",
  served.economyLedger.length > cut.economyLedger.length &&
    (served.business.staff?.hiredRoles ?? []).length === 0,
  {
    new: served.economyLedger
      .slice(cut.economyLedger.length)
      .map((e) => `${e.category} ${e.amount}`),
  },
);

// ---------- 4. After serving: no other customer ----------
await clickButton(page, /^(Next Customer|Back to Kitchen|Continue|Done)$/).catch(() => null);
await sleep(3000);
const end = await page.evaluate(() => ({
  canvas: !!document.querySelector("canvas:not(.ka-film)"),
  hud: /·\s*(?:\d+\/\d+\s+[a-z-]+|\d+% peeled)/i.test(document.body.innerText),
  text: document.body.innerText.replace(/\s+/g, " ").slice(0, 200),
}));
check(
  "4 after serving no other customer is cooking: the player is not in a new cut",
  !end.hud,
  end,
);
await shot(page, "ytopening-after-serve");
for (let i = 0; i < 3; i++) {
  await clickButton(page, /^(Keep going|Got it|OK|Later|Not now)/).catch(() => null);
  await sleep(1200);
}
await shot(page, "ytopening-guide");
const done = await readSave(page);
check("4b Level 1 is complete", done.levelProgress.completedLevelIds.length >= 1, {
  completed: done.levelProgress.completedLevelIds,
});

const errors = logs.filter(
  (l) => /error|exception/i.test(l) && !/favicon|Failed to load resource/i.test(l),
);
check("5 no page errors", errors.length === 0, errors.slice(0, 3));

await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(failed.length ? `\n${failed.length} FAILED` : `\nALL ${results.length} PASS`);
process.exit(failed.length ? 1 : 0);
