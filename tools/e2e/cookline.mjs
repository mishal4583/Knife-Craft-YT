/**
 * THE STOVE (real cooking, developer 2026-12-24; docs/planning/REAL-COOKING-PLAN-V2-2026-12-24.md, step 1), on the built game with the stand-in YouTube SDK:
 *  C1 ?cook=1|2|3 opens the dish: one instruction, one button for every step, nothing off the screen, every button at least 48 px
 *  C2 a player doing what the instruction says cooks and serves each dish, and gets the result card with stars
 *  C3 nothing is paid, no stock moves (it is a try-out)
 *  C8 once everything is on the plate it becomes the painting the guest is served
 *  C4 "Next dish" goes on, "Leave" and Esc go back to the Kitchen
 *  C5 a platform pause stops the cooking; C6 upright, small, tablet and landscape windows all fit
 *
 *  C8 food forgotten on the grill burns, says so, is tapped away and its tray fills again; a wok left alone sticks until it is tossed
 *
 * Run: KC_YOUTUBE_STANDIN=1 node tools/e2e/cookline.mjs            (all of it; to run parts side by side: KC_COOK=1,2 or none picks dishes, KC_COOK_PARTS=leave,burn,sizes,kitchens the rest, KC_COOK_SIZES=320x568,... windows)
 */
import {
  launch,
  plant,
  seedSave,
  readSave,
  setPlatformPause,
  shot,
  sleep,
  MOVED_IN_BUSINESS,
  PAIGE_QUIET,
} from "./harness.mjs";

let failed = 0;
const check = (id, ok, detail) => {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const base = (process.env.KC_URL || "http://localhost:4173/").split("?")[0];
const dishes = (process.env.KC_COOK || "1,2,3")
  .split(",")
  .map(Number)
  .filter((n) => n > 0);
const parts = (process.env.KC_COOK_PARTS ?? "leave,burn,sizes,kitchens").split(",");
const sizes = (
  process.env.KC_COOK_SIZES || "320x568,360x640,430x900,768x1024,844x390,1280x720,1600x500"
)
  .split(",")
  .map((s) => s.split("x").map(Number));
const save = seedSave({
  credits: 50_000,
  business: {
    ...MOVED_IN_BUSINESS,
    assistant: PAIGE_QUIET,
    sectionsSeen: ["shop", "inventory", "rack", "business"],
  },
  levelProgress: {
    currentLevelId: "level-20",
    highestUnlockedLevelId: "level-20",
    completedLevelIds: Array.from({ length: 19 }, (_, i) => `level-${i + 1}`),
    campaignVersion: 4,
  },
  story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
});
const { browser, page, logs } = await launch();
const q = (id) => `[data-testid="${id}"]`;

async function open(dish, w = 390, h = 844) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await plant(page, save, `${base}?cook=${dish}`);
  await page.waitForSelector(`${q("cook-game")}[data-ready="1"]`, { timeout: 30000 });
  await sleep(500);
}
/** Every button of the stove, measured on screen: inside the window and big enough for a finger. */
const measure = () =>
  page.evaluate(() => {
    const bad = [];
    const root = document.querySelector('[data-testid="cook-game"]');
    const scale = root.getBoundingClientRect().width / root.clientWidth;
    for (const el of document.querySelectorAll(
      '[data-testid="cook-screen"] button, [data-testid="cook-guide"]',
    )) {
      const r = el.getBoundingClientRect();
      const name = el.dataset.testid;
      if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1)
        bad.push(`${name} off the screen`);
      if (el.tagName === "BUTTON" && (r.width / scale < 47.5 || r.height / scale < 47.5))
        bad.push(`${name} too small`);
      for (const t of [el, ...el.querySelectorAll("span")])
        if (t.scrollWidth > t.clientWidth + 1 && !t.querySelector("img"))
          bad.push(`${name} text cut`);
    }
    return bad;
  });

/** Cooks the second dish through to its card (for the "leave" part on its own). */
async function finishFirst() {
  await open(2);
  const end = Date.now() + 60_000;
  while (Date.now() < end && (await step()) !== "served") await sleep(300);
  await page.waitForSelector(q("cook-result"), { timeout: 8000 });
  await sleep(900);
}

/** One tap at what the instruction points to, as a person makes it: with the mouse, on the real button. */
async function step() {
  const id = await page.evaluate(() => {
    const g = document.querySelector('[data-testid="cook-game"]');
    if (!g || g.dataset.served === "1") return "served";
    const kind = g.dataset.target;
    if (kind === "wait") return null;
    if (kind === "step") return document.querySelector(".ck-now")?.dataset.testid ?? null;
    if (kind === "finish") return document.querySelector(".ck-touch-now")?.dataset.testid ?? null;
    if (kind === "item") return `cook-item-${g.dataset.targetId}`;
    if (kind === "ware") return `cook-ware-${g.dataset.targetId}`;
    return `cook-${kind}`;
  });
  if (!id || id === "served") return id;
  const at = await page.$eval(q(id), (e) => {
    const r = e.getBoundingClientRect();
    return { x: r.left + r.width * 0.45, y: r.top + r.height * 0.45 };
  });
  await page.mouse.click(at.x, at.y);
  return id;
}

/** The room is painted (it once stayed plain brown when its pictures came late). */
const painted = () =>
  page
    .waitForFunction(
      () => {
        const c = document.querySelector(".ck-room");
        const at = (x, y) => c.getContext("2d").getImageData(x * c.width, y * c.height, 1, 1).data;
        // (the canvas' plain ground, #6b4326, shows nowhere: the painted room covers the whole window)
        const seen = new Set();
        let bare = 0;
        for (let i = 1; i < 20; i++)
          for (let j = 1; j < 20; j++) {
            const p = [...at(i / 20, j / 20)].slice(0, 3);
            seen.add(p.join());
            if (p.join() === "107,67,38") bare += 1;
          }
        return bare <= 3 && seen.size > 40;
      },
      { timeout: 15000, polling: 300 },
    )
    .then(() => true)
    .catch(() => false);

// the six kitchens, upright and wide (2026-12-24)
if (parts.includes("kitchens"))
  for (const [w, h] of [
    [390, 844],
    [1280, 640],
  ])
    for (const k of [1, 2, 3, 4, 5, 6]) {
      await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
      const url = `${base}?cook=${k % 2 ? 4 : 6}&kitchen=${k}`;
      if (k === 1) await plant(page, save, url);
      else await page.goto(url, { waitUntil: "domcontentloaded" });
      await page.waitForSelector(`${q("cook-game")}[data-ready="1"]`, { timeout: 40000 });
      check(`C7 ${w}x${h}: kitchen ${k} is painted`, await painted());
      await shot(page, `kitchen-${k}-${w}`);
    }

for (const dish of dishes) {
  await open(dish);
  const bad = await measure();
  check(`C1 dish ${dish}: everything is on the screen and big enough`, bad.length === 0, bad);
  check(`C1 dish ${dish}: the kitchen is painted`, await painted());
  const before = await readSave(page);
  await shot(page, `cook-${dish}-start`);
  const end = Date.now() + 75_000;
  let taps = 0;
  let shots = 0;
  let last = null;
  let finished = "0";
  // (the bell says where the plate goes: to the board when the meat is cut after cooking)
  const carve = await page.$eval(q("cook-bell"), (e) => /board/.test(e.getAttribute("aria-label")));
  while (Date.now() < end) {
    finished = await page.$eval(q("cook-game"), (e) => e.dataset.dish).catch(() => finished);
    last = await step();
    if (last === "served") break;
    if (last) taps++;
    if (last && [3, 6, 8, 11].includes(taps)) {
      await sleep(260);
      await shot(page, `cook-${dish}-${++shots}`);
    }
    await sleep(last ? 420 : 120);
  }
  if (last === "served") await sleep(500);
  await shot(page, `cook-${dish}-served`);
  const card = await page
    .waitForSelector(q("cook-result"), { timeout: 8000 })
    .then(() => page.$eval(q("cook-result"), (e) => ({ ...e.dataset })))
    .catch(() => null);
  check(`C2 dish ${dish}: cooked by the instructions, served, three stars`, card?.stars === "3", {
    taps,
    card,
  });
  // (2026-12-27: the plate becomes the painting the guest is served; meat that is still to be cut stays as it was cooked)
  const cut = await page.evaluate(
    async (id) => (await fetch(`cook/dish/${id}.webp`)).ok,
    card?.recipe ?? "camp-chicken-carrot-plate",
  );
  check(
    `C8 dish ${dish}: ${carve ? "meat still to be cut stays on the plate" : "the plate turned into the served dish"}`,
    cut && finished === (carve ? "0" : "1"),
    { finished, cut, carve },
  );
  await sleep(900);
  await shot(page, `cook-${dish}-result`);
  const after = await readSave(page);
  check(
    `C3 dish ${dish}: no money and no stock moved`,
    after.credits === before.credits &&
      after.economyLedger.length === before.economyLedger.length &&
      JSON.stringify(after.business.inventory) === JSON.stringify(before.business.inventory),
  );
}

if (parts.includes("leave")) {
  if (!dishes.length) await finishFirst();
  await page.click(q("cook-next"));
  await page.waitForSelector(`${q("cook-game")}[data-ready="1"][data-served="0"]`, {
    timeout: 15000,
  });
  check("C4 Next dish starts another one", true);
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !document.querySelector('[data-testid="cook-screen"]'), {
    timeout: 8000,
  });
  check("C4 Esc leaves for the Kitchen", true);

  await open(1);
  await step();
  await sleep(700);
  await setPlatformPause(page, true);
  await sleep(300);
  const phase = () =>
    page.$$eval('[data-testid^="cook-item-"]', (l) => l.map((e) => e.dataset.phase).join());
  const held = await phase();
  await sleep(6500);
  check("C5 a pause stops the cooking", held === "raw" && (await phase()) === "raw", held);
  await setPlatformPause(page, false);
  await sleep(5200);
  check("C5 and it goes on after it", (await phase()) !== "raw", await phase());
}
if (parts.includes("burn")) {
  await open(1);
  await step();
  const left = () => page.$eval(q("cook-step-0"), (e) => e.dataset.left);
  const one = await left();
  await page.waitForSelector('[data-testid^="cook-item-"][data-phase="burnt"]', { timeout: 20000 });
  await sleep(200);
  await shot(page, "cook-burnt");
  const said = await page.$eval(q("cook-guide"), (e) => e.textContent);
  await step();
  await sleep(400);
  const binned = await page.$eval(q("cook-game"), (e) => e.dataset.binned);
  check(
    "C8 burnt steak: said, tapped away, the tray fills again",
    /burnt/i.test(said) && binned === "1" && Number(await left()) === Number(one) + 1,
    { said, binned, one, now: await left() },
  );
  await open(3);
  await step();
  await page.waitForSelector(`${q("cook-game")}[data-target="step"]`, { timeout: 8000 });
  await step();
  await page.waitForSelector(`${q("cook-ware-wok")}[data-stuck="1"]`, { timeout: 12000 });
  await shot(page, "cook-stuck");
  await page.click(q("cook-ware-wok"));
  await sleep(300);
  check(
    "C8 a sticking wok lets go when tossed",
    !(await page.$(`${q("cook-ware-wok")}[data-stuck]`)),
  );
}
if (parts.includes("sizes"))
  for (const [w, h] of sizes)
    for (const dish of [2, 3, 10]) {
      await open(dish, w, h);
      for (let n = 0; n < 3; n++) {
        await step();
        await sleep(dish === 3 && n === 0 ? 1600 : 500);
      }
      const off = await measure();
      check(`C6 ${w}x${h} dish ${dish}: everything fits`, off.length === 0, off);
      await shot(page, `cook-size-${w}x${h}-${dish}`);
    }
const errors = (logs ?? []).filter(
  (l) => /error/i.test(String(l)) && !/favicon|net::ERR/i.test(String(l)),
);
check("C7 no errors in the console", errors.length === 0, errors.slice(0, 4));
await browser.close();
console.log(failed ? `COOK_LINE: ${failed} FAILED` : "COOK_LINE: ALL PASS");
process.exit(failed ? 1 : 0);
