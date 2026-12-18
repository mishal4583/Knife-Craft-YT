/**
 * COLLECTION MEMENTOS QA (retention roadmap Batch 4, developer 2026-12-11). What must hold:
 *   A  the list: every memento has ONE stated source that exists (a real badge and tier, or a number of services), no id clashes with a chest item;
 *   B  settling gives exactly what is reached, once, in a stable order, and returns the same save when nothing is new (nothing is written);
 *   C  no money, no ledger entry, no Reputation, no chest, no equipped change: a memento is a keepsake;
 *   D  the chest is untouched: it never holds a memento, and the item the next chest holds does not change when a memento is given;
 *   E  saves: an old Quick Cut save keeps every item and choice; an unknown id is dropped; a rolled-forward save reads;
 *   F  the Book shows only what the player's level has opened (no spoiler of a locked game), with a plain "how to earn" for each;
 *   G  every memento can be earned, end to end through the badges, and the app wires it for the YouTube build only.
 *
 * RULE CHANGE note (developer 2026-12-11, "the Collection Book becomes part of the normal game", D6): the Book's tile has no level condition on this build
 * (it is on the Kitchen from the first service), so there is nothing to unlock at Level 5; this suite proves what a Level 5 player sees instead.
 *
 * Run: npx tsx scripts/mementos-qa.mts
 */
import fs from "node:fs";
import path from "node:path";
import { DEFAULT_SAVE, type SaveData } from "../src/game/SaveManager";
import {
  COLLECTION_ITEMS,
  collectionOf,
  emptyCollection,
  missingItems,
  nextChestItem,
  openableChests,
  withChestOpened,
} from "../src/game/collection/collection";
import { MEMENTOS, mementoOf } from "../src/game/collection/mementoList";
import {
  howToEarn,
  mementosOwned,
  reached,
  settleMementos,
  visibleMementos,
} from "../src/game/collection/mementos";
import { BADGES, badgeById, settleBadges } from "../src/game/progression/skillBadges";
import { MASTERY_TIER_NAMES } from "../src/game/progression/miniGameMastery";
import { applyFestivalResult } from "../src/game/festival/rewards";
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
const atLevel = (s: SaveData, level: number): SaveData => ({
  ...s,
  levelProgress: {
    ...s.levelProgress,
    currentLevelId: `level-${level}`,
    highestUnlockedLevelId: `level-${level}`,
    completedLevelIds: Array.from({ length: Math.max(0, level - 1) }, (_, i) => `level-${i + 1}`),
  },
});
const withTier = (s: SaveData, badge: string, tier: number): SaveData => ({
  ...s,
  business: {
    ...s.business,
    badges: {
      ...(s.business.badges ?? {
        v: 1,
        n: {},
        flow: { day: 0, cut: false, sort: false, clean: false, counted: false },
        run: 0,
        pins: [],
      }),
      got: { ...(s.business.badges?.got ?? {}), [badge]: tier },
    },
  },
});
const ids = (s: SaveData) => collectionOf(s).owned;

console.log("A. The list");
{
  assert(
    new Set(MEMENTOS.map((m) => m.id)).size === MEMENTOS.length &&
      new Set(MEMENTOS.map((m) => m.name)).size === MEMENTOS.length,
    "A1: every memento has its own id and name",
  );
  assert(
    !MEMENTOS.some((m) => COLLECTION_ITEMS.some((i) => i.id === m.id)),
    "A2: no id clashes with a chest item",
  );
  const mastery = MEMENTOS.filter((m) => "badge" in m.source);
  assert(
    mastery.length === 21 &&
      mastery.every((m) => {
        const s = m.source as { badge: string; tier: number };
        const b = badgeById(s.badge);
        return (
          !!b &&
          b.tiers.length === 3 &&
          b.tiers[s.tier - 1] !== undefined &&
          m.name === `${b.name} · ${MASTERY_TIER_NAMES[s.tier - 1]}`
        );
      }),
    "A3: 21 mastery mementos (7 badges x 3 tiers), each on a real badge tier and named after it",
  );
  const services = MEMENTOS.flatMap((m) => ("services" in m.source ? [m.source.services] : []));
  assert(
    services.length === 5 &&
      services.every((n, i) => i === 0 || n > services[i - 1]!) &&
      Math.max(...services) === 91,
    "A4: five journey mementos on rising service counts, the last at the end of the 91 services",
    services,
  );
  assert(
    MEMENTOS.every((m) => m.icon.length > 0 && mementoOf(m.id) === m) &&
      MEMENTOS.every(
        (m) => !BADGES.some((b) => b.hidden && "badge" in m.source && b.id === m.source.badge),
      ),
    "A5: every memento has an icon, and none is on a hidden badge (a hidden badge says nothing until earned)",
  );
}

console.log("B. Settling");
{
  const s0 = fresh();
  assert(settleMementos(s0) === s0, "B1: a fresh save: the same object back, nothing written");
  const s1 = settleMementos(withTier(atLevel(fresh(), 6), "fridge-sort-master", 2));
  assert(
    ids(s1).join() === "memento-fridge-sort-master-1,memento-fridge-sort-master-2",
    "B2: two tiers earned give exactly those two mementos, tier order",
    ids(s1),
  );
  assert(settleMementos(s1) === s1, "B3: settling again gives nothing again and writes nothing");
  const s2 = settleMementos(atLevel(fresh(), 27));
  assert(
    ids(s2).join() === "memento-services-10,memento-services-25",
    "B4: 26 services finished: ten and twenty-five, not fifty",
    ids(s2),
  );
  const s3 = settleMementos(withTier(s2, "shelf-master", 1));
  assert(
    ids(s3).join() === "memento-services-10,memento-services-25,memento-shelf-master-1",
    "B5: the order is the order they were given (earlier ones keep their place)",
    ids(s3),
  );
  const lost = settleMementos(withTier(s3, "shelf-master", 0));
  assert(
    ids(lost).includes("memento-shelf-master-1"),
    "B6: a memento is kept when the badge number falls",
  );
  assert(
    MEMENTOS.every((m) => reached(fresh(), m) === false),
    "B7: nothing is reached by a new game",
  );
}

console.log("C. A keepsake: nothing else moves");
{
  const before = withTier(atLevel(fresh(), 30), "fridge-sort-master", 3);
  const after = settleMementos(before);
  const a = collectionOf(before);
  const b = collectionOf(after);
  assert(
    after.credits === before.credits &&
      after.economyLedger.length === before.economyLedger.length &&
      JSON.stringify(after.inventory) === JSON.stringify(before.inventory) &&
      JSON.stringify(after.business.reputation) === JSON.stringify(before.business.reputation),
    "C1: no money, no ledger entry, no stock, no Reputation",
  );
  assert(
    b.chests === a.chests &&
      b.opened === a.opened &&
      b.earnedDay === a.earnedDay &&
      b.cutDay === a.cutDay &&
      JSON.stringify(b.equipped) === JSON.stringify(a.equipped),
    "C2: no chest, no day marker, nothing equipped",
  );
  assert(
    JSON.stringify({ ...after.business, collection: undefined }) ===
      JSON.stringify({ ...before.business, collection: undefined }),
    "C3: nothing else of the business changes (only the collection's owned ids)",
  );
}

console.log("D. The chest is untouched");
{
  let s = fresh();
  s = {
    ...s,
    business: {
      ...s.business,
      collection: { ...emptyCollection(), chests: 3, opened: 2, owned: ["splash-lime"] },
    },
  };
  s = atLevel(s, 30);
  const next = nextChestItem(s)?.id;
  const given = settleMementos(withTier(s, "fridge-sort-master", 3));
  assert(
    next !== undefined && nextChestItem(given)?.id === next,
    "D1: giving mementos does not change the item the next chest holds",
    [next, nextChestItem(given)?.id],
  );
  assert(
    missingItems(collectionOf(given), 30).every((i) => !mementoOf(i.id)) &&
      openableChests(given) === openableChests(s),
    "D2: a memento is never 'missing' for a chest, and the openable chests do not change",
  );
  let cur = given;
  const found: string[] = [];
  for (let i = 0; i < 40; i++) {
    const r = withChestOpened(cur);
    if (!r.item) break;
    found.push(r.item.id);
    cur = r.save;
  }
  assert(
    found.length > 0 && found.every((id) => !mementoOf(id)),
    "D3: opening every chest only ever finds chest items",
    found.length,
  );
}

console.log("E. Saves");
{
  const old = fresh();
  const oldSave: SaveData = {
    ...old,
    business: {
      ...old.business,
      collection: {
        ...emptyCollection(),
        // RULE CHANGE (developer 2026-12-18): the splashes, belts and trails are gone; an old save that owns them keeps its cards and chests
        owned: ["splash-lime", "card-sir-slice", "trail-ice"],
        opened: 3,
        chests: 1,
      },
    },
  };
  const c = collectionOf(settleMementos(atLevel(oldSave, 12)));
  assert(
    c.owned[0] === "card-sir-slice" &&
      !c.owned.some((id) => /^(splash|belt|trail|sound)-/.test(id)) &&
      c.opened === 3 &&
      c.chests === 1 &&
      c.owned.includes("memento-services-10"),
    "E1: an old Quick Cut save keeps its cards and chests (removed cosmetics are not read), and is given the services it already finished",
    c,
  );
  const odd = collectionOf({
    ...fresh(),
    business: {
      ...fresh().business,
      collection: {
        ...emptyCollection(),
        owned: [
          "memento-services-10",
          "memento-from-the-future",
          "card-sir-slice",
          "memento-services-10",
        ],
      },
    },
  });
  assert(
    odd.owned.join() === "memento-services-10,card-sir-slice",
    "E2: an unknown id is dropped, a repeated one kept once",
    odd.owned,
  );
  assert(
    collectionOf(fresh()).owned.length === 0 && mementosOwned(fresh()).length === 0,
    "E3: a save with no collection reads as empty",
  );
}

console.log("F. What the Book shows");
{
  const names = (s: SaveData) => visibleMementos(s).map((m) => m.id);
  const l1 = names(atLevel(fresh(), 1));
  assert(
    l1.length === 5 && l1.every((id) => id.startsWith("memento-services-")),
    "F1: at the very start only the journey steps show (no game is open yet)",
    l1,
  );
  const l5 = names(atLevel(fresh(), 5));
  assert(
    l5.some((id) => id.startsWith("memento-shelf-master")) &&
      l5.some((id) => id.startsWith("memento-delivery-master")) &&
      l5.some((id) => id.startsWith("memento-fridge-sort-master")) &&
      !l5.some((id) => /sauce-master|freshness-master|parking-master|game-master/.test(id)),
    "F2: a Level 5 player sees the three open games' mementos, and nothing of the games still locked",
    l5,
  );
  const l30 = visibleMementos(atLevel(fresh(), 30));
  // RULE CHANGE (Batch 5, 2026-12-11): the World Championship memento is a surprise: it shows only once earned, so with every game open all but it show
  assert(
    l30.length === MEMENTOS.length - 1 &&
      !l30.some((m) => m.id === "memento-champion-championship"),
    "F3: with every game open, every memento shows except the World Championship's (a surprise until earned)",
    l30.length,
  );
  const owned = settleMementos(withTier(atLevel(fresh(), 1), "parking-master", 1));
  assert(
    names(owned).includes("memento-parking-master-1"),
    "F4: an owned memento always shows, even if its game were locked again",
  );
  const bad = MEMENTOS.filter((m) => {
    const h = howToEarn(m);
    return (
      !h || h.length > 48 || /level\s*\d/i.test(h) || /\b(hurry|last chance|expires)\b/i.test(h)
    );
  }).map((m) => `${m.id}: ${howToEarn(m)}`);
  assert(
    bad.length === 0,
    "F5: every 'how to earn' is plain, short, and has no level number or urgency",
    bad,
  );
  const book = read("src/components/kc/collection/CollectionBook.tsx");
  assert(
    /visibleMementos\(save\)/.test(book) &&
      /data-testid="collection-mementos"/.test(book) &&
      /Not earned yet/.test(book),
    "F6: the Book shows the visible mementos, the unearned as a silhouette with their how-to-earn line",
  );
}

console.log("H. Pictures");
{
  const missing = MEMENTOS.filter(
    (m) => !fs.existsSync(path.join(root, "public/collection", `${m.id}.webp`)),
  ).map((m) => m.id);
  assert(
    missing.length === 0,
    "H1: every memento has its painted picture in public/collection",
    missing,
  );
  const book = read("src/components/kc/collection/CollectionBook.tsx");
  assert(
    /mementoArt\(m\.id\)/.test(book) && !/\{m\.icon\}/.test(book),
    "H2: the Book draws the picture, not the emoji (the emoji stays only as the data's fallback)",
  );
  const card = read("src/game/collection/mementoCards.ts");
  assert(/kind: "memento"/.test(card), "H3: the champion card carries the memento's picture");
  const own = BADGES.filter((b) =>
    ["shelf", "delivery", "fridge-sort", "sauce", "freshness", "parking", "game"].some(
      (n) => b.id === `${n}-master`,
    ),
  );
  assert(
    own.length === 7 &&
      own.every(
        (b) =>
          b.emblem === b.id &&
          fs.existsSync(path.join(root, `public/badges/emblem-${b.emblem}.webp`)),
      ),
    "H4: each of the seven mastery badges wears its OWN emblem (none borrowed)",
    own.map((b) => b.emblem),
  );
}

console.log("G. Every memento can be earned; the app wires it");
{
  const bad: string[] = [];
  for (const m of MEMENTOS) {
    let s = atLevel(fresh(), 30);
    if ("badge" in m.source) s = withTier(s, m.source.badge, m.source.tier);
    else if ("champion" in m.source) {
      // won for real, stage by stage (an ad's pass would not count: see champion-stories-qa)
      s = fresh();
      for (let stage = 1; stage <= 3; stage++)
        s = applyFestivalResult(s, m.source.champion, {
          score: 500,
          stars: 2,
          won: true,
          stage,
        }).save;
    } else s = atLevel(fresh(), m.source.services + 1);
    if (!ids(settleMementos(s)).includes(m.id)) bad.push(m.id);
  }
  assert(bad.length === 0, "G1: each memento is given once its source is reached", bad);
  // end to end through the real badge: five perfect Fridge Sort rounds -> Sous Chef -> two mementos
  const real = settleMementos(
    settleBadges(
      atLevel(
        {
          ...fresh(),
          business: {
            ...fresh().business,
            fridgeSort: { ...(fresh().business.fridgeSort ?? {}), perfect: 5 },
          },
        },
        8,
      ),
    ).save,
  );
  assert(
    ids(real)
      .filter((id) => id.startsWith("memento-fridge-sort-master"))
      .join() === "memento-fridge-sort-master-1,memento-fridge-sort-master-2",
    "G2: five three-star Fridge Sort rounds, through the real badge, give Apprentice and Sous Chef mementos",
    ids(real),
  );
  const app = read("src/App.tsx");
  assert(
    /settleMementos\(badged\)/.test(app) &&
      /RESTAURANT_MODE && YOUTUBE_OPENING \? settleMementos/.test(app),
    "G3: the app settles them in the one save funnel, on the YouTube build only",
  );
  const src = read("src/game/collection/mementos.ts") + read("src/game/collection/mementoList.ts");
  assert(
    !/Math\.random|Date\.now|new Date|credits|economyLedger|withBadgeReputation/.test(
      src.replace(/\/\*[\s\S]*?\*\//g, ""),
    ),
    "G4: pure and moneyless: no random, no clock, no wallet, no ledger, no Reputation call",
  );
}

console.log(failures === 0 ? "\nMEMENTOS QA: ALL PASS" : `\nMEMENTOS QA: ${failures} FAILED`);
process.exit(failures === 0 ? 0 : 1);
