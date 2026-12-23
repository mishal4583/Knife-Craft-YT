// LOOK LAB (cartoon plan Phase 0, 2026-12-23): renders the same real screens with each candidate display font, so the font is chosen from pictures.
// Not a pass/fail test: it writes screenshots to KC_LAB_OUT (default D:/Cache/Temp/scratch/looklab/) and prints one line per picture.
// A candidate is a woff2 file from KC_LAB_FONTS (folder with <name>.woff2, default D:/Cache/Temp/scratch/looklab/fonts/). "current" = no override.
import fs from "node:fs";
import path from "node:path";
import { launch, boot, seedSave, sleep, MOVED_IN_BUSINESS, PAIGE_QUIET, ROUTINE_DONE_DAY_1 } from "./harness.mjs";

const OUT = process.env.KC_LAB_OUT ?? "D:/Cache/Temp/scratch/looklab/";
const FONTS = process.env.KC_LAB_FONTS ?? "D:/Cache/Temp/scratch/looklab/fonts/";
fs.mkdirSync(OUT, { recursive: true });

const candidates = ["current", ...fs.readdirSync(FONTS).filter((f) => f.endsWith(".woff2")).map((f) => f.replace(/\.woff2$/, ""))];
const ids = ["tomato", "carrot", "cheddar", "apple", "salmon", "basil", "potato", "onion", "chicken", "lemon"];
const inv = Object.fromEntries(ids.map((id) => [id, { ingredientId: id, quantity: 30, unitCost: 100, purchaseDay: 1 }]));

function saveFor(extra = {}) {
  return seedSave({
    credits: 12650.42,
    business: { ...MOVED_IN_BUSINESS, assistant: PAIGE_QUIET, ...(extra.business ?? {}) },
    levelProgress: { currentLevelId: "level-24", highestUnlockedLevelId: "level-24", completedLevelIds: Array.from({ length: 23 }, (_, i) => `level-${i + 1}`), campaignVersion: 4 },
    story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
  });
}

async function applyFont(page, name) {
  if (name === "current") return;
  const b64 = fs.readFileSync(path.join(FONTS, name + ".woff2")).toString("base64");
  await page.addStyleTag({
    content: `@font-face{font-family:"LabFont";font-weight:100 900;src:url(data:font/woff2;base64,${b64}) format("woff2");}
:root{--font-display:"LabFont",system-ui,sans-serif !important}
html,body,button,input{font-synthesis-weight:none}
button{font-family:"LabFont",system-ui,sans-serif}
.font-display,[class*="font-display"],h1,h2,h3{font-family:"LabFont",system-ui,sans-serif !important}`,
  });
  await page.evaluate(() => document.fonts.ready);
  await sleep(300);
}

const clickText = async (page, re) => {
  const ok = await page.evaluate((src) => {
    const b = [...document.querySelectorAll("button, [role=button]")].find((x) => new RegExp(src, "i").test((x.getAttribute("aria-label") ?? "") + " " + x.textContent.trim()));
    b?.click();
    return !!b;
  }, re.source);
  await sleep(900);
  return ok;
};
const nav = async (page, id) => {
  await page.evaluate((i) => document.querySelector(`[data-nav="${i}"]`)?.click(), id);
  await sleep(1200);
};

let n = 0;
for (const cand of candidates) {
  const { browser, page } = await launch();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, hasTouch: true });
  await boot(page, saveFor());
  await sleep(2200);
  await clickText(page, /Later/);
  await applyFont(page, cand);
  const shot = async (screen) => {
    await sleep(500);
    await page.screenshot({ path: `${OUT}${screen}__${cand}.png` });
    n++;
    console.log("shot", screen, cand);
  };
  await nav(page, "kitchen");
  await shot("kitchen");
  await nav(page, "shop");
  await clickText(page, /Ingredients/);
  await shot("market");
  await nav(page, "kitchen");
  await clickText(page, /City ranking|#\d+ of/);
  await sleep(600);
  await shot("progress");
  await nav(page, "kitchen");
  await browser.close();
  // the Pre-Service Check needs a stocked kitchen and the day-one routine done
  const lab2 = await launch();
  await lab2.page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, hasTouch: true });
  await boot(lab2.page, saveFor({ business: { ...ROUTINE_DONE_DAY_1, inventory: inv, healthInspector: undefined } }));
  await sleep(2200);
  await clickText(lab2.page, /Later/);
  await applyFont(lab2.page, cand);
  await clickText(lab2.page, /^Open for service/);
  await sleep(1800);
  await lab2.page.screenshot({ path: `${OUT}precheck__${cand}.png` });
  console.log("shot precheck", cand);
  await lab2.browser.close();
}
console.log("done", n + candidates.length, "pictures in", OUT);
