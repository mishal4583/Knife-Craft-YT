/**
 * DESIGN AUDIT (developer 2026-12-25, "deep check for bugs and issues and make sure these are not repeated"): visits every page, tab and mini-game card and MEASURES the
 * faults of the "Bugs and Issues" document, so that none of them can come back unseen:
 *   CONTRAST  text that is hard to read on what is really painted behind it (WCAG AA: 4.5, or 3 for large text)
 *   CUT       text cut off by its box          SPILL   text running out of its card or button
 *   TIGHT     text closer than 4 px to the side of its card       TOUCH   two cards with no space between them
 *   UNEVEN    cards of one row that are not one height            BEIGE   a big flat beige surface
 *   OFFSCREEN a card that runs out of the window and cannot be scrolled
 *   COVERED   words with something lying over them
 *   OVERLAP   two texts on top of each other                      BROKEN  a picture that did not load, or an error in the console
 * Run: KC_YOUTUBE_STANDIN=1 KC_SIZE=1520x760 LV=60 node tools/e2e/designaudit.mjs [--only=market,kitchen] [--shots]     (one size a run; run several at once on one server)
 * Exit 1 when anything is found. Pictures: tools/e2e/out/da-<width>-<page>.png
 */
import {
  MOVED_IN_BUSINESS,
  PAIGE_QUIET,
  boot,
  launch,
  openSection,
  openShortcut,
  seedSave,
  shot,
  sleep,
} from "./harness.mjs";
import { contrast, measure } from "./designmeasure.mjs";

const [W, H] = (process.env.KC_SIZE || "1520x760").split("x").map(Number);
const LEVEL = Number(process.env.LV || 60);
const arg = (n) => (process.argv.find((a) => a.startsWith(`--${n}=`)) ?? "").slice(n.length + 3);
const ONLY = arg("only").split(",").filter(Boolean);
const SHOTS = process.argv.includes("--shots");
const CRATE = ["tomato", "carrot", "lettuce", "apple", "onion", "basil"];
const SEEN =
  "shop,inventory,rack,business,staff,equipment,second-floor,restaurant,menu,progress".split(",");
const save = seedSave({
  credits: 742_000,
  business: {
    ...MOVED_IN_BUSINESS,
    assistant: PAIGE_QUIET,
    sectionsSeen: SEEN,
    inventory: Object.fromEntries(
      [...CRATE, "potato"].map((id) => [
        id,
        { ingredientId: id, quantity: 4, unitCost: 100, purchaseDay: 1 },
      ]),
    ),
    // a delivery waits, so that every mini-game opens
    fridgeSort: {
      crate: CRATE,
      counts: Object.fromEntries(CRATE.map((id) => [id, 1])),
      seed: 1,
    },
    stockroomSort: {
      crate: [
        { id: "tongs", sets: 1 },
        { id: "ladles", sets: 1 },
        { id: "whisks", sets: 1 },
      ],
      seed: 1,
    },
  },
  levelProgress: {
    currentLevelId: `level-${LEVEL}`,
    highestUnlockedLevelId: `level-${LEVEL}`,
    completedLevelIds: Array.from({ length: LEVEL - 1 }, (_, i) => `level-${i + 1}`),
    campaignVersion: 4,
  },
  story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
});

/** Runs in the page: everything but the contrast, and the boxes the contrast needs. */
const { browser, page } = await launch({
  helperCard: true,
  nameCard: process.env.KC_PART === "name",
});
await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
let errors = [];
page.on("pageerror", (e) => errors.push(`BROKEN|page error ${String(e).slice(0, 120)}`));
page.on("response", (r) => {
  if (r.status() >= 400) errors.push(`BROKEN|${r.status()} ${new URL(r.url()).pathname}`);
});
page.on("console", (m) => {
  if (m.type() === "error" && !/favicon|Failed to load resource/i.test(m.text()))
    errors.push(`BROKEN|console ${m.text().slice(0, 120)}`);
});
let found = 0;
let pages = 0;
const press = (sel) =>
  page.evaluate((s) => {
    const el = [...document.querySelectorAll(s)].find((e) => e.getBoundingClientRect().width > 0);
    el?.click();
    return !!el;
  }, sel);
const word = (re) =>
  page.evaluate((src) => {
    const r = new RegExp(src);
    const b = [...document.querySelectorAll("button, [role=tab]")].find(
      (x) => r.test(x.textContent.trim()) && x.getBoundingClientRect().width > 0,
    );
    b?.click();
    return !!b;
  }, re.source);
const scroller = (to) =>
  page.evaluate((n) => {
    const el = [...document.querySelectorAll("body *")]
      .filter((e) => {
        const s = getComputedStyle(e);
        return /(auto|scroll)/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 40;
      })
      .sort((a, b) => b.clientHeight * b.clientWidth - a.clientHeight * a.clientWidth)[0];
    if (!el) return false;
    const was = el.scrollTop;
    el.scrollTop = n * el.clientHeight * 0.85;
    return n === 0 || el.scrollTop > was + 8;
  }, to);
/** The page as it opens, and each screenful below it. */
async function look(name) {
  if (ONLY.length && !ONLY.some((o) => name.startsWith(o))) return;
  const all = [];
  for (let n = 0; n < 5; n++) {
    if (n && !(await scroller(n))) break;
    await sleep(n ? 150 : 700);
    // the pictures in the window arrive first; one that never does is reported as broken
    await page
      .waitForFunction(
        () =>
          [...document.images].every((i) => {
            const b = i.getBoundingClientRect();
            return i.complete || b.width < 4 || b.bottom < 0 || b.top > innerHeight;
          }),
        { timeout: 12000 },
      )
      .catch(() => all.push("BROKEN|a picture did not arrive in 12 s"));
    const m = await page.evaluate(measure);
    let pale = await contrast(page, m.texts);
    if (pale.length) {
      // a card that was still fading in is not a pale card: only what is pale twice counts
      await sleep(700);
      const again = await contrast(page, (await page.evaluate(measure)).texts);
      const key = (x) => x.replace(/ [\d.]+ of .*/, "");
      const both = new Set(again.map(key));
      pale = pale.filter((x) => both.has(key(x)));
    }
    all.push(...m.out, ...pale);
    if (SHOTS) await shot(page, `da-${W}-${name}${n ? `-${n}` : ""}`);
  }
  await scroller(0);
  all.push(...errors);
  errors = [];
  pages += 1;
  const list = [...new Set(all)];
  found += list.length;
  console.log(`${list.length ? "FAIL" : "PASS"} ${W}x${H} ${name}`);
  for (const l of list) console.log(`     ${l.replace("|", "  ")}`);
}
const go = async (name, act) => {
  try {
    if ((await act()) === false) return console.log(`---- ${W}x${H} ${name}: not there`);
    await look(name);
  } catch (e) {
    found += 1;
    console.log(`FAIL ${W}x${H} ${name} ERROR ${String(e).slice(0, 140)}`);
  }
};
const home = async () => {
  await boot(page, save);
  await sleep(1100);
  for (let i = 0; i < 3; i++) {
    await word(/^(Later|Not now)$/);
    await sleep(250);
  }
};
const PART = process.env.KC_PART || "all";
// KC_PART=name: the restaurant name card alone (developer 2026-12-28; launch leaves it on screen only for this part)
if (PART === "name") {
  save.settings.restaurantNameByGame = true;
  await home();
  await page.waitForSelector('[data-testid="restaurant-name-card"]', { timeout: 15000 });
  await go("name-card", async () => {});
}
// KC_PART=kalpaka: the Restaurant map with the Kalpaka tree, and the tree's own view (developer 2026-12-28)
if (PART === "kalpaka") {
  await home();
  await go("restaurant", () => press('[data-nav="restaurant-map"]'));
  await go("kalpaka", () => press('[data-testid="kalpaka-tree"]'));
}
if (PART === "all" || PART === "pages") {
  await home();
  await go("kitchen", async () => {});
  await go("kitchen-order", () => press('[aria-controls="kitchen-order-details"]'));
  await go("orders", () => word(/^See all orders/));
  await home();
  await go("market", () => openSection(page, "Market"));
  for (const t of "Knives,Cutting Boards,Ingredients,Blacksmith,Smallwares,Tableware,Takeaway,Cleaning,Second Floor".split(
    ",",
  ))
    await go(`market-${t.replace(/\W/g, "")}`, () => word(new RegExp(`^\\S*\\s*${t}`)));
  await go("business", () => openShortcut(page, "business"));
  for (const t of "Equipment,Upgrades,Staff,Suppliers,Menu,Operations".split(","))
    await go(`business-${t}`, () => word(new RegExp(`^\\S*\\s*${t}`)));
  await go("inventory", () => openShortcut(page, "inventory"));
  for (const t of "Supplies".split(","))
    await go(`inventory-${t}`, () => word(new RegExp(`^\\S*\\s*${t}`)));
  await home();
  await go("achievements", () => press('[data-testid="kitchen-rank"]'));
  await go("badges", () => word(/^\S*\s*(Skill )?[Bb]adges/));
  await home();
  await go("service-check", () => word(/^Open for service$/));
  await home();
  await go("restaurant", () => press('[data-nav="restaurant-map"]'));
  await go("second-floor", () => word(/2nd Floor|Second Floor|Upstairs/));
}
/** The how-to cards of a game, closed as a player closes them. */
const play = () =>
  page.evaluate(() => {
    let any = false;
    for (let i = 0; i < 8; i++) {
      const b =
        document.querySelector("[data-game-guide] .kc-gg-tap") ??
        [...document.querySelectorAll("button")].find((x) =>
          /^(Got it|Let.s go!?|Skip|OK|Start.*|Play)$/i.test(x.textContent.trim()),
        );
      if (!b) break;
      b.click();
      any = true;
    }
    return any;
  });
const GAMES =
  "inspection,fridge-sort,sauce,stockroom,fridge-check,car-park,dessert-run,kitchen-dispatch,festival".split(
    ",",
  );
if (PART !== "pages" && PART !== "sheet" && PART !== "name" && PART !== "kalpaka")
  for (const [n, id] of GAMES.entries()) {
    if (ONLY.length && !ONLY.some((o) => `game-${id}`.startsWith(o))) continue;
    // KC_PART=games1 / games2: half of them each
    if (/[12]$/.test(PART) && (n % 2) + 1 !== Number(PART.at(-1))) continue;
    // (Fridge Sort opens once the delivery has been checked)
    if (id === "fridge-sort")
      save.business.deliveryInspection = { seed: 1, inspected: 99, howto: 1 };
    else delete save.business.deliveryInspection;
    await home();
    await go(`game-${id}`, async () => {
      await press('[data-testid="minigames-shortcut"]');
      await sleep(800);
      if (!(await press(`[data-testid="${id === "festival" ? "mg-festival" : `minigame-${id}`}"]`)))
        return false;
      // the game's own code arrives
      await page.waitForFunction(
        () =>
          !document.querySelector('[data-testid="minigames-sheet"]') &&
          document.body.innerText.trim().length > 20,
        { timeout: 20000 },
      );
      await sleep(900);
    });
    if (await play()) {
      await sleep(900);
      await go(`game-${id}-play`, async () => {});
    }
  }
if (PART !== "pages" && PART !== "name" && PART !== "kalpaka" && !/^games/.test(PART)) {
  await home();
  for (const t of ["games", "cleaning", "collection"])
    await go(`sheet-${t}`, async () => {
      await press('[data-testid="minigames-shortcut"]');
      await sleep(700);
      return t === "games" ? undefined : press(`[data-testid="minigames-tab-${t}"]`);
    });
  await home();
  await go("settings", () => press('[aria-label="Settings"]'));
}
await browser.close();
console.log(
  `DESIGN AUDIT ${W}x${H} level ${LEVEL}: ${pages} pages, ${found ? `${found} finding(s)` : "ALL PASS"}`,
);
process.exit(found ? 1 : 0);
