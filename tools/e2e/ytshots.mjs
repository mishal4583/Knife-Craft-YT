// Store screenshots for the YouTube build (checklist 9.2): the new opening and Quick Cut, phone (1080x1920 at 3x of 360x640) and landscape (1920x1080). Writes
// youtube/screenshots/*.png (a deliverable folder, not shipped in the build). Needs KC_YOUTUBE_STANDIN=1 and the default build on :4173.
// Run:  KC_YOUTUBE_STANDIN=1 node tools/e2e/ytshots.mjs
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { launch, boot, seedSave, sleep, GAME_URL } from "./harness.mjs";

const DIR = fileURLToPath(new URL("../../youtube/screenshots/", import.meta.url));
fs.mkdirSync(DIR, { recursive: true });
const { browser, page } = await launch({ nameCard: true });
const snap = async (name) => {
  await sleep(500);
  await page.screenshot({ path: `${DIR}${name}.png` });
  console.log("wrote", name);
};
const PHONE = { width: 360, height: 640, deviceScaleFactor: 3 };
const WIDE = { width: 1280, height: 720, deviceScaleFactor: 1.5 };

for (const [tag, vp] of [
  ["phone", PHONE],
  ["wide", WIDE],
]) {
  await page.setViewport(vp);
  // a brand-new player: the name card, then the first cut
  await page.goto("about:blank");
  await page.goto(new URL("favicon.ico", GAME_URL).href, { waitUntil: "domcontentloaded" });
  await page.evaluate(() => localStorage.clear());
  await page.goto(GAME_URL, { waitUntil: "networkidle0" });
  await page
    .waitForSelector('[data-testid="name-card"], [data-testid^="name-"]', { timeout: 20000 })
    .catch(() => {});
  await snap(`${tag}-1-pick-your-restaurant`);
  await page.evaluate(() => {
    const b = [...document.querySelectorAll("button")].find((x) =>
      /^Open the doors/.test(x.textContent.trim()),
    );
    b?.click();
  });
  await page.waitForSelector("canvas", { timeout: 30000 }).catch(() => {});
  await sleep(2500);
  await snap(`${tag}-2-first-cut`);

  // Quick Cut with a worn splash and a belt theme, mid-run and at the end
  const save = seedSave({
    credits: 1500,
    levelProgress: {
      currentLevelId: "level-3",
      highestUnlockedLevelId: "level-3",
      completedLevelIds: ["level-1", "level-2"],
    },
    story: { introDone: true, milestoneMask: 127, finaleSeen: false },
  });
  save.business.collection = {
    v: 1,
    owned: [
      "splash-lime",
      "belt-mint",
      "card-sir-slice",
      "card-judge-onion",
      "card-professor-pickle",
    ],
    chests: 1,
    opened: 5,
    earnedDay: 0,
    equipped: { splash: "splash-lime", belt: "belt-mint" },
  };
  await boot(page, save);
  await page.evaluate(() => history.replaceState(null, "", "/?quickCut"));
  await page.reload({ waitUntil: "networkidle0" });
  await page.waitForSelector('[data-testid="quick-cut"]');
  await sleep(1200);
  // a few swipes so the pieces fly
  const box = await page.evaluate(() => {
    const r = document.querySelector('[data-testid="prep-rush-viewport"]').getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height };
  });
  for (let i = 0; i < 6; i++) {
    const x = box.x + box.w * (0.25 + 0.08 * i);
    const y = box.y + box.h * 0.42;
    await page.mouse.move(x, y - box.h * 0.12);
    await page.mouse.down();
    await page.mouse.move(x, y + box.h * 0.12, { steps: 6 });
    await page.mouse.up();
    await sleep(220);
  }
  await snap(`${tag}-3-quick-cut`);
  await page.waitForSelector('[data-testid="rush-results"]', { timeout: 45000 });
  await page.evaluate(() => document.querySelector('[data-testid="chest-open"]')?.click());
  await snap(`${tag}-4-chest`);
  await page.evaluate(() => document.querySelector('[data-testid="quick-book"]')?.click());
  await page.waitForSelector('[data-testid="collection-book"]');
  await snap(`${tag}-5-collection`);
}
await browser.close();
