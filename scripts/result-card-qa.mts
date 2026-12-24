// THE RESULT CARD (developer 2026-12-19: "design the level completion card of all the mini game and festivals look like this", from the Unload the Van mock-up).
// One shared card (`kc/common/ResultCard.tsx`, `resultCard.css`) ends every mini-game round and every festival stage. This reads the source:
//   A the card exists, is the ONLY place a result is dressed, and keeps the rules of the build (no emoji picture, no sparkle star, buttons >= 48 px, reduced motion, scoped CSS)
//   B every game's result goes through it and keeps its test ids
//   C no game still draws its own result card (the old painted `result-panel` border, the old cream `Overlay` result, "⭐" letters)
//   D the card fits its room: FitInBox, a wide layout, 48 px buttons
// Run: npx tsx scripts/result-card-qa.mts
import fs from "node:fs";

let failures = 0;
const assert = (ok: boolean, name: string, detail?: unknown) => {
  if (!ok) failures++;
  console.log(
    `  ${ok ? "PASS" : "FAIL"} ${name}`,
    ok || detail === undefined ? "" : JSON.stringify(detail),
  );
};
const read = (p: string) => fs.readFileSync(p, "utf8");

const card = read("src/components/kc/common/ResultCard.tsx");
const css = read("src/components/kc/common/resultCard.css");

console.log("A. the card");
assert(/export function ResultCard\b/.test(card), "A1 the shared component exists");
const classes = [
  ...css
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/url\([^)]*\)/g, "")
    .matchAll(/\.([a-zA-Z_][\w-]*)/g),
].map((m) => m[1]!);
const bare = [...new Set(classes.filter((c) => !c.startsWith("rc-") && c !== "kc-reduced-motion"))];
assert(bare.length === 0, "A2 every class of its stylesheet is `rc-` (css-scope-qa)", bare);
assert(
  !/[\u{1F300}-\u{1FAFF}\u2728\u2B50\u2726]/u.test(card + css),
  "A3 no emoji and no sparkle star in the card (the stars, icons and ribbon are drawn)",
);
assert(
  /\.kc-reduced-motion \.rc-card/.test(css) && /prefers-reduced-motion: reduce/.test(css),
  "A4 the card's motion stops under reduced motion (both the game's class and the system setting)",
);
assert(
  /\.rc-btn\s*\{[^}]*min-height:\s*(4[89]|5\d)px/.test(css),
  "A5 every button is at least 48 px high",
);
assert(
  /FitInBox/.test(card) && /useLandscape/.test(card) && /\.rc-card-wide/.test(css),
  "A6 it is fitted whole into its room and has a wide layout",
);
assert(
  /aria-label=\{`\$\{stars\} of 3 stars`\}/.test(card),
  "A7 the stars carry a plain label for a screen reader",
);
assert(
  !/import\.meta\.env\.BASE_URL[^;]*\.(mp3|ogg)|new Audio|AudioContext/.test(card),
  "A8 it makes no sound of its own (the games keep theirs)",
);

console.log("B. every game uses it, with its test ids");
const games: { file: string; ids: string[] }[] = [
  {
    file: "src/components/kc/inventory/KitchenDispatchGame.tsx",
    ids: [
      "kd-overlay",
      "kd-next",
      "kd-restart",
      "kd-levels",
      "kd-leave",
      "kd-done",
      "kd-result",
      "kd-picture",
      "kd-card-level",
      "kd-first-win",
      "kd-finished",
    ],
  },
  {
    file: "src/components/kc/inventory/DessertRunGame.tsx",
    ids: [
      "dr-overlay",
      "dr-next",
      "dr-restart",
      "dr-levels",
      "dr-leave",
      "dr-result",
      "dr-picture",
    ],
  },
  {
    file: "src/components/kc/festival/FestivalGame.tsx",
    ids: [
      "fest-result",
      "fest-next",
      "fest-again",
      "fest-to-list",
      "fest-to-kitchen",
      "fest-reward",
      "fest-unlocked",
      "fest-tip",
      "fest-next-festival",
    ],
  },
  {
    file: "src/components/kc/inventory/FridgeSortGame.tsx",
    ids: [
      "sort-result",
      "sort-next",
      "sort-done",
      "sort-again",
      "sort-final-score",
      "sort-reward",
      "sort-big-delivery",
      "sort-chain",
      "sort-fresh",
    ],
  },
  {
    file: "src/components/kc/inventory/CarParkGame.tsx",
    ids: ["carpark-result"],
  },
  {
    file: "src/components/kc/restaurant/FridgeCheckGame.tsx",
    ids: [
      "fc-result",
      "fc-next",
      "fc-done",
      "fc-again",
      "fc-final-score",
      "fc-reward",
      "fc-streak",
      "fc-tonight",
    ],
  },
  {
    file: "src/components/kc/sauce/SauceStationGame.tsx",
    ids: [
      "sauce-result",
      "sauce-next",
      "sauce-again",
      "sauce-shelf-btn",
      "sauce-done",
      "sauce-final-score",
      "sauce-reward",
      "sauce-shelf-note",
      "sauce-why",
    ],
  },
  {
    file: "src/components/kc/inventory/StockroomSortGame.tsx",
    ids: [
      "stock-result",
      "stock-next",
      "stock-done",
      "stock-again",
      "stock-final-score",
      "stock-reward",
      "stock-big-delivery",
      "stock-chain",
    ],
  },
  {
    file: "src/components/kc/inventory/DeliveryInspectionGame.tsx",
    ids: [
      "insp-result",
      "insp-next",
      "insp-unpack",
      "insp-done",
      "insp-again",
      "insp-final-score",
      "insp-reward",
    ],
  },
];
for (const g of games) {
  const src = read(g.file);
  const name = g.file.split("/").pop()!.replace(".tsx", "");
  assert(
    /<ResultCard\b/.test(src) && /common\/ResultCard"/.test(src),
    `B ${name} ends its round with the shared card`,
  );
  const missing = g.ids.filter((id) => !src.includes(`"${id}"`));
  assert(missing.length === 0, `B ${name} keeps its test ids`, missing);
  assert(/emblem=(\{`|")(mg|fest)-/.test(src), `B ${name} wears its own painted medallion`);
}

console.log("C. no game still dresses its own result");
for (const g of games) {
  // (the Sauce Station's "this level's sauce is made" card is the closed station, not a round's result: it sits after `SauceMadeCard` and is left as it is)
  const whole = read(g.file);
  const src = whole.includes("function SauceMadeCard")
    ? whole.slice(0, whole.indexOf("function SauceMadeCard"))
    : whole;
  const name = g.file.split("/").pop()!.replace(".tsx", "");
  const own = src.match(/result-panel|"⭐"\.repeat|<Overlay title="The lot is clear/g);
  assert(!own, `C ${name} has no result card of its own`, own);
}

console.log("D. the medallions are real pictures");
const posters = new Set(fs.readdirSync("public/poster"));
const used = new Set<string>();
for (const g of games)
  for (const m of read(g.file).matchAll(/emblem=\{?[`"](mg-[\w-]+|fest-)/g)) used.add(m[1]!);
const emblemFiles = [...used].filter((n) => n.startsWith("mg-")).map((n) => `${n}.webp`);
assert(
  emblemFiles.every((f) => posters.has(f)),
  "D1 every mini-game medallion file exists in public/poster",
  emblemFiles.filter((f) => !posters.has(f)),
);
const festIds = [...read("src/game/festival/events.ts").matchAll(/^\s{4}id: "([a-z]+)",/gm)].map(
  (m) => m[1]!,
);
assert(
  festIds.length >= 14 && festIds.every((id) => posters.has(`fest-${id}.webp`)),
  "D2 every festival has its medallion",
  festIds.filter((id) => !posters.has(`fest-${id}.webp`)),
);
assert(posters.has("rays.webp"), "D3 the sunburst behind the picture exists");

console.log("E. the painted result pictures and the ad icons (Codex, developer 2026-12-20)");
{
  const heroSrc = read("src/components/kc/common/resultHeroes.ts");
  const names = [...heroSrc.matchAll(/^\s+"([a-z-]+-(?:win|miss))",$/gm)].map((m) => m[1]!);
  assert(names.length >= 8, "E1 the list names the painted pictures", names.length);
  const missing = names.filter((n) => !fs.existsSync(`public/business/resultheroes/${n}.webp`));
  assert(missing.length === 0, "E2 every listed picture has its file", missing);
  const bigOnes = names.filter(
    (n) => fs.statSync(`public/business/resultheroes/${n}.webp`).size > 140 * 1024,
  );
  assert(bigOnes.length === 0, "E3 each picture stays under 140 KiB", bigOnes);
  const games = [
    ["src/components/kc/inventory/FridgeSortGame.tsx", "fridge-sort"],
    ["src/components/kc/inventory/StockroomSortGame.tsx", "stockroom"],
    ["src/components/kc/inventory/DeliveryInspectionGame.tsx", "inspection"],
    ["src/components/kc/restaurant/FridgeCheckGame.tsx", "fridge-check"],
    ["src/components/kc/sauce/SauceStationGame.tsx", "sauce"],
  ] as const;
  const unwired = games.filter(([f, g]) => !new RegExp(`resultHero\\("${g}"`).test(read(f)));
  assert(
    unwired.length === 0,
    "E4 each of the five games asks for its picture (Paige stays when one is not painted)",
    unwired,
  );
  const icons = ["play", "continue", "double", "power", "time"];
  const noIcon = icons.filter((i) => !fs.existsSync(`public/ads/ad-${i}.webp`));
  assert(noIcon.length === 0, "E5 the five painted ad icons exist", noIcon);
  const btn = read("src/components/kc/ads/GameAdButton.tsx");
  assert(
    /ads\/ad-\$\{AD_ICON\[spot\] \?\? "play"\}\.webp/.test(btn) &&
      /Watch an ad: \{title\}/.test(btn),
    "E6 the game ad button shows its painted icon and still says what it gives",
  );
}

// F: fast taps (2026-12-24): the card opens under the board the player is still tapping, so a press in its first half second reaches no button
assert(
  /const TAP_GUARD_MS = 500;/.test(card) &&
    /onClickCapture=\{\(e\) => \{\s*if \(performance\.now\(\) - openedAt < TAP_GUARD_MS\) e\.stopPropagation\(\);/.test(
      card,
    ),
  "F1 a tap in the card's first half second presses nothing",
);

console.log(failures === 0 ? "\nRESULT-CARD-QA: ALL PASS" : `\nRESULT-CARD-QA: ${failures} FAILED`);
process.exit(failures === 0 ? 0 : 1);
