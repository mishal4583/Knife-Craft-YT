/**
 * PHONE LAYOUT QA (developer 2026-11-18: "optimize the game for mobile and mobile landscape orientation"). Source guards for what the measured sweep
 * (tools/e2e/phoneaudit.mjs, real browser, nine phone sizes) found and fixed; the browser sweep itself is the proof, these keep the fixes from being undone.
 *
 *  A. A full-screen overlay (how-to, pause, result) never centres its card with `grid place-items-center` and no height limit: on a phone on its side
 *     (320-430 px tall) the card ran off the screen and its "Got it" / "Next" button could not be reached. The plain cards scroll with the overlay and
 *     centre with `m-auto`; the cards that scroll inside themselves sit in a flex centre so their `max-h` resolves.
 *  B. The Sauce Station, Fridge Sort and Car Park have a phone-landscape layout (the pantry, the shelves and the lot were off screen or tiny).
 *     Upright, the column groups are `display: contents`, so nothing moves.
 *  C. Touch targets and rows found too small (CLAUDE.md section 10): the Kitchen's View Details, the map's zoom buttons, the Car Park's "Let's go!".
 *  D. Unload the Van and Dessert Run are one fixed upright stage (a strip ~220 px wide, text 4-7 px, on a phone on its side): on its side they show a
 *     "Turn your phone upright" card with "Play anyway" (developer 2026-11-18) and the clock / round waits behind it.
 *
 * Run: npx tsx scripts/phone-layout-qa.mts
 */
import fs from "node:fs";
import path from "node:path";

let failures = 0;
function assert(cond: unknown, msg: string, detail?: unknown) {
  console.log(`  ${cond ? "ok " : "FAIL"} ${msg}`);
  if (!cond) {
    failures++;
    if (detail !== undefined) console.log("       ", JSON.stringify(detail));
  }
}
const ROOT = path.resolve(import.meta.dirname, "..");
const read = (p: string) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");

console.log("A. Overlays that fit a short screen");
{
  const games = [
    "src/components/kc/inventory/DeliveryInspectionGame.tsx",
    "src/components/kc/inventory/FridgeSortGame.tsx",
    "src/components/kc/inventory/StockroomSortGame.tsx",
    "src/components/kc/inventory/CarParkGame.tsx",
    "src/components/kc/restaurant/FridgeCheckGame.tsx",
    "src/components/kc/sauce/SauceStationGame.tsx",
  ];
  const bad: string[] = [];
  for (const f of games)
    for (const line of read(f).split("\n"))
      if (
        /absolute inset-0 z-(?:30|40|50|\[60\]) grid place-items-center bg-(?:black\/(?:70|75)|\[#21160f\]\/60)[^"]* p-\d/.test(
          line,
        )
      )
        bad.push(`${f}: ${line.trim().slice(0, 90)}`);
  assert(
    bad.length === 0,
    "A1: no overlay of a game centres its card with a grid that cannot cap the card's height",
    bad,
  );

  // RULE CHANGE (developer 2026-12-19, the shared result card): the five games' RESULT cards are no longer drawn here; they end through `ResultCard`, which fits itself
  // whole into its room with `FitInBox` (never scrolls). `result-card-qa` guards that every game uses it; the guides and pause cards below stay as they were.
  // RULE CHANGE (developer 2027-01-01, "Design the pause card for the whole game, including for all minigames"): every pause is the ONE `PauseCard` (toon/PauseCard.tsx), with its own
  // veil, which centres and clips, and its own `fitCard`. So each game is asked that it uses it (and draws no pause card of its own), and the fit is asked of the shared card.
  const pauses = [
    ["src/components/kc/inventory/FridgeSortGame.tsx", "sort-paused"],
    ["src/components/kc/inventory/StockroomSortGame.tsx", "stock-paused"],
    ["src/components/kc/sauce/SauceStationGame.tsx", "sauce-paused"],
    ["src/components/kc/inventory/DeliveryInspectionGame.tsx", "insp-paused"],
    ["src/components/kc/restaurant/FridgeCheckGame.tsx", "fc-paused"],
    ["src/components/kc/inventory/CarParkGame.tsx", "carpark-paused"],
    ["src/components/kc/inventory/DessertRunGame.tsx", "dr-overlay"],
    ["src/components/kc/inventory/KitchenDispatchGame.tsx", "kd-overlay"],
    ["src/components/kc/festival/FestivalGame.tsx", "fest-paused"],
    ["src/components/kc/prepRush/PrepRush.tsx", "rush-paused"],
    ["src/components/kc/game/Preparation.tsx", "prep-paused"],
  ] as const;
  const notScrolling: string[] = [];
  for (const [f, id] of pauses) {
    const card = read(f).match(/<PauseCard[\s\S]*?<\/PauseCard>/g) ?? [];
    if (
      card.length !== 1 ||
      !card[0].includes(`testId="${id}"`) ||
      !/<PauseButton\s+icon="resume"/.test(card[0]) ||
      />\s*Paused\s*</.test(read(f))
    )
      notScrolling.push(`${f}:${id}`);
  }
  const pause = read("src/components/kc/toon/PauseCard.tsx");
  const pauseCss = read("src/components/kc/toon/pauseCard.css");
  assert(
    /ref=\{fitCard\}\s+className="pz-card kc-fit kc-fit-split"/.test(pause) &&
      /\.pz-veil \{[^}]*align-items: center;[^}]*justify-content: center;[^}]*overflow: hidden;/.test(
        pauseCss,
      ) &&
      /--fit-reserve: \d+px/.test(pauseCss) &&
      /\.pz-body \{[^}]*min-height: 0;[^}]*overflow-y: auto;/.test(pauseCss),
    "A2b: the pause card fits its window (its hat counted), and in a very short one only its buttons scroll",
  );
  assert(
    notScrolling.length === 0,
    "A2: every game pauses with the one shared PauseCard, Resume first, and draws none of its own",
    notScrolling,
  );

  // RULE CHANGE (developer 2026-12-26, "not just essays": the picture guides, kc/howto/GameGuide.tsx): the guides are no cards; A3 and A4 (a card that caps its own height, how-to lines in columns) are the guide's own layout now: a zig-zag upright, one row on its side
  const guide = read("src/components/kc/howto/howto.css");
  assert(
    /@container \(min-aspect-ratio: 13\/10\)[\s\S]*?\.kc-gg-steps \{\s*flex-direction: row;/.test(
      guide,
    ),
    "A4: on a phone on its side the guide's three pictures stand in one row",
  );
}

console.log("B. Phone-landscape layouts");
{
  const sauce = read("src/components/kc/sauce/SauceStationGame.tsx");
  assert(
    /const twoCol = phase !== "bottle" && phase !== "done"/.test(sauce) &&
      /twoCol && "land:flex land:min-h-0 land:flex-1 land:gap-2"/.test(sauce) &&
      ["order-1", "order-2", "order-3", "order-4", "order-5", "order-6", "order-7"].every((o) =>
        new RegExp(`\\b${o}\\b`).test(sauce),
      ),
    "B1: the Sauce Station mixes in two columns on its side (bowl and gauges left; steps, pantry and buttons right); upright, `order-*` keeps the one column",
  );
  const sort = read("src/components/kc/inventory/FridgeSortGame.tsx");
  assert(
    // RULE CHANGE 2026-11-21 (found by the deep check; the developer's Fridge Sort mock-up, 2026-11-20): on its side the game is a two-column grid: the HUD, the note and the basket in
    // the LEFT column (col 1), the cabinet of shelves in the RIGHT one (col 2, spanning the rows)
    /land:grid land:grid-cols-\[46fr_54fr\]/.test(sort) &&
      /land:col-start-1 land:row-start-3/.test(sort) &&
      /land:col-start-2 land:row-span-3/.test(sort),
    "B2: Fridge Sort puts the basket and the slip on the left and the shelves on the right on its side",
  );
  // RULE CHANGE (developer 2026-12-27, the Car Park redesign): its layout moved to CarPark.css; the lot got a wider middle and lies on its side.
  const car = read("src/components/kc/inventory/CarPark.css").replace(/\s+/g, " ");
  assert(
    /\.cpk\[data-wide\] \{ grid-template-columns: minmax\(136px, 17%\) minmax\(0, 1fr\) minmax\(136px, 17%\);/.test(
      car,
    ) &&
      /\.cpk\[data-wide\] \.cpk-stage \{ grid-column: 2; grid-row: 1 \/ -1;/.test(car) &&
      /\.cpk\[data-wide\] \.cpk-foot \{ grid-column: 3;/.test(car),
    "B3: the Car Park's lot takes the full height in the middle on its side (title and patience left, tow right)",
  );
  const kitchen = read("src/components/kc/Kitchen.tsx");
  assert(
    // RULE CHANGE (developer 2026-12-04, a Playgama screenshot: the Growing Kitchen card was cut off): the row no longer swipes sideways (a card past 64 % of the
    // window was scrolled away); it WRAPS onto a second line and leaves 300 px for the wallet column. The intent of B4 stays: never squeeze City Ranking to a sliver.
    /land:flex-wrap/.test(kitchen) &&
      /land:max-w-\[calc\(100%-300px\)\]/.test(kitchen) &&
      !/land:\[&>\*\]:shrink-0/.test(kitchen),
    "B4: the Kitchen's row of cards wraps onto a second line on a short landscape screen instead of squeezing City Ranking to a sliver or hiding a card",
  );
}

console.log("C. Touch targets");
{
  const kitchen = read("src/components/kc/Kitchen.tsx");
  assert(
    // RULE CHANGE (cartoon plan 2026-12-23): View Details is the chunky `toon-btn` now (the old brown border classes went); the 48 px minimum is unchanged
    /toon-btn[^"]*inline-flex min-h-12 shrink-0 items-center gap-1 rounded-full/.test(kitchen),
    "C1: View Details is 48 px",
  );
  const css = read("src/components/kc/restaurantMap/RestaurantMap.css");
  assert(
    !/\.zoom-btn \{[^}]*width: (28|32)px/.test(css.replace(/\n/g, " ")),
    "C2: the map's zoom buttons are 48 px at every width",
  );
  assert(
    // RULE CHANGE (developer 2026-12-26, "not just essays": the picture guides, kc/howto/GameGuide.tsx): the whole guide is the button
    /\.kc-gg-tap \{[^}]*inset: 0;[^}]*width: 100%;[^}]*height: 100%;/.test(
      read("src/components/kc/howto/howto.css").replace(/\n/g, " "),
    ),
    "C3: the guide's button is the whole window",
  );
}

console.log("D. Upright-only mini-games on a phone on its side");
{
  const card =
    read("src/components/kc/common/useTurnUpright.ts") +
    read("src/components/kc/common/TurnUprightCard.tsx");
  assert(
    /isPhoneLandscape\(window\.innerWidth, window\.innerHeight\)/.test(card) &&
      /held: phoneOnItsSide && !anyway/.test(card) &&
      /Turn your phone upright/.test(card) &&
      /Play anyway/.test(card) &&
      // (the two buttons are the shared 52 px `.td-btn`, 2026-12-23)
      /<ToonDlgButton/.test(card),
    'D1: the card shows only on a PHONE on its side (the real window, not the layout: a desktop window never sees it), until "Play anyway"; both buttons are 48 px',
  );
  const games = [
    ["src/components/kc/inventory/DessertRunGame.tsx", "dr-upright"],
    ["src/components/kc/inventory/KitchenDispatchGame.tsx", "kd-upright"],
  ] as const;
  const loose = games.filter(([f, id]) => {
    const s = read(f);
    return !(
      /useTurnUpright\(\)/.test(s) &&
      new RegExp(`testId="${id}"`).test(s) &&
      /pausedRef\.current = paused \|\| held/.test(s)
    );
  });
  assert(
    loose.length === 0,
    "D2: Dessert Run and Unload the Van show the card on their side and hold the round / clock behind it",
    loose,
  );
}

console.log(failures ? `\nPHONE LAYOUT QA: ${failures} FAILED` : "\nPHONE LAYOUT QA: ALL PASS");
process.exit(failures ? 1 : 0);
