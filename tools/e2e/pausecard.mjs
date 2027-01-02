/**
 * THE PAUSE CARD, in every game (developer 2027-01-01, their mock-up; src/components/kc/toon/PauseCard.tsx). Each game is opened and paused with its own Pause button; the window is then
 * set to every size while it stays paused.
 *  C1 <game> <size>: the card lies on top of everything; card, plaque and hat are inside the window, its five pictures are drawn, every button is at least 40 px high, in view and not cut, no words run out of their button
 *  C2 <game>: Resume closes it      C3 the card's buttons are one green Resume and cream others       E no errors
 * Run: KC_YOUTUBE_STANDIN=1 KC_PART=a|b|c node tools/e2e/pausecard.mjs   -> tools/e2e/out/pause-<game>-<size>.png
 */
import {
  MOVED_IN_BUSINESS,
  PAIGE_QUIET,
  REQUIRED_PLAYS_DONE,
  ROUTINE_DONE_DAY_1,
  GAME_URL,
  boot,
  clickButton,
  launch,
  openShortcut,
  plant,
  seedSave,
  shot,
  sleep,
} from "./harness.mjs";

const PART = process.env.KC_PART || "a";
const SIZES = (process.env.KC_SIZES || "390x844,320x568,1520x760,844x390,768x1024,1024x768").split(
  ",",
);
let failed = 0;
const check = (name, ok, detail) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : ` ${JSON.stringify(detail)}`}`);
  if (!ok) failed++;
};
const FOOD = "tomato,carrot,lettuce,apple,onion,basil,salmon,cheddar,potato".split(",");
const save = seedSave({
  credits: 742_000,
  business: {
    ...MOVED_IN_BUSINESS,
    assistant: PAIGE_QUIET,
    carPark: { howto: true },
    sectionsSeen: ["shop", "inventory", "rack", "business"],
    inventory: Object.fromEntries(
      FOOD.map((id) => [id, { ingredientId: id, quantity: 9, unitCost: 100, purchaseDay: 1 }]),
    ),
    fridgeSort: {
      crate: FOOD.slice(0, 6),
      counts: Object.fromEntries(FOOD.slice(0, 6).map((id) => [id, 1])),
      seed: 1,
    },
    deliveryInspection: { seed: 1, inspected: PART === "a" ? 0 : 99, howto: 31 },
    stockroomSort: {
      crate: ["tongs", "ladles", "whisks"].map((id) => ({ id, sets: 1 })),
      seed: 1,
    },
  },
  levelProgress: {
    currentLevelId: "level-30",
    highestUnlockedLevelId: "level-30",
    completedLevelIds: Array.from({ length: 29 }, (_, i) => `level-${i + 1}`),
    campaignVersion: 4,
  },
  story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
});
/** A service that can open at once: Level 6, everybody hired, food for it, nothing waiting before it. */
const serviceSave = seedSave({
  credits: 90_000,
  business: {
    ...MOVED_IN_BUSINESS,
    ...REQUIRED_PLAYS_DONE,
    ...ROUTINE_DONE_DAY_1,
    sauceStation: { howto: 1, rounds: 1, doneDay: 1 },
    assistant: PAIGE_QUIET,
    sectionsSeen: ["shop", "inventory", "rack", "business"],
    refrigerator: { refrigeratorId: "professional-refrigerator" },
    staff: { hiredRoles: ["server", "cashier"] },
    inventory: Object.fromEntries(
      [...FOOD, "chicken", "cucumber", "bread", "garlic", "mushroom", "zucchini", "mozzarella"].map(
        (id) => [id, { ingredientId: id, quantity: 9, unitCost: 0, purchaseDay: 1 }],
      ),
    ),
  },
  levelProgress: {
    currentLevelId: "level-6",
    highestUnlockedLevelId: "level-6",
    completedLevelIds: [1, 2, 3, 4, 5].map((n) => `level-${n}`),
    campaignVersion: 4,
  },
  story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
});
const { browser, page, logs } = await launch();
const q = (id) => `[data-testid="${id}"]`;
const tap = async (sel, wait = 400) => {
  const ok = await page.evaluate((s) => {
    const e = document.querySelector(s);
    e?.click();
    return !!e;
  }, sel);
  await sleep(wait);
  return ok;
};
const loaded = () =>
  page.waitForFunction(
    () => document.elementFromPoint(5, 5)?.closest("#loading-overlay") === null,
    { timeout: 20000 },
  );
const sheet = (game, start) => async () => {
  await boot(page, save);
  await sleep(700);
  await openShortcut(page, "minigames");
  await page.waitForSelector(q(`minigame-${game}`), { timeout: 8000 });
  await tap(q(`minigame-${game}`), 1500);
  if (start) await tap(start, 500);
};
const query = (qs) => async () => {
  await plant(page, save, `${GAME_URL.split("?")[0]}?${qs}`);
  await loaded();
  await sleep(1500);
};
const GAMES = {
  a: [
    [
      "stock",
      "stock-paused",
      sheet("stockroom", q("stock-start")),
      q("stock-pause"),
      q("stock-hint"),
    ],
    ["inspection", "insp-paused", sheet("inspection", q("insp-start")), q("insp-pause")],
    ["fridge-check", "fc-paused", sheet("fridge-check"), q("fc-pause")],
    ["sauce", "sauce-paused", sheet("sauce", q("sauce-start")), q("sauce-pause")],
  ],
  b: [
    [
      "fridge-sort",
      "sort-paused",
      async () => {
        await sheet("fridge-sort", '[data-testid^="sort-token-"]')();
        await tap("[data-target-id]", 500); // (the first piece starts the round; before it the button is Back)
      },
      q("sort-pause"),
    ],
    [
      "car-park",
      "carpark-paused",
      query("carPark=22"),
      `${q("car-park-game")} [aria-label="Pause"]`,
    ],
    ["van", "kd-overlay", query("kitchenDispatch=30"), q("kd-pause")],
    ["dessert", "dr-overlay", query("dessertRun=30"), q("dr-pause")],
  ],
  c: [
    [
      "festival",
      "fest-paused",
      async () => {
        await query("festival=1&stage=2")();
        // (a plain tap: `clickButton` scrolls the button into view, and the stage with it)
        await tap('[data-testid="fest-intro"] .fest-primary', 800);
      },
      q("fest-pause"),
    ],
    [
      "service",
      "prep-paused",
      async () => {
        await boot(page, serviceSave);
        await page.evaluate(() => document.querySelector('[data-nav="kitchen"]')?.click());
        await sleep(600);
        for (let i = 0; i < 8 && !(await page.$("[data-game-viewport] canvas")); i++) {
          await clickButton(page, /^Open for service$/).catch(() => null);
          await sleep(500);
          await clickButton(
            page,
            /^(?:OPEN THE RESTAURANT|🚪 Open restaurant|START SERVICE|🔥 Start service)$/i,
          ).catch(() => null);
          await sleep(900);
        }
        // the dining room first: the guest's card, then the board
        for (let i = 0; i < 30; i++) {
          const asked = await page.evaluate(() => {
            const b = [...document.querySelectorAll("button")].find((x) =>
              /Start cooking$/i.test(x.textContent.trim()),
            );
            b?.click();
            return !!b;
          });
          await sleep(asked ? 2500 : 500);
          if (asked) break;
        }
      },
      '[data-game-viewport] ~ * [aria-label="Pause"], [aria-label="Pause"]',
    ],
  ],
}[PART];

const look = (id) =>
  page.evaluate((veil) => {
    const card = document.querySelector(`[data-testid="${veil}"] [data-testid="pause-card"]`);
    if (!card) return { bad: ["no card"] };
    const bad = [];
    const dark = card.parentElement.getBoundingClientRect();
    // (an upright tablet keeps the van's and Dessert Run's 9:16 stage, with their painted room beside it)
    if (
      innerWidth / innerHeight >= 1.3 &&
      (dark.left > 1 ||
        dark.top > 1 ||
        dark.right < innerWidth - 1 ||
        dark.bottom < innerHeight - 1)
    )
      bad.push("the veil does not cover the window");
    const box = (e) => e.getBoundingClientRect();
    const inside = (r) =>
      r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1;
    if (!inside(box(card))) bad.push("card outside the window");
    if (!inside(box(card.querySelector(".pz-plaque")))) bad.push("plaque or hat cut");
    for (const im of card.querySelectorAll("img"))
      if (!im.complete || !im.naturalWidth) bad.push(`picture ${im.src.split("/").pop()}`);
    const body = box(card.querySelector(".pz-body"));
    const scrolls = card.hasAttribute("data-fit-scroll");
    const buttons = [...card.querySelectorAll("button")];
    let last = null;
    for (const b of buttons) {
      const r = box(b);
      const name = b.textContent.trim();
      const top = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2);
      if (!b.contains(top)) bad.push(`${name}: something lies over it`);
      if (r.height < 40) bad.push(`${name}: ${Math.round(r.height)} px high`);
      if (r.bottom > body.bottom + 1 || r.top < body.top - 1) bad.push(`${name}: cut`);
      if (b.scrollWidth > b.clientWidth + 1) bad.push(`${name}: words run out`);
      if (last && r.top < last.bottom - 1 && r.left < last.right - 1) bad.push(`${name}: overlaps`);
      last = r;
    }
    const line = box(card.querySelector(".pz-line span"));
    const plaque = box(card.querySelector(".pz-plaque"));
    if (line.top < plaque.bottom - 3) bad.push("the line touches the plaque");
    if (line.bottom > box(buttons[0]).top) bad.push("the line touches Resume");
    return {
      bad,
      scrolls,
      fit: card.style.getPropertyValue("--fit"),
      green: buttons.filter((b) => b.classList.contains("pz-go")).map((b) => b.textContent.trim()),
      n: buttons.length,
    };
  }, id);

for (const [name, veil, open, pause, first] of GAMES) {
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  try {
    await open();
    if (first) await tap(first);
    for (let i = 0; i < 6 && !(await page.$(q(veil))); i++) await tap(pause, 500);
  } catch (e) {
    check(`C1 ${name} opens`, false, String(e).slice(0, 160));
    continue;
  }
  let one = null;
  for (const size of SIZES) {
    const [w, h] = size.split("x").map(Number);
    await page.setViewport({ width: w, height: h, deviceScaleFactor: w > 1400 ? 1 : 2 });
    await sleep(700);
    one = await look(veil);
    await shot(page, `pause-${name}-${size}`);
    check(`C1 ${name} ${size}: whole, drawn and tappable`, !one.bad.length, one);
  }
  check(`C3 ${name}: Resume is the one green button`, `${one?.green}` === "Resume", one);
  await clickButton(page, /^Resume$/).catch(() => null);
  await sleep(500);
  check(`C2 ${name}: Resume closes it`, !(await page.$(q(veil))));
}
const errors = logs.filter((l) =>
  /error|exception/i.test(typeof l === "string" ? l : JSON.stringify(l)),
);
check("E no errors", errors.length === 0, errors.slice(0, 3));
await browser.close();
process.exit(failed ? 1 : 0);
