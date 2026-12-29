// The strip over the stove and the recipe card behind it (developer 2026-12-28; src/components/kc/cooking/, game/cooking/cookSteps.ts).
//   S1 the strip shows a picture, words, one segment a step and "Step n of m", all of the same step;
//   S2 a tap opens the whole recipe: a picture and words in every row, the row of now lit; the stove stands still; Esc closes it;
//   S3 following the strip to the end the count never goes back and ends on the last step;
//   S4 nothing in the strip or the card is cut off or off the screen;   S5 no page errors, no missing picture.
// KC_SIZE=390x844, KC_DISH=6 (its place in COOK_PREVIEW), KC_KITCHEN=1. Prints PASS/FAIL per check and exits 1 on any failure. Needs KC_YOUTUBE_STANDIN=1.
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
const [W, H] = (process.env.KC_SIZE || "390x844").split("x").map(Number);
const dish = process.env.KC_DISH || "6";
const kitchen = process.env.KC_KITCHEN || "1";
const name = `cooksteps-${dish}-${W}`;
const results = [];
const check = (id, ok, detail) => {
  results.push(ok);
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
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
const q = (id) => `[data-testid="${id}"]`;
await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
await plant(page, save, `${base}?cook=${dish}&kitchen=${kitchen}`);
await page.waitForSelector(`${q("cook-game")}[data-ready="1"]`, { timeout: 30000 });
await sleep(500);

const strip = () =>
  page.evaluate(() => {
    const g = document.querySelector('[data-testid="cook-guide"]');
    const dots = [...g.querySelectorAll(".ck-dot")];
    return {
      step: Number(g.dataset.step),
      steps: Number(g.dataset.steps),
      dots: dots.length,
      lit: dots.findIndex((d) => d.classList.contains("ck-dot-now")) + 1,
      num: Number(g.querySelector(".ck-num").textContent),
      pill: g.querySelector(".ck-pill").textContent,
      text: g.querySelector(".ck-guide-text").textContent,
      pics: g.querySelectorAll(".sp img").length,
      served: document.querySelector('[data-testid="cook-game"]').dataset.served === "1",
    };
  });
/** Words cut off, or a part outside the window. */
const cut = (root) =>
  page.evaluate((sel) => {
    const bad = [];
    const box = document.querySelector(sel);
    const b = box.getBoundingClientRect();
    if (b.left < 0 || b.top < 0 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1)
      bad.push("off the screen");
    for (const el of box.querySelectorAll(
      ".ck-guide-text, .ck-pill, .ck-num, .ck-book-row span:last-child",
    )) {
      const r = el.getBoundingClientRect();
      if (el.scrollWidth > el.clientWidth + 1 || r.right > b.right + 1 || r.left < b.left - 1)
        bad.push(el.textContent);
      if (sel.includes("guide") && (r.top < b.top || r.bottom > b.bottom))
        bad.push(`tall: ${el.textContent}`);
    }
    // the segments keep clear of the count beside them
    const dot = [...box.querySelectorAll(".ck-dot")].at(-1)?.getBoundingClientRect();
    const pill = box.querySelector(".ck-pill")?.getBoundingClientRect();
    if (dot && pill && dot.right > pill.left && dot.bottom > pill.top)
      bad.push("segments under the count");
    return bad;
  }, root);
const same = (s) =>
  s.step === s.lit &&
  s.step === s.num &&
  s.pill === `Step ${s.step} of ${s.steps}` &&
  s.dots === s.steps;

const first = await strip();
await shot(page, `${name}-strip`);
check(
  "S1 picture, words, segments and count are of the same step",
  same(first) && first.pics > 0 && !!first.text,
  first,
);

const problems = [];
const seen = [first];
let opened = null;
const until = Date.now() + 60000;
while (Date.now() < until) {
  const at = await page.evaluate(() => {
    const d = document.querySelector('[data-testid="cook-game"]')?.dataset;
    if (!d || d.served === "1") return "served";
    if (d.target === "step")
      return document.querySelector(".ck-tray.ck-now")?.dataset.testid ?? null;
    if (d.target === "finish")
      return document.querySelector(".ck-touch-now")?.dataset.testid ?? null;
    if (d.target === "item") return `cook-item-${d.targetId}`;
    if (d.target === "ware") return `cook-ware-${d.targetId}`;
    return d.target === "plate" ? "cook-plate" : d.target === "bell" ? "cook-bell" : null;
  });
  if (at === "served") break;
  const s = await strip();
  if (!same(s)) problems.push(s);
  if (s.text !== seen.at(-1).text) {
    seen.push(s);
    for (const c of await cut(q("cook-guide"))) problems.push(c);
    await shot(page, `${name}-${seen.length}`);
  }
  // the recipe card, once something is on the heat (or half way through a cold dish)
  if (!opened && s.step >= Math.ceil(s.steps / 2)) {
    await page.click(q("cook-guide"));
    await page.waitForSelector(q("cook-book"));
    await sleep(400);
    const heat = () => page.$$eval(".ck-count", (e) => e.map((x) => x.textContent).join());
    const before = [await strip(), await heat()];
    opened = await page.evaluate(() => {
      const rows = [...document.querySelectorAll('[data-testid="cook-book-row"]')];
      return {
        rows: rows.length,
        pics: rows.every((r) => r.querySelector(".sp img") && r.textContent.trim()),
        now: rows.findIndex((r) => r.getAttribute("aria-current") === "step") + 1,
        ticks: rows.filter((r) => r.querySelector(".ck-book-tick")).length,
      };
    });
    opened.cut = await cut(".ck-book-card");
    await shot(page, `${name}-card`);
    await sleep(6000); // (long enough to burn what is in the pan)
    opened.still = JSON.stringify([await strip(), await heat()]) === JSON.stringify(before);
    opened.want = [s.step, s.steps];
    await page.keyboard.press("Escape");
    await sleep(250);
    opened.closed = !(await page.$(q("cook-book"))) && !!(await page.$(q("cook-game")));
  }
  if (at)
    await page.evaluate((id) => {
      const el = document.querySelector(`[data-testid="${id}"]`);
      const r = el?.getBoundingClientRect();
      el?.dispatchEvent(
        new PointerEvent("pointerdown", {
          bubbles: true,
          button: 0,
          clientX: r.x + r.width / 2,
          clientY: r.y + r.height / 2,
        }),
      );
    }, at);
  await sleep(330);
}
check(
  "S2 the whole recipe behind a tap: every row with its picture, now lit, the stove still, Esc closes it",
  !!opened &&
    opened.rows === opened.want[1] &&
    opened.now === opened.want[0] &&
    opened.pics &&
    opened.ticks >= opened.now - 1 &&
    opened.still &&
    opened.closed &&
    opened.cut.length === 0,
  opened,
);
const counts = seen.map((s) => s.step);
check(
  "S3 the count never goes back and ends on the last step",
  counts.every((n, i) => i === 0 || n >= counts[i - 1]) && counts.at(-1) === first.steps,
  seen.map((s) => `${s.step} ${s.text}`),
);
check(
  "S4 nothing in the strip is cut off or disagrees",
  problems.length === 0,
  problems.slice(0, 5),
);
const errors = logs.filter((l) => /error|requestfailed|404/i.test(l) && !/favicon/i.test(l));
check("S5 no page errors, no missing picture", errors.length === 0, errors.slice(0, 3));
await browser.close();
const failed = results.filter((ok) => !ok).length;
console.log(failed ? `\n${failed} FAILED` : `\nALL ${results.length} PASS`);
process.exit(failed ? 1 : 0);
