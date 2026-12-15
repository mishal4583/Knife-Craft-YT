// UNLOAD THE VAN: THE WAY-OUT DOOR TAKES ITS CRATES' COLOUR (developer 2026-12-15: "the product is green, the crate is green, but the way-out background is purple, it makes
// players confused, so make it match, with premium colours"). components/kc/inventory/doorTint.ts, kitchenDispatchDraw.ts `drawGate`.
//   A only the pill's violet body is recoloured: gold rim, white gloss and dark outlines come back unchanged
//   B the body takes the crate colour's hue, for every colour a van board can carry, keeping its own light and dark
//   C premium: a deep-to-bright ramp (never flat, never washed out, never darker than the chevrons' outline)
//   D the screen draws every side's door in its crates' colour (the violet/wood choice by side is gone)
// Run: npx tsx scripts/van-door-colour-qa.mts
import fs from "node:fs";
import {
  hexToHsl,
  rgbToHsl,
  tintDoorPixel,
  violetness,
} from "../src/components/kc/inventory/doorTint.ts";
import { FAMILY_COLORS } from "../src/game/business/crateCargo.ts";
import { CRATE_COLORS } from "../src/game/business/crateDispatch.ts";

let failures = 0;
const assert = (ok: boolean, name: string, detail?: unknown) => {
  if (!ok) failures++;
  console.log(
    `  ${ok ? "PASS" : "FAIL"} ${name}`,
    ok || detail === undefined ? "" : JSON.stringify(detail),
  );
};
const hueGap = (a: number, b: number) => {
  const d = Math.abs(a - b) % 360;
  return Math.min(d, 360 - d);
};
// the painted pill's body, measured on the real picture: violet, hue 270-330, lightness 0.1-0.5
const DARK_VIOLET: [number, number, number] = [60, 8, 100];
const MID_VIOLET: [number, number, number] = [110, 20, 150];
const LIGHT_VIOLET: [number, number, number] = [170, 40, 190];
const COLOURS = [...new Set([...Object.values(FAMILY_COLORS), ...Object.values(CRATE_COLORS)])];

console.log("A. Only the violet body changes");
{
  const green = hexToHsl("#5BB84A");
  const keep: [string, [number, number, number]][] = [
    ["gold rim", [230, 160, 40]],
    ["bright gold", [255, 214, 90]],
    ["white gloss", [250, 240, 255]],
    ["dark outline", [74, 42, 16]],
    ["cream chevron", [255, 243, 208]],
  ];
  const unchanged = keep.filter(
    ([, p]) => tintDoorPixel(p[0], p[1], p[2], green).join() !== p.join(),
  );
  assert(
    unchanged.length === 0,
    "A1: gold, white and dark pixels come back exactly as they were",
    unchanged.map(([n]) => n),
  );
  assert(
    violetness(...MID_VIOLET) > 0.95 &&
      violetness(...DARK_VIOLET) > 0.9 &&
      violetness(230, 160, 40) === 0,
    "A2: the pill's body counts as violet, the rim does not",
  );
  const [r, g, b] = tintDoorPixel(...MID_VIOLET, green);
  assert(g > r && g > b, "A3: a violet body pixel on a green door is green", [r, g, b]);
}

console.log("B. Every colour a van board can carry");
{
  const bad: string[] = [];
  for (const c of COLOURS) {
    const target = hexToHsl(c);
    for (const px of [DARK_VIOLET, MID_VIOLET, LIGHT_VIOLET]) {
      const out = tintDoorPixel(...px, target);
      const got = rgbToHsl(out[0], out[1], out[2]);
      // a pale target (cream) has almost no saturation, so its hue is not meaningful there
      if (target.s > 0.3 && hueGap(got.h, target.h) > 8)
        bad.push(`${c} ${px} -> hue ${Math.round(got.h)} (want ${Math.round(target.h)})`);
    }
  }
  assert(
    bad.length === 0,
    `B1: the body takes the crate colour's hue, for all ${COLOURS.length} colours`,
    bad.slice(0, 4),
  );
  const monotone = COLOURS.filter((c) => {
    const t = hexToHsl(c);
    const l = (p: [number, number, number]) => {
      const o = tintDoorPixel(...p, t);
      return rgbToHsl(o[0], o[1], o[2]).l;
    };
    return !(l(DARK_VIOLET) < l(MID_VIOLET) && l(MID_VIOLET) < l(LIGHT_VIOLET));
  });
  assert(
    monotone.length === 0,
    "B2: the pill keeps its own dark-to-light (its depth and gloss), so it never looks flat",
    monotone,
  );
  // a violet crate is still violet: the purple door of a purple crate stays a rich violet, not grey
  const violetCrate = rgbToHsl(...tintDoorPixel(...MID_VIOLET, hexToHsl("#9A5BD0")));
  assert(
    violetCrate.s > 0.35 && hueGap(violetCrate.h, hexToHsl("#9A5BD0").h) < 8,
    "B3: a purple crate's door is still a saturated violet",
    violetCrate,
  );
}

console.log("C. Premium tones");
{
  const flat: string[] = [];
  const washed: string[] = [];
  for (const c of COLOURS) {
    const t = hexToHsl(c);
    const ls = [DARK_VIOLET, MID_VIOLET, LIGHT_VIOLET].map((p) => {
      const o = tintDoorPixel(...p, t);
      return rgbToHsl(o[0], o[1], o[2]).l;
    });
    if (ls[2]! - ls[0]! < 0.15) flat.push(c);
    if (ls[2]! > 0.8 || ls[0]! < 0.1) washed.push(c);
  }
  assert(
    flat.length === 0,
    "C1: a body is a real gradient (at least 15 % of lightness from deep to bright)",
    flat,
  );
  assert(
    washed.length === 0,
    "C2: never washed out (bright end 0.8 or less) and never black (deep end 0.1 or more)",
    washed,
  );
}

console.log("D. The screen");
{
  const draw = fs.readFileSync("src/components/kc/inventory/kitchenDispatchDraw.ts", "utf8");
  assert(
    /tintedPill\(pillImg, base\)/.test(draw) &&
      /const base = doorColor\(board, g\.color\)/.test(draw) &&
      !/horizontalSide \? "gate-capsule-purple" : "gate-capsule-wood"/.test(draw),
    "D1: every door is drawn in its crates' colour (the violet-on-the-sides, brown-on-the-top choice is gone)",
  );
  assert(
    /pillTints/.test(draw) && /try \{[\s\S]*getImageData[\s\S]*\} catch/.test(draw),
    "D2: each colour is recoloured once and kept; a blocked pixel read falls back to the plain pill",
  );
}

console.log(
  failures === 0
    ? "\nVAN DOOR COLOUR QA: ALL PASS"
    : `\nVAN DOOR COLOUR QA: ${failures} FAILURE(S)`,
);
process.exit(failures === 0 ? 0 : 1);
