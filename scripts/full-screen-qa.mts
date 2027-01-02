/**
 * FULL SCREEN QA (developer 2026-11-16: "optimize these screens for all type of screen size and try to make it full screen without leaving any
 * space"). Source guards for the rule; the real-browser proof is tools/e2e/fullscreen.mjs.
 *
 *  F1 GameShell gives EVERY window the whole viewport (RULE CHANGE 2026-11-19, Playgama 1.6.1 / 1.6.8, YouTube Playables Design 1: no empty bars): an upright
 *     phone at its own size, anything else laid out by `fitLayout` and scaled to fill; the 9:16 frame is only for portrait-only screens (RULE CHANGE 2026-11-19); the notch is padded
 *  F2 the Kitchen's top HUD stacks (wallet row on top, cards under it) and short screens drop only decorative bits
 *  F3 the painted scenes with a fixed shape (the cleaning room, the service floor) fill what they do not cover with the same painting, behind (never over
 *     the room: a live filter over the painting made it shiver on an iPhone); on a WIDE stage the service floor continues its painting to the sides, mirrored
 *     (RULE CHANGE 2026-11-19: no blurred side areas, YouTube Playables Design 1)
 *  F4 the Sauce Station's pantry tiles stay full touch targets (>= 48 px) and its short-screen layout is compact
 *
 * Run: npx tsx scripts/full-screen-qa.mts
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const read = (f: string) => fs.readFileSync(path.join(ROOT, f), "utf8");
let failures = 0;
function check(id: string, ok: unknown) {
  if (ok) console.log(`  ok  ${id}`);
  else {
    failures++;
    console.log(`  FAIL ${id}`);
  }
}

{
  const shell = read("src/components/kc/game/GameShell.tsx");
  const fit = read("src/components/kc/game/layoutMode.ts");
  check(
    "F1 every window is filled edge to edge by fitLayout (no contain-fit frame, no bezel, no side tagline); an upright phone keeps its own size; the notch is padded",
    /export const FILL_MAX_W = 640;/.test(fit) &&
      /export const FILL_MAX_ASPECT = 0\.75;/.test(fit) &&
      /export function fitLayout/.test(fit) &&
      // RULE CHANGE 2026-11-19 (developer: screens with only portrait art go back to their original size): the shell asks `fitLayout` with `portraitOnly`; the 9:16
      // box exists ONLY for those screens (`fit.frame`), never as the window's default frame
      /fitLayout\(box\.width, box\.height, portraitOnly, wideOnly\)/.test(shell) &&
      /usePortraitOnly\(\)/.test(shell) &&
      !/Math\.min\(w \/ logicalW, h \/ logicalH\)/.test(shell) &&
      !/sm:rounded|sm:border/.test(shell) &&
      /pt-\[env\(safe-area-inset-top\)\]/.test(shell) &&
      /pb-\[env\(safe-area-inset-bottom\)\]/.test(shell),
  );
}
{
  const kitchen = read("src/components/kc/Kitchen.tsx");
  const gift = read("src/components/kc/DailyGiftCard.tsx");
  check(
    // 2026-11-17 (developer: "move the ranking container to top and the assistant and settings icons down"): on a tall portrait screen the city
    // ranking is on top with the wallet beside it and Settings / Paige sit in the shortcut column; short screens (max-height 660) and phone
    // landscape keep the earlier arrangement (wallet row with Paige and Settings, cards under it).
    "F2 the Kitchen's HUD: ranking on top beside the wallet, Settings and Paige in the shortcut column; a short screen or landscape keeps the wallet row on top; the cards are as wide as the shortcut column allows; short screens drop only the bar and the streak dots",
    /"absolute inset-x-0 top-0 z-20 flex items-start gap-2 p-3[^"]*land:flex-row land:justify-between"/.test(
      kitchen,
    ) &&
      /stacked \? "flex-col-reverse" : "flex-col"/.test(kitchen) &&
      /data-testid="kitchen-top-row"/.test(kitchen) &&
      /\(max-height: 660px\)/.test(kitchen) &&
      /\{stacked \? null : settingsButton\}/.test(kitchen) &&
      /\{stacked \? null : <AskPaigeButton \/>\}/.test(kitchen) &&
      /max-w-\[calc\(100%-84px\)\]/.test(kitchen) &&
      // RULE CHANGE (developer 2026-12-16, the reputation bar): the ranking card's 4 px decorative bar is gone; the REPUTATION BAR takes its place and is never hidden on a
      // short screen (it is the points toward the next rank; the card only shrinks to its compact form under 700 px: kitchenfit). The streak dots still go on a short screen.
      /<ReputationBar bar=\{bar\} size="sm" \/>/.test(kitchen) &&
      !/<ReputationBar[^>]*max-height:600px/.test(kitchen) &&
      /gap-\[3px\] \[@media\(max-height:600px\)\]:hidden/.test(gift) &&
      !/next-kitchen-strip[\s\S]{0,400}max-height:600px\)\]:hidden/.test(kitchen),
  );
}
{
  const room = read("src/components/kc/business/AreaCleaningPrototype.tsx");
  const floor = read("src/components/kc/game/ServiceFloor.tsx");
  const css = read("src/components/kc/game/serviceFloor.css");
  const backdrop = room.indexOf('data-testid="cleaning-backdrop"');
  const stage = room.indexOf('data-testid="cleaning-stage"');
  check(
    // RULE CHANGE (bug report 2026-11-29, "why is the dining hall's top and bottom blurred, why is it not in full"): the upright service floor has no
    // blurred backdrop and no faded edge any more; the painting itself goes on to every edge (servicefloorstages.mjs measures it).
    "F3 the cleaning room fills the rest of the screen with its own painting behind it (no blur); the service floor shows its own painting sharp to every edge",
    backdrop > 0 &&
      backdrop < stage &&
      /object-cover/.test(room.slice(backdrop - 400, backdrop)) &&
      !/blur\(/.test(room.slice(backdrop - 400, backdrop + 200)) &&
      !/FloorSides/.test(floor) &&
      !/sf-sides/.test(css) &&
      !/sf-backdrop/.test(floor) &&
      !/sf-backdrop|blur\(|mask-image/.test(css) &&
      // upright the view does not clip the painting; the wide picture's own box still does
      !/\n\.sf \.sf-view \{[^}]*overflow: hidden/.test(css) &&
      /\.sf\[data-wide\] \.sf-view \{[^}]*overflow: hidden/.test(css),
  );
}
{
  const sauce = read("src/components/kc/sauce/SauceStationGame.tsx");
  check(
    "F4 the Sauce Station's pantry tiles are at least 48 px tall and its short-screen layout is compact",
    // RULE CHANGE (developer 2026-11-21: "make the ingredients a little bigger and show the name fully"): the tile is 70-108 px (64 px on a short screen), still above 48 px
    // RULE CHANGE (developer 2026-11-22: "make this a little more big"): now 84-128 px (still 64 px on a short screen).
    // RULE CHANGE (developer 2026-11-29, the mock-up's three-row shelf): a tile fills its shelf row (at least 52 px a row, 48 px a tile, on
    // the shortest screen); on a shorter upright phone the tabs step aside. saucestation.mjs S17 measures it at 7 sizes.
    // RULE CHANGE (bug report 2026-11-29, a real iPhone: the pot was tiny and off the table): the short layout no longer comes from `max-height`
    // media rules or `vh` (on iPhone Safari both are taller than what is shown) but from the station's own measured height (sauceLayout.ts, which
    // sauce-station-qa L-checks at every height). The screen must never size itself from either again.
    /h-\[calc\(var\(--sauce-tile\)-4px\)\] flex-col/.test(sauce) &&
      !/max-height:|[0-9]vh\b|[0-9]dvh\b/.test(sauce.replace(/\/\/.*$|\/\*[\s\S]*?\*\//gm, "")) &&
      /group-data-\[short=true\]\/sauce:hidden/.test(sauce) &&
      /group-data-\[tiny=true\]\/sauce:h-10/.test(sauce) &&
      /group-data-\[tiny=true\]\/sauce:h-\[56px\]/.test(sauce),
  );
}
{
  // RULE CHANGE 2026-11-19 (developer: "find all the areas that can't be converted to landscape because there are no landscape assets and make them back to the
  // original size"): every screen painted only as a portrait stage marks itself `<PortraitOnly />`, so the shell keeps it at its original 9:16 size in a wide window.
  // RULE CHANGE 2026-11-20: the tag now carries the screen's landscape room (`art`), checked by landscape-art-qa; the intro story has its own landscape scenes and is no longer tagged.
  // A screen with a landscape painting or none (Kitchen, Market, Business, Inventory, the cleaning rooms, the cutting scene) must NOT carry it.
  // RULE CHANGE 2026-11-20 (developer: "design wide versions of Dessert Run and Unload the Van"): the two canvas puzzles have a landscape board (`dessertRunWide.ts`, `KD_WIDE`), so in a
  // wide window they register no `<PortraitOnly />` (the shell fills the window); the tag stays only in the branch for an upright window.
  const tagged = [
    "src/components/kc/inventory/DessertRunGame.tsx",
    "src/components/kc/inventory/KitchenDispatchGame.tsx",
  ];
  // RULE CHANGE 2026-11-20 (twice). First (developer: "why is the old portrait layout still in the centre?"): the first Codex pictures kept the portrait picture in their
  // middle, so for a while the Kitchen, the map and the Second Floor were tagged `<PortraitOnly wideOnly />`. Then the TRUE landscape pictures arrived
  // (docs/planning/LANDSCAPE-TRUE-PICTURES-CODEX-PROMPTS-2026-11-20.md) and those three screens are real landscape screens again: no tag.
  // RULE CHANGE 2026-11-20 (developer: "why is this game not in full landscape mode"): Check the delivery has its own landscape layout (HUD left, crate in the middle, note and
  // magnifier right, the wide room behind), so it no longer carries `<PortraitOnly />`; the other games follow one by one.
  const landscapeOk = [
    // RULE CHANGE 2026-11-20 (developer: "fix the games in landscape first"): seven games and the sink are real landscape layouts on their wide room (no `<PortraitOnly />`);
    // only Dessert Run and Unload the Van (a fixed 9:16 canvas puzzle) still keep the 9:16 stage
    "src/components/kc/inventory/DeliveryInspectionGame.tsx",
    "src/components/kc/inventory/StockroomSortGame.tsx",
    "src/components/kc/inventory/FridgeSortGame.tsx",
    "src/components/kc/inventory/CarParkGame.tsx",
    "src/components/kc/sauce/SauceStationGame.tsx",
    "src/components/kc/restaurant/FridgeCheckGame.tsx",
    "src/components/kc/restaurant/WashUpSink.tsx",
    "src/components/kc/Kitchen.tsx",
    "src/ScreensRouter.tsx",
    "src/components/kc/restaurantMap/SecondFloorView.tsx",
    "src/components/kc/Shop.tsx",
    "src/components/kc/business/BusinessDashboard.tsx",
    "src/components/kc/inventory/InventoryScreen.tsx",
    "src/components/kc/business/AreaCleaningPrototype.tsx",
    "src/components/kc/game/Preparation.tsx",
    "src/components/kc/restaurantMap/RestaurantMapView.tsx",
  ];
  check(
    "F5 the two canvas puzzles (Dessert Run, Unload the Van) draw a landscape board in a wide window and carry <PortraitOnly /> only in the upright branch; the seven landscape games and the sink do not carry it; the screens with landscape art or none (the Kitchen, the maps, the Second Floor) do not",
    tagged.every(
      (f) => /\) : \(\s*<>\s*<PortraitOnly\b/.test(read(f)) && /useLandscape\(\)/.test(read(f)),
    ) &&
      landscapeOk.every((f) => !/<PortraitOnly\b/.test(read(f))) &&
      !fs.existsSync(path.join(ROOT, "src/components/kc/game/FloorSides.tsx")),
  );
  check(
    "F5b a window turned wide in the middle of a round lets the 9:16 stage go (the frame would keep itself: the shell says portrait, so the game asks for the frame)",
    /const portraitOnly = framed && \(wideOnly \|\| box\.width \/ box\.height < LAND_ASPECT\);/.test(
      read("src/components/kc/game/GameShell.tsx"),
    ),
  );
}
{
  // RULE CHANGE 2026-11-19 (developer: "every page feels so wide and not optimized"): in landscape the list screens are ONE centred reading column (--kc-col), the
  // full-bleed screens opt out with `data-kc-wide`, and the section banners are real banners in a window at least 520 px tall.
  const css = read("src/styles.css");
  const router = read("src/ScreensRouter.tsx");
  const kitchen = read("src/components/kc/Kitchen.tsx");
  check(
    "F6 landscape list screens are one centred column; the Kitchen home and the maps keep the whole window; the banners and the Mini-games sheet fit a laptop window",
    /--kc-col: 1040px;/.test(css) &&
      /:has\(> nav\[data-bottom-nav\]\):not\(\[data-kc-wide\]\)/.test(css) &&
      /max-width: var\(--kc-col\)/.test(css) &&
      (router.match(/data-kc-wide/g) ?? []).length === 2 &&
      /<div data-kc-wide className="relative h-full w-full overflow-hidden bg-cream">/.test(
        kitchen,
      ) &&
      // RULE CHANGE 2026-11-21 (developer's Kitchen concept): the Next Customer card is wider in a wide window (it carries the dish picture), `land:!max-w-[1040px]`, was 760
      /land:!max-w-\[760px\]/.test(kitchen) &&
      /landx:!max-w-\[1040px\]/.test(kitchen) &&
      /@custom-variant landx[\s\S]{0,120}min-height: 520px/.test(css) &&
      // RULE CHANGE 2026-11-20 (developer: "images are not properly integrated, only a random portion is visible"): a banner keeps its picture's own shape
      // (`.kc-banner`, aspect-ratio from `--kc-ratio`) instead of a fixed 120 / 168 px strip; no Tailwind `land:!h-[..]` is left on a banner (its `!important`
      // would beat the stylesheet)
      /\.kc-banner \{[\s\S]{0,260}aspect-ratio: var\(--kc-ratio\)/.test(css) &&
      /clamp\(170px, 26vh, 280px\)/.test(css) &&
      [
        "src/components/kc/business/BusinessSectionBanner.tsx",
        "src/components/kc/business/BusinessRefrigerator.tsx",
        "src/components/kc/inventory/InventoryScreen.tsx",
        "src/components/kc/Shop.tsx",
      ].every((f) => /kc-banner/.test(read(f)) && !/land:!h-\[/.test(read(f))) &&
      !/land:items-center/.test(read("src/components/kc/MiniGamesSheet.tsx").slice(0, 3200)),
  );
}
console.log(failures === 0 ? "\nFULL SCREEN QA: ALL PASS" : `\nFULL SCREEN QA: ${failures} FAIL`);
process.exit(failures === 0 ? 0 : 1);
