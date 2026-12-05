// A guest is ALWAYS on the floor (developer 2026-12-05: "the NPC is not visible"; src/components/kc/restaurantMap/GuestPoses.tsx, peopleSheets.ts):
//   G1 with the painted people's sheets BLOCKED (a failed or stalled load) the service floor still shows the seated guest, as the SVG puppet, inside the room, with the order bubble;
//   G2 the same at 320x568, 390x844 and the wide 1920x960 window;
//   G3 no page errors.
// Prints PASS/FAIL per check and exits 1 on any failure. Needs KC_YOUTUBE_STANDIN=1.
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

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const { browser, page, logs } = await launch();
const cdp = await page.createCDPSession();
await cdp.send("Network.enable");
await cdp.send("Network.setBlockedURLs", { urls: ["*/people/*"] });

const FOOD = Object.fromEntries(
  ["bread", "tomato", "garlic", "basil", "mozzarella", "mushroom", "cucumber", "carrot"].map(
    (id) => [id, { ingredientId: id, quantity: 3, unitCost: 0, purchaseDay: 1 }],
  ),
);
const save = seedSave({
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
await boot(page, save);
await openShortcut(page, "kitchen");
await sleep(900);
await clickButton(page, /^Open for service$/).catch(() => null);
for (let i = 0; i < 10 && !(await page.$('[data-testid="service-floor"]')); i++) {
  await sleep(700);
  await page.evaluate(() =>
    [...document.querySelectorAll("button")]
      .find((x) => /(Open restaurant|Start service)$/i.test(x.textContent.trim()))
      ?.click(),
  );
}
await page.waitForSelector('[data-testid="service-floor"]', { timeout: 15000 }).catch(async (e) => {
  await shot(page, "guestslow-nofloor");
  throw e;
});
await sleep(4500);

const guest = () =>
  page.evaluate(() => {
    const f = document.querySelector('[data-testid="service-floor"]');
    const view = f?.querySelector(".sf-view")?.getBoundingClientRect();
    const people = [...(f?.querySelectorAll(".sf-person.sf-pose-sit") ?? [])];
    const boxes = people.map((p) => {
      const pose = p.querySelector("svg.guest-sitting-pose, .guest-sitting-pose");
      const r = (pose ?? p).getBoundingClientRect();
      return {
        w: Math.round(r.width),
        h: Math.round(r.height),
        l: r.left,
        t: r.top,
        r: r.right,
        b: r.bottom,
      };
    });
    return {
      state: f?.getAttribute("data-state"),
      bubble: !!f?.querySelector('[data-testid="service-floor-order"]'),
      puppet: people.some((p) => !!p.querySelector("svg.guest-pose")),
      painted: people.some((p) => !!p.querySelector(".guest-sprite")),
      inRoom: boxes.some(
        (b) =>
          view &&
          b.w > 12 &&
          b.h > 12 &&
          b.l >= view.left - 2 &&
          b.r <= view.right + 2 &&
          b.b <= view.bottom + 2 &&
          b.t >= view.top - 2,
      ),
      boxes,
    };
  });
await shot(page, "guestslow-puppet");
const first = await guest();
check(
  "G1 sheets blocked: the seated guest is still on the floor (the SVG puppet) inside the room, with the order bubble",
  first.state === "seated" && first.puppet && !first.painted && first.inRoom && first.bubble,
  first,
);
const sizes = {};
for (const [w, h] of [
  [320, 568],
  [390, 844],
  [1920, 960],
]) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await sleep(700);
  sizes[w] = await guest();
}
check(
  "G2 the guest is visible in the room at 320, 390 and 1920 wide",
  Object.values(sizes).every((g) => g.puppet && g.inRoom),
  sizes,
);
const errors = logs.filter(
  (l) => /error|exception/i.test(l) && !/favicon|Failed to load resource|ERR_BLOCKED/i.test(l),
);
check("G3 no page errors", errors.length === 0, errors.slice(0, 3));
await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(failed.length ? `\n${failed.length} FAILED` : `\nALL ${results.length} PASS`);
process.exit(failed.length ? 1 : 0);
