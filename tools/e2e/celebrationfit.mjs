// THE CONGRATULATIONS CARD IS ONE FRAME (developer 2026-12-15, a picture: the "You climbed to #32" card was cut off above Paige and scrolled, its Share button hidden):
// the card is scaled to the room above Paige (components/kc/common/FitInBox.tsx), never scrollable, never cut off, never over her bubble.
// Uses the real league celebration (a finished week), then adds the lines a rank climb carries (a Top line, the passed rival, the rival's reply, a title, a spotless run)
// so the card is as tall as the worst case, and a Share button, which the build hides on YouTube.
//   C1 at 320x568 ... 1280x720 and the short landscapes 844x390 and 568x320: the whole card is inside the window and its own box, no scrolling container, every line and
//      the button inside the card, and it does not touch Paige's bubble
//   C2 a short window shrinks it (data-fit < 1), a tall one leaves it at full size
// Run: KC_YOUTUBE_STANDIN=1 KC_URL=http://localhost:4173/ node tools/e2e/celebrationfit.mjs   (against `npx vite preview --port 4173 --strictPort`)
import { MOVED_IN_BUSINESS, launch, boot, seedSave, sleep } from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const save = () => {
  const s = seedSave({
    business: {
      ...MOVED_IN_BUSINESS,
      assistant: { hired: true, seen: [], tipsOff: true },
      sectionsSeen: ["shop", "inventory", "rack", "business"],
      chefRecord: { league: { week: "2026-01-05", tier: 0, points: 500, last: null } },
    },
    credits: 500000,
    levelProgress: {
      currentLevelId: "level-12",
      highestUnlockedLevelId: "level-12",
      completedLevelIds: Array.from({ length: 11 }, (_, i) => `level-${i + 1}`),
      campaignVersion: 4,
    },
    story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
  });
  s.version = 3;
  return s;
};
const SIZES = [
  [320, 568],
  [360, 640],
  [390, 844],
  [430, 900],
  [768, 1024],
  [1280, 720],
  [844, 390],
  [568, 320],
];
const { browser, page, logs } = await launch();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e).slice(0, 160)));
const measure = () =>
  page.evaluate(() => {
    const root = document.querySelector('[data-testid="celebration"]');
    const fit = root?.querySelector('[data-testid="celebration-fit"]');
    const card = root?.querySelector('[data-testid="celebration-card"]');
    if (!root || !fit || !card) return null;
    const r = card.getBoundingClientRect();
    const b = fit.getBoundingClientRect();
    const inside = (x, o, t = 1) =>
      x.left >= o.left - t &&
      x.right <= o.right + t &&
      x.top >= o.top - t &&
      x.bottom <= o.bottom + t;
    const parts = [...card.querySelectorAll("li, button, h2")].map((e) =>
      e.getBoundingClientRect(),
    );
    const speech = root.querySelector(".paige-speech")?.getBoundingClientRect();
    const scrolls = [card, ...card.querySelectorAll("*")].some((e) => {
      const o = getComputedStyle(e).overflowY;
      return (o === "auto" || o === "scroll") && e.scrollHeight > e.clientHeight + 1;
    });
    const sceneScroll = [card, card.parentElement, fit].some((e) => {
      const o = getComputedStyle(e).overflowY;
      return o === "auto" || o === "scroll";
    });
    return {
      fit: Number(fit.getAttribute("data-fit")),
      compact: fit.hasAttribute("data-compact"),
      cardInView:
        r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1,
      cardInBox: inside(r, b),
      partsInside: parts.every((p) => inside(p, r, 1)),
      noScroll: !scrolls && !sceneScroll,
      clearOfPaige:
        !speech || r.bottom <= speech.top + 1 || r.right <= speech.left || r.left >= speech.right,
      paigeFits: (() => {
        const sc = root.querySelector(".paige-scroll");
        return !sc || sc.scrollHeight <= sc.clientHeight + 2;
      })(),
      lines: card.querySelectorAll("li").length,
      hasShare: !!card.querySelector('[data-testid="celebration-share"]'),
      sideways: document.documentElement.scrollWidth > innerWidth + 1,
      h: Math.round(r.height),
      box: Math.round(b.height),
    };
  });

const bad = [];
const fits = {};
for (const [w, h] of SIZES) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await boot(page, save());
  for (let i = 0; i < 14 && !(await page.$('[data-testid="celebration"]')); i++) {
    await sleep(700);
    await page.evaluate(() => {
      const g = document.querySelector('[data-testid="guide-card"]');
      [...(g?.querySelectorAll("button") ?? [])]
        .find((b) => /^Later$/.test(b.textContent.trim()))
        ?.click();
    });
  }
  await sleep(1200);
  // the worst case: a rank climb's lines, and a Share button
  await page.evaluate(() => {
    const ul = document.querySelector('[data-testid="celebration-lines"]');
    for (const t of [
      "🎯 Next: Top 25",
      "You passed 🍗 Bangkok Bowl",
      "Chef Nok: “Balanced. I’ll remember your name.”",
      "✨ 4 spotless services in a row",
    ]) {
      const li = document.createElement("li");
      li.textContent = t;
      li.className = "font-ui text-[15px] font-bold text-walnut-dark";
      ul?.appendChild(li);
    }
    const b = document.createElement("button");
    b.setAttribute("data-testid", "celebration-share");
    b.className =
      "press mt-2.5 min-h-12 rounded-full border-2 border-olive/50 bg-ivory/70 px-5 font-ui text-[14px] font-extrabold text-walnut-dark";
    b.textContent = "📸 Share this";
    ul?.parentElement?.appendChild(b);
  });
  // the box is measured on a size change: nudge the window by a pixel and back
  await page.setViewport({ width: w, height: h + 1, deviceScaleFactor: 1 });
  await sleep(250);
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await sleep(700);
  const m = await measure();
  fits[`${w}x${h}`] = m && { fit: m.fit, compact: m.compact, h: m.h, box: m.box };
  if (
    !m ||
    !m.cardInView ||
    !m.cardInBox ||
    !m.partsInside ||
    !m.noScroll ||
    !m.clearOfPaige ||
    m.sideways ||
    m.lines < 5 ||
    !m.hasShare
  )
    bad.push({ size: `${w}x${h}`, m });
}
check(
  "C1 the card is whole in one frame at every size: inside the window and its box, nothing scrolls, every line and the button inside it, clear of Paige",
  bad.length === 0,
  bad,
);
check(
  "C2 a short window shrinks it, a tall one leaves it at full size",
  (fits["568x320"]?.fit ?? 1) < 1 && (fits["390x844"]?.fit ?? 0) === 1,
  fits,
);
check("C3 no page errors", errors.length === 0, errors.slice(0, 3));
await browser.close();
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
