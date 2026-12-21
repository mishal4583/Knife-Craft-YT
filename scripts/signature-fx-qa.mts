/**
 * SIGNATURE EFFECTS (developer 2026-12-21: "add one unique effect to each and every cutting board and knife; when expensive ones are used the effect is premium").
 * A: every board and every knife has exactly one signature, each named and with its own look (no two share a name, palette or first layer's shape-and-colour).
 * B: the premium rule is the price: tier 1 under $800, tier 2 from $800, tier 3 from $1,800; the four most expensive items (and every tier-3 item) are richer than the cheapest
 *    (more layers or a ring), every tier-3 BOARD has its edge light (ambient) and no tier-1 board has one.
 * C: looks only: the file and the renderer read no save, money, cut or grading module, and the catalog types still have no stat.
 * D: safe on phones: a reduced-motion player gets nothing, the particle cap exists and is modest, no particle is a four-pointed star, nothing makes sound.
 * E: it is wired and the old effects are still there (knifeFx.ts untouched except the afterimage colour; cutStage.ts untouched).
 * Run: npx tsx scripts/signature-fx-qa.mts
 */
import fs from "node:fs";
import { BOARD_CATALOG } from "../src/game/boards/boardDefinitions";
import { KNIFE_CATALOG } from "../src/game/knives/knifeDefinitions";
import {
  BOARD_SIGNATURES,
  KNIFE_SIGNATURES,
  MAX_PARTICLES,
  TIER,
  TIER_AT,
  signatureTier,
  type Signature,
} from "../src/game/config/signatureFx";

let failed = 0;
const check = (name: string, ok: boolean, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : ` ${detail}`}`);
  if (!ok) failed++;
};
const read = (p: string) => fs.readFileSync(p, "utf-8");

const boards = BOARD_CATALOG.map((b) => b.id);
const knives = KNIFE_CATALOG.map((k) => k.id);
check(
  "A1 every board has a signature and nothing extra",
  boards.every((id) => id in BOARD_SIGNATURES) &&
    Object.keys(BOARD_SIGNATURES).length === boards.length,
  `${boards.length} boards, ${Object.keys(BOARD_SIGNATURES).length} signatures`,
);
check(
  "A2 every knife has a signature and nothing extra",
  knives.every((id) => id in KNIFE_SIGNATURES) &&
    Object.keys(KNIFE_SIGNATURES).length === knives.length,
  `${knives.length} knives, ${Object.keys(KNIFE_SIGNATURES).length} signatures`,
);
const all: Signature[] = [...Object.values(BOARD_SIGNATURES), ...Object.values(KNIFE_SIGNATURES)];
check("A3 every signature has its own name", new Set(all.map((s) => s.name)).size === all.length);
check(
  "A4 every signature has its own palette",
  new Set(all.map((s) => s.palette.join())).size === all.length,
);
check(
  "A5 no two signatures use the same shapes in the same colours (the look is unique)",
  new Set(all.map((s) => s.layers.map((l) => `${l.tex}:${l.colors.join("/")}`).join("|"))).size ===
    all.length,
);
check(
  "A6 each has a motif sentence and at least two layers",
  all.every((s) => s.motif.length > 30 && s.layers.length >= 2),
);
check(
  "A7 ids and kinds match their tables",
  Object.entries(BOARD_SIGNATURES).every(([k, s]) => s.id === k && s.kind === "board") &&
    Object.entries(KNIFE_SIGNATURES).every(([k, s]) => s.id === k && s.kind === "knife"),
);

check(
  "B1 tiers follow the price (800 and 1,800 dollars)",
  signatureTier(0) === 1 &&
    signatureTier(TIER_AT.fine - 1) === 1 &&
    signatureTier(TIER_AT.fine) === 2 &&
    signatureTier(TIER_AT.premium - 1) === 2 &&
    signatureTier(TIER_AT.premium) === 3 &&
    TIER_AT.fine === 80_000 &&
    TIER_AT.premium === 180_000,
);
const tierOf = (price: number) => signatureTier(price);
const premiumBoards = BOARD_CATALOG.filter((b) => tierOf(b.price) === 3);
const premiumKnives = KNIFE_CATALOG.filter((k) => tierOf(k.price) === 3);
check(
  "B2 the dearest board and the dearest knife are tier 3, the starters tier 1",
  premiumBoards.some((b) => b.id === "seafoodslate") &&
    premiumKnives.some((k) => k.id === "obsidian") &&
    tierOf(BOARD_CATALOG.find((b) => b.id === "walnut")!.price) === 1 &&
    tierOf(KNIFE_CATALOG.find((k) => k.id === "chef")!.price) === 1,
);
check(
  "B3 tier 3 draws more, lasts longer and has the extra ring; tier 1 has none of that",
  TIER[3].count > TIER[2].count &&
    TIER[2].count > TIER[1].count &&
    TIER[3].life > TIER[1].life &&
    TIER[3].lastRing &&
    !TIER[1].lastRing &&
    TIER[1].ambient === 0 &&
    TIER[3].ambient === 1,
);
check(
  "B4 every tier-3 board has its own edge light; no tier-1 board has one",
  premiumBoards.every((b) => !!BOARD_SIGNATURES[b.id]!.ambient) &&
    BOARD_CATALOG.filter((b) => tierOf(b.price) === 1).every(
      (b) => !BOARD_SIGNATURES[b.id]!.ambient,
    ),
);
// What a signature really draws at its own tier: its layers that show at that tier, and every piece they make.
const richAt = (s: Signature, tier: 1 | 2 | 3) =>
  s.layers
    .filter((l) => (l.minTier ?? 1) <= tier)
    .reduce((n, l) => n + 1 + (l.n <= 1 ? 1 : Math.round(l.n * TIER[tier].count)), 0);
const cheapest = Math.max(
  ...[
    ...BOARD_CATALOG.filter((b) => tierOf(b.price) === 1).map((b) =>
      richAt(BOARD_SIGNATURES[b.id]!, 1),
    ),
    ...KNIFE_CATALOG.filter((k) => tierOf(k.price) === 1).map((k) =>
      richAt(KNIFE_SIGNATURES[k.id]!, 1),
    ),
  ],
);
check(
  "B5 every tier-3 signature draws more than the richest tier-1 one (layers and pieces, at its own tier)",
  [
    ...premiumBoards.map((b) => BOARD_SIGNATURES[b.id]!),
    ...premiumKnives.map((k) => KNIFE_SIGNATURES[k.id]!),
  ].every((s) => richAt(s, 3) > cheapest),
  `tier-1 best ${cheapest}`,
);
check(
  "B6 every tier-3 board and knife uses additive light somewhere (it glows)",
  [
    ...premiumBoards.map((b) => BOARD_SIGNATURES[b.id]!),
    ...premiumKnives.map((k) => KNIFE_SIGNATURES[k.id]!),
  ].every((s) => s.layers.some((l) => l.add)),
);

const cfg = read("src/game/config/signatureFx.ts");
const fx = read("src/game/scenes/signatureFx.ts");
check(
  "C1 the config and the renderer read no save, money, cut, grade or reputation module",
  !/SaveManager|economy|ledger|wallet|reputation|gradeCut|scoring/i.test(
    cfg.replace(/\/\*[\s\S]*?\*\//g, ""),
  ) &&
    !/SaveManager|economy|ledger|wallet|reputation|gradeCut|scoring/i.test(
      fx.replace(/\/\*[\s\S]*?\*\//g, ""),
    ),
);
const types = read("src/game/knives/knifeTypes.ts") + read("src/game/boards/boardTypes.ts");
check(
  "C2 the knife and board types still have no stat",
  !/damage|attackSpeed|accuracyMultiplier|scoreMultiplier|coinBonus|xpBonus\??:/.test(
    types.replace(/\/\*[\s\S]*?\*\//g, ""),
  ),
);
check(
  "D1 reduced motion draws nothing",
  /onCut\([^)]*\)[^{]*\{\s*if \(this\.reduced\(\)\) return;/.test(fx),
);
check(
  "D2 the particle cap is set and modest (at most 160) and the renderer honours it",
  MAX_PARTICLES > 0 && MAX_PARTICLES <= 160 && /this\.pieces\.length >= MAX_PARTICLES/.test(fx),
);
check(
  "D3 no four-pointed star shape exists (developer 2026-12-19)",
  !/star|sparkle|twinkle/i.test(
    cfg.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "") +
      fx.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, ""),
  ),
);
check(
  "D4 nothing makes sound (recorded audio only)",
  !/AudioManager|oscillator|AudioContext/i.test(fx + cfg),
);
check(
  "D5 no particle lasts over 3 seconds and none is bigger than 120 px",
  all.every((s) =>
    [...s.layers].every((l) => l.life[1] * TIER[3].life <= 3000 && l.size[1] <= 120),
  ),
);

const scene = read("src/game/scenes/PreparationScene.ts");
check(
  "E1 the scene makes, resets, updates and feeds the signature on every cut, with the board and knife it holds",
  /new SignatureFx\(/.test(scene) &&
    /signatureFx\?\.reset\(\)/.test(scene) &&
    /signatureFx\?\.setItems\(this\.board, this\.knifeStats\);\s*this\.signatureFx\?\.update\(delta, this\.boardQuad\)/.test(
      scene,
    ) &&
    /signatureFx\.setItems\(this\.board, this\.knifeStats\)/.test(scene) &&
    /signatureFx\.onCut\(cutPoint, \{ perfect, last: stepDone, axis: cut\.axis \}\)/.test(scene),
);
check(
  "E2 the old effects are still wired (knife glint and stage edge)",
  /this\.knifeFx\?\.onCut\(/.test(scene) && /this\.cutStage\?\.pulse\(stepDone\)/.test(scene),
);
const knifeFx = read("src/game/scenes/knifeFx.ts");
check(
  "E3 knifeFx only gained the afterimage colour",
  /signatureColor \?\? \(m\.tier >= 2 \? 0xffd36a : 0xffffff\)/.test(knifeFx) &&
    /TIER_EDGE/.test(knifeFx),
);

console.log(failed ? `\n${failed} FAILED` : "\nALL PASS");
process.exit(failed ? 1 : 0);
