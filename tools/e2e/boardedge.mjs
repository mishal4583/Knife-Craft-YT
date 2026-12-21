// BOARD EDGES AND KNIFE SIZE ON THE CUTTING SCREEN (developer 2026-12-21, two close-ups of the slate board's bottom edge and a paring knife that looked too small).
// Equips a board and a knife on a fresh player's first cut and takes a full shot plus 3x close-ups of the board's lower corners and bottom edge (out/boardedge-<board>-*.png).
//   KC_YOUTUBE_STANDIN=1 node tools/e2e/boardedge.mjs [boardId] [knifeId] [wide|portrait]
import {
  launch,
  startFirstLevel,
  readSave,
  writeSave,
  sleep,
  clickButton,
  hirePaige,
  OUT,
} from "./harness.mjs";
import fs from "node:fs";
const board = process.argv[2] || "seafoodslate";
const knife = process.argv[3] || "paring";
const shape = process.argv[4] === "portrait" ? "portrait" : "wide";
const { browser, page } = await launch({ nameCard: true });
await page.setViewport(
  shape === "wide"
    ? { width: 1917, height: 912, deviceScaleFactor: 3 }
    : { width: 390, height: 844, deviceScaleFactor: 2 },
);
await startFirstLevel(page);
await sleep(1500);
const s = await readSave(page);
s.ownedBoardIds = [...new Set([...(s.ownedBoardIds ?? []), board])];
s.equippedBoardId = board;
s.ownedKnifeIds = [...new Set([...(s.ownedKnifeIds ?? []), knife])];
s.equippedKnifeId = knife;
await writeSave(page, s);
await page.reload({ waitUntil: "networkidle2" });
await sleep(3500);
await hirePaige(page).catch(() => {});
await sleep(800);
await clickButton(page, /Open for service/i).catch(() => {});
await sleep(1500);
await clickButton(page, /Start service/i).catch(() => {});
await sleep(4500);
if (shape === "wide") await page.mouse.click(1530, 432);
else await page.mouse.click(195, 790);
await sleep(4500);
await sleep(3000);
const cutting = await page.evaluate(() =>
  /·\s*(?:\d+\/\d+\s+[a-z-]+|\d+% peeled)/i.test(document.body.innerText),
);
console.log("cutting screen:", cutting);
await sleep(1500);
const file = (n) => OUT + `out/boardedge-${board}-${knife}-${shape}${n}.png`;
fs.mkdirSync(OUT + "out", { recursive: true });
await page.screenshot({ path: file("") });
if (shape === "wide") {
  // the board's lower left and lower right corners and its bottom edge, in page pixels at 1917 x 912
  const clip = (name, x, y, width, height) =>
    page.screenshot({ path: file(name), clip: { x, y, width, height } });
  await clip("-left", 570, 640, 180, 100);
  await clip("-right", 1190, 640, 180, 100);
  await clip("-bottom", 850, 670, 220, 70);
}
await browser.close();
