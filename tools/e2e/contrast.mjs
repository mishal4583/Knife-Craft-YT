// WCAG AA contrast check of the YouTube-build screens (checklist 9.4), measured on what is really drawn: for every visible text element the text is hidden for
// one screenshot of its own box, the background pixels under it are sampled (so textures, gradients and translucent cards all count) and the text colour is
// compared with the worse tenth of them. Normal text needs 4.5:1, large text (>= 24 px, or >= 18.66 px bold) 3:1. Prints what fails; exits 1 on any.
// Needs KC_YOUTUBE_STANDIN=1 and the default build. Run:  KC_YOUTUBE_STANDIN=1 node tools/e2e/contrast.mjs
import { launch, boot, seedSave, sleep, shot } from "./harness.mjs";

const { browser, page } = await launch();
await page.setViewport({ width: 390, height: 844 });
const save = seedSave({
  credits: 500,
  levelProgress: {
    currentLevelId: "level-3",
    highestUnlockedLevelId: "level-3",
    completedLevelIds: ["level-1", "level-2"],
  },
  story: { introDone: true, milestoneMask: 127, finaleSeen: false },
});
save.business.collection = {
  v: 1,
  owned: ["splash-lime", "belt-mint", "card-sir-slice", "card-toasty"],
  chests: 1,
  opened: 4,
  earnedDay: 0,
  equipped: { splash: "splash-lime" },
};
await boot(page, save);

// every text element that is on screen, tagged so it can be found again
async function textBoxes() {
  return page.evaluate(() => {
    const out = [];
    let n = 0;
    const cv = document.createElement("canvas");
    cv.width = cv.height = 1;
    const cx = cv.getContext("2d", { willReadFrequently: true });
    const rgba = (c) => {
      cx.clearRect(0, 0, 1, 1);
      cx.fillStyle = "#000";
      cx.fillStyle = c;
      cx.fillRect(0, 0, 1, 1);
      const d = cx.getImageData(0, 0, 1, 1).data;
      return [d[0], d[1], d[2], d[3] / 255];
    };
    // a card that dims the screen behind it (the result card): only the card is read, not the dimmed page under it
    const modal = document.querySelector('[data-testid="rush-results"]');
    for (const el of document.querySelectorAll("body *")) {
      if (modal && !modal.contains(el)) continue;
      if (![...el.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())) continue;
      const r = el.getBoundingClientRect();
      if (
        r.width < 4 ||
        r.height < 4 ||
        r.bottom < 0 ||
        r.top > innerHeight ||
        r.right < 0 ||
        r.left > innerWidth
      )
        continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === "hidden" || cs.display === "none" || Number(cs.opacity) === 0) continue;
      let op = 1;
      for (let p = el; p; p = p.parentElement) op *= Number(getComputedStyle(p).opacity);
      el.setAttribute("data-ct", String(n));
      const px = parseFloat(cs.fontSize);
      const large = px >= 24 || (px >= 18.66 && Number(cs.fontWeight) >= 700);
      out.push({
        n: n++,
        text: el.textContent.trim().slice(0, 36),
        color: rgba(cs.color),
        op,
        need: large ? 3 : 4.5,
        px,
        rect: {
          x: Math.max(0, r.x),
          y: Math.max(0, r.y),
          width: Math.min(r.width, innerWidth - Math.max(0, r.x)),
          height: Math.min(r.height, innerHeight - Math.max(0, r.y)),
        },
      });
    }
    return out;
  });
}

// the contrast of one colour against the worse tenth of the background pixels in a PNG
function judge(pngBase64, color, op) {
  return page.evaluate(
    async (b64, col, opacity) => {
      const img = new Image();
      img.src = `data:image/png;base64,${b64}`;
      await img.decode();
      const cv = document.createElement("canvas");
      cv.width = img.width;
      cv.height = img.height;
      const cx = cv.getContext("2d", { willReadFrequently: true });
      cx.drawImage(img, 0, 0);
      const d = cx.getImageData(0, 0, cv.width, cv.height).data;
      const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
      const lum = (r, g, b) => 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
      const ratios = [];
      for (let i = 0; i < d.length; i += 4 * 3) {
        const a = col[3] * opacity;
        const fr = col[0] * a + d[i] * (1 - a);
        const fg = col[1] * a + d[i + 1] * (1 - a);
        const fb = col[2] * a + d[i + 2] * (1 - a);
        const L1 = lum(fr, fg, fb);
        const L2 = lum(d[i], d[i + 1], d[i + 2]);
        ratios.push((Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05));
      }
      ratios.sort((x, y) => x - y);
      return ratios.length ? ratios[Math.floor(ratios.length * 0.1)] : 21;
    },
    pngBase64,
    color,
    op,
  );
}

const results = [];
async function pass(name) {
  const boxes = await textBoxes();
  const fails = [];
  let lowest = Infinity;
  for (const b of boxes) {
    if (b.rect.width < 2 || b.rect.height < 2) continue;
    await page.evaluate((n) => {
      const el = document.querySelector(`[data-ct="${n}"]`);
      el.dataset.ctOld = el.style.color;
      el.style.setProperty("color", "transparent", "important");
      el.style.setProperty("text-shadow", "none", "important");
    }, b.n);
    const png = await page.screenshot({ clip: b.rect, encoding: "base64" });
    await page.evaluate((n) => {
      const el = document.querySelector(`[data-ct="${n}"]`);
      el.style.removeProperty("color");
      el.style.removeProperty("text-shadow");
      if (el.dataset.ctOld) el.style.color = el.dataset.ctOld;
    }, b.n);
    const ratio = await judge(png, b.color, b.op);
    lowest = Math.min(lowest, ratio / b.need);
    if (ratio < b.need)
      fails.push({ text: b.text, ratio: Math.round(ratio * 100) / 100, need: b.need, px: b.px });
  }
  console.log(
    `${fails.length ? "FAIL" : "PASS"} ${name} [${boxes.length} texts, tightest at ${Math.round(lowest * 100) / 100}x its limit]`,
    fails.length ? JSON.stringify(fails) : "",
  );
  results.push(fails.length === 0);
}

await page.evaluate(() => history.replaceState(null, "", "/?quickCut"));
await page.reload({ waitUntil: "networkidle0" });
await page.waitForSelector('[data-testid="quick-cut"]');
await sleep(800);
await pass("Quick Cut while playing");
await page.waitForSelector('[data-testid="rush-results"]', { timeout: 45000 });
await sleep(600);
await page.evaluate(() => document.querySelector('[data-testid="chest-open"]')?.click());
await sleep(500);
await pass("Quick Cut result card with a chest reveal");
await shot(page, "contrast-results");
await page.evaluate(() => document.querySelector('[data-testid="quick-book"]')?.click());
await page.waitForSelector('[data-testid="collection-book"]');
await sleep(500);
await pass("Collection Book");
await shot(page, "contrast-book");
await browser.close();
process.exit(results.every(Boolean) ? 0 : 1);
