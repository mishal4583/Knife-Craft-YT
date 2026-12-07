// PAIGE'S PLACE (developer 2026-12-07, a picture: her speech bubble covered half her face; "move Paige a little left and the bubble a little more right, fix it properly for all Paige
// interactions"). Every place she talks uses one stage (assistant.css .paige-stage). In a real browser, at phone, tablet and wide sizes:
//   L1 the bubble begins right of her head and never covers her face
//   L2 her head is on the screen, the bubble is inside the window and still wide enough to read, nothing scrolls sideways
// Run: node tools/e2e/paigelayout.mjs   (preview on :4173). Screenshots: out/paigelayout-*.png
import { MOVED_IN_BUSINESS, boot, launch, seedSave, shot, sleep } from "./harness.mjs";

const results = [];
const check = (id, ok, detail) => {
  results.push(ok);
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const { browser, page, logs } = await launch();
const SIZES = [
  [320, 568],
  [360, 640],
  [390, 844],
  [430, 900],
  [768, 1024],
  [844, 390],
  [1280, 720],
  [1917, 893],
];
// two places she talks: the section pointer card, and her own centred tips (once every section has been seen)
const SAVES = {
  pointer: () => seedSave({ business: { ...MOVED_IN_BUSINESS } }),
  // (a crate of bought food waits at Level 3: her "order arrived" tip)
  tip: () =>
    seedSave({
      credits: 500,
      business: {
        ...MOVED_IN_BUSINESS,
        staff: { hiredRoles: ["server", "cashier"] },
        assistant: { hired: true, seen: ["first-pay", "restock"] },
        sectionsSeen: ["shop", "inventory", "rack", "business"],
        fridgeSort: {
          seed: 1,
          best: {},
          stars: 0,
          perfect: 0,
          rounds: 0,
          crate: ["tomato"],
          counts: { tomato: 3 },
        },
      },
      levelProgress: {
        currentLevelId: "level-3",
        highestUnlockedLevelId: "level-3",
        completedLevelIds: ["level-1", "level-2"],
        campaignVersion: 4,
      },
      story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
      settings: {
        sound: false,
        music: false,
        reducedMotion: false,
        restaurantName: "Test Kitchen",
      },
    }),
};
const seen = [];
for (const [name, save] of Object.entries(SAVES)) {
  for (const [w, h] of SIZES) {
    await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
    await boot(page, save());
    await page.waitForSelector(".paige-stage .paige-speech", { timeout: 12000 }).catch(() => null);
    await sleep(1200);
    const m = await page.evaluate(() => {
      const img = document.querySelector(".paige-stage img.paige-cutout");
      const bubble = document.querySelector(".paige-stage .paige-speech");
      const scroll = document.querySelector(".paige-stage .paige-scroll");
      if (!img || !bubble || !img.naturalWidth) return null;
      const box = img.getBoundingClientRect();
      // the picture inside its box (object-fit: contain, bottom left); her head spans 19 % to 74 % of its width and the top third
      const k = Math.min(box.width / img.naturalWidth, box.height / img.naturalHeight);
      const rw = img.naturalWidth * k;
      const rh = img.naturalHeight * k;
      const head = { left: box.left + 0.2 * rw, right: box.left + 0.74 * rw, top: box.bottom - rh };
      const b = bubble.getBoundingClientRect();
      return {
        headLeft: Math.round(head.left),
        headRight: Math.round(head.right),
        bubbleLeft: Math.round(b.left),
        bubbleRight: Math.round(b.right),
        bubbleWidth: bubble.offsetWidth,
        covers: b.left < head.right - 1 && b.bottom > head.top,
        sideways:
          document.documentElement.scrollWidth > innerWidth + 1 ||
          scroll.scrollWidth > scroll.clientWidth + 1,
      };
    });
    await shot(page, `paigelayout-${name}-${w}x${h}`);
    const host = await page.evaluate(
      () => !!document.querySelector('[data-testid="assistant-stage"]'),
    );
    seen.push({ name, w, h, host, ...(m ?? { missing: true }) });
  }
}
check(
  "L0 both places were really shown (the pointer card and her own tip)",
  seen.some((s) => s.name === "tip" && s.host) &&
    seen.some((s) => s.name === "pointer" && !s.missing),
  seen.map((s) => `${s.name} ${s.w}x${s.h} ${s.missing ? "missing" : s.host ? "tip" : "card"}`),
);
check(
  "L1 Paige's bubble begins right of her head at every size (it never covers her face)",
  seen.every((s) => !s.missing && !s.covers),
  seen.map(
    (s) =>
      `${s.name} ${s.w}x${s.h} head ${s.headRight} bubble ${s.bubbleLeft}${s.covers ? " COVERS" : ""}`,
  ),
);
check(
  "L2 her head is on screen, the bubble is inside the window and at least 170 px wide, nothing scrolls sideways",
  seen.every(
    (s) =>
      !s.missing &&
      s.headLeft >= 0 &&
      s.bubbleRight <= s.w + 1 &&
      s.bubbleWidth >= 170 &&
      !s.sideways,
  ),
  seen,
);
const errors = logs.filter((l) => l.startsWith?.("pageerror"));
check("L3 no page errors", errors.length === 0, errors.slice(0, 3));
await browser.close();
console.log(results.every(Boolean) ? "ALL PASS" : "FAILED");
process.exit(results.every(Boolean) ? 0 : 1);
