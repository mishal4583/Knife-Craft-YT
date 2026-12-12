// Baseline for the YouTube opening (checklist step 1): how long a brand-new player waits, on a throttled phone-like connection.
// RULE CHANGE (developer 2026-12-12, "Quick Cut first"): a brand-new player's first screen is now the Quick Cut taster, so:
//   t1  page start -> the BELT of the Quick Cut taster is on screen and can be cut (the first thing a player can touch; YouTube SHOULD: interactive within 5 s). The gate is this number.
//   tShell  page start -> the loading screen is gone and the taster SHELL (coach hand, "Swipe through the food!") is painted, before Phaser has arrived (reported, not gated).
//   t1b leaving the taster (pause, "Open your restaurant", 2 taps) -> the naming card shows
//   t2  tap on a name -> the cutting HUD shows (the first cut can start)
//   taps  how many taps from opening to the first cut (the 2 taps that leave the taster included)
// Needs KC_YOUTUBE_STANDIN=1 and the default build. Profiles: KC_NET=fast4g (default) | slow4g | none. CPU slowed 4x like a mid phone.
// Prints the numbers; fails only when the first screen takes more than 5 s on fast4g.
import { launch, sleep, GAME_URL } from "./harness.mjs";

const NET = {
  none: null,
  fast4g: { latency: 60, down: (9 * 1024 * 1024) / 8, up: (4 * 1024 * 1024) / 8 },
  slow4g: { latency: 150, down: (1.6 * 1024 * 1024) / 8, up: (0.75 * 1024 * 1024) / 8 },
}[process.env.KC_NET || "fast4g"];
const { browser, page } = await launch({ nameCard: true, taster: true });
const client = await page.createCDPSession();
await client.send("Emulation.setCPUThrottlingRate", { rate: 4 });
await client.send("Network.setCacheDisabled", { cacheDisabled: true }); // a first visit: nothing cached
await page.goto(GAME_URL, { waitUntil: "domcontentloaded" });
await page.evaluate(() => localStorage.clear());
if (NET)
  await client.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: NET.latency,
    downloadThroughput: NET.down,
    uploadThroughput: NET.up,
  });
const t0 = Date.now();
await page.reload({ waitUntil: "domcontentloaded" });
// First the shell (the first thing painted: the coach hand and "Swipe through the food!", no Phaser yet), then the belt itself (the first thing a player can cut).
await page.waitForFunction(
  () =>
    !!document.querySelector('[data-testid="taster-shell"]') ||
    !!document.querySelector('[data-testid="quick-coach"]'),
  { timeout: 90000 },
);
await page.waitForFunction(() => !document.getElementById("boot-splash"), { timeout: 90000 });
const tShell = Date.now() - t0;
await page.waitForSelector('[data-testid="quick-coach"]', { timeout: 90000 });
const t1 = Date.now() - t0;
await sleep(300);
let taps = 0;
const tap = async (fn) => ((taps += 1), page.evaluate(fn));
const t1bs = Date.now();
await tap(() => document.querySelector('[aria-label="Pause"]')?.click());
await sleep(200);
await tap(() =>
  [...document.querySelectorAll('[data-testid="rush-paused"] button')]
    .find((b) => /^Open your restaurant/.test(b.textContent.trim()))
    ?.click(),
);
await page.waitForSelector('[data-testid="restaurant-name-card"]', { timeout: 90000 });
const t1b = Date.now() - t1bs;
await sleep(300);
const t2s = Date.now();
await tap(() =>
  document.querySelector('[data-testid="restaurant-name-form"] [role="radio"]')?.click(),
);
await tap(() =>
  [...document.querySelectorAll('[data-testid="restaurant-name-form"] button')]
    .find((b) => /Open the doors|Keep/.test(b.textContent))
    ?.click(),
);
await page.waitForFunction(
  () => /·\s*(?:\d+\/\d+\s+[a-z-]+|\d+% peeled)/i.test(document.body.innerText),
  { timeout: 90000 },
);
const t2 = Date.now() - t2s;
const bytes = await page.evaluate(() =>
  Math.round(
    performance.getEntriesByType("resource").reduce((n, r) => n + (r.transferSize || 0), 0) / 1024,
  ),
);
console.log(
  JSON.stringify({
    net: process.env.KC_NET || "fast4g",
    cpu: "4x",
    taster_shell_ms: tShell,
    taster_belt_ms: t1,
    taster_to_name_card_ms: t1b,
    pick_to_first_cut_ms: t2,
    taps_to_first_cut: taps,
    transferred_kib: bytes,
  }),
);
await browser.close();
const ok = process.env.KC_NET === "slow4g" || process.env.KC_NET === "none" ? true : t1 <= 5000;
console.log(ok ? "PASS first screen within 5 s" : "FAIL first screen took more than 5 s");
process.exit(ok ? 0 : 1);
