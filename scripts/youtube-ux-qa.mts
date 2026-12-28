/**
 * YOUTUBE UX QA (developer 2026-12-04): the certification rules this fork added on top of the Playgama build.
 *  E  Esc closes dialogs (Design 2): one hook, a stack, NO preventDefault on Esc, wired into the dismissible dialogs
 *  H  Haptics (Design 2): the ONE `navigator.vibrate` caller is haptics.ts; Settings has a Vibration toggle; it follows the setting
 *  M  Mute (Audio 5): no overall mute button; the platform's audio state is read and wins
 *  P  Privacy 4.2: no text field asks for a name (see restaurant-name-qa P)
 * Run: npx tsx scripts/youtube-ux-qa.mts
 */
import fs from "node:fs";
import path from "node:path";
import { applyHapticSettings, buzz, hapticsEnabled } from "../src/game/haptics.ts";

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
function walk(dir: string, out: string[] = []): string[] {
  for (const f of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
    const rel = `${dir}/${f.name}`;
    if (f.isDirectory()) walk(rel, out);
    else if (/\.(ts|tsx)$/.test(f.name)) out.push(rel);
  }
  return out;
}
const src = walk("src");

console.log("E. Esc closes dialogs");
{
  const hook = read("src/components/kc/common/useEscapeClose.ts");
  assert(
    !/preventDefault/.test(hook.replace(/\/\*[^]*?\*\/|\/\/.*$/gm, "")),
    "E1: the hook never calls preventDefault on Esc (Playables Design 2: MUST NOT)",
  );
  assert(
    /stack\[stack\.length - 1\]/.test(hook) && /e\.repeat/.test(hook),
    "E2: only the newest dialog reacts and a held key does not repeat",
  );
  const users = src.filter(
    (f) => /useEscapeClose\(/.test(read(f)) && !f.endsWith("useEscapeClose.ts"),
  );
  assert(users.length >= 12, `E3: ${users.length} dialogs and sheets use it (12+ expected)`, users);
  const outside = src.filter(
    (f) => /["']Escape["']/.test(read(f)) && !/useEscapeClose|InfoTip/.test(f),
  );
  assert(outside.length === 0, "E4: no other file handles Esc on its own", outside);
}

console.log("H. Haptics");
{
  const callers = src.filter(
    (f) => /navigator\.vibrate|\.vibrate\?\.\(/.test(read(f)) && !f.endsWith("haptics.ts"),
  );
  assert(callers.length === 0, "H1: navigator.vibrate is called only from haptics.ts", callers);
  const calls: number[] = [];
  Object.defineProperty(globalThis, "navigator", {
    value: { vibrate: (ms: number) => void calls.push(ms) },
    configurable: true,
  });
  applyHapticSettings({});
  buzz(8);
  applyHapticSettings({ haptics: false });
  buzz(8);
  applyHapticSettings({ haptics: true, reducedMotion: true });
  buzz(8);
  applyHapticSettings({ haptics: true, reducedMotion: false });
  buzz(0);
  buzz(3);
  assert(
    calls.join() === "8,3" && hapticsEnabled(),
    "H2: on by default; off with the Vibration toggle or Reduced motion; a zero buzz does nothing",
    calls,
  );
  assert(
    /label="Vibration"/.test(read("src/components/kc/Journal.tsx")) &&
      /haptics\?: boolean/.test(read("src/game/SaveManager.ts")),
    "H3: Settings has a Vibration toggle stored as an optional settings key",
  );
  assert(
    /applyHapticSettings\(loaded\.settings\)/.test(read("src/App.tsx")),
    "H4: the saved setting is applied when the save loads",
  );
}

console.log("M. Mute");
{
  const ui = src
    .filter((f) => f.endsWith(".tsx"))
    .map((f) => read(f))
    .join("\n");
  assert(
    !/aria-label="(Mute|Unmute|Sound off|Sound on)"|data-testid="(mute|sound-toggle)/i.test(ui),
    "M1: no overall mute button in the game's UI",
  );
  const audio = read("src/game/AudioManager.ts");
  assert(
    /onAudioEnabledChange\(/.test(audio) && /platformEnabled && !PauseManager/.test(audio),
    "M2: the platform's audio state gates every sound, whatever the game's own toggles say",
  );
  assert(
    /isAudioEnabled/.test(read("src/game/youtubeBridge.ts")) &&
      /onAudioEnabledChange/.test(read("src/game/youtubeBridge.ts")),
    "M3: the adapter reads ytgame.system.isAudioEnabled and onAudioEnabledChange",
  );
}

console.log("P. Privacy 4.2");
{
  const fields = src
    .filter((f) => /<input|<textarea/.test(read(f)) && !f.includes("components/ui/"))
    .map((f) => ({ f, t: [...read(f).matchAll(/<input[^>]*type="([a-z]+)"/g)].map((m) => m[1]) }));
  const typed = fields.filter((x) => x.t.length === 0 || x.t.some((t) => t === "text"));
  assert(
    typed.length === 0,
    "P1: no text field anywhere in the game (the only <input> is the music range)",
    typed,
  );
}

console.log("O. The short opening (developer 2026-12-04, config/youtubeOpening.ts)");
{
  const flag = read("src/game/config/youtubeOpening.ts");
  const app = read("src/App.tsx");
  assert(
    /VITE_YT_OPENING !== "0"/.test(flag) && /typeof import\.meta\.env !== "undefined"/.test(flag),
    "O1: ON in every build, off only for VITE_YT_OPENING=0 (and outside Vite, so the pure suites are untouched)",
  );
  assert(
    /isFreshSave && !\(RESTAURANT_MODE && YOUTUBE_OPENING\)\) setShowIntro\(true\)/.test(app),
    "O2: a brand-new player gets no story intro in this build",
  );
  assert(
    /setOpeningPhase\("buy"\)/.test(app) &&
      /marketPlanFor\(save, 1\)\.rows\.filter\(\(row\) => row\.forNextService\)/.test(app) &&
      /purchaseIngredients\(\s*rows\.map/.test(app) &&
      // RULE CHANGE (developer 2026-12-28): the opening starts at the first launch itself, with no naming card before it
      /const firstLaunch =\s*RESTAURANT_MODE &&\s*!previewing &&\s*needsRestaurantName\(synced\) &&\s*synced\.levelProgress\.completedLevelIds\.length === 0;/.test(
        app,
      ),
    "O3: a brand-new restaurant buys ONLY Level 1's own food (the next service's lines, not the whole day's plan: developer 2026-12-05, no 'stocked for today' lie) through the Market's own purchase (one ledger entry per line), only before any level is done",
  );
  assert(
    /openingSkipCheckRef\.current = true;\s*onSelectLevel\(LEVELS\[0\]!\.id\)/.test(app) &&
      /servicePlanNeedsSheet\(pending\) && !openingSkipCheckRef\.current/.test(app),
    "O4: Level 1 then starts at once, without its Pre-Service Check sheet",
  );
  // RULE CHANGE (developer 2026-12-05: "ask the player to hire the Server and the Cashier when the food is about to be served and while collecting cash, at the first level itself"):
  // the first service asks for both, like every other service.
  assert(
    !/YOUTUBE_OPENING && save\.levelProgress\.completedLevelIds\.length === 0\)\s*\?\s*serviceHirePrompts/.test(
      app,
    ) && /serviceHirePrompts\(save, restaurantLevelOf\(save\.levelProgress\)\)/.test(app),
    "O5: the first service asks for the Server (plate ready) and the Cashier (guest has eaten), as every service does",
  );
  {
    const guide = read("src/game/restaurant/firstRunGuide.ts");
    assert(
      /isSecondRun/.test(guide) &&
        /YOUTUBE_OPENING/.test(guide) &&
        /completedLevelIds\.length === 1/.test(guide),
      "O7: after Level 1 the guide (the hand) leads on to the Market's Ingredients, the buy, the Kitchen and Open for service (the second run)",
    );
    const req = read("src/game/business/requiredPlays.ts");
    assert(
      /r\.id !== "stockroom" \|\| setsWaiting\(save\) > 0/.test(req),
      "O8: Stock the shelves is required only when a delivery waits on the crate (nothing bought, nothing to sort)",
    );
    const gp = read("src/components/kc/restaurantMap/GuestPoses.tsx");
    const ps = read("src/components/kc/restaurantMap/peopleSheets.ts");
    assert(
      // RULE CHANGE 2026-12-07: the puppet is hidden for its first 0.5 s of waiting (it flashed at the door; was 1.6 s, which left a customer missing), then shown; every sheet is also fetched in the background (preloadPeopleSheets); a sheet that fails or stalls still leaves it standing in. RULE CHANGE 2026-12-17 (load audit): the call now carries a start delay (15 s for a player with no level finished, 3 s otherwise), so the pattern is `preloadPeopleSheets(`, not the empty call; the sheets are still fetched in the background
      /status\(info\.id\) !== "ok"\)\s*return \(?\s*<div[^>]*guest-puppet-late/.test(gp) &&
        /guest-puppet-late > svg[^}]*animation: guest-puppet-late 0s 0\.5s/.test(
          read("src/components/kc/restaurantMap/people.css"),
        ) &&
        /preloadPeopleSheets/.test(ps) &&
        /preloadPeopleSheets\(/.test(read("src/App.tsx")) &&
        !/status\(info\.id\) === "loading"\) return null/.test(gp) &&
        /setTimeout/.test(ps),
      "O10: a guest is never invisible: while the painted sheet loads (or stalls, 10 s) the SVG puppet stands in (guestslow.mjs)",
    );
    const sf = read("src/components/kc/game/ServiceFloor.tsx");
    assert(
      /sf-carry--\$\{d\}/.test(sf) && /sf-plate--hand/.test(sf),
      "O9: the waiter carries the dish's own picture in his hands (direction-aware), not an emoji over his head",
    );
  }
  // RULE CHANGE (developer 2026-12-28): the cutting board is the first screen now, so the board itself tells the platform the game is ready, and the loading screen waits for the engine
  assert(
    /gameReady\(\)/.test(read("src/components/kc/game/Preparation.tsx")) &&
      /board \? loadPreparation\(\) : loadScreensRouter\(\)/.test(app),
    "O6: with no intro and no card the platform is told the game is ready when the cutting board is interactive; the loading screen waits for it",
  );
}

console.log(failures ? `\nYOUTUBE UX QA: ${failures} FAILURE(S)` : "\nYOUTUBE UX QA: ALL PASS");
process.exit(failures ? 1 : 0);
