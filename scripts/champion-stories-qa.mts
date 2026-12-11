/**
 * FESTIVAL CHAMPION + LIGHT CUSTOMER STORIES QA (retention roadmap Batch 5, developer 2026-12-11). What must hold:
 *   A  a champion is a festival whose every stage was TRULY won: never a partial win, never an ad's pass (which writes `cleared`), a replay changes nothing;
 *   B  the champion memento is given once, moves no money, adds no ledger entry, and the festival's own prize / Hype / Reputation are exactly as before;
 *   C  the card says it once, names the festival, and only a champion memento ever makes one;
 *   D  every story line is tied to a real event (Sofia's N-th visit = the first completion of that level), true when shown, shown once, never about money or anything locked;
 *   E  wired into the app (YouTube build for the card), pure, and no new save field.
 *
 * Run: npx tsx scripts/champion-stories-qa.mts
 */
import fs from "node:fs";
import path from "node:path";
import { DEFAULT_SAVE, type SaveData } from "../src/game/SaveManager";
import {
  FESTIVAL_EVENTS,
  FESTIVAL_FIRST_LEVEL,
  FESTIVAL_STAGES,
} from "../src/game/festival/events";
import { applyFestivalResult, prizePaid } from "../src/game/festival/rewards";
import { championsOf, isChampion } from "../src/game/festival/champion";
import { festivalsOf } from "../src/game/festival/state";
import { withPassedByAd } from "../src/game/ads/gameAds";
import { MEMENTOS, mementoOf } from "../src/game/collection/mementoList";
import { collectionOf } from "../src/game/collection/collection";
import { howToEarn, settleMementos, visibleMementos } from "../src/game/collection/mementos";
import { championCelebration } from "../src/game/collection/mementoCards";
import { emptyReputation } from "../src/game/restaurant/reputation";
import { CUSTOMERS } from "../src/game/customers/customerDefinitions";
import {
  REGULAR_FROM_LEVEL,
  REGULAR_ID,
  regularCustomer,
  regularVisit,
} from "../src/game/restaurant/regularGuest";
import { STORY_LINES, customerStoryNote, ordinal } from "../src/game/restaurant/customerStories";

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
const atLevel = (s: SaveData, level: number): SaveData => ({
  ...s,
  levelProgress: {
    ...s.levelProgress,
    currentLevelId: `level-${level}`,
    highestUnlockedLevelId: `level-${level}`,
    completedLevelIds: Array.from({ length: Math.max(0, level - 1) }, (_, i) => `level-${i + 1}`),
  },
});
const win = (s: SaveData, id: string, stage: number, stars = 2): SaveData =>
  applyFestivalResult(s, id, { score: 500, stars, won: true, stage }).save;
const ownedIds = (s: SaveData) => collectionOf(s).owned;

console.log("A. A champion truly won every stage");
{
  assert(
    championsOf(fresh()).length === 0 &&
      !isChampion(fresh(), "burger") &&
      !isChampion(fresh(), "nope"),
    "A1: nobody is champion at the start, and an unknown festival is never one",
  );
  let s = fresh();
  s = win(s, "burger", 1);
  s = win(s, "burger", 2);
  assert(!isChampion(s, "burger"), "A2: two true stages of three is not a champion");
  s = win(s, "burger", 3);
  assert(
    isChampion(s, "burger") && championsOf(s).join() === "burger",
    "A3: all three true wins is",
  );
  let pass = fresh();
  for (let st = 1; st <= FESTIVAL_STAGES; st++) pass = withPassedByAd(pass, "festival_pass", st);
  assert(
    (festivalsOf(pass).record.burger?.cleared ?? 0) >= FESTIVAL_STAGES &&
      !isChampion(pass, "burger") &&
      ownedIds(settleMementos(pass)).length === 0,
    "A4: three ad passes write 'cleared' (the old test would say champion) but are NOT a champion and give no memento",
    festivalsOf(pass).record.burger,
  );
  let mixed = win(win(fresh(), "burger", 1), "burger", 2);
  mixed = withPassedByAd(mixed, "festival_pass", 3);
  assert(!isChampion(mixed, "burger"), "A5: two true wins and a pass on the last stage: not yet");
  mixed = win(mixed, "burger", 3);
  assert(
    isChampion(mixed, "burger") && prizePaid(mixed, "burger", 3),
    "A6: winning the passed stage for real afterwards makes the champion (the prize is paid then)",
  );
  const again = win(win(win(s, "burger", 1, 3), "burger", 2, 3), "burger", 3, 3);
  assert(
    JSON.stringify(championsOf(again)) === JSON.stringify(championsOf(s)),
    "A7: replays change nothing about who is champion",
  );
  assert(
    FESTIVAL_EVENTS.every((e) => {
      let t = fresh();
      for (let st = 1; st <= FESTIVAL_STAGES; st++) t = win(t, e.id, st);
      return isChampion(t, e.id) && championsOf(t).join() === e.id;
    }),
    "A8: each of the fifteen festivals can be won for real, one at a time",
  );
}

console.log("B. The memento, and nothing else moves");
{
  // (a new game: a save at Level 12 would also be given the "ten services" memento, which is not what this checks)
  const base = fresh();
  let won = base;
  for (let st = 1; st <= FESTIVAL_STAGES; st++) won = win(won, "burger", st);
  const given = settleMementos(won);
  assert(
    ownedIds(given).join() === "memento-champion-burger" &&
      !ownedIds(given).includes("memento-champion-championship"),
    "B1: the Burger Festival champion is given its memento, and only that one",
    ownedIds(given),
  );
  assert(settleMementos(given) === given, "B2: given once: settling again changes nothing");
  assert(
    given.credits === won.credits &&
      given.economyLedger.length === won.economyLedger.length &&
      JSON.stringify(given.business.reputation) === JSON.stringify(won.business.reputation) &&
      JSON.stringify(given.business.festivals) === JSON.stringify(won.business.festivals),
    "B3: no money, no ledger entry, no Reputation, and the festival's own record untouched",
  );
  const prizes = won.economyLedger.filter((e) => e.category === "festival-prize").length;
  assert(
    prizes === FESTIVAL_STAGES,
    "B4: the festival still paid exactly its three prizes, once each",
    prizes,
  );
  let world = base;
  for (let st = 1; st <= FESTIVAL_STAGES; st++) world = win(world, "championship", st);
  assert(
    ownedIds(settleMementos(world)).join() === "memento-champion-championship",
    "B5: the World Championship has its own memento",
  );
  const ids = MEMENTOS.filter((m) => "champion" in m.source).map((m) => m.id);
  assert(
    ids.length === 2 &&
      MEMENTOS.every(
        (m) =>
          !("champion" in m.source) ||
          FESTIVAL_EVENTS.some((e) => e.id === (m.source as { champion: string }).champion),
      ),
    "B6: two champion mementos, each on a real festival",
  );
  const names = (s: SaveData) => visibleMementos(s).map((m) => m.id);
  assert(
    !names(atLevel(fresh(), FESTIVAL_FIRST_LEVEL - 1)).includes("memento-champion-burger") &&
      names(atLevel(fresh(), FESTIVAL_FIRST_LEVEL)).includes("memento-champion-burger") &&
      !names(atLevel(fresh(), 91)).includes("memento-champion-championship") &&
      names(settleMementos(world)).includes("memento-champion-championship"),
    "B7: the Burger memento shows once the festival is open; the World Championship stays a surprise until earned",
  );
  assert(
    howToEarn(mementoOf("memento-champion-burger")!) === "Win all 3 stages of the Burger Festival",
    "B8: the how-to-earn line names the festival and the 3 stages",
    howToEarn(mementoOf("memento-champion-burger")!),
  );
}

console.log("C. The card");
{
  const c = championCelebration(["memento-champion-burger"]);
  assert(
    !!c &&
      c.kind === "champion" &&
      c.lines[0] === "Burger Festival" &&
      c.title === "Festival champion!" &&
      c.paige.length > 0,
    "C1: it names the festival and says a memento joined the Collection",
    c,
  );
  const w = championCelebration(["memento-champion-championship"]);
  assert(!!w && w.title === "World Champion!", "C2: the World Championship has its own title");
  assert(
    championCelebration(["memento-services-10", "memento-shelf-master-1", "splash-lime"]) ===
      null && championCelebration([]) === null,
    "C3: no other memento or item ever makes this card (a badge tier has its own card)",
  );
  const news = read("src/components/kc/collection/MementoNews.tsx");
  assert(
    /"champion" in m\.source/.test(news) &&
      /had\.has\(id\)/.test(news) &&
      /return null;\n}/.test(news),
    "C4: the news component only reacts to a NEWLY owned champion memento, and renders nothing itself",
  );
  assert(
    !/\b(hurry|last chance|expires|only \d+ left)\b/i.test(JSON.stringify([c, w])),
    "C5: no urgency or loss words",
  );
}

console.log("D. The customer stories");
{
  const guest = CUSTOMERS.find((c) => c.id === REGULAR_ID)!;
  const levels = STORY_LINES.map((l) => l.level);
  assert(
    levels.length === 6 &&
      new Set(levels).size === levels.length &&
      levels.every((l) => l > REGULAR_FROM_LEVEL && l < 91),
    "D1: six lines, one per level, each after her first visit and before the finale",
    levels,
  );
  const given: number[] = [];
  for (let n = 1; n <= 91; n++) if (customerStoryNote(n)) given.push(n);
  assert(
    given.join() === levels.join(),
    "D2: a line exists for exactly those levels, and for none of the other 91 - 6",
    given,
  );
  assert(
    levels.every((l) => {
      const c = regularCustomer(l);
      return (
        !!c && c.regularVisit === regularVisit(l) && regularVisit(l) === l - REGULAR_FROM_LEVEL + 1
      );
    }),
    "D3: she really is the guest of each of those levels, on visit = level - 12 (the event the line is about)",
  );
  assert(
    customerStoryNote(20) ===
      `⭐ ${guest.name} is on her 8th visit and asked for the usual table` &&
      customerStoryNote(50) === `⭐ ${guest.name} is on her 38th visit and still orders first`,
    "D4: the visit number in the text is the true one",
    [customerStoryNote(20), customerStoryNote(50)],
  );
  const ords = [1, 2, 3, 4, 8, 11, 12, 13, 21, 22, 23, 38, 101, 111].map(ordinal).join();
  assert(
    ords === "1st,2nd,3rd,4th,8th,11th,12th,13th,21st,22nd,23rd,38th,101st,111th",
    "D5: ordinals read right",
    ords,
  );
  const bad = given.filter((n) => {
    const t = customerStoryNote(n)!;
    return (
      t.length > 70 ||
      /\$|\bcoins?\b|\bcash\b|\bpay|\blevel\b|\bunlock|\bfestival\b|\branking\b|\bhype\b|\breputation\b/i.test(
        t,
      ) ||
      /\d/.test(t.replace(/\d+(st|nd|rd|th)/g, ""))
    );
  });
  assert(
    bad.length === 0,
    "D6: short, never about money, a level or anything locked, no bare numbers",
    bad,
  );
  assert(
    customerStoryNote(REGULAR_FROM_LEVEL) === null &&
      customerStoryNote(0) === null &&
      customerStoryNote(500) === null,
    "D7: nothing on her first visit (the intro note has it), nor outside the campaign",
  );
}

console.log("E. Wired, pure, no save field");
{
  const app = read("src/App.tsx");
  assert(
    /RESTAURANT_MODE && isFirstCompletion\s*\?\s*\[[\s\S]*customerStoryNote\(n\)[\s\S]*\]\s*:\s*\[\]/.test(
      app,
    ),
    "E1: the story line is added only on a level's FIRST completion (so it shows once, a replay never asks)",
  );
  assert(
    /RESTAURANT_MODE && YOUTUBE_OPENING && save \? \(\s*<MementoNews/.test(app),
    "E2: the champion card is wired in the app, YouTube build only",
  );
  const src = [
    "src/game/restaurant/customerStories.ts",
    "src/game/festival/champion.ts",
    "src/game/collection/mementoCards.ts",
  ]
    .map((f) => read(f).replace(/\/\*[\s\S]*?\*\//g, ""))
    .join("\n");
  assert(
    !/Math\.random|Date\.now|new Date|credits|economyLedger|appendLedgerEntry|addHype/.test(src),
    "E3: pure and moneyless: no random, no clock, no wallet, no ledger, no Hype",
  );
  // The three news components share one `setCelebration` with no queue (code review 2026-12-11): the rank card opens at once when the screen is calm (no timer), the badge card
  // after 500 ms, and the champion card LAST (longer wait), so two cards at the same moment never overwrite each other: the screen stops being calm when the first opens and
  // the later cards stay waiting.
  const wait = (f: string) => Number(/const CALM_MS = (\d+);/.exec(read(f))?.[1] ?? NaN);
  const mementoWait = wait("src/components/kc/collection/MementoNews.tsx");
  const rep = read("src/components/kc/ReputationNews.tsx");
  const beforeClimb = rep.slice(
    Math.max(0, rep.indexOf("onClimb(card)") - 400),
    rep.indexOf("onClimb(card)"),
  );
  assert(
    mementoWait > wait("src/components/kc/badges/BadgeNews.tsx") && !/setTimeout/.test(beforeClimb),
    "E5: the champion card waits longer than the badge card, and the rank card has no wait, so the champion card never overwrites one",
    { mementoWait },
  );
  const keys = Object.keys(DEFAULT_SAVE.business).sort().join();
  assert(
    !/champion|stories|memento/i.test(keys),
    "E4: no new field in the save's business shape (the memento is an id in collection.owned)",
  );
}

console.log(
  failures === 0
    ? "\nCHAMPION + STORIES QA: ALL PASS"
    : `\nCHAMPION + STORIES QA: ${failures} FAILED`,
);
process.exit(failures === 0 ? 0 : 1);
