// THE CAST'S TWELVE NEWCOMERS (developer 2026-12-07): the Collection Book shows 18 guest cards (names fit, a later guest says they arrive later), and on the cutting screen a dish
// fetches only its three guests' heads. Seeds a save at a level with every card found, then a Level 1 save.
//
//   KC_YOUTUBE_STANDIN=1 node tools/e2e/castguests.mjs
process.env.KC_YOUTUBE_STANDIN = "1";
const { launch, boot, seedSave, sleep, shot, clickButton, MOVED_IN_BUSINESS, PAIGE_QUIET } =
  await import("./harness.mjs");
const { playToReport, geometryFromCanvas } = await import("./solver.mjs");

const IDS = [
  "sir-slice",
  "toasty",
  "judge-onion",
  "captain-carrot",
  "baron-bagel",
  "professor-pickle",
  "sensei-garlic",
  "rockstar-chili",
  "queen-berry",
  "wizard-broccoli",
  "dj-donut",
  "auntie-avocado",
  "detective-mushroom",
  "cowboy-corn",
  "viking-potato",
  "astro-lemon",
  "skater-radish",
  "sleepy-cheese",
];
let failed = false;
const check = (name, ok, detail) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${JSON.stringify(detail)}`);
  if (!ok) failed = true;
};
const save = (level, owned) =>
  seedSave({
    business: {
      ...MOVED_IN_BUSINESS,
      assistant: PAIGE_QUIET,
      sectionsSeen: ["shop", "inventory", "rack", "business"],
      collection: { v: 1, owned, chests: 0, opened: 0, earnedDay: 0, cutDay: 0, equipped: {} },
    },
    levelProgress: {
      currentLevelId: `level-${level}`,
      highestUnlockedLevelId: `level-${level}`,
      completedLevelIds: Array.from({ length: level - 1 }, (_, i) => `level-${i + 1}`),
      campaignVersion: 4,
    },
    story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
    settings: { sound: false, music: false, reducedMotion: false, restaurantName: "Test Kitchen" },
  });

for (const [w, h] of [
  [320, 568],
  [390, 844],
  [1917, 893],
]) {
  const { browser, page, logs } = await launch();
  try {
    await page.setViewport({ width: w, height: h, deviceScaleFactor: 1, hasTouch: w < 700 });
    for (const [name, level, owned] of [
      ["all", 91, IDS.map((i) => `card-${i}`)],
      ["early", 1, []],
    ]) {
      await boot(page, save(level, owned));
      await sleep(900);
      // Kitchen > View Details > See all orders > the Collection tile
      await clickButton(page, /View Details/);
      await sleep(600);
      await clickButton(page, /See all orders/);
      await page.waitForSelector('[data-testid="collection-tile"]', { timeout: 8000 });
      await page.evaluate(() => document.querySelector('[data-testid="collection-tile"]').click());
      await page.waitForSelector('[data-testid="collection-book"]', { timeout: 8000 });
      // the cards load lazily: bring each into view
      await page.evaluate(async () => {
        const book = document.querySelector('[data-testid="collection-book"]');
        for (let y = 0; y <= book.scrollHeight; y += 200) {
          book.scrollTop = y;
          await new Promise((r) => setTimeout(r, 40));
        }
      });
      await sleep(900);
      const m = await page.evaluate(() => {
        const cards = [...document.querySelectorAll('[data-kind="card"] button')];
        const shown = (el) => el.getClientRects().length > 0;
        return {
          cards: cards.length,
          broken: cards.flatMap((c) =>
            [...c.querySelectorAll("img")]
              .filter((i) => shown(i) && !i.naturalWidth)
              .map((i) => i.src),
          ),
          wideNames: cards
            .flatMap((c) => [...c.querySelectorAll('[data-testid="card-picture"] span span span')])
            .filter(shown)
            .filter(
              (s) =>
                s.getBoundingClientRect().width > s.parentElement.getBoundingClientRect().width + 1,
            )
            .map((s) => s.textContent),
          later: cards.filter((c) => /Arrives as you cook on/.test(c.textContent)).length,
          sideways: document.documentElement.scrollWidth > innerWidth,
        };
      });
      await shot(page, `castguests-${name}-${w}x${h}`);
      check(
        `G1 ${w}x${h} ${name}: 18 cards, every picture loads, every name fits its ribbon, no sideways scroll`,
        m.cards === 18 && !m.broken.length && !m.wideNames.length && !m.sideways,
        m,
      );
      check(
        `G2 ${w}x${h} ${name}: a guest who has not arrived says they arrive later (12 at Level 1, none at the end)`,
        m.later === (name === "all" ? 0 : 12),
        m.later,
      );
    }
    check(`G3 ${w}x${h}: no page errors`, !logs.some((l) => /pageerror/.test(l)), logs.slice(0, 3));
  } finally {
    await browser.close();
  }
}
// G4 in the cutting: at Level 4 (Sensei Garlic's own level) the newcomer cheers, and only this dish's three heads are downloaded.
{
  const { browser, page, logs } = await launch();
  try {
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, hasTouch: true });
    const heads = new Set();
    page.on("request", (r) => {
      const m = /collection\/(react-[a-z-]+)\.webp/.exec(r.url());
      if (m) heads.add(m[1]);
    });
    const start = save(4, []);
    start.credits = 500_000;
    start.business.staff = { hiredRoles: ["server", "cashier"] }; // the Pre-Service Check asks for both from Level 2
    await boot(page, start);
    await sleep(2500);
    await clickButton(page, /^Open for service$/);
    await sleep(1500);
    for (let i = 0; i < 6; i++) {
      const clicked = await page.evaluate(() => {
        const b = [...document.querySelectorAll("button")].find(
          (x) =>
            /^(⚡ Quick restock|🔥 Start service|🚪 Open restaurant|Let him in)/i.test(
              x.textContent.trim(),
            ) && !x.disabled,
        );
        b?.click();
        return !!b;
      });
      await sleep(900);
      if (!clicked) break;
    }
    await clickButton(page, /Start cooking/).catch(() => {});
    await page
      .waitForFunction(
        () => /·\s*(?:\d+\/\d+\s+[a-z-]+|\d+% peeled)/i.test(document.body.innerText),
        { timeout: 30000 },
      )
      .catch(async (e) => {
        await shot(page, "castguests-stuck");
        const body = await page.evaluate(() =>
          document.body.innerText.replace(/\s+/g, " ").slice(0, 600),
        );
        console.log("STUCK before the cutting:", body, JSON.stringify(logs.slice(0, 5)));
        throw e;
      });
    await sleep(1500);
    const geom = await geometryFromCanvas(page);
    let done = false;
    playToReport(page, geom ? { geom } : {})
      .catch(() => null)
      .then(() => (done = true));
    let seen = false;
    while (!done && !seen) {
      seen = await page
        .evaluate(() => !!document.querySelector("canvas[data-cast-box]"))
        .catch(() => false);
      if (!seen) await sleep(60);
    }
    await sleep(600);
    await shot(page, "castguests-cutting");
    check(
      "G4 at Level 4 the cutting fetches three heads (one a mood), the newcomer's cheer among them, and a guest appears",
      seen &&
        heads.size === 3 &&
        heads.has("react-sensei-garlic-hype") &&
        ["hype", "wow", "wince"].every((m) => [...heads].some((h) => h.endsWith(`-${m}`))),
      { seen, heads: [...heads] },
    );
    check(
      "G5 the cutting: no page errors",
      !logs.some((l) => /pageerror/.test(l)),
      logs.slice(0, 3),
    );
  } finally {
    await browser.close();
  }
}
console.log(failed ? "FAILED" : "ALL PASS");
process.exit(failed ? 1 : 0);
