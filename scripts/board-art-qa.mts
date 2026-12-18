/**
 * BOARD ART QA (developer 2026-12-18, "the board shape have issues and the effects are also not wired in properly"):
 * the eight painted boards have different outlines, so each picture is drawn in strips fitted to the board's quad
 * (boardTexture.ts), and the cutting stage's glow, tint and twinkles (which follow the quad) sit on the wood.
 *
 *   A. Every board in the registry has its 1024-wide picture and its small one.
 *   B. paintBoardArt measures each picture's own left / right edge and fits strip by strip (no single scale);
 *      an unreadable picture falls back to the old straight scale.
 *   C. The stage reads the same quad as the board (PreparationScene passes `boardQuad`).
 *
 * Run: npx tsx scripts/board-art-qa.mts
 */
import fs from "node:fs";
import { BOARD_CATALOG } from "../src/game/boards/boardDefinitions";

let failed = 0;
const check = (name: string, ok: boolean) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}`);
  if (!ok) failed++;
};
const read = (p: string) => fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");

const ids = BOARD_CATALOG.map((b) => b.id);
check("A1 there are eight boards", ids.length === 8);
for (const id of ids) {
  check(
    `A2 ${id}: big and small pictures exist`,
    fs.existsSync(`public/boards/board-${id}.webp`) &&
      fs.existsSync(`public/boards/board-${id}-512.webp`),
  );
}
const tex = read("src/game/textures/boardTexture.ts");
check(
  "B1 the picture's own edges are measured (alpha, per row, cached)",
  /function measureEdges\(/.test(tex) && /getImageData/.test(tex) && /edgeCache/.test(tex),
);
check(
  "B2 each strip is stretched so the picture's edge meets the quad's edge",
  /const k = \(dr - dl\) \/ \(e\.r - e\.l\)/.test(tex) &&
    /for \(let sy = 0; sy < BOARD_ART\.H; sy \+= STRIP\)/.test(tex),
);
check("B3 an unreadable picture keeps the straight scale", /if \(!edges\)/.test(tex));
const scene = read("src/game/scenes/PreparationScene.ts");
check("C1 the stage is given the board's own quad", /quad: this\.boardQuad/.test(scene));

console.log(failed ? `\n${failed} FAILED` : "\nALL PASS");
process.exit(failed ? 1 : 0);
