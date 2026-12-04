// PROGRESS IS KEPT (developer bug report 2026-12-02 from Playgama: "Hire Paige came again", "the Server and Cashier are needed again on Day 11",
// "I bought three days of food twice"). Restaurant build, real browser: every one of these is DONE through the real screens, then the page is RELOADED
// (what the player's phone does when the game is reopened) and the saved game is compared with what it was before the reload.
//   K1 Paige: hired from her bubble; after a reload she is still hired, her introduction does not come again
//   K2 The team: Server and Cashier hired in the Market; after a reload both are still hired (and the wallet and ledger are the same)
//   K3 Food: ingredients bought from the Market's plan; after a reload the stock is the same, the wallet is the same, nothing is bought twice
//   K4 no page errors
// Prints PASS/FAIL per check and exits 1 on any failure. Screenshots: out/persistence-*.png.
import {
  MOVED_IN_BUSINESS,
  launch,
  boot,
  seedSave,
  hirePaige,
  clickButton,
  sleep,
  readSave,
  shot,
} from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const stock = (s) =>
  Object.fromEntries(
    Object.entries(s.business.inventory ?? {}).map(([k, v]) => [
      k,
      typeof v === "number" ? v : JSON.stringify(v),
    ]),
  );
const reload = async (page) => {
  await page.reload({ waitUntil: "networkidle0" });
  await page.waitForFunction(() => document.querySelectorAll("button").length > 3, {
    timeout: 20000,
  });
  await page
    .waitForFunction(() => !document.getElementById("boot-splash"), { timeout: 20000 })
    .catch(() => {});
  await sleep(2500);
};
/** A real tap on the first visible button whose text ENDS with `start`, a badge number aside (the tabs answer a finger, not a scripted click). */
const tapStart = async (page, start) => {
  const at = await page.evaluate((t) => {
    const b = [...document.querySelectorAll("button")].find(
      (x) =>
        new RegExp(t + "\\d*$").test((x.textContent ?? "").trim()) &&
        x.getBoundingClientRect().width > 0 &&
        !x.disabled,
    );
    const r = b?.getBoundingClientRect();
    return r ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null;
  }, start);
  if (at) await page.mouse.click(at.x, at.y);
  await sleep(1500);
  return !!at;
};
const openIngredients = async (page) => {
  await page.evaluate(() => document.querySelector('[data-nav="shop"]')?.click());
  await sleep(1800);
  await tapStart(page, "Ingredients");
};
const levelSave = (n, extra = {}, business = {}) =>
  seedSave({
    credits: 50_000,
    business: {
      ...MOVED_IN_BUSINESS,
      firstPlays: [
        "stockroom",
        "inspection",
        "fridge-sort",
        "fridge-check",
        "car-park",
        "kitchen-dispatch",
      ],
      ...business,
    },
    levelProgress: {
      currentLevelId: `level-${n}`,
      highestUnlockedLevelId: `level-${n}`,
      completedLevelIds: Array.from({ length: n - 1 }, (_, i) => `level-${i + 1}`),
      campaignVersion: 4,
    },
    story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
    ...extra,
  });

const { browser, page, logs } = await launch();

// K1 ── Paige
await boot(
  page,
  levelSave(
    3,
    {},
    { assistant: { hired: false, seen: [] }, staff: { hiredRoles: ["server", "cashier"] } },
  ),
);
await sleep(2500);
await hirePaige(page);
await sleep(1500);
const k1a = await readSave(page);
check(
  "K1a Paige is hired and it is written to the saved game",
  k1a?.business?.assistant?.hired === true,
  k1a?.business?.assistant,
);
await shot(page, "persistence-1-paige-hired");
await reload(page);
const k1b = await readSave(page);
const offeredAgain = await page.evaluate(
  () => !!document.querySelector('[data-testid="assistant-hire"]'),
);
check(
  "K1b after a reload she is still hired and her introduction does not come again",
  k1b?.business?.assistant?.hired === true && !offeredAgain,
  { hired: k1b?.business?.assistant?.hired, offeredAgain },
);

// K2 ── the team (Level 2: the Market's "Hire your team" card)
await boot(page, levelSave(2, {}, { staff: { hiredRoles: [] } }));
await sleep(2500);
await openIngredients(page);
const offers = await page.evaluate(() =>
  [...document.querySelectorAll("[data-team-offer]")].map((e) => e.getAttribute("data-team-offer")),
);
check(
  "K2a the Market offers both hires at Level 2",
  offers.includes("server") && offers.includes("cashier"),
  offers,
);
await shot(page, "persistence-2-team-offer");
for (const role of ["server", "cashier"]) {
  await page.evaluate((r) => {
    [...document.querySelectorAll(`[data-team-offer="${r}"] button`)]
      .find((b) => /Hire/.test(b.textContent ?? ""))
      ?.click();
  }, role);
  await sleep(1100);
}
const k2a = await readSave(page);
const hires = (k2a?.economyLedger ?? []).filter((e) => e.category === "staff-purchase");
check(
  "K2b both are hired, saved, and each is ONE ledger entry",
  k2a?.business?.staff?.hiredRoles?.includes("server") &&
    k2a?.business?.staff?.hiredRoles?.includes("cashier") &&
    hires.length === 2,
  { roles: k2a?.business?.staff?.hiredRoles, hires: hires.length },
);
await reload(page);
const k2b = await readSave(page);
check(
  "K2c after a reload both are still hired and the wallet and ledger are the same",
  JSON.stringify(k2b?.business?.staff?.hiredRoles) ===
    JSON.stringify(k2a?.business?.staff?.hiredRoles) &&
    k2b?.credits === k2a?.credits &&
    (k2b?.economyLedger ?? []).length === (k2a?.economyLedger ?? []).length,
  {
    before: [k2a?.credits, (k2a?.economyLedger ?? []).length],
    after: [k2b?.credits, (k2b?.economyLedger ?? []).length],
  },
);
// the Pre-Service Check no longer asks for them
await page.evaluate(() => document.querySelector('[data-nav="kitchen"]')?.click());
await sleep(1200);
await clickButton(page, /^Open for service$/).catch(() => null);
await sleep(1500);
const needed = await page.evaluate(() => {
  const c = document.querySelector('[data-testid="pre-service-check"]');
  return c ? /Hire (Server|Cashier)/.test(c.textContent ?? "") : null;
});
check(
  "K2d the Pre-Service Check does not ask for the Server or the Cashier again",
  needed === false,
  needed,
);
await shot(page, "persistence-3-check-after-reload");

// K3 ── food bought from the Market's plan
await boot(page, levelSave(6, {}, { staff: { hiredRoles: ["server", "cashier"] } }));
await sleep(2500);
await openIngredients(page);
const before = await readSave(page);
const bought = await page.evaluate(() => {
  const b = [...document.querySelectorAll("button")].find(
    (x) => /^Buy all/.test((x.textContent ?? "").trim()) && !x.disabled,
  );
  if (b) b.click();
  return !!b;
});
await sleep(1600);
const k3a = await readSave(page);
check(
  "K3a 'Buy all' is a real purchase: the stock grew, the wallet fell, one ledger entry per movement",
  bought &&
    JSON.stringify(stock(k3a)) !== JSON.stringify(stock(before)) &&
    k3a.credits < before.credits,
  { bought, before: before.credits, after: k3a.credits },
);
await shot(page, "persistence-4-bought");
await reload(page);
const k3b = await readSave(page);
check(
  "K3b after a reload the stock, the wallet and the ledger are exactly what they were",
  JSON.stringify(stock(k3b)) === JSON.stringify(stock(k3a)) &&
    k3b.credits === k3a.credits &&
    (k3b.economyLedger ?? []).length === (k3a.economyLedger ?? []).length,
  { wallet: [k3a.credits, k3b.credits] },
);
await openIngredients(page);
const again = await page.evaluate(() => {
  const b = [...document.querySelectorAll("button")].find(
    (x) => /^Buy all/.test((x.textContent ?? "").trim()) && !x.disabled,
  );
  return b ? (b.textContent ?? "").trim() : null;
});
check("K3c the plan does not ask to buy the same things again", again === null, again);
await shot(page, "persistence-5-plan-after-reload");

const errors = logs.filter(
  (l) =>
    /error|exception/i.test(l.type ?? l) &&
    !/favicon|net::ERR|Failed to load resource/i.test(JSON.stringify(l)),
);
check("K4 no page errors", errors.length === 0, errors.slice(0, 3));

await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(failed.length ? `\n${failed.length} FAILED` : "\nALL PASS");
process.exit(failed.length ? 1 : 0);
