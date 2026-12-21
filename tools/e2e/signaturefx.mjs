// SIGNATURE GLOW, ONE PICTURE SET PER BOARD AND PER KNIFE (developer 2026-12-21): equips the item on a fresh player's first cut, holds the stage at its top look
// (`?stageTier=3`, the Blade Legend look, so no ten clean cuts are needed) and takes screenshots of the board's light: out/sigfx-<board|knife>-<id>-{1,2,3}.png
// (1 and 2 a moment apart, so a premium board's glint has moved; 3 just after a cut, when the light swells), the cutting canvas only.
//   KC_YOUTUBE_STANDIN=1 node tools/e2e/signaturefx.mjs [all|boards|knives|<id> ...]   (or KC_SIG=a,b)
// A board is shown with the starter chef's knife, a knife with the starter walnut board, so each picture shows ONE item's light.
const base = process.env.KC_URL || "http://localhost:4173/";
process.env.KC_URL = `${base.split("?")[0]}?stageTier=3`;
const { launch, startFirstLevel, readSave, writeSave, sleep, clickButton, hirePaige, OUT } =
  await import("./harness.mjs");
const { geometryFromCanvas } = await import("./solver.mjs");
const fs = await import("node:fs");

const BOARDS = [
  "walnut",
  "maple",
  "herb",
  "marble",
  "darkoak",
  "copper",
  "butcherblock",
  "seafoodslate",
];
const KNIVES = ["chef", "santoku", "nakiri", "paring", "bread", "cleaver", "damascus", "obsidian"];
const want = [
  ...process.argv.slice(2),
  ...(process.env.KC_SIG ? process.env.KC_SIG.split(",") : []),
];
const jobs = [];
const all = want.length === 0 || want.includes("all");
for (const b of BOARDS)
  if (all || want.includes("boards") || want.includes(b)) jobs.push(["board", b, b, "chef"]);
for (const k of KNIVES)
  if (all || want.includes("knives") || want.includes(k)) jobs.push(["knife", k, "walnut", k]);
fs.mkdirSync(OUT + "out", { recursive: true });

let failed = 0;
for (const [kind, id, board, knife] of jobs) {
  const { browser, page } = await launch({ nameCard: true });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e).slice(0, 200)));
  try {
    await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 2 });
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
    await page.mouse.click(1280 * 0.8, 720 * 0.47);
    // the cutting screen is a lazy chunk: give it time to load, then to settle
    await sleep(15000);
    await sleep(2500);
    const g = await geometryFromCanvas(page);
    const box = await page.evaluate(() => {
      const q = document.querySelector("[data-game-viewport] canvas")?.getBoundingClientRect();
      return q ? { x: q.left, y: q.top, width: q.width, height: q.height } : null;
    });
    if (!g || !box) throw new Error("no cutting canvas");
    const file = (n) => `${OUT}out/sigfx-${kind}-${id}-${n}.png`;
    const clip = {
      x: Math.max(0, box.x + box.width * 0.04),
      y: Math.max(0, box.y + box.height * 0.04),
      width: Math.min(1280, box.width * 0.92),
      height: Math.min(720, box.height * 0.92),
    };
    const tap = async (x, y) => {
      await page.mouse.move(x, y);
      await page.mouse.down();
      await sleep(30);
      await page.mouse.up();
    };
    // the guide's tap target sits just right of the middle of the food. The first tap opens the cutting view from the order card.
    const tx = g.CX + g.HALF_W * 0.1;
    await tap(tx, g.CY);
    await sleep(3500);
    await page.screenshot({ path: file("1"), clip });
    await sleep(3200);
    await page.screenshot({ path: file("2"), clip });
    await tap(tx, g.CY);
    await sleep(200);
    await page.screenshot({ path: file("3"), clip });
    console.log(
      `PASS ${kind} ${id}${errors.length ? " (page errors: " + errors.join("; ") + ")" : ""}`,
    );
    if (errors.length) failed++;
  } catch (e) {
    console.log(`FAIL ${kind} ${id} ${String(e).slice(0, 200)}`);
    failed++;
  } finally {
    await browser.close();
  }
}
console.log(failed ? `FAILED ${failed}` : "SIGNATUREFX: ALL SHOT");
process.exit(failed ? 1 : 0);
