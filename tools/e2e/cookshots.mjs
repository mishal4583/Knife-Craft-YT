/**
 * Pictures of the stove for the eye (no assertions): cooks dishes of the try-out by the guide and photographs them half cooked, on the plate, and served.
 * Run: KC_YOUTUBE_STANDIN=1 KC_SHOTS=4,5,6 KC_SIZE=390x844 KC_KITCHENS=1,6 node tools/e2e/cookshots.mjs     (KC_FINISH=1: also every moment of finishing the plate) -> tools/e2e/out/cookshot-<dish>-k<kitchen>-<size>-<n>.png
 */
import {
  launch,
  plant,
  seedSave,
  shot,
  sleep,
  MOVED_IN_BUSINESS,
  PAIGE_QUIET,
} from "./harness.mjs";

const base = (process.env.KC_URL || "http://localhost:4173/").split("?")[0];
const dishes = (process.env.KC_SHOTS || "4,5,6").split(",");
const kitchens = (process.env.KC_KITCHENS || "1").split(",");
const [w, h] = (process.env.KC_SIZE || "390x844").split("x").map(Number);
const save = seedSave({
  credits: 50_000,
  business: { ...MOVED_IN_BUSINESS, assistant: PAIGE_QUIET },
  levelProgress: {
    currentLevelId: "level-20",
    highestUnlockedLevelId: "level-20",
    completedLevelIds: Array.from({ length: 19 }, (_, i) => `level-${i + 1}`),
    campaignVersion: 4,
  },
  story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
});
const { browser, page, logs } = await launch();
await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
const q = (id) => `[data-testid="${id}"]`;
let planted = false;
for (const [dish, kitchen] of dishes.flatMap((d) => kitchens.map((k) => [d, k]))) {
  // (only the first page waits for the whole network to be quiet: the stove says itself when its pictures are in)
  const url = `${base}?cook=${dish}&kitchen=${kitchen}`;
  if (planted) await page.goto(url, { waitUntil: "domcontentloaded" });
  else await plant(page, save, url);
  planted = true;
  await page.waitForSelector(`${q("cook-game")}[data-ready="1"]`, { timeout: 30000 });
  let n = 0;
  const pic = () => shot(page, `cookshot-${dish}-k${kitchen}-${w}-${++n}`);
  await sleep(300);
  if (process.env.KC_ROOM) {
    await pic(); // the room only
    continue;
  }
  let full = false;
  let plated = false;
  const until = Date.now() + 60000;
  while (Date.now() < until) {
    const at = await page.evaluate(() => {
      const g = document.querySelector('[data-testid="cook-game"]');
      if (!g || g.dataset.served === "1") return null;
      const d = g.dataset;
      const id =
        d.target === "step"
          ? document.querySelector(".ck-tray.ck-now")?.dataset.testid
          : d.target === "item"
            ? `cook-item-${d.targetId}`
            : d.target === "ware"
              ? `cook-ware-${d.targetId}`
              : d.target === "finish"
                ? document.querySelector(".ck-touch-now")?.dataset.testid
                : d.target === "plate" || d.target === "bell"
                  ? `cook-${d.target}`
                  : "";
      const trays = [...document.querySelectorAll(".ck-tray")].filter(
        (t) => t.dataset.left !== "0",
      );
      return { id, target: d.target, hot: Number(d.hot), left: trays.length };
    });
    if (!at) break;
    if (at.target === "bell" && !plated) {
      plated = true;
      await sleep(900);
      await pic();
    }
    if ((at.target === "wait" || at.target === "plate") && at.hot > 1 && !full) {
      full = true;
      await sleep(700);
      await pic();
    }
    // KC_FINISH=1: every moment between the last food and the bell (the button, the spoon at work, the plate without its garnish, the garnish falling)
    if (process.env.KC_FINISH && at.target === "finish" && at.id) {
      await sleep(500);
      await pic();
      const garnish = await page.$eval(q(at.id), (el) => /garnish/i.test(el.textContent));
      await page.$eval(q(at.id), (el) =>
        el.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0 })),
      );
      await sleep(garnish ? 60 : 480);
      await pic();
      await sleep(garnish ? 600 : 900);
      continue;
    }
    if (at.id) {
      await page.evaluate((id) => {
        const el = document.querySelector(`[data-testid="${id}"]`);
        el?.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0 }));
      }, at.id);
    }
    await sleep(130);
  }
  await sleep(900);
  await pic();
}
const bad = logs.filter((l) => /error/i.test(l)).slice(0, 5);
if (bad.length) console.log(bad.join("\n"));
await browser.close();
