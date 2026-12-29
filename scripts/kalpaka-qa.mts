// THE KALPAKA TREE (developer 2026-12-28): one lamp a finished chapter, decoration only.
// Run: npx tsx scripts/kalpaka-qa.mts
import fs from "node:fs";
import {
  KALPAKA_LAMPS,
  KALPAKA_LAMP_SPOTS,
  KALPAKA_TASSEL_SPOTS,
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
      /<KalpakaTree state=\{kalpaka\} wide=\{wide\} \/>/.test(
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

console.log(failures ? `\nKALPAKA QA: ${failures} FAILURE(S)` : "\nKALPAKA QA: ALL PASS");
process.exit(failures ? 1 : 0);
