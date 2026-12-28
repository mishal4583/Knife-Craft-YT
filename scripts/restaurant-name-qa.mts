/**
 * RESTAURANT NAME QA (developer 2026-10-17: "ask the user to give the
 * restaurant name before the first level … and make it changeable at the
 * settings"). restaurant/restaurantName.ts and its wiring.
 *
 *  N  The name: cleaned (single spaces, trimmed, at most 24 characters); an
 *     empty name keeps the default; asked only while `settings.restaurantName`
 *     is absent; naming changes only settings (no money, ledger or progress).
 *  S  Saves: the name survives SaveManager save → load; an old save without it
 *     loads with the default and is asked once; no new top-level save field.
 *  G  The game's own name (RULE CHANGE, developer 2026-12-28: "start from the
 *     cutting itself and after second level display this card"): a new game
 *     gets one of the listed names, the card is due only after two finished
 *     services, and any answer ends it; a save with its own name is never asked.
 *  W  Wiring: App names a new game and starts the opening with no card, and
 *     offers the card on a quiet Kitchen; Settings and the map's nameboard change the
 *     same saved name (the map no longer keeps it in plain localStorage);
 *     Progress and the City Ranking show it.
 *
 * Run: npx tsx scripts/restaurant-name-qa.mts
 */
const memoryStore = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => memoryStore.get(k) ?? null,
  setItem: (k: string, v: string) => void memoryStore.set(k, v),
  removeItem: (k: string) => void memoryStore.delete(k),
  clear: () => memoryStore.clear(),
  key: () => null,
  length: 0,
} as Storage;

import fs from "node:fs";
import path from "node:path";
import { DEFAULT_SAVE, SaveManager, type SaveData } from "../src/game/SaveManager.ts";
import {
  DEFAULT_RESTAURANT_NAME,
  RESTAURANT_NAME_CHOICES,
  RESTAURANT_NAME_MAX,
  NAME_OFFER_AFTER,
  isChoosableRestaurantName,
  nameOfferDue,
  withGameName,
  cleanRestaurantName,
  needsRestaurantName,
  restaurantNameOf,
  withRestaurantName,
} from "../src/game/restaurant/restaurantName.ts";
import { restaurantProgress } from "../src/game/progression/restaurantProgress.ts";

let failures = 0;
function assert(cond: unknown, msg: string, detail?: unknown) {
  console.log(`  ${cond ? "ok " : "FAIL"} ${msg}`);
  if (!cond) {
    failures++;
    if (detail !== undefined) console.log("       ", JSON.stringify(detail));
  }
}
const root = path.resolve(import.meta.dirname, "..");
const read = (p: string) => fs.readFileSync(path.join(root, p), "utf8");
const fresh = (): SaveData => structuredClone(DEFAULT_SAVE);

console.log("N. The name");
{
  assert(
    cleanRestaurantName("  Nonna's   Table  ") === "Nonna's Table" &&
      cleanRestaurantName("x".repeat(40)).length === RESTAURANT_NAME_MAX &&
      RESTAURANT_NAME_MAX === 24 &&
      cleanRestaurantName("   ") === "",
    "N1: names are trimmed, single-spaced and at most 24 characters",
  );
  const s = fresh();
  const named = withRestaurantName(s, "  The Copper Pan ");
  const blank = withRestaurantName(s, "   ");
  assert(
    needsRestaurantName(s) &&
      restaurantNameOf(s) === DEFAULT_RESTAURANT_NAME &&
      !needsRestaurantName(named) &&
      restaurantNameOf(named) === "The Copper Pan" &&
      blank.settings.restaurantName === DEFAULT_RESTAURANT_NAME &&
      !needsRestaurantName(blank) &&
      withRestaurantName(named, "The Copper Pan") === named,
    "N2: asked until named; the name is stored cleaned; an empty name keeps the default (and stops the asking); the same name changes nothing",
  );
  const strip = (x: SaveData) => JSON.stringify({ ...x, settings: null });
  assert(
    strip(named) === strip(s) &&
      named.credits === s.credits &&
      named.economyLedger.length === s.economyLedger.length &&
      JSON.stringify({ ...named.settings, restaurantName: undefined }) ===
        JSON.stringify({ ...s.settings, restaurantName: undefined }),
    "N3: naming changes only settings.restaurantName — no money, ledger, progress or other setting",
  );
}

console.log("S. Saves");
{
  await SaveManager.save(withRestaurantName(fresh(), "Golden Ladle"));
  (SaveManager as unknown as { cache: SaveData | null }).cache = null;
  const back = await SaveManager.load();
  memoryStore.clear();
  const old = { ...fresh(), settings: { sound: false, music: true, reducedMotion: true } };
  memoryStore.set("knifecraft.save.v1", JSON.stringify(old));
  (SaveManager as unknown as { cache: SaveData | null }).cache = null;
  const oldBack = await SaveManager.load();
  assert(
    restaurantNameOf(back) === "Golden Ladle" &&
      !needsRestaurantName(back) &&
      needsRestaurantName(oldBack) &&
      restaurantNameOf(oldBack) === DEFAULT_RESTAURANT_NAME &&
      oldBack.settings.sound === false &&
      oldBack.settings.reducedMotion === true,
    "S1: the name survives save → load; an old save keeps its settings, shows the default and is asked once",
  );
  assert(
    !("restaurantName" in DEFAULT_SAVE) &&
      /restaurantName\?: string;/.test(read("src/game/SaveManager.ts")),
    "S2: no new top-level save field (an optional settings key, like measure)",
  );
}

console.log("G. The game's own name, and when the player is asked");
{
  const s = fresh();
  const rolls = [0, 0.2, 0.5, 0.999, 1, -1].map((r) => withGameName(s, r));
  const every = new Set(
    RESTAURANT_NAME_CHOICES.map((_, i) =>
      restaurantNameOf(withGameName(s, (i + 0.5) / RESTAURANT_NAME_CHOICES.length)),
    ),
  );
  assert(
    rolls.every(
      (x) =>
        (RESTAURANT_NAME_CHOICES as readonly string[]).includes(restaurantNameOf(x)) &&
        x.settings.restaurantNameByGame === true &&
        x.credits === s.credits &&
        x.economyLedger.length === s.economyLedger.length,
    ) && every.size === RESTAURANT_NAME_CHOICES.length,
    "G1: a new game gets a name from the list (every one can come up), marked as the game's choice; no money moves",
  );
  const own = withRestaurantName(s, "Corner Bistro");
  assert(withGameName(own, 0.9) === own, "G2: a name already there is never replaced");
  const done = (x: SaveData, n: number): SaveData => ({
    ...x,
    levelProgress: {
      ...x.levelProgress,
      completedLevelIds: Array.from({ length: n }, (_, i) => `level-${i + 1}`),
    },
  });
  const game = withGameName(s, 0.3);
  assert(
    NAME_OFFER_AFTER === 2 &&
      !nameOfferDue(done(game, 0)) &&
      !nameOfferDue(done(game, 1)) &&
      nameOfferDue(done(game, 2)) &&
      nameOfferDue(done(game, 30)) &&
      nameOfferDue(done(s, 2)) &&
      !nameOfferDue(done(own, 2)),
    "G3: the card is due after the second service, for a name the game chose or for none; never for the player's own name",
  );
  const kept = withRestaurantName(done(game, 2), restaurantNameOf(game));
  const changed = withRestaurantName(done(game, 2), "Fire & Fork");
  assert(
    !nameOfferDue(kept) &&
      restaurantNameOf(kept) === restaurantNameOf(game) &&
      !("restaurantNameByGame" in kept.settings) &&
      !nameOfferDue(changed) &&
      restaurantNameOf(changed) === "Fire & Fork",
    "G4: keeping the name or changing it both end the offer, so it is made once",
  );
  await SaveManager.save(game);
  (SaveManager as unknown as { cache: SaveData | null }).cache = null;
  const back = await SaveManager.load();
  assert(
    back.settings.restaurantNameByGame === true &&
      restaurantNameOf(back) === restaurantNameOf(game),
    "G5: the game's choice survives save and load, so the offer still comes after a reload",
  );
}

console.log("W. Wiring");
{
  const app = read("src/App.tsx");
  const router = read("src/ScreensRouter.tsx");
  const map = read("src/components/kc/restaurantMap/RestaurantMapView.tsx");
  const journal = read("src/components/kc/Journal.tsx");
  const ranking = read("src/components/kc/CityRanking.tsx");
  assert(
    // RULE CHANGE (developer 2026-12-28): no card before Level 1 any more; the game names the restaurant and the card is offered on a quiet Kitchen after the second service
    /synced = withGameName\(synced, Math\.random\(\)\);\s*if \(YOUTUBE_OPENING\) setOpeningPhase\("buy"\)/.test(
      app,
    ) &&
      /nameDue = RESTAURANT_MODE && !!save && nameOfferDue\(save\)/.test(app) &&
      /const askRestaurantName =\s*nameDue && homeQuiet && screen === "kitchen" && !celebration && !restorationReveal;/.test(
        app,
      ) &&
      /homeQuiet &&\s*!nameDue &&/.test(app) &&
      /if \(RESTAURANT_MODE && nameOfferDue\(save\)\) return;/.test(app) &&
      /<RestaurantNameCard current=\{restaurantNameOf\(save\)\} onSave=\{setRestaurantName\} \/>/.test(
        app,
      ) &&
      /persist\(next\)/.test(app.slice(app.indexOf("function setRestaurantName"))),
    "W1: a new game is named by the game and starts with no card; the card comes on a quiet Kitchen before any other card, and the next service waits for it; the name is saved through persist",
  );
  assert(
    /restaurantName: restaurantNameOf\(save\),\s+onSetRestaurantName: setRestaurantName/.test(
      router,
    ) &&
      /data-testid="restaurant-name-setting"/.test(journal) &&
      /restaurantName=\{restaurantNameOf\(save\)\}/.test(router) &&
      !/onRestaurantNameChange/.test(router) &&
      !/localStorage\.(get|set)Item/.test(map),
    "W2: Settings change the one saved name; the map's nameboard only shows it (RULE CHANGE 2026-12-04, YouTube build: no typed names, so the nameboard no longer edits; no plain localStorage)",
  );
  const s = withRestaurantName(fresh(), "Corner Bistro");
  assert(
    restaurantProgress(s).restaurantName === "Corner Bistro" &&
      (ranking.match(/restaurantNameOf\(save\)/g) ?? []).length === 2,
    "W3: Progress and the City Ranking show the player's name",
  );
}

console.log("P. Picked, never typed (YouTube Playables, certification Privacy 4.2)");
{
  assert(
    RESTAURANT_NAME_CHOICES.length >= 8 &&
      new Set(RESTAURANT_NAME_CHOICES).size === RESTAURANT_NAME_CHOICES.length &&
      RESTAURANT_NAME_CHOICES.every(
        (n) =>
          n.length <= RESTAURANT_NAME_MAX &&
          cleanRestaurantName(n) === n &&
          isChoosableRestaurantName(n),
      ),
    "P1: the list has 8+ distinct names, each clean and within 24 characters",
  );
  const s = fresh();
  const typed = withRestaurantName(s, "John Smith's Place");
  const picked = withRestaurantName(s, RESTAURANT_NAME_CHOICES[3]);
  const legacy = { ...s, settings: { ...s.settings, restaurantName: "Old Typed Name" } };
  assert(
    typed.settings.restaurantName === DEFAULT_RESTAURANT_NAME &&
      !needsRestaurantName(typed) &&
      picked.settings.restaurantName === RESTAURANT_NAME_CHOICES[3] &&
      restaurantNameOf(legacy) === "Old Typed Name" &&
      withRestaurantName(legacy, "Old Typed Name") === legacy,
    "P2: a typed name is refused (the default is kept); a listed name is stored; a name an older build saved is still shown and kept",
  );
  const card = read("src/components/kc/RestaurantNameCard.tsx");
  const map = read("src/components/kc/restaurantMap/RestaurantMapView.tsx");
  assert(
    !/<input|<textarea|<form/.test(card) && !/<input|<textarea/.test(map),
    "P3: no text field in the naming card (also Settings' field) or the map's sign",
  );
}

console.log(
  failures ? `\nRESTAURANT NAME QA: ${failures} FAILURE(S)` : "\nRESTAURANT NAME QA: ALL PASS",
);
process.exit(failures ? 1 : 0);
