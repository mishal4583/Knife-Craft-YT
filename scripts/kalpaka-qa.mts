// THE KALPAKA TREE (developer 2026-12-28): one lamp a finished chapter, decoration only.
// Run: npx tsx scripts/kalpaka-qa.mts
import fs from "node:fs";
import {
  KALPAKA_BED,
  KALPAKA_LAMPS,
  KALPAKA_LAMP_SPOTS,
  KALPAKA_TASSEL_SPOTS,
  kalpakaPlace,
  kalpakaState,
} from "../src/game/restaurant/kalpaka.ts";
import { LEVELS } from "../src/game/levels/levelDefinitions.ts";
import { DEFAULT_SAVE } from "../src/game/SaveManager.ts";

let failures = 0;
const check = (name: string, ok: boolean, detail?: unknown) => {
  if (!ok) failures++;
  console.log(
    `  ${ok ? "PASS" : "FAIL"} ${name}`,
    ok || detail === undefined ? "" : JSON.stringify(detail),
  );
};
const read = (p: string) => fs.readFileSync(p, "utf8");
const saveWith = (n: number) => ({
  levelProgress: {
    ...DEFAULT_SAVE.levelProgress,
    completedLevelIds: LEVELS.slice(0, n).map((l) => l.id),
  },
});

console.log("A. The lamps");
{
  const at = LEVELS.map((_, n) => kalpakaState(saveWith(n))).concat(
    kalpakaState(saveWith(LEVELS.length)),
  );
  check(
    "A1 thirteen lamps, each with its place on the tree",
    KALPAKA_LAMPS === 13 && KALPAKA_LAMP_SPOTS.length === 13,
  );
  check(
    "A2 a new restaurant has none lit and is told how many services light the first",
    at[0]!.lit === 0 && at[0]!.toNext > 0,
    at[0],
  );
  check(
    "A3 every lamp is lit after the last service, and only then",
    at.at(-1)!.lit === 13 && at.at(-1)!.toNext === 0 && at.at(-2)!.lit === 12,
    at.at(-1),
  );
  check(
    "A4 played in order, a service lights at most one lamp, none ever goes out, and the count down is exact",
    at.every((s, i) => {
      if (!i) return true;
      const p = at[i - 1]!;
      return p.toNext === 1 ? s.lit === p.lit + 1 : s.lit === p.lit && s.toNext === p.toNext - 1;
    }),
  );
  check(
    "A5 every lamp and tassel hangs inside the picture, lamps 5 % apart or more",
    [...KALPAKA_LAMP_SPOTS, ...KALPAKA_TASSEL_SPOTS].every(
      ([x, y]) => x > 4 && x < 96 && y > 8 && y < 50,
    ) &&
      KALPAKA_LAMP_SPOTS.every(([x, y], i) =>
        KALPAKA_LAMP_SPOTS.every(([a, b], j) => i === j || Math.hypot(x - a, y - b) >= 5),
      ),
  );
}

console.log("B. Decoration only");
{
  const rules = read("src/game/restaurant/kalpaka.ts").replace(/\/\*[\s\S]*?\*\//g, "");
  const view = read("src/components/kc/restaurantMap/KalpakaTree.tsx").replace(
    /\/\*[\s\S]*?\*\//g,
    "",
  );
  check(
    "B1 no money, ledger, Reputation, Hype, ad or saved field",
    !/credits|ledger|reputation|hype|watchRewarded|requestRewardedAd|persist|SaveManager\.save/i.test(
      rules + view,
    ),
  );
  check("B2 no level is named (restaurant screens never name one)", !/\bLevel\b|\bLv\b/.test(view));
  check(
    "B3 it stands on the live Restaurant map, on the upright and the wide plan",
    /kalpaka=\{kalpakaState\(save\)\}/.test(read("src/ScreensRouter.tsx")) &&
      /<KalpakaTree state=\{kalpaka\} wide=\{wide\} stage=\{stageId\} \/>/.test(
        read("src/components/kc/restaurantMap/RestaurantMapView.tsx"),
      ),
  );
  check(
    "B4 Esc closes the close view; the close button is 48 px",
    /useEscapeClose\(onClose\)/.test(view) &&
      /\.kalp-close \{[^}]*width: 48px;\s*height: 48px/.test(
        read("src/components/kc/restaurantMap/kalpaka.css"),
      ),
  );
  check(
    "B5 nothing moves under Reduced motion",
    /html\.kc-reduced-motion \.kalp-lamp::before/.test(
      read("src/components/kc/restaurantMap/kalpaka.css"),
    ),
  );
}

console.log("C. Pictures");
{
  const names = [
    "tree",
    "tree-map",
    "tree-bed",
    "lamp-lit",
    "lamp-dark",
    "tassel",
    "flower",
    "terrace-tall",
    "terrace-wide",
  ];
  const kb = names.map((n) =>
    fs.existsSync(`public/kalpaka/${n}.webp`)
      ? fs.statSync(`public/kalpaka/${n}.webp`).size / 1024
      : Infinity,
  );
  check(
    // RULE CHANGE (developer 2026-12-29, "place the tree properly on the ground"): the map's tree stands in a stone bed of its own (tree-bed) and is drawn larger
    "C1 all nine are there, 500 KB together at most, and the map's own five under 115 KB",
    kb.reduce((a, b) => a + b, 0) <= 500 && kb[1]! + kb[2]! + kb[3]! + kb[4]! + kb[5]! <= 115,
    kb.map(Math.round),
  );
}

console.log("D. On the paving, not on the flowers (developer 2026-12-31)");
{
  // Measured on the twelve map pictures, in % of their height: where the bare paving begins beside the entrance (the foot of the wall and its flower boxes) and where it ends (the planters and
  // lanterns at the front edge, or the picture itself). The kerb's middle line must lie well inside, its front edge before the end.
  const PAVING = {
    wide: Object.fromEntries(
      ["humble", "growing", "neighborhood-cafe", "established", "flourishing-cafe", "grand"].map(
        (s) => [s, [94.6, 100]],
      ),
    ),
    tall: {
      humble: [84, 92],
      growing: [84.5, 92],
      "neighborhood-cafe": [87, 92],
      established: [87, 92],
      "flourishing-cafe": [84.5, 89.5],
      grand: [86, 90],
    },
  } as const;
  const bad: unknown[] = [];
  for (const [plan, stages] of Object.entries(PAVING))
    for (const [stage, [from, to]] of Object.entries(stages) as [string, number[]][]) {
      const wide = plan === "wide";
      const p = kalpakaPlace(wide, stage);
      const ratio = wide ? 16 / 9 : 2 / 3; // a map picture's width by its height
      const tree = p.width * 0.817 * ratio;
      const bed = (p.width * KALPAKA_BED.width * 219 * ratio) / (100 * 480);
      const top = 100 - p.bottom - tree * (1 - KALPAKA_BED.top / 100);
      const [middle, front] = [top + bed * 0.42, top + bed * 0.94];
      const right = p.left + p.width;
      if (middle < from! || front > to! + 0.3 || p.left < 0 || right > (wide ? 78 : 31))
        bad.push({ plan, stage, middle, front, right });
    }
  check("D1 the round bed lies on bare paving on all twelve maps", bad.length === 0, bad);
  const middle = KALPAKA_BED.left + KALPAKA_BED.width / 2;
  check("D2 the trunk stands in the middle of its bed", Math.abs(middle - 45.5) < 0.6, middle);
}

console.log(failures ? `\nKALPAKA QA: ${failures} FAILURE(S)` : "\nKALPAKA QA: ALL PASS");
process.exit(failures ? 1 : 0);
