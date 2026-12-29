/** The outline of each meat on the cutting board, from the game's own shape code: 121 columns, [top, bottom] in units of the half height. Read by make-cooked-meat-art.py. Run: npx tsx scripts/meat-outlines.mts */
import fs from "node:fs";
import { CHICKEN_GEOMETRY, SALMON_GEOMETRY, STEAK_GEOMETRY } from "../src/game/definitions";
import { makeFilletRailAt } from "../src/game/ingredientShapes";

type Geometry = Partial<
  Record<"BIAS" | "FULL" | "BOW" | "TILT" | "TOP_FULL" | "BOT_FULL" | "WOB", number>
> & { RX_FRAC: number; RY_FRAC: number };
const NAMES = {
  BIAS: "bias",
  FULL: "full",
  BOW: "bow",
  TILT: "tilt",
  TOP_FULL: "topFull",
  BOT_FULL: "botFull",
  WOB: "wob",
} as const;
const out = Object.fromEntries(
  Object.entries({
    chicken: CHICKEN_GEOMETRY,
    steak: STEAK_GEOMETRY,
    salmon: SALMON_GEOMETRY,
  } as Record<string, Geometry>).map(([id, g]) => {
    const opts = Object.fromEntries(
      Object.entries(NAMES).flatMap(([k, name]) => {
        const v = g[k as keyof typeof NAMES];
        return v == null ? [] : [[name, v]];
      }),
    );
    const at = makeFilletRailAt(0, 0, 1, 1, opts);
    const rails = Array.from({ length: 121 }, (_, i) =>
      [0, 1].map((v) => Number(at(i / 120, v)[1].toFixed(4))),
    );
    return [id, { tall: Number((g.RY_FRAC / g.RX_FRAC).toFixed(4)), rails }];
  }),
);
fs.writeFileSync("scripts/meat-outlines.json", JSON.stringify(out) + "\n");
console.log(Object.keys(out).join(", "));
