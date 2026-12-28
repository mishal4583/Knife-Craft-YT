// The naming card's moment, played for real (developer 2026-12-28: "after second level display this card"): a player with one service done cooks and serves the whole
// second service; the card then opens on the Kitchen by itself, before any other card, and once it is answered the game carries on to the next service.
// Prints PASS/FAIL per check and exits 1 on any failure.
import {
  MOVED_IN_BUSINESS,
  REQUIRED_PLAYS_DONE,
  launch,
  boot,
  seedSave,
  sweepCash,
  sleep,
  readSave,
  shot,
} from "./harness.mjs";
import { playToReport } from "./solver.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const CARD = '[data-testid="restaurant-name-card"]';
/** A real player's tap: only a button that is on top, never one under a card. */
const clickButton = async (page, re) => {
  const at = await page.evaluate((src) => {
    for (const b of document.querySelectorAll("button")) {
      if (b.disabled || !new RegExp(src).test(b.textContent.trim())) continue;
      const r = b.getBoundingClientRect();
      const x = r.x + r.width / 2;
      const y = r.y + r.height / 2;
      const top = r.width && document.elementFromPoint(x, y);
      if (top && b.contains(top)) return { x, y };
    }
    return null;
  }, re.source);
  if (!at) return false;
  await page.mouse.click(at.x, at.y);
  await sleep(250);
  return true;
};
const { browser, page, logs } = await launch({ nameCard: true });
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
const save = seedSave({
  credits: 40000,
  business: {
    ...MOVED_IN_BUSINESS,
    ...REQUIRED_PLAYS_DONE,
    staff: { hiredRoles: ["server", "cashier"] },
    inventory: Object.fromEntries(
      ["potato", "carrot"].map((id) => [
        id,
        { ingredientId: id, quantity: 8, unitCost: 0, purchaseDay: 1 },
      ]),
    ),
  },
  levelProgress: {
    currentLevelId: "level-2",
    highestUnlockedLevelId: "level-2",
    completedLevelIds: ["level-1"],
    campaignVersion: 4,
  },
});
save.settings.restaurantName = "The Hungry Fox";
save.settings.restaurantNameByGame = true;
await boot(page, save);
await clickButton(page, /^(Later|Not now|Got it)/).catch(() => null);
const start = Date.now();
let early = false;
let opened = false;
while (Date.now() - start < 80000) {
  const s = await page.evaluate((card) => {
    const cutting = /·\s*(?:\d+\/\d+\s+[a-z-]+|\d+% peeled)/i.test(document.body.innerText);
    return { cutting, card: !!document.querySelector(card) };
  }, CARD);
  const done = (await readSave(page)).levelProgress.completedLevelIds.length;
  if (s.card) {
    if (done < 2) early = true;
    opened = true;
    break;
  }
  if (await clickButton(page, /^Continue$/).catch(() => false)) {
    await sleep(700);
    continue;
  }
  // served: the guest eats, pays and the cash is taken in
  if (await clickButton(page, /^Serve to /).catch(() => false)) {
    await sweepCash(page);
    continue;
  }
  if (await clickButton(page, /^(Next Customer|Back to Kitchen)$/).catch(() => false)) {
    await sleep(700);
    continue;
  }
  if (s.cutting) {
    await playToReport(page, { maxMs: 40000 });
    continue;
  }
  // a sheet's own button before the Kitchen's under it
  for (const re of [
    /(Start service|Open restaurant|Open the doors)$/,
    /^(Finish.*|Done|Collect)$/,
    /^(Later|Got it|Keep going|No thanks|Not now|Close)/,
    /^Open for service$/,
  ])
    if (await clickButton(page, re).catch(() => false)) break;
  await sleep(500);
}
await sleep(900);
await shot(page, "namecardflow-1");
const at = await readSave(page);
const over = await page.evaluate((card) => {
  const b = [...(document.querySelector(card)?.querySelectorAll("button") ?? [])].pop();
  const r = b?.getBoundingClientRect();
  const top = r && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
  return !!top && b.contains(top);
}, CARD);
check(
  "1 after the whole second service the naming card opens by itself, on top, and not before",
  opened && !early && over && at.levelProgress.completedLevelIds.length === 2,
  {
    opened,
    early,
    over,
    done: at.levelProgress.completedLevelIds,
    secs: Math.round((Date.now() - start) / 1000),
  },
);
await page.evaluate((card) => {
  const all = [...document.querySelectorAll(`${card} button`)];
  all.find((b) => b.textContent.trim() === "Golden Ladle")?.click();
}, CARD);
await sleep(300);
await page.evaluate(
  (card) =>
    [...document.querySelectorAll(`${card} button`)]
      .find((b) => /^Open the doors/.test(b.textContent))
      ?.click(),
  CARD,
);
await sleep(2500);
await shot(page, "namecardflow-2");
const after = await readSave(page);
const next = await page.evaluate(
  (card) => ({
    card: !!document.querySelector(card),
    text: document.body.innerText.replace(/\s+/g, " ").slice(0, 400),
  }),
  CARD,
);
check(
  "2 the new name is saved, no money moved for it, and the game carries on",
  after.settings.restaurantName === "Golden Ladle" && after.credits === at.credits && !next.card,
  next,
);
const errors = logs.filter((l) => /pageerror|error:/.test(l) && !/favicon/.test(l));
check("3 no page errors", errors.length === 0, errors.slice(0, 3));
await browser.close();
process.exit(results.some((r) => !r.ok) ? 1 : 0);
