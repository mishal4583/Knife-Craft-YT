// The Market's URGENT mark (developer 2026-12-29, bug list 2, 7: "add urgent mark and add glow for the urgently required ingredients, culinary, cutlery and all those items"), restaurant build.
//   1 every tab whose number says N shows exactly N cards with the red ribbon and the gold glow, first in their list; no other card has them
//   2 bought ("Buy everything needed"): the ribbons of that tab are gone
//   3 the board the next service cannot start without, and the machine, carry it too
//   4 the ribbon is whole: inside the window, over its card's name plank, not over the name
//   5 no console errors
import {
  MOVED_IN_BUSINESS,
  PAIGE_QUIET,
  launch,
  plant,
  seedSave,
  shot,
  sleep,
} from "./harness.mjs";

let failed = 0;
const check = (id, ok, detail) => {
  if (!ok) failed++;
  console.log(
    `${ok ? "PASS" : "FAIL"} ${id}`,
    detail === undefined ? "" : JSON.stringify(detail).slice(0, 700),
  );
};
const [w, h] = (process.env.KC_SIZE || "1520x760").split("x").map(Number);
const { browser, page, logs } = await launch();
await page.setViewport({ width: w, height: h });
const save = (n, business = {}) =>
  seedSave({
    credits: 5_000_000,
    business: {
      ...MOVED_IN_BUSINESS,
      assistant: PAIGE_QUIET,
      inventory: {},
      supplies: { ...(MOVED_IN_BUSINESS.supplies ?? {}), stock: {} },
      ...business,
    },
    levelProgress: {
      currentLevelId: `level-${n}`,
      highestUnlockedLevelId: `level-${n}`,
      completedLevelIds: Array.from({ length: n - 1 }, (_, i) => `level-${i + 1}`),
      campaignVersion: 4,
    },
    story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
    ownedKitchenUpgradeIds: ["humble-kitchen", "growing-kitchen"],
  });
const base = (process.env.KC_URL || "http://localhost:4173/").split("?")[0];
async function market(s) {
  await plant(page, s, base);
  await page.waitForSelector('[data-nav="shop"]', { timeout: 20000 });
  await sleep(500);
  await page.evaluate(() => document.querySelector('[data-nav="shop"]').click());
  await page.waitForSelector('nav[aria-label="Shop categories"]', { timeout: 15000 });
  await sleep(400);
}
const tabs = () =>
  page.$$eval('nav[aria-label="Shop categories"] button', (bs) =>
    bs.map((b) => [b.dataset.category, Number(b.dataset.needs ?? 0)]),
  );
const openTab = async (id) => {
  await page.evaluate(
    (c) =>
      document.querySelector(`nav[aria-label="Shop categories"] [data-category="${c}"]`).click(),
    id,
  );
  await sleep(350);
};
const cards = () =>
  page.$$eval(".shop-card", (cs) =>
    cs.map((c) => {
      const r = c.querySelector(".shop-card__urgent")?.getBoundingClientRect();
      const plank = c.querySelector(".shop-card__title").getBoundingClientRect();
      return {
        name: c.querySelector(".shop-card__title").textContent.trim(),
        urgent: !!r,
        glow: /rgba\(255, 190, 40/.test(getComputedStyle(c).boxShadow),
        whole: !r || (r.left >= 0 && r.right <= innerWidth && r.bottom <= plank.top + 2),
      };
    }),
  );
async function walk(label) {
  const out = {};
  for (const [id, n] of await tabs()) {
    if (id === "suppliers" || id === "blacksmith") continue;
    await openTab(id);
    const c = await cards();
    const u = c.filter((x) => x.urgent);
    out[id] = {
      n,
      urgent: u.length,
      first: c.slice(0, u.length).every((x) => x.urgent),
      glow: c.every((x) => x.glow === x.urgent),
      whole: c.every((x) => x.whole),
      names: u.map((x) => x.name).slice(0, 4),
    };
    if (n) {
      await page.evaluate(() =>
        document
          .querySelector(".shop-card__urgent")
          .closest(".grid")
          .scrollIntoView({ block: "center" }),
      );
      await page.evaluate(() => {
        const c = document.querySelector(".shop-card__urgent").closest(".shop-card");
        c.scrollIntoView({ block: "center" });
      });
      await sleep(250);
      await shot(page, `market-urgent-${label}-${id}`);
    }
  }
  return out;
}
await market(save(40));
const forty = await walk("L40");
const named = Object.entries(forty).filter(([, x]) => x.n);
check(
  "1 every tab shows as many URGENT cards as its number says, first in the list, glowing; no other card has the mark",
  named.length >= 4 && Object.values(forty).every((x) => x.urgent === x.n && x.first && x.glow),
  forty,
);
check(
  "4 every ribbon is whole and clear of the name",
  Object.values(forty).every((x) => x.whole),
);
// 2
const sec = named.map(([id]) => id).find((id) => id === "service" || id === "culinary");
await openTab(sec);
await page.evaluate(
  (s) => document.querySelector(`[data-testid="market-buy-needed-${s}"] button`)?.click(),
  sec,
);
await sleep(900);
const left = (await cards()).filter((c) => c.urgent).length;
check("2 bought: the marks of that tab are gone", left === 0, { sec, left });
// 3
await market(save(9, { expansion: undefined }));
const nine = await walk("L9");
await market(
  save(12, {
    expansion: undefined,
  }),
);
const twelve = await walk("L12");
check(
  "3 the board the service cannot start without, and the machine, carry the mark",
  nine.boards?.urgent === 1 &&
    nine.boards.n === 1 &&
    (twelve["second-floor"]?.urgent === 1 || twelve.boards?.urgent === 1),
  { nine: nine.boards, floor: twelve["second-floor"], boards: twelve.boards },
);
const errors = logs.filter((l) => /pageerror|error:/i.test(l));
check("5 no console errors", errors.length === 0, errors.slice(0, 4));
await browser.close();
process.exit(failed ? 1 : 0);
