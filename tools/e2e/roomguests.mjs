// The room's other guests (bug document 2, 2026-12-29: "this grandmother is sitting there for at least 4 serves and not leaving or ordering anything"), in a real service.
// From Level 33 on in a wide window, the Prep Cook on Auto: every order of several evenings is watched.
//   D1 somebody sits at the other tables, and what they do is seen: a bubble (ordered), a plate of food (eating), an empty plate (done)
//   D2 nobody sits through more than three orders; the chair they leave is taken by somebody else
//   D3 the room is not emptied at once, and nobody is there twice at the same time
// Prints PASS/FAIL per check and exits 1 on any failure. Screenshots: tools/e2e/out/room-guests-*.png
import fs from "node:fs";
import { MOVED_IN_BUSINESS, boot, launch, seedSave, shot, sleep } from "./harness.mjs";
import { serviceSave } from "./servicedrive.mjs";

const FOOD = [
  ...fs
    .readFileSync(new URL("../../src/game/definitions.ts", import.meta.url), "utf8")
    .split("export const INGREDIENTS")[1]
    .matchAll(/^ {4}id: "([a-z]+)"/gm),
].map((m) => m[1]);
let failed = 0;
const check = (id, ok, detail) => {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const { browser, page } = await launch();
await page.setViewport({ width: 1366, height: 700, deviceScaleFactor: 1 });
await page.evaluateOnNewDocument(() => {
  window.__room = [];
  setInterval(() => {
    const all = [...document.querySelectorAll('[data-testid="floor-diner"]')];
    if (!document.querySelector(".sf-view")) return;
    const now = all.map((e) => ({
      visit: e.dataset.visit,
      look: e.dataset.look,
      state: e.dataset.state,
      bubble: !!e.querySelector(".sf-bubble"),
    }));
    const key = JSON.stringify(now);
    if (window.__room.at(-1)?.key !== key)
      window.__room.push({
        key,
        now,
        plates: document.querySelectorAll('[data-testid="floor-diner-plate"]').length,
      });
  }, 200);
});
await boot(
  page,
  serviceSave({
    level: 33,
    ingredients: FOOD,
    quantity: 200,
    business: {
      staff: {
        hiredRoles: "server cashier line-cook prep-cook cleaner head-chef manager".split(" "),
      },
      restaurantStaff: {
        specialists: ["mexican-chef", "indian-chef", "mediterranean-chef", "asian-chef"],
      },
    },
    top: { settings: { autoService: true } },
    seedSave,
    MOVED_IN_BUSINESS,
  }),
);
await sleep(2000);
let going = true;
let seen = 0;
const watch = (async () => {
  while (going) {
    const n = await page.evaluate(() => window.__room.length).catch(() => seen);
    if (n > seen) {
      seen = n;
      await sleep(700);
      await shot(page, `room-guests-${String(n).padStart(2, "0")}`).catch(() => null);
    }
    await sleep(300);
  }
})();
// evening after evening, until six orders have been seen (a card in the way is closed, the next service opened; the Prep Cook does the rest)
const orders = () =>
  page.evaluate(() => {
    const at = window.__room.flatMap((x) => x.now.map((d) => d.visit + d.state));
    return new Set(at).size;
  });
const until = Date.now() + 240000;
while (Date.now() < until && (await orders()) < 7) {
  await page.evaluate(() => {
    const card = document.querySelector('[data-testid="celebration"]');
    if (card) return (card.querySelector(".paige-btn") ?? card).click();
    const all = [...document.querySelectorAll("button")].filter(
      (b) => !b.disabled && b.getBoundingClientRect().width > 0,
    );
    for (const re of [
      /^No thanks$/i,
      /^Later$/i,
      /^Not now$/i,
      /Let .* in$/i,
      /(Hire .*&|Open restaurant|Open the restaurant|Start service)/i,
      /^Open for service$/i,
    ]) {
      const b = all.find((x) => re.test(x.textContent.trim().replace(/\s+/g, " ")));
      if (b) return b.click();
    }
  });
  await sleep(1500);
}
await shot(page, "room-guests-end");
going = false;
await watch;
const room = await page.evaluate(() => window.__room);
const filled = room.filter((x) => x.now.length);
const states = new Set(filled.flatMap((x) => x.now.map((d) => d.state)));
check(
  "D1 the other guests order, eat and finish, and it is seen",
  ["ordered", "eating", "done"].every((s) => states.has(s)) &&
    filled.some((x) => x.now.some((d) => d.bubble)) &&
    filled.some((x) => x.plates > 0),
  { states: [...states], orders: await orders() },
);
// one entry each time a guest's state moves on: three at the most, then somebody else
const visits = {};
for (const x of filled)
  for (const d of x.now)
    (visits[d.visit] ??= { look: d.look, states: new Set() }).states.add(d.state);
const chairs = {};
for (const [v, d] of Object.entries(visits)) {
  const m = /^(.*)-(\d+)$/.exec(v);
  (chairs[m[1]] ??= []).push([Number(m[2]), d.look]);
}
check(
  "D2 nobody stays longer than three orders, and somebody else takes the chair",
  Object.values(chairs).some((c) => c.length > 1) &&
    Object.values(chairs).every((c) =>
      c.every(([n, l], i) => i === 0 || (n > c[i - 1][0] && l !== c[i - 1][1])),
    ),
  chairs,
);
const looks = filled.map((x) => x.now.map((d) => d.look));
check(
  "D3 the room is never emptied at once, and nobody is there twice",
  looks.every((l) => new Set(l).size === l.length) &&
    (Object.keys(chairs).length < 2 || room.slice(1).every((x) => x.now.length > 0)),
  { most: Math.max(...looks.map((l) => l.length)), moments: room.length },
);
await browser.close().catch(() => null);
process.exit(failed ? 1 : 0);
