/**
 * SIGNATURE GLOW (developer 2026-12-21: "the glowing yellow lights on the cutting board, with unique colors"; the first particle version was "too much" and was removed).
 * A: every board and every knife has exactly ONE light, named, with its own colour (no two boards share an edge colour, no two knives a mote colour), and the colours are
 *    bright enough to read as light on a dark tint and the tint is dark. The walnut board and the chef's knife keep the gold the stage always had.
 * B: premium follows the price: tier 1 under $800, tier 2 from $800, tier 3 from $1,800; premium adds a second line and glints (board) / two-tone and larger motes (knife),
 *    and tier 1 adds nothing. The three dearest boards and knives are never plainer than the cheapest.
 * C: looks only: the config and the stage read no save, money, cut or grading module; the catalog types have no stat.
 * D: modest and safe: at most two glints, no particle system left (no scenes/signatureFx.ts), no four-pointed star, no sound; under Reduced motion the stage (and so the light)
 *    is off, because it is driven only by the cut-feel scale.
 * E: it is wired: the stage gets the board's and the knife's light, the old stage layers (shade, edge, swirls, sprigs, motes) and the knife's glint are still there.
 * Run: npx tsx scripts/signature-fx-qa.mts
 */
import fs from "node:fs";
import { BOARD_CATALOG } from "../src/game/boards/boardDefinitions";
import { KNIFE_CATALOG } from "../src/game/knives/knifeDefinitions";
import {
  BOARD_GLOWS,
  KNIFE_GLOWS,
  PREMIUM,
  TIER_AT,
  boardGlowFor,
  knifeGlowFor,
  signatureTier,
} from "../src/game/config/signatureFx";

let failed = 0;
const check = (name: string, ok: boolean, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : ` ${detail}`}`);
  if (!ok) failed++;
};
const read = (p: string) => fs.readFileSync(p, "utf-8");
const rgb = (c: number): [number, number, number] => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
const luma = (c: number) => {
  const [r, g, b] = rgb(c);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const hue = (c: number) => {
  const [r, g, b] = rgb(c).map((v) => v / 255) as [number, number, number];
  const mx = Math.max(r, g, b);
  const d = mx - Math.min(r, g, b);
  if (d === 0) return -1; // grey / white: no hue
  const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
};

const boards = BOARD_CATALOG.map((b) => b.id);
const knives = KNIFE_CATALOG.map((k) => k.id);
check(
  "A1 every board has one light and nothing extra",
  boards.every((id) => BOARD_GLOWS.some((g) => g.id === id)) &&
    BOARD_GLOWS.length === boards.length,
  `${boards.length} boards, ${BOARD_GLOWS.length} lights`,
);
check(
  "A2 every knife has one light and nothing extra",
  knives.every((id) => KNIFE_GLOWS.some((g) => g.id === id)) &&
    KNIFE_GLOWS.length === knives.length,
  `${knives.length} knives, ${KNIFE_GLOWS.length} lights`,
);
check(
  "A3 every light has its own name and its own colour",
  new Set(BOARD_GLOWS.map((g) => g.name)).size === BOARD_GLOWS.length &&
    new Set(BOARD_GLOWS.map((g) => g.glow)).size === BOARD_GLOWS.length &&
    new Set(KNIFE_GLOWS.map((g) => g.name)).size === KNIFE_GLOWS.length &&
    new Set(KNIFE_GLOWS.map((g) => g.mote)).size === KNIFE_GLOWS.length,
);
check(
  "A4 the boards' edge colours are told apart (no two within 25 degrees of hue, silver is the one colourless light)",
  (() => {
    const hs = BOARD_GLOWS.filter((g) => g.id !== "marble").map((g) => hue(g.glow));
    for (let i = 0; i < hs.length; i++)
      for (let j = i + 1; j < hs.length; j++) {
        const d = Math.abs(hs[i]! - hs[j]!);
        if (Math.min(d, 360 - d) < 25) return false;
      }
    return true;
  })(),
);
const boardTier = (id: string) => signatureTier(BOARD_CATALOG.find((b) => b.id === id)!.price);
const knifeTier = (id: string) => signatureTier(KNIFE_CATALOG.find((k) => k.id === id)!.price);
const goodBoard = (g: (typeof BOARD_GLOWS)[number]) =>
  luma(g.glow) >= (boardTier(g.id) >= 2 ? 55 : 90) && luma(g.core) >= 170 && luma(g.shade) <= 40;
check(
  "A5 light reads as light: the edge is bright (premium boards: deep but still lit), the line inside it is pale, the board's tint is dark",
  BOARD_GLOWS.every(goodBoard),
  BOARD_GLOWS.filter((g) => !goodBoard(g))
    .map((g) => g.id)
    .join(),
);
check(
  "A6 the knives' lights are bright enough to see on a board (premium knives: deep but lit)",
  KNIFE_GLOWS.every(
    (g) => luma(g.mote) >= (knifeTier(g.id) >= 2 ? 55 : 70) && luma(g.accent) >= 70,
  ),
);
check(
  "A7 the walnut board and the chef's knife keep the stage's gold (0xff9d1c)",
  boardGlowFor("walnut").glow === 0xff9d1c && knifeGlowFor("chef").mote === 0xfff1c9,
);
check(
  "A8 an unknown id falls back to the walnut gold and the chef's white",
  boardGlowFor("zzz").id === "walnut" && knifeGlowFor("zzz").id === "chef",
);

check(
  "B1 tier thresholds: under $800 is 1, $800 to $1,799 is 2, $1,800 and up is 3",
  TIER_AT.fine === 80_000 &&
    TIER_AT.premium === 180_000 &&
    signatureTier(0) === 1 &&
    signatureTier(79_999) === 1 &&
    signatureTier(80_000) === 2 &&
    signatureTier(179_999) === 2 &&
    signatureTier(180_000) === 3,
);
check(
  "B2 tier 1 adds nothing, tier 2 a second line and a glint, tier 3 two glints",
  !PREMIUM.innerLine[1] &&
    PREMIUM.glints[1] === 0 &&
    PREMIUM.innerLine[2] === true &&
    PREMIUM.glints[2] === 1 &&
    PREMIUM.innerLine[3] === true &&
    PREMIUM.glints[3] === 2,
);
check(
  "B3 knives: tier 1 plain motes, tier 2 two-toned, tier 3 larger and slower",
  !PREMIUM.twoTone[1] &&
    PREMIUM.twoTone[2] &&
    PREMIUM.twoTone[3] &&
    PREMIUM.moteSize[3]! > PREMIUM.moteSize[1]! &&
    PREMIUM.moteSlow[3]! > PREMIUM.moteSlow[1]!,
);
const tierOf = (price: number) => signatureTier(price);
const dear = [...BOARD_CATALOG].sort((a, b) => b.price - a.price).slice(0, 3);
const cheap = [...BOARD_CATALOG].sort((a, b) => a.price - b.price)[0]!;
check(
  "B4 the three dearest boards are tier 2 or 3 and the cheapest is tier 1",
  dear.every((b) => tierOf(b.price) >= 2) && tierOf(cheap.price) === 1,
);
const dearK = [...KNIFE_CATALOG].sort((a, b) => b.price - a.price).slice(0, 3);
check(
  "B5 the three dearest knives are tier 2 or 3",
  dearK.every((k) => tierOf(k.price) >= 2),
);
check(
  "B6 at least one board and one knife reach tier 3",
  BOARD_CATALOG.some((b) => tierOf(b.price) === 3) &&
    KNIFE_CATALOG.some((k) => tierOf(k.price) === 3),
);

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const GOLD_HUE = (c: number) => hue(c) >= 35 && hue(c) <= 52;
check(
  "B7 premium boards (tier 2 and 3) are DEEP jewel colours with an antique-gold accent, darker on average than the tier 1 boards' lights",
  BOARD_GLOWS.filter((g) => boardTier(g.id) >= 2).every((g) => GOLD_HUE(g.accent)) &&
    mean(BOARD_GLOWS.filter((g) => boardTier(g.id) >= 2).map((g) => luma(g.glow))) <
      mean(BOARD_GLOWS.filter((g) => boardTier(g.id) === 1).map((g) => luma(g.glow))) - 25,
);
check(
  "B8 premium knives (tier 2 and 3) are deeper than the tier 1 knives",
  mean(KNIFE_GLOWS.filter((g) => knifeTier(g.id) >= 2).map((g) => luma(g.mote))) <
    mean(KNIFE_GLOWS.filter((g) => knifeTier(g.id) === 1).map((g) => luma(g.mote))) - 25,
);

const cfg = read("src/game/config/signatureFx.ts");
const stage = read("src/game/scenes/cutStage.ts");
check(
  "C1 the config imports nothing (no save, money, cut or grading module)",
  !/^import /m.test(cfg),
);
check(
  "C2 the stage reads no save, ledger, wallet or grading module",
  !/SaveManager|economy|ledger|wallet|reputation|grade/i.test(
    stage
      .split("\n")
      .filter((l) => /^import /.test(l))
      .join("\n"),
  ),
);
check(
  "C3 the catalog types still have no stat for it",
  !/glow|boardGlow|knifeGlow/i.test(read("src/game/boards/boardDefinitions.ts")) &&
    !/glow|boardGlow|knifeGlow/i.test(read("src/game/knives/knifeDefinitions.ts")),
);

check(
  "D1 the particle version is gone (no scenes/signatureFx.ts, no SignatureFx in the scene)",
  !fs.existsSync("src/game/scenes/signatureFx.ts") &&
    !/SignatureFx\b/.test(read("src/game/scenes/PreparationScene.ts")),
);
check("D2 at most two glints", Math.max(...PREMIUM.glints) <= 2);
check(
  "D3 no four-pointed star, twinkle or sparkle in the config or the stage's glints",
  !/star|sparkle|twinkle/i.test(cfg.replace(/\/\*[\s\S]*?\*\//g, "")),
);
check("D4 the stage makes no sound", !/AudioManager|\.sound\./.test(stage));
const scene = read("src/game/scenes/PreparationScene.ts");
check(
  "D5 the stage is on only while the cut-feel scale is above 0 (0 at calm and under Reduced motion)",
  /strength: this\.escOff \? 0 : scale/.test(scene) &&
    /scale > 0 && !this\.escOff \?/.test(scene) &&
    /lit2 = s\.tier > 0 && s\.strength > 0/.test(stage),
);

check(
  "E1 the scene gives the stage the board's and the knife's light",
  /boardGlowFor\(this\.board\.id\)/.test(scene) &&
    /knifeGlowFor\(this\.knifeStats\.id\)/.test(scene) &&
    /board: \{ \.\.\.boardGlow, tier: boardTier \}/.test(scene) &&
    /knife: \{ mote: knifeGlow\.mote/.test(scene),
);
check(
  "E2 the old stage layers are still there (shade, edge, line, swirls, sprigs, motes)",
  ["shade", "rim", "rimCore", "swirls", "sprigs", "sparks"].every((n) =>
    new RegExp(`private ${n}\\b`).test(stage),
  ),
);
check(
  "E3 the board's light colours the edge, line, tint and sprigs; the knife's light the swirls and motes",
  /swirl\.setTint\(\s*s\.knife\.accent,\s*s\.knife\.accent,\s*s\.knife\.mote,\s*s\.knife\.mote,?\s*\)/.test(
    stage,
  ) &&
    /s\.board\.accent/.test(stage) &&
    /this\.rim!\.setTint\(edge\)/.test(stage),
);
check(
  "E4 the knife's glint and the stage pulse are still wired",
  /this\.knifeFx\?\.onCut\(/.test(scene) && /this\.cutStage\?\.pulse\(stepDone\)/.test(scene),
);
check(
  "E5 the lab hook only holds a looks tier (?stageTier), and is null in normal play",
  /export function feelStageTier/.test(read("src/game/feelLab.ts")) &&
    /feelStageTier\(\) \?\? escalationTier\(combo\)/.test(scene),
);

console.log(failed ? `\n${failed} FAILED` : "\nALL PASS");
process.exit(failed ? 1 : 0);
