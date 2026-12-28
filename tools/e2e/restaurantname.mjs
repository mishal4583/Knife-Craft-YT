// Restaurant name (developer 2026-10-17; RULE CHANGE 2026-12-28: "start from the cutting itself and after the second level display this card"), restaurant build:
//   1. A new player: no card; the game gives the restaurant a name from its list and Level 1's cutting starts. A reload does not ask either.
//   2. One service done: still no card. Two services done: the card, on the Kitchen, with the game's name on the painted sign and ticked in the list; no text field.
//   3. The card fits whole at every size (each name, the big button and the link on screen, 40 px or more, the sign's words inside the sign); screenshots.
//   4. Picking another name writes it on the sign and "Open the doors" saves it; a reload does not ask again.
//   5. "Keep …" keeps the game's name and also ends the asking; a save with its own name is never asked; an old save with none is.
//   6. Settings → Restaurant name: change it → saved; the Restaurant map's sign shows it.
// Prints PASS/FAIL per check and exits 1 on any failure.
import {
  MOVED_IN_BUSINESS,
  launch,
  boot,
  freshPlayer,
  seedSave,
  shot,
  sleep,
  readSave,
} from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const { browser, page, logs } = await launch({ nameCard: true });
const CARD = '[data-testid="restaurant-name-card"]';
const hasCard = () => page.$(CARD).then((c) => !!c);
const press = (re) =>
  page.evaluate(
    (src, card) =>
      [...document.querySelectorAll(`${card} button`)]
        .find((b) => new RegExp(src).test(b.textContent.trim()))
        ?.click(),
    re.source,
    CARD,
  );
const seeded = (done, name, byGame) => {
  const save = seedSave({
    business: MOVED_IN_BUSINESS,
    levelProgress: {
      currentLevelId: `level-${done + 1}`,
      highestUnlockedLevelId: `level-${done + 1}`,
      completedLevelIds: Array.from({ length: done }, (_, i) => `level-${i + 1}`),
      campaignVersion: 4,
    },
  });
  if (name === undefined) delete save.settings.restaurantName;
  else save.settings.restaurantName = name;
  if (byGame) save.settings.restaurantNameByGame = true;
  return save;
};

// ---------- 1. A new player ----------
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
await freshPlayer(page);
await page.waitForFunction(
  () => /·\s*(?:\d+\/\d+\s+[a-z-]+|\d+% peeled)/i.test(document.body.innerText),
  { timeout: 30000 },
);
const fresh = await readSave(page);
const cardAtStart = await hasCard();
await page.reload({ waitUntil: "networkidle0" });
await sleep(2500);
const again = await readSave(page);
check(
  "1 a new player starts at the cutting board with a name the game chose; a reload keeps it and does not ask",
  !cardAtStart &&
    !(await hasCard()) &&
    !!fresh.settings.restaurantName &&
    fresh.settings.restaurantNameByGame === true &&
    again.settings.restaurantName === fresh.settings.restaurantName,
  { name: fresh.settings.restaurantName, after: again.settings.restaurantName },
);

// ---------- 2. After the second service ----------
await boot(page, seeded(1, "Sunny Side Cafe", true));
await sleep(3000);
const afterOne = await hasCard();
await boot(page, seeded(2, "Sunny Side Cafe", true));
await page.waitForSelector(CARD, { timeout: 15000 });
const looks = await page.evaluate(
  (card) => ({
    sign: document.querySelector('[data-testid="restaurant-name-form-picked"]')?.textContent,
    ticked: [...document.querySelectorAll(`${card} [aria-checked="true"]`)].map((b) =>
      b.textContent.trim(),
    ),
    names: document.querySelectorAll(`${card} [role="radio"]`).length,
    fields: document.querySelectorAll(`${card} input, ${card} textarea`).length,
    text: document.querySelector(card).innerText.replace(/\s+/g, " "),
  }),
  CARD,
);
check(
  "2 one service: no card; two: the card asks about the name, the present one on the sign and ticked, 12 names, no text field",
  !afterOne &&
    looks.sign === "Sunny Side Cafe" &&
    looks.ticked.join() === "Sunny Side Cafe" &&
    looks.names === 12 &&
    looks.fields === 0 &&
    /Name your restaurant/.test(looks.text) &&
    /Do you want to change the name\?/.test(looks.text) &&
    /Keep "Sunny Side Cafe"/.test(looks.text),
  looks,
);

// ---------- 3. Every size ----------
for (const [w, h] of [
  [390, 844],
  [320, 568],
  [360, 640],
  [768, 1024],
  [844, 390],
  [667, 375],
  [1520, 760],
  [1920, 540],
]) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await sleep(900);
  const bad = await page.evaluate((card) => {
    const out = [];
    const box = (e) => e.getBoundingClientRect();
    for (const b of document.querySelectorAll(`${card} button`)) {
      const r = box(b);
      const t = b.textContent.trim();
      if (r.top < 0 || r.left < 0 || r.bottom > innerHeight + 0.5 || r.right > innerWidth + 0.5)
        out.push(`off screen: ${t} ${Math.round(r.top)}-${Math.round(r.bottom)}`);
      if (r.height < 40) out.push(`small: ${t} ${Math.round(r.height)}`);
      if (b.scrollWidth > b.clientWidth + 1) out.push(`cut: ${t}`);
      const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      if (!top || !b.contains(top)) out.push(`covered: ${t}`);
    }
    const house = box(document.querySelector(`${card} .rnc-house`));
    if (house.top < 0) out.push(`roof cut ${Math.round(house.top)}`);
    if (document.documentElement.scrollWidth > innerWidth) out.push("sideways scroll");
    return out;
  }, CARD);
  const words = [];
  for (let i = 0; i < 12; i++) {
    await page.evaluate(
      (n, card) => document.querySelectorAll(`${card} [role="radio"]`)[n].click(),
      i,
      CARD,
    );
    await sleep(40);
    const over = await page.evaluate(() => {
      const el = document.querySelector('[data-testid="restaurant-name-form-picked"]');
      const board = el.getBoundingClientRect();
      const lines = [...el.children].map((line) => {
        const range = document.createRange();
        range.selectNodeContents(line);
        return range.getBoundingClientRect();
      });
      const out = lines.some(
        (r) => r.left < board.left - 1 || r.right > board.right + 1 || r.bottom > board.bottom + 2,
      );
      return out || lines.length > 2 || el.textContent.length < 5 ? el.textContent : null;
    });
    if (over) words.push(over);
  }
  await sleep(700);
  await shot(page, `restaurantname-${w}x${h}`);
  check(
    `3 ${w}x${h}: the whole card is on screen, every name fits the sign`,
    !bad.length && !words.length,
    {
      bad,
      words,
    },
  );
}

// ---------- 4. Another name ----------
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
await sleep(500);
await press(/^Nonna's Table$/);
await sleep(200);
const onSign = await page.$eval(
  '[data-testid="restaurant-name-form-picked"]',
  (e) => e.textContent,
);
await press(/^Open the doors/);
await sleep(900);
const named = await readSave(page);
const closed = !(await hasCard());
await page.reload({ waitUntil: "networkidle0" });
await sleep(2500);
check(
  "4 the picked name goes on the sign and is saved; the card closes and never asks again",
  onSign === "Nonna's Table" &&
    named.settings.restaurantName === "Nonna's Table" &&
    named.settings.restaurantNameByGame === undefined &&
    closed &&
    !(await hasCard()),
  { onSign, name: named.settings.restaurantName },
);

// ---------- 5. Keep; saves with and without a name ----------
await boot(page, seeded(2, "Fire & Fork", true));
await page.waitForSelector(CARD, { timeout: 15000 });
await press(/^Golden Ladle$/);
await press(/^Keep /);
await sleep(900);
const kept = await readSave(page);
await boot(page, seeded(19, "Corner Bistro"));
await sleep(2500);
const ownAsked = await hasCard();
await boot(page, seeded(19, undefined));
await page.waitForSelector(CARD, { timeout: 15000 }).catch(() => null);
const oldAsked = await hasCard();
await press(/^Keep /);
await sleep(900);
const old = await readSave(page);
check(
  "5 Keep keeps the game's name and ends the asking; a save with its own name is never asked, an old one with none is",
  kept.settings.restaurantName === "Fire & Fork" &&
    kept.settings.restaurantNameByGame === undefined &&
    !ownAsked &&
    oldAsked &&
    old.settings.restaurantName === "Your Restaurant" &&
    !(await hasCard()),
  { kept: kept.settings.restaurantName, ownAsked, oldAsked, old: old.settings.restaurantName },
);

// ---------- 6. Settings → the map ----------
await page.evaluate(() => document.querySelector('[aria-label="Settings"]')?.click());
await page.waitForSelector('[data-testid="settings-restaurant-name-picked"]', { timeout: 10000 });
const shown = await page.$eval('[data-testid="settings-restaurant-name-picked"]', (i) =>
  i.textContent.trim(),
);
await page.evaluate(() =>
  [...document.querySelectorAll('[data-testid="settings-restaurant-name"] [role="radio"]')]
    .find((b) => b.textContent.trim() === "Golden Ladle")
    ?.click(),
);
await sleep(600);
const changed = await readSave(page);
await page.evaluate(() => document.querySelector('[data-nav="restaurant-map"]')?.click());
await page.waitForSelector(".restaurant-nameboard", { timeout: 15000 }).catch(() => null);
await sleep(800);
const sign = await page
  .$eval(".restaurant-nameboard", (b) => b.textContent.trim())
  .catch(() => null);
check(
  "6 Settings shows the name and changes it; the Restaurant map's sign shows the new name",
  shown === "Your Restaurant" &&
    changed?.settings?.restaurantName === "Golden Ladle" &&
    sign === "Golden Ladle",
  { shown, saved: changed?.settings?.restaurantName, sign },
);

const errors = logs.filter((l) => /pageerror|error:/.test(l) && !/favicon/.test(l));
check("7 no page errors", errors.length === 0, errors.slice(0, 3));
await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(
  failed.length
    ? `RESTAURANT NAME E2E: ${failed.length} FAILURE(S)`
    : "RESTAURANT NAME E2E: ALL PASS",
);
process.exit(failed.length ? 1 : 0);
