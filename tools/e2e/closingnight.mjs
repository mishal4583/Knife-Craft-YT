/**
 * CLOSING TIME AT NIGHT (bug document 2026-12-29, issue 8: "generate a proper wider filling and suitable night image for closing time").
 *  N1 the picture is the night one, loaded, as wide as the card (6 px of padding aside), sharp, and not cut at its sides
 *  N2 it is dark (a night, not a sunset) and the moon is in the picture      N3 the restaurant's name stands whole inside the painted sign, for a short and for the longest name
 *  N4 the card fits the window, its button is on screen; no errors
 * Run: KC_YOUTUBE_STANDIN=1 KC_SIZES=390x844,320x568,768x1024,1520x760 node tools/e2e/closingnight.mjs   -> tools/e2e/out/closing-<size>.png
 */
import { MOVED_IN_BUSINESS, boot, launch, seedSave, shot, sleep } from "./harness.mjs";

let bad = 0;
const check = (id, ok, detail) => {
  if (!ok) bad++;
  console.log(`${ok ? "PASS" : "FAIL"} ${id}`, detail === undefined ? "" : JSON.stringify(detail));
};
const save = (restaurantName) =>
  seedSave({
    credits: 500_000,
    settings: { sound: false, music: false, restaurantName },
    business: {
      ...MOVED_IN_BUSINESS,
      restaurantDay: {
        day: 4,
        opened: true,
        servicesDone: 3,
        servicesPlanned: 3,
        closingDue: true,
        openingCredits: 400_000,
        openingLevel: 38,
      },
    },
    levelProgress: {
      currentLevelId: "level-40",
      highestUnlockedLevelId: "level-40",
      completedLevelIds: Array.from({ length: 39 }, (_, i) => `level-${i + 1}`),
      campaignVersion: 4,
    },
    story: { introDone: true, milestoneMask: 0xffff, finaleSeen: true },
  });
const { browser, page, logs } = await launch();
const SIZES = (process.env.KC_SIZES || "390x844,320x568,768x1024,1520x760").split(",");
for (const [i, name] of ["The Sharp Knife", "Fire & Fork"].entries()) {
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
  await boot(page, save(name));
  await page.waitForSelector('[data-testid="closing-time"]', { timeout: 15000 });
  for (const size of i ? SIZES.slice(0, 1) : SIZES) {
    const [width, height] = size.split("x").map(Number);
    await page.setViewport({ width, height, deviceScaleFactor: 2 });
    await sleep(900);
    const s = await page.evaluate(() => {
      const scene = document.querySelector('[data-scene="closing"]');
      const img = scene.querySelector("img");
      const card = scene.closest(".toon-card").getBoundingClientRect();
      const b = scene.getBoundingClientRect();
      const sign = scene.querySelector('[data-testid="closing-sign"]');
      const range = document.createRange();
      range.selectNodeContents(sign);
      const w = range.getBoundingClientRect();
      const c = document.createElement("canvas");
      c.width = 200;
      c.height = 70;
      const g = c.getContext("2d");
      g.drawImage(img, 0, 0, 200, 70);
      const lum = (x, y, ww, h) => {
        const d = g.getImageData(x, y, ww, h).data;
        let t = 0;
        for (let k = 0; k < d.length; k += 4) t += d[k] * 0.3 + d[k + 1] * 0.59 + d[k + 2] * 0.11;
        return Math.round(t / (d.length / 4));
      };
      const button = [...document.querySelectorAll('[data-testid="closing-time"] button')]
        .map((e) => e.getBoundingClientRect())
        .at(-1);
      return {
        seen: b.height > 0,
        file: img.currentSrc.split("/").pop(),
        share: b.width / card.width,
        sides: Math.round((b.height * img.naturalWidth) / img.naturalHeight - b.width),
        sharp: img.naturalWidth / b.width,
        tall: Math.round(b.height),
        sky: lum(60, 5, 25, 25),
        moon: lum(42, 10, 8, 8),
        // the sign's cream field in the picture: x 1080-1790 of 2048, y 25-215 (of 720), by the width
        inside: [w.left - b.left, b.left + b.width * 0.874 - w.right].map(Math.round),
        fieldLeft: Math.round(b.width * 0.527),
        text: [Math.round(w.top - b.top), Math.round((b.width * 215) / 2048 - (w.bottom - b.top))],
        px: parseFloat(getComputedStyle(sign).fontSize),
        card: [card.left, card.top, innerWidth - card.right, innerHeight - card.bottom].map(
          Math.round,
        ),
        button: Math.round(innerHeight - button.bottom),
      };
    });
    const id = `${name} ${size}`;
    if (s.seen) {
      check(
        `N1 ${id}: the night picture fills the card's width`,
        /^closing-(wide|tall)/.test(s.file) && s.share > 0.88 && s.sides <= 2 && s.sharp >= 1.3,
        { file: s.file, share: s.share, sides: s.sides, sharp: s.sharp, tall: s.tall },
      );
      check(`N2 ${id}: a dark sky and a bright moon`, s.sky < 60 && s.moon > 150, [s.sky, s.moon]);
      check(
        `N3 ${id}: the name is whole on the sign`,
        s.inside[0] >= s.fieldLeft &&
          s.inside[1] >= 0 &&
          s.text[0] >= 0 &&
          s.text[1] >= 0 &&
          s.px >= 11,
        { inside: s.inside, field: s.fieldLeft, text: s.text, px: s.px },
      );
    } else check(`N1 ${id}: no picture in a short window (the words need the room)`, height < 700);
    check(`N4 ${id}: the card and its button are on screen`, Math.min(...s.card, s.button) >= 0, {
      card: s.card,
      button: s.button,
    });
    await shot(page, `closing-${i ? "short-" : ""}${size}`);
  }
}
const errors = logs.filter((l) => /^(error|pageerror)/.test(l));
check("N5 no errors", errors.length === 0, errors.slice(0, 3));
await browser.close();
console.log(bad ? `FAILED ${bad}` : "ALL PASS");
process.exit(bad ? 1 : 0);
