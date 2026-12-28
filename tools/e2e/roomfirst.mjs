// The dining room is there before its guests (developer 2026-12-28: "the customer walks on black floor few seconds"; src/components/kc/game/diningRoomArt.ts).
//   R1 the room's picture held back (nothing fetched ahead): the blurred room and the way out show, nobody walks, and the floor is never black;
//   R2 the picture arrives: only then the guests start, and they still have their whole walk;
//   R3 a picture that never comes never traps the player: the guests walk in on the blurred room after 8 s at most;
//   R4 fetched ahead on the Kitchen: the room is there from the first moment, with no waiting picture at all;
//   R5 no page errors.
// KC_SIZE=1520x760 (default) or 390x844. Prints PASS/FAIL per check and exits 1 on any failure. Needs KC_YOUTUBE_STANDIN=1.
import {
  launch,
  boot,
  seedSave,
  MOVED_IN_BUSINESS,
  PAIGE_QUIET,
  INSPECTOR_AWAY,
  openShortcut,
  clickButton,
  sleep,
  shot,
} from "./harness.mjs";

const [W, H] = (process.env.KC_SIZE ?? "1520x760").split("x").map(Number);
const ROOM = W / H >= 1.3 ? /landscape-art\/true\/dining-01/ : /kitchen-upgrade-map-humble/;
const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const FOOD = Object.fromEntries(
  ["bread", "tomato", "garlic", "basil", "mozzarella", "mushroom", "cucumber", "carrot"].map(
    (id) => [id, { ingredientId: id, quantity: 3, unitCost: 0, purchaseDay: 1 }],
  ),
);
const save = () =>
  seedSave({
    business: {
      firstPlays: ["stockroom", "inspection"],
      ...MOVED_IN_BUSINESS,
      inventory: FOOD,
      staff: { hiredRoles: ["server", "cashier"] },
      assistant: PAIGE_QUIET,
      healthInspector: INSPECTOR_AWAY,
    },
    credits: 900_000,
    levelProgress: {
      currentLevelId: "level-4",
      highestUnlockedLevelId: "level-4",
      completedLevelIds: ["level-1", "level-2", "level-3"],
      campaignVersion: 4,
    },
    story: { introDone: true, milestoneMask: 127, finaleSeen: false },
  });

/** One visit to the dining room. `room`: "ahead" (fetched on the Kitchen), "late" (held until `release`) or "never". */
async function visit(room) {
  const { browser, page, logs } = await launch();
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
  const held = [];
  let holding = room !== "ahead";
  let asked = 0;
  page.kcHold = (r) => {
    if (!ROOM.test(r.url())) return false;
    asked += 1;
    if (holding) held.push(r);
    return holding;
  };
  if (room !== "ahead")
    await page.evaluateOnNewDocument(() => {
      window.__kcNoWarm = true;
    });
  // what the player sees, noted at every frame from the first moment of the floor
  await page.evaluateOnNewDocument(() => {
    window.__seen = [];
    const look = () => {
      const wait = document.querySelector('[data-testid="service-floor-loading"]');
      const floor = document.querySelector('[data-testid="service-floor"]');
      if (wait || floor) {
        const img = (floor ?? wait).querySelector("img.sf-map");
        window.__seen.push({
          at: Math.round(performance.now()),
          on: floor ? "floor" : "wait",
          state: floor?.getAttribute("data-state") ?? null,
          picture: !!img && img.complete && img.naturalWidth > 0,
          people: (floor ?? wait).querySelectorAll(".sf-person, .sf-diner").length,
        });
      }
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  await boot(page, save());
  await openShortcut(page, "kitchen");
  await sleep(room === "ahead" ? 6000 : 900);
  await clickButton(page, /^Open for service$/).catch(() => null);
  const any = '[data-testid="service-floor"], [data-testid="service-floor-loading"]';
  for (let i = 0; i < 12 && !(await page.$(any)); i++) {
    await sleep(500);
    await page.evaluate(() =>
      [...document.querySelectorAll("button")]
        .find((x) => /(Open restaurant|Start service)$/i.test(x.textContent.trim()))
        ?.click(),
    );
  }
  await page.waitForSelector(any, { timeout: 15000 });
  const release = () => {
    holding = false;
    held.splice(0).forEach((r) => r.continue().catch(() => undefined));
  };
  return {
    browser,
    page,
    logs,
    release,
    seen: () => page.evaluate(() => window.__seen),
    asked: () => asked,
  };
}
const errorsOf = (logs) =>
  logs.filter((l) => /error|exception/i.test(l) && !/favicon|Failed to load|ERR_/i.test(l));
const errors = [];

{
  const v = await visit("late");
  await sleep(2500);
  const seen = await v.seen();
  const soft = await v.page.evaluate(() => {
    const s = document.querySelector('[data-testid="service-floor-loading"] .sf-soft');
    const r = s?.getBoundingClientRect();
    return {
      blur: !!s && getComputedStyle(s).backgroundImage.startsWith('url("data:image/webp'),
      covers: !!r && r.left <= 1 && r.right >= innerWidth - 1 && r.bottom >= innerHeight - 1,
      box: r ? [r.left, r.top, r.right, r.bottom].map(Math.round) : null,
      out: !!document.querySelector('[data-testid="floor-leave"]'),
    };
  });
  await shot(v.page, `roomfirst-${W}-waiting`);
  check(
    "R1 no picture yet: the blurred room fills the screen, the way out is there and nobody is on the floor",
    seen.length > 10 &&
      seen.every((s) => s.on === "wait" && s.people === 0) &&
      soft.blur &&
      soft.covers &&
      soft.out,
    { frames: seen.length, floor: seen.filter((s) => s.on === "floor").length, ...soft },
  );
  v.release();
  await v.page.waitForSelector('[data-testid="service-floor"]', { timeout: 5000 });
  await sleep(5000);
  const floor = (await v.seen()).filter((s) => s.on === "floor");
  const walk = floor.filter((s) => s.state === "walking");
  await shot(v.page, `roomfirst-${W}-in`);
  check(
    "R2 the picture is in on every frame that has guests, and the walk is whole",
    floor.every((s) => s.picture) && walk.length > 1 && walk.at(-1).at - walk[0].at > 900,
    {
      frames: floor.length,
      black: floor.filter((s) => !s.picture).length,
      walkMs: walk.length ? walk.at(-1).at - walk[0].at : 0,
    },
  );
  errors.push(...errorsOf(v.logs));
  await v.browser.close();
}
{
  const v = await visit("never");
  const t = Date.now();
  await v.page
    .waitForSelector('[data-testid="service-floor"]', { timeout: 12000 })
    .catch(() => null);
  const waited = Date.now() - t;
  await sleep(600);
  await shot(v.page, `roomfirst-${W}-never`);
  const blur = await v.page.evaluate(
    () => !!document.querySelector('[data-testid="service-floor"] .sf-soft'),
  );
  check(
    "R3 a picture that never comes: the guests come in on the blurred room",
    blur && waited < 9500,
    { waited },
  );
  v.release();
  errors.push(...errorsOf(v.logs));
  await v.browser.close();
}
{
  const v = await visit("ahead");
  await sleep(2500);
  const seen = await v.seen();
  check(
    "R4 fetched ahead: no waiting picture, the room is there from the first frame, asked for once",
    seen.length > 10 && seen.every((s) => s.on === "floor" && s.picture) && v.asked() === 1,
    {
      frames: seen.length,
      wait: seen.filter((s) => s.on === "wait").length,
      black: seen.filter((s) => !s.picture).length,
      asked: v.asked(),
    },
  );
  errors.push(...errorsOf(v.logs));
  await v.browser.close();
}
check("R5 no page errors", errors.length === 0, errors.slice(0, 3));
const failed = results.filter((r) => !r.ok);
console.log(failed.length ? `\n${failed.length} FAILED` : `\nALL ${results.length} PASS`);
process.exit(failed.length ? 1 : 0);
