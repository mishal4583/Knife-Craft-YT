/**
 * POSTER QA (developer 2026-12-13, plan docs/planning/POSTERS-PLAN-2026-12-13.md). What must hold:
 *   A  every festival has a poster whose words are short, honest and read from the save (its stage, its bar, its prize);
 *   B  a festival never played is "due" once; nothing is saved to remember it (rule D7: no new save field);
 *   C  a poster is READ-ONLY: it never changes the save, moves no money and uses no dice;
 *   D  the pictures: the manifest and the public/poster folder agree, so no request is ever made for a missing file;
 *   I  the gate (2026-12-14): one poster at a time, once a session per id, a tap is allowed, a push needs calm, the quiet start, the cap and the gap, and a loser is dropped;
 *   J  the Quick Cut streak poster: milestones only, the first run of a day only, every number from the record;
 *   K  one champion moment: no second celebration on the festival result (the memento's card already is the one);
 *   L  the unlock poster: the Festival only, derived from the level and the festival record, never nags;
 *   M  the integration wiring: ONE host in App, the bus is the only thing that shows a poster, placement in the analytics, pushes wait for calm, no storage;
 *   N  the gameplay window (2026-12-14): every festival and mini-game poster shows a REAL screenshot (a 2:1 webp from tools/e2e/posterShots.mjs), nothing drawn or invented,
 *      only when the picture exists, the streak poster honestly has none;
 *   E  wiring: its own lazy chunk, Esc through useEscapeClose (never preventDefault), a button AND an X, scoped classes, stable analytics names,
 *      no storage of its own, and the festival list is where it appears.
 *
 * Run: npx tsx scripts/poster-qa.mts
 */
import fs from "node:fs";
import path from "node:path";
import { DEFAULT_SAVE, type SaveData } from "../src/game/SaveManager";
import { FESTIVAL_EVENTS, FESTIVAL_STAGES } from "../src/game/festival/events";
import { applyFestivalResult } from "../src/game/festival/rewards";
import { recordFestivalRound } from "../src/game/festival/state";
import {
  POSTER_FACTS_MAX,
  POSTER_LINE_MAX,
  festivalPoster,
  festivalPosterDue,
  festivalTint,
  miniGamePoster,
  miniGamePosterDue,
  miniGamesCoach,
  STREAK_POSTER_DAYS,
  UNLOCK_POSTER_LEVELS,
  festivalListCoach,
  quickCutPoster,
  quickCutPosterDue,
  streakAfterRun,
  unlockPoster,
  type PosterData,
} from "../src/game/poster/posterData";
import {
  POSTER_PUSH_CAP,
  POSTER_PUSH_GAP_MS,
  POSTER_QUIET_START_MS,
  createPosterGate,
} from "../src/game/poster/posterGate";
import { festivalPrize, festivalPurse } from "../src/game/festival/rewards";
import { FESTIVAL_FIRST_LEVEL } from "../src/game/festival/events";
import type { QuickInfo } from "../src/game/quickCut/progress";
import { MINI_GAMES, miniGameViews } from "../src/game/business/miniGames";
import { requiredPlayDone, withRequiredPlayed } from "../src/game/business/requiredPlays";
import { DESSERT_RUN_FIRST_LEVEL } from "../src/game/business/dessertRun";
import { POSTER_FILES } from "../src/components/kc/poster/posterManifest";
import { emptyReputation } from "../src/game/restaurant/reputation";

let failures = 0;
function assert(cond: boolean, msg: string, detail?: unknown): void {
  console.log(
    `  ${cond ? "ok " : "FAIL"} ${msg}${cond || detail === undefined ? "" : " " + JSON.stringify(detail)}`,
  );
  if (!cond) failures++;
}
const root = path.resolve(import.meta.dirname, "..");
const read = (p: string) => fs.readFileSync(path.join(root, p), "utf8");

const fresh = (): SaveData => ({
  ...structuredClone(DEFAULT_SAVE),
  economyLedger: [],
  business: { ...structuredClone(DEFAULT_SAVE.business), reputation: emptyReputation() },
});
const burger = FESTIVAL_EVENTS[0]!;

console.log("A. Every festival has an honest, short poster");
{
  const s = fresh();
  const posters = FESTIVAL_EVENTS.map((e) => festivalPoster(s, e));
  assert(
    posters.length === 15 && new Set(posters.map((p) => p.id)).size === 15,
    "A1: fifteen festivals, fifteen posters, each its own id",
  );
  const bad = posters.flatMap((p) =>
    [p.title, p.kicker, p.line, p.cta, ...p.facts.map((f) => f.text)]
      .filter((t) => t.length === 0 || t.length > POSTER_LINE_MAX)
      .map((t) => `${p.id}: ${t}`),
  );
  assert(bad.length === 0, "A2: every title, line, fact and button is 1 to 48 characters", bad);
  // RULE CHANGE 2026-12-14 (developer: "dont use stupid emojis in center, use high quality images"): a poster's hero is a painted picture or nothing; there is no emoji
  // stand-in any more, so the old A3 (the fallback emoji equals the festival's) is replaced by: the title is the festival's own name and the hero carries no emoji.
  assert(
    posters.every((p, i) => p.title === FESTIVAL_EVENTS[i]!.name && !("emoji" in p.hero)),
    "A3: the title is the festival's own name and the hero has NO emoji (a painted file or nothing)",
  );
  assert(
    posters.every((p) => p.facts.length >= 1 && p.facts.length <= POSTER_FACTS_MAX),
    "A4: one to three facts",
  );
  assert(
    posters.every((p) => p.hero.file === `fest-${p.id.replace("festival-", "")}`),
    "A5: each hero file is fest-<id> (what scripts/make-poster-assets.py will write)",
  );
  assert(
    posters.every(
      (p) => !/level\s*\d|lvl\s*\d/i.test([p.line, ...p.facts.map((f) => f.text)].join(" ")),
    ),
    "A6: no copy names a level (unlock copy never does, service-loop-qa U1)",
  );
  assert(
    new Set(FESTIVAL_EVENTS.slice(0, 4).map((e) => festivalTint(e))).size === 4,
    "A7: neighbouring festivals take different colours",
  );
  // the facts are the save's: stage 1 of 3 with an empty bar, then stage 2 of 3 with one lit
  const first = festivalPoster(s, burger);
  const stage = (p: ReturnType<typeof festivalPoster>) => p.facts.find((f) => f.id === "stages")!;
  assert(
    stage(first).text === `Stage 1 of ${FESTIVAL_STAGES}` &&
      stage(first).bar!.on === 0 &&
      stage(first).bar!.of === FESTIVAL_STAGES,
    "A8: a new festival says Stage 1 of 3 with no segment lit",
    stage(first),
  );
  const won1 = applyFestivalResult(s, burger.id, {
    score: 500,
    stars: 2,
    won: true,
    stage: 1,
  }).save;
  const second = festivalPoster(won1, burger);
  assert(
    stage(second).text === `Stage 2 of ${FESTIVAL_STAGES}` && stage(second).bar!.on === 1,
    "A9: after stage 1 it says Stage 2 of 3 with one segment lit",
    stage(second),
  );
  // the prize: shown while it is unpaid, gone once paid (never a made-up number)
  const prize = (p: ReturnType<typeof festivalPoster>) => p.facts.find((f) => f.id === "prize");
  assert(
    prize(first)?.text === "Prize $100.00" && prize(second)?.text === "Prize $150.00",
    "A10: the prize is the stage's real purse share ($100 then $150 of the Burger Festival's $500)",
    [prize(first)?.text, prize(second)?.text],
  );
  assert(
    prize(festivalPoster(won1, burger)) !== undefined &&
      festivalPoster(won1, burger).facts.length <= POSTER_FACTS_MAX,
    "A11: still at most three facts with the prize",
  );
  assert(
    JSON.stringify(festivalPoster(s, burger)) === JSON.stringify(festivalPoster(s, burger)),
    "A12: the same save always gives the same poster (no dice)",
  );
}

console.log("B. Due once, nothing saved");
{
  const s = fresh();
  assert(
    festivalPosterDue(s, burger) && FESTIVAL_EVENTS.every((e) => festivalPosterDue(s, e)),
    "B1: on a new save every festival's poster is due",
  );
  const played = recordFestivalRound(s, burger.id, { score: 1, stars: 0, won: false });
  assert(
    !festivalPosterDue(played, burger) && festivalPosterDue(played, FESTIVAL_EVENTS[1]!),
    "B2: a festival once played is no longer due; the others still are",
  );
  const types = read("src/game/business/businessTypes.ts");
  assert(
    !/poster/i.test(types) && !/poster/i.test(read("src/game/SaveManager.ts")),
    "B3: no save field of any kind holds a poster (rule D7)",
  );
}

console.log("C. Read-only");
{
  const s = fresh();
  const before = JSON.stringify(s);
  FESTIVAL_EVENTS.forEach((e) => festivalPoster(s, e));
  festivalPosterDue(s, burger);
  assert(
    JSON.stringify(s) === before,
    "C1: reading every poster leaves the save exactly as it was",
  );
  const files = [
    "src/game/poster/posterData.ts",
    "src/components/kc/poster/Poster.tsx",
    "src/components/kc/poster/posterArt.ts",
  ].map(read);
  assert(
    files.every((f) => !/Math\.random|Date\.now|new Date\(/.test(f)),
    "C2: no dice and no clock in the poster files",
  );
  assert(
    files.every((f) => !/credits|economyLedger|addHype|addReputation|persist\(/.test(f)),
    "C3: no money, ledger, Reputation or save write in the poster files",
  );
}

console.log("D. The pictures");
{
  const dir = path.join(root, "public/poster");
  const onDisk = fs.existsSync(dir)
    ? fs
        .readdirSync(dir)
        .filter((f) => f.endsWith(".webp"))
        .map((f) => f.replace(/\.webp$/, ""))
    : [];
  assert(
    [...onDisk].sort().join(",") === [...POSTER_FILES].sort().join(","),
    "D1: the manifest lists exactly the files in public/poster (run scripts/make-poster-assets.py to change it)",
    { onDisk, manifest: POSTER_FILES },
  );
  const big = onDisk.filter((n) => fs.statSync(path.join(dir, `${n}.webp`)).size > 90 * 1024);
  assert(big.length === 0, "D2: no poster picture is over 90 KB", big);
  const art = read("src/components/kc/poster/posterArt.ts");
  assert(
    /POSTER_FILES/.test(art) && !/new Image|fetch\(/.test(art),
    "D3: a picture is used only when the manifest has it (no probe, so no 404 for a missing one)",
  );
}

console.log("E. Wiring and rules");
{
  const poster = read("src/components/kc/poster/Poster.tsx");
  const css = read("src/components/kc/poster/poster.css");
  const lazy = read("src/components/kc/poster/lazyPoster.ts");
  const screen = read("src/components/kc/festival/FestivalScreen.tsx");
  assert(
    /lazy\(\(\) => import\("\.\/Poster"\)/.test(lazy) &&
      !/from "\.\.\/poster\/Poster"/.test(screen) &&
      /from "\.\.\/poster\/lazyPoster"/.test(screen) &&
      /<Suspense/.test(screen),
    "E1: the poster is its own lazy chunk, loaded behind Suspense (never in the first load)",
  );
  assert(
    /useEscapeClose\(onClose\)/.test(poster) && !/\.preventDefault\(/.test(poster),
    "E2: Esc closes through useEscapeClose and never calls preventDefault",
  );
  assert(
    /data-testid="poster-go"/.test(poster) &&
      /data-testid="poster-close"/.test(poster) &&
      /aria-modal="true"/.test(poster),
    "E3: a big button AND an X, in a modal dialog",
  );
  // the inline SVG noise (a data: url) contains "www.w3.org"; a url("...") payload is not a selector, so it is cut out before the classes are read
  const classes = [
    ...css
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/url\("[^"]*"\)/g, "")
      .matchAll(/\.([a-z][\w-]*)/gi),
  ].map((m) => m[1]!);
  assert(
    classes.length > 0 && classes.every((c) => /^kc-poster/.test(c)),
    "E4: every class in poster.css is kc-poster-* (it cannot style another screen)",
    classes.filter((c) => !/^kc-poster/.test(c)),
  );
  assert(
    /sendAnalyticsEvent\("poster_shown"/.test(poster) &&
      /sendAnalyticsEvent\("poster_cta"/.test(poster) &&
      /sendAnalyticsEvent\("poster_closed"/.test(poster),
    "E5: poster_shown, poster_cta and poster_closed, each with the poster's id only (no personal data)",
  );
  assert(
    !/localStorage|sessionStorage|document\.cookie/.test(
      poster +
        read("src/components/kc/poster/posterBus.ts") +
        read("src/game/poster/posterGate.ts"),
    ),
    "E6: the poster, its bus and its gate remember nothing but module variables (no storage, cookie or sessionStorage)",
  );
  // RULE CHANGE 2026-12-14 (plan POSTERS-INTEGRATION section 4.1, "implement the best"): the per-screen `posterSeen` set, Suspense wrapper and hero check moved
  // into ONE poster bus (posterBus.ts + posterGate.ts), so this screen only offers its poster as a "tap". The same guarantees are asserted below (I, M): once a
  // session per id, a painted hero only, the lazy chunk. The old assertions looked for the code in the screen and so no longer matched.
  assert(
    /festivalPosterDue\(save, event\)\s*&&\s*offerPoster\(\{[\s\S]*?kind: "tap"/.test(screen) &&
      !/posterSeen|from "\.\.\/poster\/lazyPoster"\s*;?\s*$/m.test(
        screen.replace(/import \{ CoachMarks \} from "\.\.\/poster\/lazyPoster";/, ""),
      ),
    "E7: a festival's poster is offered as a tap to the shared poster bus, only for a festival never played (the bus holds the once-a-session and hero checks: I, M)",
  );

  assert(
    /@media \(prefers-reduced-motion: reduce\)/.test(css) &&
      !/animation-timeline|@import url\(http/.test(css),
    "E8: motion stops under reduced motion; no remote import",
  );
  assert(
    // 2026-12-14: the redesign (reference pop-up) made the button 58 px (66 painted); the rule is unchanged: a target of 48 px or more, the button 56 px or more.
    /min-height:\s*(5[6-9]|[6-9]\d)px/.test(css) &&
      /width:\s*48px/.test(css) &&
      /height:\s*48px/.test(css),
    "E9: the button is 56 px or more and the X 48 px (touch targets)",
  );
}

console.log("F. The mini-game posters");
{
  const s = fresh();
  const level = 30;
  const posters = MINI_GAMES.map((g) => miniGamePoster(s, g.id, level));
  assert(
    posters.length === 8 && new Set(posters.map((p) => p.id)).size === 8,
    "F1: eight mini-games, eight posters, each its own id",
  );
  const bad = posters.flatMap((p) =>
    [p.title, p.kicker, p.line, p.cta, ...p.facts.map((f) => f.text)]
      .filter((t) => t.length === 0 || t.length > POSTER_LINE_MAX)
      .map((t) => `${p.id}: ${t}`),
  );
  assert(bad.length === 0, "F2: every title, line, fact and button is 1 to 48 characters", bad);
  assert(
    posters.every((p, i) => p.title === MINI_GAMES[i]!.name && !("emoji" in p.hero)),
    "F3: the title is the game's own name and the hero has no emoji (2026-12-14 rule change, see A3)",
  );
  assert(
    posters.every((p, i) => p.hero.file === `mg-${MINI_GAMES[i]!.id}`),
    "F4: each hero file is mg-<mini-game id> (what scripts/make-poster-assets.py writes)",
  );
  assert(
    posters.every((p) => p.facts.length >= 1 && p.facts.length <= POSTER_FACTS_MAX),
    "F5: one to three facts",
  );
  assert(
    posters.every(
      (p) =>
        !/level\s*\d|lvl\s*\d|plate|reward|\$/i.test(
          [p.line, ...p.facts.map((f) => f.text)].join(" "),
        ),
    ),
    "F6: no copy names a level, a plate (a dare's word), a reward or a price",
  );
  // the Mastery bar is the real tier (0 of 3 on a new save), only where a Mastery exists
  const withBar = posters.filter((p) => p.facts.some((f) => f.bar));
  assert(
    withBar.length === 6 &&
      withBar.every(
        (p) =>
          p.facts.find((f) => f.bar)!.bar!.on === 0 && p.facts.find((f) => f.bar)!.bar!.of === 3,
      ),
    "F7: six games with a Mastery show its bar (0 of 3 new); Dessert Run and the van show none",
    withBar.map((p) => p.id),
  );
  assert(
    ["mini-dessert-run", "mini-kitchen-dispatch"].every((id) =>
      posters.find((p) => p.id === id)!.facts.some((f) => f.id === "free"),
    ),
    "F8: the two free-play games say so and nothing else about reward",
  );
  assert(
    JSON.stringify(posters) ===
      JSON.stringify(MINI_GAMES.map((g) => miniGamePoster(s, g.id, level))),
    "F9: the same save always gives the same posters (no dice)",
  );
  // due: a game played is never due again, read from the record the game already keeps
  const due = (save: SaveData, id: (typeof MINI_GAMES)[number]["id"]) =>
    miniGamePosterDue(save, id, level);
  assert(
    due(s, "stockroom") && due(s, "car-park") && due(s, "sauce"),
    "F10: on a new save the new games are due",
  );
  const played = withRequiredPlayed(s, "car-park");
  assert(
    requiredPlayDone(played, "car-park") && !due(played, "car-park") && due(played, "stockroom"),
    "F11: Car Park once played is no longer due; the others still are",
  );
  assert(
    !miniGamePosterDue(s, "dessert-run", DESSERT_RUN_FIRST_LEVEL + 5) &&
      miniGamePosterDue(s, "dessert-run", DESSERT_RUN_FIRST_LEVEL),
    "F12: Dessert Run keeps no record, so it is new only on the first two levels it is open",
  );
  const before = JSON.stringify(s);
  MINI_GAMES.forEach((g) => miniGamePoster(s, g.id, level));
  assert(JSON.stringify(s) === before, "F13: reading the posters leaves the save untouched");
  const sheet = read("src/components/kc/MiniGamesSheet.tsx");
  // RULE CHANGE 2026-12-14: as E7, the sheet offers its poster to the shared bus ("tap") instead of keeping its own once-a-visit set.
  assert(
    /miniGamePosterDue\(save, v\.entry\.id, level\)\s*&&\s*offerPoster\(\{[\s\S]*?kind: "tap"/.test(
      sheet,
    ) &&
      !/posterSeen|from "\.\/poster\/Poster"/.test(sheet) &&
      /import \{ CoachMarks \} from "\.\/poster\/lazyPoster"/.test(sheet),
    "F14: the Mini-games sheet offers its poster as a tap to the shared poster bus, only for a game still new (the bus holds the once-a-session and hero checks: I, M)",
  );
}

console.log("G. The tutorial overlay (CoachMarks)");
{
  const s = fresh();
  const level = 12;
  const views = miniGameViews(s, level);
  const marks = miniGamesCoach(s, level, views);
  assert(
    marks.length >= 1 && marks.length <= 3,
    "G1: the Mini-games sheet's overlay has one to three marks",
    marks,
  );
  assert(
    marks.every(
      (m) => m.label.length > 0 && m.label.length <= 40 && m.target.startsWith("[data-testid="),
    ),
    "G2: every label is 1 to 40 characters and points at a real element by its test id",
    marks,
  );
  assert(
    marks.some((m) => /festival/.test(m.target)) &&
      !miniGamesCoach(s, 2, miniGameViews(s, 2)).some((m) => /festival/.test(m.target)),
    "G3: the Festival card is pointed at only once the festival is open",
  );
  const played = withRequiredPlayed(s, "stockroom");
  assert(
    miniGamesCoach(played, level, miniGameViews(played, level)).length === 0,
    "G4: it is due only until Stock the shelves is played (read from the record the game keeps; no save field)",
  );
  const before = JSON.stringify(s);
  miniGamesCoach(s, level, views);
  assert(JSON.stringify(s) === before, "G5: reading it leaves the save untouched");
  const comp = read("src/components/kc/poster/CoachMarks.tsx");
  const css = read("src/components/kc/poster/coach.css").replace(/\/\*[\s\S]*?\*\//g, "");
  assert(
    /useEscapeClose\(/.test(comp) && !/\.preventDefault\(/.test(comp),
    "G6: Esc closes it through useEscapeClose and it never calls preventDefault",
  );
  const classes = [...css.matchAll(/\.([a-zA-Z][\w-]*)/g)].map((m) => m[1]!);
  assert(
    classes.length > 0 && classes.every((c) => c.startsWith("kc-coach")),
    "G7: every class in coach.css is kc-coach-* (it cannot style another screen)",
    classes.filter((c) => !c.startsWith("kc-coach")),
  );
  assert(
    /prefers-reduced-motion/.test(css) &&
      !/(^|[;{\s])(top|left|width|height)\s*:[^;]*;?\s*[^}]*@keyframes/.test(css),
    "G8: its motion stops under prefers-reduced-motion",
  );
  const sheet = read("src/components/kc/MiniGamesSheet.tsx");
  assert(
    /CoachMarks[^;]*from "\.\/poster\/lazyPoster"/.test(sheet) &&
      /let coachSeen = false/.test(sheet),
    "G9: the sheet loads it from the lazy chunk and shows it once a visit (session memory only)",
  );
}

console.log("H. Hooks (honest), no emoji, no sparkle star");
{
  const s = fresh();
  const poster = read("src/components/kc/poster/Poster.tsx");
  const data = read("src/game/poster/posterData.ts");
  const css = read("src/components/kc/poster/poster.css");
  assert(
    !/\.emoji|kc-poster-emoji/.test(poster) &&
      !/emoji/.test(data.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "")),
    "H1: no emoji anywhere in the poster's markup or data (a painted hero or no poster)",
  );
  assert(
    !/sparkle/i.test(css.replace(/\/\*[\s\S]*?\*\//g, "")) &&
      !POSTER_FILES.includes("sparkles") &&
      !fs.existsSync(path.join(root, "public/poster/sparkles.webp")),
    "H2: the four-point sparkle star is gone (no class, no piece, no file); the texture is bokeh, dust, grain and a sheen",
  );
  const missing = FESTIVAL_EVENTS.filter((e) => {
    const f = festivalPoster(s, e).facts.find((x) => x.id === "rival");
    return !f?.portrait || !fs.existsSync(path.join(root, "public", f.portrait));
  }).map((e) => e.id);
  assert(
    missing.length === 0,
    "H3: every festival poster shows its rival chef's real painted face (an existing file)",
    missing,
  );
  const p0 = festivalPoster(s, burger);
  assert(
    p0.line === "Win all 3 stages: $500.00 in prizes.",
    "H4: the goal line is the real total of the stages still to win (goal gradient, in real money)",
    p0.line,
  );
  const won1 = applyFestivalResult(s, burger.id, {
    score: 500,
    stars: 2,
    won: true,
    stage: 1,
  }).save;
  const p1 = festivalPoster(won1, burger);
  assert(
    p1.line === "Win 2 stages: $400.00 in prizes.",
    "H5: after stage 1 the goal shrinks to what is really left (2 stages, $400.00)",
    p1.line,
  );
  const all = [
    ...FESTIVAL_EVENTS.map((e) => festivalPoster(s, e)),
    ...MINI_GAMES.map((g) => miniGamePoster(s, g.id, 30)),
  ];
  assert(
    all.every((p) => p.badge === "New") &&
      !/hurry|ends in|last chance|only \d+ left|limited|expires|countdown/i.test(
        [poster, data.replace(/\/\*[\s\S]*?\*\//g, "")].join("\n") +
          all.map((p) => [p.line, ...p.facts.map((f) => f.text)].join(" ")).join(" "),
      ),
    "H6: the only tag is an honest 'New' (the poster is due only while the subject is new); no fake timer, scarcity or hurry wording",
  );
  assert(
    /import \{ buzz \} from "@\/game\/haptics"/.test(poster) && !/navigator\.vibrate/.test(poster),
    "H7: its haptics go only through game/haptics.ts (which has the Settings toggle)",
  );
  const rm = css.slice(css.indexOf("@media (prefers-reduced-motion"));
  assert(
    [
      "kc-poster-sheen",
      "kc-poster-badge",
      "kc-poster-hero",
      "kc-poster-bar i",
      "kc-poster-go::after",
      "kc-poster-bokeh",
    ].every((c) => rm.includes(c)),
    "H8: every attention animation (sheen, tag, hero pop, bars, button shine, bokeh) stops under prefers-reduced-motion",
  );
  // RULE CHANGE 2026-12-14: the hero check lives in the bus's offerPoster (the one place a poster is shown), not in each screen.
  assert(
    /posterHeroReady/.test(read("src/components/kc/poster/posterArt.ts")) &&
      /if \(!posterHeroReady\(offer\.data\.hero\.file\)\) return false/.test(
        read("src/components/kc/poster/posterBus.ts"),
      ),
    "H9: a poster is shown only when its hero picture exists (posterHeroReady, checked once in the bus's offerPoster)",
  );
}

console.log("I. The gate");
{
  const T0 = 1_000_000;
  const quiet = POSTER_QUIET_START_MS;
  let g = createPosterGate(T0);
  assert(
    g.canShow("a", "tap", T0, false),
    "I1: a tap poster is allowed at once, even uncalm and in the first seconds (the player asked for it)",
  );
  assert(
    !g.canShow("p", "push", T0 + 1000, true),
    "I2: a push waits out the quiet start (no poster in the first seconds of a session)",
  );
  assert(
    g.canShow("p", "push", T0 + quiet, true),
    "I3: after the quiet start a push is allowed when calm",
  );
  assert(
    !g.canShow("p", "push", T0 + quiet, false),
    "I4: a push is refused while anything else is on screen (not calm)",
  );
  g.open("a", "tap", T0);
  assert(
    !g.canShow("b", "tap", T0 + 10, true) && !g.canShow("p", "push", T0 + quiet, true),
    "I5: only one poster at a time, never a second over the first",
  );
  g.close("a", T0 + 5000);
  assert(
    !g.canShow("a", "tap", T0 + 6000, true),
    "I6: a poster id is shown at most once a session",
  );
  assert(
    g.canShow("b", "tap", T0 + 6000, true),
    "I7: a tap poster never waits for a gap (taps do not count toward the push cap)",
  );
  g = createPosterGate(T0);
  let t = T0 + quiet;
  const shown: string[] = [];
  for (let i = 0; i < 6; i++) {
    if (g.canShow(`p${i}`, "push", t, true)) {
      g.open(`p${i}`, "push", t);
      shown.push(`p${i}`);
      g.close(`p${i}`, t + 3000);
    }
    t += POSTER_PUSH_GAP_MS + 4000;
  }
  assert(
    shown.length === POSTER_PUSH_CAP,
    "I8: a session shows at most the cap of pushed posters",
    { shown, cap: POSTER_PUSH_CAP },
  );
  g = createPosterGate(T0);
  g.open("x", "push", T0 + quiet);
  g.close("x", T0 + quiet + 2000);
  assert(
    !g.canShow("y", "push", T0 + quiet + 2000 + POSTER_PUSH_GAP_MS - 1, true) &&
      g.canShow("y", "push", T0 + quiet + 2000 + POSTER_PUSH_GAP_MS, true),
    "I9: two pushed posters are at least the gap apart",
  );
  g = createPosterGate(T0);
  assert(
    !g.canShow("late", "push", T0 + 100, true),
    "I10: a push that loses the gate is not remembered as shown...",
  );
  assert(
    g.canShow("late", "push", T0 + quiet + 1, true) && g.stats().shown === 0,
    "I10b: ...so it is DROPPED, never queued, and can still be offered at a later calm moment",
  );
  assert(
    createPosterGate(T0, 0).canShow("q", "push", T0, true),
    "I11: the quiet start can be shortened (a browser test does), never lengthened by the code's own state",
  );
}

console.log("J. The Quick Cut streak poster");
{
  const info = (streak: number, playedToday: boolean, best = 800): QuickInfo => ({
    best,
    dailyBest: 0,
    streak,
    playedToday,
    seed: 1,
  });
  assert(
    streakAfterRun(info(0, false)) === 1 &&
      streakAfterRun(info(2, false)) === 3 &&
      streakAfterRun(info(4, true)) === 4 &&
      streakAfterRun(info(0, true)) === 1,
    "J1: the streak after a run is computed from the record before it: a gap starts at 1, yesterday adds one, today's repeat keeps it",
  );
  assert(
    STREAK_POSTER_DAYS.every((d, i, a) => i === 0 || d > a[i - 1]!) && STREAK_POSTER_DAYS[0]! >= 2,
    "J2: the milestones rise and start at 2 (a banner for day 1 or every day would be noise)",
  );
  assert(
    quickCutPosterDue(info(1, false)) && // day 2
      quickCutPosterDue(info(2, false)) && // day 3
      quickCutPosterDue(info(6, false)) && // day 7
      !quickCutPosterDue(info(3, false)) && // day 4 is not a milestone
      !quickCutPosterDue(info(0, false)), // day 1 is not one either
    "J3: due on the first run of a day that reaches a milestone (days 2, 3, 7) and on no other day (day 1 and day 4 show nothing)",
  );
  assert(
    !quickCutPosterDue(info(6, true)) && !quickCutPosterDue(info(1, true)),
    "J4: a second run the same day shows nothing (playedToday), so it is at most one a day",
  );
  const p = quickCutPoster(info(6, false, 900), { score: 1240 });
  assert(
    p.id === "quickcut-streak-7" &&
      p.title === "7-day streak" &&
      p.placement === "streak" &&
      p.hero.file === "ev-streak",
    "J5: it names the real day count and uses the flame hero",
    p,
  );
  assert(
    p.facts.some((f) => f.bar?.on === 7 && f.bar.of === 7) &&
      p.facts.some((f) => f.text === "Best: 1240"),
    "J6: the week bar and the best are real (the week position from the streak, the best the higher of the saved best and this run)",
    p.facts,
  );
  const w = quickCutPoster(info(1, false), { score: 100 });
  assert(
    w.facts.some((f) => f.bar?.on === 2 && f.bar.of === 7),
    "J7: the bar fills with the streak (day 2 = 2 of 7) and wraps each week",
    w.facts,
  );
  const bad = [p, w, quickCutPoster(info(29, false), { score: 5 })].flatMap((x) =>
    [x.title, x.line, x.cta, x.kicker, ...x.facts.map((f) => f.text)].filter(
      (t) =>
        t.length > POSTER_LINE_MAX ||
        /!{2,}|hurry|only \d+ left|last chance|don't lose|dont lose|miss out/i.test(t),
    ),
  );
  assert(
    bad.length === 0,
    "J8: short copy and no guilt, hurry or scarcity wording ('don't lose your streak' is exactly what we refuse)",
    bad,
  );
  const rush = read("src/components/kc/prepRush/PrepRush.tsx");
  assert(
    /!frontDoorRef\.current && pre && quickCutPosterDue\(pre\)/.test(rush) &&
      /kind: "push"/.test(rush) &&
      /phaseRef\.current !== "results"/.test(rush),
    "J9: the poster is a pushed one, never over the first-screen taster, and only if the player is still on the result a moment later",
  );
}

console.log("K. One champion moment");
{
  // DECIDED 2026-12-14 (plan section 3 D, revised): a champion poster would double the Congratulations card that the memento system already opens, once, on the next
  // calm Kitchen visit. This guard keeps it that way: no second champion celebration may be added to the festival result.
  const game = read("src/components/kc/festival/FestivalGame.tsx");
  assert(
    !/offerPoster|championPoster/.test(game),
    "K1: the festival result does not offer a champion poster (the memento's card is the one champion moment)",
  );
  assert(
    /championCelebration/.test(read("src/components/kc/collection/MementoNews.tsx")) &&
      /export function championCelebration/.test(read("src/game/collection/mementoCards.ts")),
    "K2: the existing champion Congratulations card is still there",
  );
  assert(
    !/championPoster|"champion"/.test(
      read("src/game/poster/posterData.ts").replace(/\/\*[\s\S]*?\*\//g, ""),
    ),
    "K3: there is no champion poster or champion placement in the poster data",
  );
}

console.log("L. The unlock poster");
{
  const s = fresh();
  const at = (lv: number, save = s): PosterData | null => unlockPoster(save, lv);
  assert(
    at(FESTIVAL_FIRST_LEVEL - 1) === null && at(FESTIVAL_FIRST_LEVEL) !== null,
    "L1: nothing before the festival opens; the poster on the level it opens",
  );
  assert(
    at(FESTIVAL_FIRST_LEVEL + UNLOCK_POSTER_LEVELS) !== null &&
      at(FESTIVAL_FIRST_LEVEL + UNLOCK_POSTER_LEVELS + 1) === null,
    "L2: it stops being offered a few levels later, so it never nags",
  );
  const entered = recordFestivalRound(s, burger.id, {
    stars: 1,
    score: 10,
    won: false,
    stage: 1,
  } as never);
  assert(
    at(FESTIVAL_FIRST_LEVEL, entered) === null,
    "L3: a player who has entered any festival is never shown it",
  );
  const p = at(FESTIVAL_FIRST_LEVEL)!;
  assert(
    p.id === "unlock-festival" &&
      p.placement === "unlock" &&
      p.hero.file === "ev-unlock" &&
      p.line.includes("$500.00") &&
      p.facts.some((f) => f.text === "15 festivals to win") &&
      p.facts.some((f) => !!f.portrait),
    "L4: it carries the real purse of the first festival, the real festival count and the first rival's face",
    p,
  );
  const before = JSON.stringify(s);
  at(FESTIVAL_FIRST_LEVEL);
  assert(
    JSON.stringify(s) === before,
    "L5: reading it leaves the save untouched (no new field, rule D7)",
  );
  const posterData = read("src/game/poster/posterData.ts");
  assert(
    /Only the Festival:[\s\S]*?mini-games already show their own poster/.test(posterData),
    "L6: it deliberately covers only the Festival: the mini-games have their own poster, the Second Floor is led by the guide hand and the Health Inspector has his own card",
  );
  const coach = festivalListCoach(s);
  assert(
    coach.length === 1 &&
      coach[0]!.target === `[data-testid="festival-play-${burger.id}"]` &&
      festivalListCoach(entered).length === 0,
    "L7: the festival list's tutorial overlay points at the first festival's Play and is due only until a festival has been entered",
    coach,
  );
  assert(
    read("src/components/kc/festival/FestivalSelect.tsx").includes(
      "data-testid={`festival-play-${event.id}`}",
    ),
    "L8: the overlay's target exists in the list",
  );
}

console.log("M. Integration wiring");
{
  const app = read("src/App.tsx");
  const host = read("src/components/kc/poster/PosterHost.tsx");
  const bus = read("src/components/kc/poster/posterBus.ts");
  assert(
    (app.match(/<PosterHost/g) ?? []).length === 1 &&
      /<PosterHost[\s\S]*?\/>\s*<\/GameShell>/.test(app),
    "M1: ONE poster host, mounted last in App so it sits over the screen",
  );
  assert(
    /const homeCalm =[\s\S]*?!posterOpen &&/.test(app),
    "M2: the Kitchen's other calm moments (guide, Dare popup, Paige, daily gift) wait while a poster is up",
  );
  const callers = [
    "src/components/kc/festival/FestivalScreen.tsx",
    "src/components/kc/MiniGamesSheet.tsx",
    "src/components/kc/prepRush/PrepRush.tsx",
    "src/components/kc/poster/PosterHost.tsx",
  ];
  assert(
    callers.every((f) => /offerPoster\(/.test(read(f))),
    "M3: every placement shows its poster through offerPoster",
  );
  assert(
    callers.every(
      (f) => !/<Poster\b/.test(read(f).replace(/<PosterHost/g, "")) || f.endsWith("PosterHost.tsx"),
    ) && /<Poster\b/.test(host),
    "M4: only the host draws a <Poster>: no screen has its own copy",
  );
  assert(
    /placement: data\.placement/.test(read("src/components/kc/poster/Poster.tsx")),
    "M5: poster_shown, poster_cta and poster_closed carry the placement, so each can be judged alone",
  );
  assert(
    /const pushCalm =[\s\S]*?!tasterActive;/.test(app) && /setPosterCalm\(calm\)/.test(host),
    "M6: a pushed poster needs calm: no story, level reward, service check, ad, celebration, notice or first-screen taster is up",
  );
  assert(
    /class PosterGuard/.test(host) &&
      /resolvePoster\(this\.props\.offer\.kind === "tap" \? "go" : "close"\)/.test(host),
    "M7: a poster that fails to load or throws steps aside and lets the player's own action go on (it never blocks)",
  );
  assert(
    /warmPoster\(/.test(read("src/components/kc/festival/FestivalScreen.tsx")) &&
      /requestIdleCallback/.test(bus),
    "M8: a due poster's hero is fetched when idle, so it opens with its picture",
  );
  const allowed = ["festival", "minigame", "streak", "unlock"];
  const placements = [...read("src/game/poster/posterData.ts").matchAll(/placement: "(\w+)"/g)].map(
    (m) => m[1]!,
  );
  assert(
    placements.length >= 4 && placements.every((x) => allowed.includes(x)),
    "M9: every poster has one of the four placements",
    placements,
  );
}

console.log("N. The gameplay window");
{
  const poster = read("src/components/kc/poster/Poster.tsx");
  const css = read("src/components/kc/poster/poster.css");
  const shots = read("tools/e2e/posterShots.mjs");
  const maker = read("scripts/make-poster-shots.py");
  const have = new Set<string>(POSTER_FILES);
  const save = structuredClone(DEFAULT_SAVE);
  const festivalShots = FESTIVAL_EVENTS.map((e) => festivalPoster(save, e).shot?.file);
  assert(
    FESTIVAL_EVENTS.length === 15 &&
      festivalShots.every((f, i) => f === `shot-fest-${FESTIVAL_EVENTS[i]!.id}` && have.has(f)),
    "N1: all 15 festival posters name their own gameplay picture and it is in the manifest",
    festivalShots.filter((f) => !f || !have.has(f)),
  );
  const miniShots = MINI_GAMES.map((g) => miniGamePoster(save, g.id, 12).shot?.file);
  assert(
    MINI_GAMES.length === 8 &&
      miniShots.every((f, i) => f === `shot-mg-${MINI_GAMES[i]!.id}` && have.has(f)),
    "N2: all 8 mini-game posters name their own gameplay picture and it is in the manifest",
    miniShots.filter((f) => !f || !have.has(f)),
  );
  const unlock = unlockPoster(save, FESTIVAL_FIRST_LEVEL - 1 + UNLOCK_POSTER_LEVELS);
  assert(
    !!unlock?.shot && have.has(unlock.shot.file),
    "N3: the Festival-opens poster shows a real festival board",
  );
  assert(
    quickCutPoster({ best: 0, dailyBest: 0, streak: 1, playedToday: false, seed: 1 } as QuickInfo, {
      score: 1,
    }).shot === undefined,
    "N4: the streak poster has no window (the cutting board is plain; it keeps its painted flame): no picture is ever faked",
  );
  // every shot is a 2:1 lossy webp (the window's shape) under the 90 KB piece limit; read from the file header
  const bad: string[] = [];
  for (const name of POSTER_FILES.filter((n) => n.startsWith("shot-"))) {
    const b = fs.readFileSync(path.join(root, "public", "poster", `${name}.webp`));
    const lossy = b.toString("ascii", 12, 16) === "VP8 ";
    const w = b.readUInt16LE(26) & 0x3fff;
    const h = b.readUInt16LE(28) & 0x3fff;
    if (!lossy || w !== 2 * h || b.length > 90 * 1024) bad.push(`${name} ${w}x${h} ${b.length}`);
  }
  assert(
    bad.length === 0 && POSTER_FILES.filter((n) => n.startsWith("shot-")).length >= 23,
    "N5: every gameplay picture is a 2:1 webp of at most 90 KB",
    bad,
  );
  assert(
    /posterArt\(data\.shot\.file\.replace\(\/\^shot-\/, "key-"\)\) \?\? posterArt\(data\.shot\.file\)/.test(
      poster.replace(/\s+/g, " "),
    ) && /data-shot=\{shot \? "" : undefined\}/.test(poster),
    "N6: the window shows the painted key art when it is built, else the real screenshot, else no window at all (a missing one makes no request)",
  );
  assert(
    /\?festival=\$\{n\}&stage=3/.test(shots) &&
      /\?carPark|\?dessertRun|\?kitchenDispatch/.test(shots) &&
      !/createCanvas|fillText|drawImage/.test(shots + maker),
    "N7: the real screenshots (the fallback window and Codex's reference frames) are taken from the running game (the preview links), never drawn or composed in code",
  );
  assert(
    /FESTIVAL_BAR/.test(maker) && /crop/.test(maker),
    "N8: a festival frame loses its score bar (it names the third stage's rival, the poster names the first)",
  );
  assert(
    /\.kc-poster-shot,\s*\n\s*\.kc-poster-shot img/.test(
      css.slice(css.indexOf("prefers-reduced-motion")),
    ),
    "N9: the window's entrance and slow pan stop under reduced motion",
  );
  // N10 (2026-12-14): the corner awning and the eight medallion heroes arrived; the code-drawn stand-in ring is gone
  const manifest = read("src/components/kc/poster/posterManifest.ts");
  assert(
    /"decor-corner"/.test(manifest) &&
      fs.existsSync(path.join(root, "public/poster/decor-corner.webp")),
    "N10: the corner awning piece is built and listed",
  );
  assert(
    !/data-bare/.test(read("src/components/kc/poster/Poster.tsx")) && !/data-bare/.test(css),
    "N10: no code-drawn ring round a mini-game hero (the painted medallions carry their own)",
  );
  const heroesInManifest = MINI_GAMES.filter((g) => !new RegExp(`"mg-${g.id}"`).test(manifest));
  assert(
    heroesInManifest.length === 0,
    "N10: every mini-game has its painted medallion hero",
    heroesInManifest.map((g) => g.id),
  );
  // N11 (developer 2026-12-14, "some screenshots do not look good ... give it to Codex"): the real screenshots are now the FALLBACK and the references; each poster
  // prefers a painted key picture `key-<same name>` (V5 prompt, K01-K23). RULE CHANGE for N7's old wording "never drawn": the key art IS painted, by Codex from the
  // reference frame, never composed in code; a poster still never mixes two pictures.
  const assets = read("scripts/make-poster-assets.py");
  const v5 = read("docs/planning/POSTERS-CODEX-PROMPT-V5-GAMEPLAY-ART-2026-12-14.md");
  const listOf = (name: string): string[] => {
    const m = new RegExp(`${name} = \\[([^\\]]*)\\]`).exec(assets);
    return m ? [...m[1]!.matchAll(/"([\w-]+)"/g)].map((x) => x[1]!) : [];
  };
  const festIds = listOf("FESTIVAL_IDS");
  const miniIds = listOf("MINI_IDS");
  assert(
    festIds.length === 15 &&
      FESTIVAL_EVENTS.every((e) => festIds.includes(e.id)) &&
      miniIds.length === 8 &&
      MINI_GAMES.every((g) => miniIds.includes(g.id)),
    "N11: the build script names exactly the 15 festivals and 8 mini-games the posters announce",
    { festIds, miniIds },
  );
  const wrongName = [...festIds, ...miniIds].filter(
    (id, i) => !v5.includes(`K${String(i + 1).padStart(2, "0")}-${id}.png`),
  );
  assert(
    wrongName.length === 0,
    "N11: the Codex prompt names every file exactly as the build script reads it (a wrong name would put the wrong game on a poster)",
    wrongName,
  );
  const keyFiles = POSTER_FILES.filter((n) => n.startsWith("key-"));
  const keyBad: string[] = [];
  for (const name of keyFiles) {
    const id = name.replace(/^key-(fest|mg)-/, "");
    const known = name.startsWith("key-fest-") ? festIds.includes(id) : miniIds.includes(id);
    const b = fs.readFileSync(path.join(root, "public", "poster", `${name}.webp`));
    const lossy = b.toString("ascii", 12, 16) === "VP8 ";
    const w = b.readUInt16LE(26) & 0x3fff;
    const h = b.readUInt16LE(28) & 0x3fff;
    if (!known || !lossy || w !== 2 * h || w < 600 || b.length > 90 * 1024) {
      keyBad.push(`${name} ${w}x${h} ${b.length}`);
    }
  }
  assert(
    keyBad.length === 0,
    `N11: every built key picture (${keyFiles.length} of 23) is a known game's 2:1 webp, 600 px wide or more, at most 90 KB`,
    keyBad,
  );
}

// O (developer 2026-12-15, "is it also added for landscape layout?"): a wide window keeps the gameplay picture and lays the card out in TWO COLUMNS
{
  const css = read("src/components/kc/poster/poster.css");
  const wide = css.indexOf("@media (min-aspect-ratio: 13/10) {");
  const wideCss = wide >= 0 ? css.slice(wide) : "";
  assert(
    wide >= 0 &&
      /\.kc-poster-card\[data-shot\]\s*\{[^}]*display:\s*grid[^}]*grid-template-areas:\s*"shot stage"/.test(
        wideCss,
      ),
    "O1: from aspect 1.3 a poster with a gameplay picture is a two-column grid (picture left, medallion, title and button right)",
  );
  // the picture is never hidden in any wide window: no rule inside a min-aspect-ratio media block may display:none the shot
  const hidesShot = [
    ...css.matchAll(/@media[^{]*min-aspect-ratio[^{]*\{((?:[^{}]|\{[^{}]*\})*)\}/g),
  ].some((m) => /\.kc-poster-shot\s*(?:,[^{]*)?\{[^}]*display:\s*none/.test(m[1]!));
  assert(
    !hidesShot,
    "O2: no wide-window rule hides the gameplay picture (a phone on its side keeps it)",
  );
  assert(
    /@media \(min-aspect-ratio: 13\/10\) and \(max-height: 560px\)/.test(css) &&
      /@media \(min-aspect-ratio: 13\/10\) and \(max-height: 420px\)/.test(css),
    "O3: a short wide window (560 px) and a very short one (420 px) have their own tightening, so the button stays on screen",
  );
}

console.log(failures === 0 ? "\nPOSTER QA: ALL PASS" : `\nPOSTER QA: ${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
