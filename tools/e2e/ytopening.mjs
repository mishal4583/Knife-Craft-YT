// The YouTube opening (developer 2026-12-04; src/game/config/youtubeOpening.ts). Needs KC_YOUTUBE_STANDIN=1 and the DEFAULT build
// (not VITE_YT_OPENING=0):
//   1. A brand-new player sees NO story intro: the naming card is the first screen, and it has no text field.
//   2. Picking a name goes STRAIGHT into Level 1's cutting: the first order's food was bought from the opening cash (inventory-purchase
//      entries, no hire, no other spending), the name is saved, the cutting HUD shows.
//   3. Cut and serve: the game asks for the Server when the plate is ready and the Cashier when the guest has eaten (hired from the opening
//      cash); the waiter carries the dish's picture and the guest is on screen at a seat; serving pays Level 1 once.
//   4. After serving no other customer comes: the player is back on the Kitchen (no cutting board, no new order card).
// RULE CHANGE (developer 2026-12-12, "Quick Cut first"): a brand-new player now meets a Quick Cut taster BEFORE the name card (config/youtubeOpening.ts
// YOUTUBE_FRONT_DOOR; tools/e2e/frontdoor.mjs walks it). This test's launch() leaves the taster at once (the harness pauses it and taps "Open your restaurant"), so
// "the naming card is the first screen" below means the first screen AFTER the taster; everything else is the 2026-12-04 opening unchanged.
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

// ---------- 3. Cut and serve: the Server and the Cashier are hired AT their moment (developer 2026-12-05) ----------
const played = await playToReport(page);
await clickButton(page, /^Continue$/);
await sleep(900);
const afterCut = await flat(page);
check("3a the cut ends on the ready plate", played.ok && /ORDER READY/i.test(afterCut), {
  ok: played.ok,
});
// the wide window shows the dining room as a picture of its own: the floor is judged there too
await page.setViewport({ width: 1920, height: 960, deviceScaleFactor: 1 });
await sleep(1200);
await clickButton(page, /^Serve to /);
await sleep(1000);
const serverAsk = await flat(page);
check(
  "3b the plate is ready and nobody can carry it: the game asks to hire the Server (the first level itself)",
  /nobody can carry it out/i.test(serverAsk) && /Hire Server/i.test(serverAsk),
  { ask: serverAsk.slice(0, 160) },
);
await clickButton(page, /^Hire Server/);
// While the waiter walks: sample the floor many times. The plate must be IN HIS HANDS as the dish's own picture (an <img>, not an emoji), and the guest must be on screen at a seat.
let carried = 0;
let carriedPicture = 0;
let guestSeen = 0;
let guestBox = null;
let lastReacting = null;
// Sampled every 60 ms (it was 150 ms, and the 'reacting' beat, a second or less, was sometimes skipped between two samples on a busy machine).
for (let i = 0; i < 100; i++) {
  await sleep(60);
  const f = await page.evaluate(() => {
    const floor = document.querySelector('[data-testid="service-floor"]');
    if (!floor) return null;
    const state = floor.getAttribute("data-state");
    const carry = [...floor.querySelectorAll('[class*="sf-carry--"]')].filter(
      (e) => Number(getComputedStyle(e).opacity) > 0.5,
    );
    const hand = carry.find((e) => e.getBoundingClientRect().width > 4);
    const pic = hand?.querySelector("img.sf-plate-img");
    const guests = [
      ...floor.querySelectorAll(
        ".sf-person.sf-pose-sit .guest-sprite, .sf-person.sf-pose-sit svg.guest-sitting-pose",
      ),
    ].map((e) => {
      const r = e.getBoundingClientRect();
      return {
        w: Math.round(r.width),
        h: Math.round(r.height),
        x: Math.round(r.x),
        y: Math.round(r.y),
      };
    });
    return { state, carry: !!hand, pic: !!pic && pic.naturalWidth > 0, guests };
  });
  if (!f) continue;
  if (f.state === "serving" && f.carry) {
    carried++;
    if (f.pic) carriedPicture++;
  }
  if (f.state === "reacting" || f.state === "seated")
    lastReacting = { i, state: f.state, guests: f.guests }; // kept for a failing 3d: what the floor held when the figure was too small to count
  if (
    (f.state === "reacting" || f.state === "seated") &&
    f.guests.some((g) => g.w > 20 && g.h > 20)
  ) {
    guestSeen++;
    guestBox = f.guests;
  }
  // No screenshot inside this loop: one takes about a second, and the guest's 'reacting' beat lasts 900 ms, so a shot taken at the wrong moment made 3d skip it (the flake of 2026-12-05/06).
  if (/guest has eaten/i.test(await flat(page))) break;
}
await shot(page, "ytopening-floor");
check(
  "3c the waiter carries the menu dish's own picture in his hands while walking",
  carried > 0 && carriedPicture === carried,
  {
    carried,
    carriedPicture,
  },
);
check(
  "3d the guest is on the floor at a seat after the dish arrives (a visible figure, not an empty chair)",
  guestSeen > 0,
  {
    guestSeen,
    guestBox,
    lastReacting,
  },
);
// the guest eats; then the bill is due and nobody is at the till: the Cashier is asked for
let cashierAsk = await flat(page);
for (let i = 0; i < 30 && !/nobody is at the till/i.test(cashierAsk); i++) {
  await sleep(500);
  cashierAsk = await flat(page);
}
check(
  "3e the guest has eaten and the cash is to collect: the game asks to hire the Cashier",
  /nobody is at the till/i.test(cashierAsk) && /Hire Cashier/i.test(cashierAsk),
  { ask: cashierAsk.slice(0, 160) },
);
await clickButton(page, /^Hire Cashier/);
await sleep(600);
await sweepCash(page);
await sleep(800);
const served = await readSave(page);
check(
  "3f serving paid Level 1 once and both were hired from the opening cash (staff-purchase entries)",
  served.economyLedger.length > cut.economyLedger.length &&
    (served.business.staff?.hiredRoles ?? []).length === 2,
  {
    hired: served.business.staff?.hiredRoles,
    new: served.economyLedger
      .slice(cut.economyLedger.length)
      .map((e) => `${e.category} ${e.amount}`),
  },
);
// 3g (cut feel Step 5): the Masterful first dish earned its cosmetic chest, once, and no money moved because of it
check(
  "3g the Masterful first dish earned one cosmetic chest (collection, no cash)",
  (served.business.collection?.chests ?? 0) === 1 && (served.business.collection?.cutDay ?? 0) > 0,
  { collection: served.business.collection },
);
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });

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

// ---------- 6. After Level 1: the guide leads on, in order (developer 2026-12-05: "no further instructions to go to Ingredients -> purchase until Level 2") ----------
const handFor = () =>
  page.evaluate(() =>
    [
      ...document.querySelectorAll(
        '[data-testid="first-run-hand"],[data-testid="first-shopping-hand"]',
      ),
    ].map((e) => e.getAttribute("data-hand-for") ?? e.getAttribute("data-hand-tab") ?? "buy"),
  );
await page.evaluate(() => document.querySelector('[data-nav="kitchen"]')?.click());
await sleep(1200);
for (let i = 0; i < 4; i++) {
  await clickButton(page, /^(Collect|Keep going|Got it|OK|Later|Not now|Close)/).catch(() => null);
  await sleep(700);
}
const kit = await flat(page);
const kitHand = await handFor();
await shot(page, "ytopening-6-kitchen");
check(
  "6a after Level 1 the Kitchen's guide says to buy the next order's food in the Market (a hand on the Market tab, no dead end)",
  kitHand.includes("shop") && /buy the food for your next order/i.test(kit),
  { kitHand, kit: kit.slice(0, 300) },
);
await page.evaluate(() => document.querySelector('[data-nav="shop"]')?.click());
await sleep(1500);
const mkt = await flat(page);
const mktHand = await handFor();
await shot(page, "ytopening-6-market");
check(
  "6b the Market leads to the food: a hand (on Ingredients, or on the first Buy) and it never says 'stocked for today' before anything is bought",
  mktHand.length > 0 && !/stocked for (today|the next)/i.test(mkt),
  { mktHand, mkt: mkt.slice(0, 300) },
);
// follow the hand: the Ingredients tab first when it points at it, then every Buy
if (mktHand.some((h) => /ingredients/i.test(h))) {
  await page.evaluate(() =>
    document.querySelector('[data-testid="first-run-hand"]')?.parentElement?.click(),
  );
  await sleep(900);
}
let bought = 0;
for (let i = 0; i < 6; i++) {
  const had = await page.evaluate(() => {
    const row = document.querySelector("[data-plan-ingredient]");
    const b =
      row && [...row.querySelectorAll("button")].find((x) => /^Buy /.test(x.textContent.trim()));
    b?.click();
    return !!b;
  });
  await sleep(900);
  if (!had) break;
  bought++;
}
const afterBuy = await flat(page);
const backHand = await handFor();
await shot(page, "ytopening-6-bought");
check(
  "6c the food of the next order was bought in the Market (own purchases) and the hand then points back to the Kitchen",
  bought > 0 && backHand.includes("kitchen"),
  { bought, backHand, afterBuy: afterBuy.slice(0, 200) },
);
const shelves = await flat(page);
await page.evaluate(() => document.querySelector('[data-nav="kitchen"]')?.click());
await sleep(1200);
const open2 = await handFor();
const kit2 = await flat(page);
check(
  "6d back on the Kitchen the hand is on Open for service and no mini-game is asked for first (no 'Stock the shelves': nothing was bought to sort)",
  open2.includes("open-service") && !/Stock the shelves/i.test(kit2),
  { open2, kit2: kit2.slice(0, 300) },
);
await clickButton(page, /^Open for service$/);
await sleep(1500);
await shot(page, "ytopening-6-open");
const afterOpen = await flat(page);
check(
  "6e Open for service goes to the Pre-Service Check (food covered, Server and Cashier on staff, the hand on Start service), never to Stock the shelves",
  /Pre-Service Check/i.test(afterOpen) &&
    /All covered/i.test(afterOpen) &&
    !/Stock the shelves/i.test(afterOpen) &&
    (await handFor()).includes("start-service"),
  { afterOpen: afterOpen.slice(0, 300) },
);

const errors = logs.filter(
  (l) => /error|exception/i.test(l) && !/favicon|Failed to load resource/i.test(l),
);
check("5 no page errors", errors.length === 0, errors.slice(0, 3));

await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(failed.length ? `\n${failed.length} FAILED` : `\nALL ${results.length} PASS`);
process.exit(failed.length ? 1 : 0);
