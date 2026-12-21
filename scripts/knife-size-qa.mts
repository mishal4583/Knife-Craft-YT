/**
 * KNIFE SIZE QA (developer 2026-12-21, a screenshot of the paring knife on the slate board: "this knife is too small compared to other knifes ... check other issues like this so it wont repeat").
 * Every knife is drawn from `knifeProfile`, so the size a player sees is decided by one set of fractions per knife. This holds every knife in the catalog to a band around the chef's knife
 * (the game's reference): a new or changed knife that is a toy, or a giant, fails here before anyone sees it.
 *   A  every knife has a drawn size, and no knife is smaller than 75 % of the chef's total length or 60 % of its blade height
 *   B  none is longer than 125 % of the chef's total length (the bread knife is the longest, by design) or taller than 2.1 x its blade height (the cleaver is the tallest)
 *   C  the handle is a sensible part of the knife: 0.4 to 0.8 of the blade's length
 *   D  the seen-from-above blade (what the cutting board shows) is never under 11 px thick at the 540-wide stage
 *   E  every knife on sale appears in the catalog once, with distinct ids, and the Workshop draws them from the same profile
 */
import fs from "node:fs";
import { KNIFE_CATALOG } from "../src/game/knives/knifeDefinitions";
import { CUT_SQUASH, knifeProfile, topViewProfile } from "../src/game/scenes/knifeProfile";

let failures = 0;
const assert = (ok: boolean, name: string, detail?: unknown) => {
  if (ok) console.log(`  ok  ${name}`);
  else {
    failures++;
    console.log(`  FAIL ${name}`, detail === undefined ? "" : JSON.stringify(detail));
  }
};

const W = 540;
const sizes = KNIFE_CATALOG.map((k) => {
  const p = knifeProfile(k.animation.blade, W);
  const t = topViewProfile(p, CUT_SQUASH);
  const ys = t.outline.map((q) => q.y);
  return {
    id: k.id,
    total: p.bladeLen + p.handleLen,
    bladeH: p.bladeH,
    handleRatio: p.handleLen / p.bladeLen,
    topThickness: Math.max(...ys) - Math.min(...ys),
  };
});
const chef = sizes.find((s) => s.id === "chef")!;

console.log("A. not too small");
{
  const small = sizes.filter((s) => s.total < chef.total * 0.75 || s.bladeH < chef.bladeH * 0.6);
  assert(sizes.length >= 8 && !!chef, "A1 the catalog has its knives and the chef", sizes.length);
  assert(
    small.length === 0,
    "A2 no knife is under 75 % of the chef's length or 60 % of its blade height",
    small.map((s) => ({
      id: s.id,
      length: +(s.total / chef.total).toFixed(2),
      height: +(s.bladeH / chef.bladeH).toFixed(2),
    })),
  );
}
console.log("B. not too big");
{
  const big = sizes.filter((s) => s.total > chef.total * 1.25 || s.bladeH > chef.bladeH * 2.1);
  assert(
    big.length === 0,
    "B1 no knife is over 125 % of the chef's length or 2.1 x its blade height",
    big.map((s) => s.id),
  );
}
console.log("C. proportions");
{
  const odd = sizes.filter((s) => s.handleRatio < 0.4 || s.handleRatio > 0.8);
  assert(
    odd.length === 0,
    "C1 the handle is 0.4 to 0.8 of the blade's length",
    odd.map((s) => [s.id, +s.handleRatio.toFixed(2)]),
  );
}
console.log("D. the board's view");
{
  const thin = sizes.filter((s) => s.topThickness < 11);
  assert(
    thin.length === 0,
    "D1 the knife seen from above is at least 11 px thick on the 540-wide stage",
    thin.map((s) => [s.id, Math.round(s.topThickness)]),
  );
}
console.log("E. one source");
{
  assert(new Set(sizes.map((s) => s.id)).size === sizes.length, "E1 knife ids are distinct");
  assert(
    /knifeProfile\(/.test(fs.readFileSync("src/components/kc/Workshop.tsx", "utf8")),
    "E2 the Workshop's picture comes from the same profile",
  );
}

console.log(failures === 0 ? "\nKNIFE SIZE QA: ALL PASS" : `\nKNIFE SIZE QA: ${failures} FAILED`);
process.exit(failures === 0 ? 0 : 1);
