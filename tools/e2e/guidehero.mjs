/**
 * THE "NEXT STEP" CARD'S PICTURE (developer 2026-12-26: "instead of using stupid cartoonish emojis use proper assets"): walks the guide's steps one after
 * the other (each one seen makes way for the next) and checks that the card shows the real thing: a loaded picture that is not one of `public/icons/`.
 * Run: KC_YOUTUBE_STANDIN=1 LV=14 KC_SIZE=390x844 KC_PAIGE=0 node tools/e2e/guidehero.mjs     Pictures: tools/e2e/out/guidehero-<plain|paige>-<width>-<n>.png
 */
import { MOVED_IN_BUSINESS, boot, launch, seedSave, shot, sleep } from "./harness.mjs";

const [W, H] = (process.env.KC_SIZE || "390x844").split("x").map(Number);
const LEVEL = Number(process.env.LV || 14);
const PLAIN = process.env.KC_PAIGE === "0";
const STEPS = Number(process.env.KC_STEPS || 9);
const { browser, page } = await launch();
await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
let fails = 0;
const check = (name, ok, extra) => {
  if (!ok) fails += 1;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : ` ${JSON.stringify(extra)}`}`);
};
const seen = [];
for (let n = 0; n < STEPS; n++) {
  await boot(
    page,
    seedSave({
      credits: 900_000,
      business: {
        ...MOVED_IN_BUSINESS,
        // KC_PAIGE=0: before she is hired the step is the plain card with the big picture on its ribbon
        ...(PLAIN ? { assistant: { hired: false, seen: [] } } : {}),
        // no "new screen" hand on the tab bar: it holds the card back
        sectionsSeen:
          "shop,inventory,rack,business,staff,equipment,second-floor,restaurant,menu,progress".split(
            ",",
          ),
        guideSeen: [...seen],
      },
      levelProgress: {
        currentLevelId: `level-${LEVEL}`,
        highestUnlockedLevelId: `level-${LEVEL}`,
        completedLevelIds: Array.from({ length: LEVEL - 1 }, (_, i) => `level-${i + 1}`),
        campaignVersion: 4,
      },
      story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
    }),
  );
  const there = await page
    .waitForSelector('[data-testid="guide-card"]', { timeout: 6000 })
    .catch(() => null);
  if (!there) break;
  await sleep(900);
  const got = await page.evaluate(() => {
    const card = document.querySelector('[data-testid="guide-card"]');
    const hero = card.querySelector("[data-guide-hero]");
    const img = hero?.querySelector("img");
    const b = img?.getBoundingClientRect();
    return {
      step: card.dataset.guideStep,
      kind: hero?.dataset.guideHero,
      src: img?.currentSrc.replace(/^.*?:\d+\//, ""),
      loaded: !!img?.complete && img.naturalWidth > 0,
      size: b ? Math.round(Math.max(b.width, b.height)) : 0,
      icons: hero ? hero.querySelectorAll('img[src*="/icons/"]').length : -1,
    };
  });
  check(
    `H${n + 1} ${got.step} shows ${got.src}`,
    got.loaded && got.icons === 0 && got.size >= 30,
    got,
  );
  await shot(page, `guidehero-${PLAIN ? "plain" : "paige"}-${W}-${n + 1}`);
  seen.push(`${got.step}@${LEVEL - 1}`);
}
check("H0 the walk met at least three steps", seen.length >= 3, seen);
await browser.close();
process.exit(fails ? 1 : 0);
