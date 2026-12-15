/**
 * COLLECTION QA (YouTube build, developer 2026-12-04; checklist steps 6 and 7; src/game/collection/).
 * Cosmetic chests from Quick Cut and the cast of silly guests.
 *
 *  C  The collection: one chest a game day for a 3-star run, a stash of 3, never a repeat, seeded, all 22 findable (15 until 2026-12-06)
 *  M  No money: no credits, ledger, Reputation or stock moves through any of it
 *  S  Save: an optional nested key, an old save reads empty, a damaged one is cleaned
 *  K  The cast: original, short, ad-safe, no word that reads as another feature
 *  T  Blade trails (2026-12-06): a Masterful dish in the normal cutting earns a chest once a game day of its own; a worn trail colours the cutting
 *  A  The art (Codex pictures built by scripts/make-collection-assets.py): every picture the code names exists, small, WebP, used
 *
 * Run: npx tsx scripts/collection-qa.mts
 */
import fs from "node:fs";
import path from "node:path";
import { DEFAULT_SAVE, type SaveData } from "../src/game/SaveManager";
import { CHAOS_ICON_FILES } from "../src/game/collection/art";
import { CAST } from "../src/game/collection/cast";
import { MEMENTOS } from "../src/game/collection/mementoList";
import {
  CHESTS_KEPT,
  COLLECTION_ITEMS,
  collectionOf,
  cutLookOf,
  emptyCollection,
  nextChestItem,
  quickLookOf,
  withChestEarned,
  withChestOpened,
  canTurnUp,
  openableChests,
  withCutChestEarned,
  withEquipped,
} from "../src/game/collection/collection";

let failures = 0;
function assert(cond: boolean, msg: string, detail?: unknown) {
  console.log(
    `  ${cond ? "ok " : "FAIL"} ${msg}${cond || detail === undefined ? "" : " " + JSON.stringify(detail)}`,
  );
  if (!cond) failures++;
}
const read = (p: string) => fs.readFileSync(p, "utf8");

const fresh = (): SaveData => ({ ...DEFAULT_SAVE, business: { ...DEFAULT_SAVE.business } });
const nextDay = (s: SaveData): SaveData => ({
  ...s,
  business: {
    ...s.business,
    calendar: { ...s.business.calendar, businessDay: s.business.calendar.businessDay + 1 },
    restaurantDay: {
      ...(s.business.restaurantDay ?? { day: 1 }),
      day: (s.business.restaurantDay?.day ?? 1) + 1,
    } as SaveData["business"]["restaurantDay"],
  },
});

console.log("C. The collection");
{
  assert(
    COLLECTION_ITEMS.length === 46,
    "C1: forty-six collectibles (5 splashes, 4 belts, 4 blade trails, 3 cut sounds, 30 cards) (RULE CHANGE 2026-12-15, wave 3: twelve more guests, was thirty-four; before that twelve more on 2026-12-07, was twenty-two)",
  );
  assert(
    new Set(COLLECTION_ITEMS.map((i) => i.id)).size === 46,
    "C2: every collectible has its own id",
  );
  const s0 = fresh();
  const a = withChestEarned(s0);
  assert(
    collectionOf(a).chests === 1 && withChestEarned(a) === a,
    "C3: a 3-star run earns one chest; a second the same game day earns nothing",
  );
  let s = a;
  for (let d = 0; d < 6; d++) s = withChestEarned(nextDay(s));
  assert(
    collectionOf(s).chests === CHESTS_KEPT,
    `C4: the stash holds at most ${CHESTS_KEPT} chests`,
    collectionOf(s).chests,
  );
  assert(nextChestItem(s0) === null, "C5: no chest, no item");

  // open everything, one chest a game day: every item once, none twice, and the same on a replay
  const run = (): string[] => {
    let cur = fresh();
    const found: string[] = [];
    for (let i = 0; i < 40; i++) {
      cur = withChestEarned(nextDay(cur));
      const { save: opened, item } = withChestOpened(cur);
      cur = opened;
      if (item) found.push(item.id);
    }
    return found;
  };
  const f1 = run();
  const f2 = run();
  assert(
    f1.length === 22 && new Set(f1).size === 22,
    "C6: a chest never repeats an item; all twenty-two are found",
    f1,
  );
  assert(f1.join() === f2.join(), "C7: the picks are seeded: the same play gives the same items");
  const full = (() => {
    let cur = fresh();
    for (let i = 0; i < 40; i++) cur = withChestOpened(withChestEarned(nextDay(cur))).save;
    return cur;
  })();
  const after = withChestEarned(nextDay(full));
  assert(
    collectionOf(after).chests === 0 && collectionOf(after).owned.length === 22,
    "C8: once everything is found no more chests are earned",
  );
  const opened = withChestOpened(withChestEarned(fresh()));
  const c = collectionOf(opened.save);
  assert(
    opened.item !== null &&
      c.owned.length === 1 &&
      c.chests === 0 &&
      c.opened === 1 &&
      (opened.item.kind === "card" ||
        c.equipped[opened.item.kind as "splash" | "belt"] === opened.item.id),
    "C9: opening a chest uses it up, owns the item and switches a first splash or belt on",
    c,
  );
  const withBoth = (() => {
    let cur = fresh();
    for (let i = 0; i < 40; i++) cur = withChestOpened(withChestEarned(nextDay(cur))).save;
    return cur;
  })();
  const sp = COLLECTION_ITEMS.find((i) => i.kind === "splash" && i.id !== "splash-lime")!;
  const off = withEquipped(withBoth, "splash", null);
  const on = withEquipped(off, "splash", sp.id);
  assert(
    collectionOf(off).equipped.splash === undefined &&
      collectionOf(on).equipped.splash === sp.id &&
      withEquipped(on, "belt", sp.id) === on &&
      withEquipped(fresh(), "splash", sp.id).business.collection === undefined,
    "C10: wear or take off what you own; a wrong kind or something not owned changes nothing",
  );
  assert(
    quickLookOf(fresh()).dot === undefined &&
      typeof quickLookOf(on).dot === "number" &&
      typeof quickLookOf(withBoth).belt === "number",
    "C11: Quick Cut's look is plain until something is worn",
  );
}

console.log("M. No money, no advantage");
{
  const lib = read("src/game/collection/collection.ts").replace(/\/\*[\s\S]*?\*\//g, "");
  assert(
    !/credits|economyLedger|appendLedger|reputation|Reputation|inventory|rewarded|AD_PLACEMENT/.test(
      lib,
    ),
    "M1: the collection code never touches money, the ledger, Reputation, stock or an ad",
  );
  const s = fresh();
  let cur = s;
  for (let i = 0; i < 40; i++) cur = withChestOpened(withChestEarned(nextDay(cur))).save;
  assert(
    cur.credits === s.credits &&
      cur.economyLedger.length === s.economyLedger.length &&
      JSON.stringify(cur.business.reputation) === JSON.stringify(s.business.reputation) &&
      JSON.stringify(cur.business.inventory) === JSON.stringify(s.business.inventory),
    "M2: filling the whole book leaves the wallet, ledger, Reputation and stock exactly as they were",
  );
  const app = read("src/App.tsx");
  const at = app.indexOf("function quickCutDone");
  assert(
    /stars >= 3 \? withChestEarned\(known\)/.test(app.slice(at, at + 700)),
    "M3: only a 3-star Quick Cut run earns a chest",
  );
}

console.log("S. Save");
{
  const old = fresh();
  assert(
    old.business.collection === undefined && collectionOf(old).chests === 0,
    "S1: an old save has no collection and reads as an empty one",
  );
  const odd = {
    ...old,
    business: {
      ...old.business,
      collection: {
        v: 1,
        owned: ["splash-lime", "splash-lime", "nonsense", 7],
        chests: 99,
        opened: -4,
        earnedDay: "x",
        equipped: { splash: "belt-copper", belt: "belt-mint" },
      },
    },
  } as unknown as SaveData;
  const c = collectionOf(odd);
  assert(
    c.owned.length === 1 &&
      c.owned[0] === "splash-lime" &&
      c.chests === CHESTS_KEPT &&
      c.opened === 0 &&
      c.earnedDay === 0 &&
      c.equipped.splash === undefined &&
      c.equipped.belt === undefined,
    "S2: a damaged collection is cleaned (unknown ids dropped, counts whole and capped, only owned and right-kind items worn)",
    c,
  );
  assert(
    JSON.stringify(
      collectionOf(
        JSON.parse(
          JSON.stringify({ ...old, business: { ...old.business, collection: emptyCollection() } }),
        ),
      ),
    ) === JSON.stringify(emptyCollection()),
    "S3: it survives a JSON round trip",
  );
  const manager = read("src/game/SaveManager.ts");
  assert(
    /\.\.\.partial\.business,/.test(manager) && !/collection:/.test(manager),
    "S4: SaveManager keeps the nested key by spreading the stored business (no top-level field, no migration)",
  );
}

console.log("K. The cast");
{
  assert(
    CAST.length === 30 && new Set(CAST.map((c) => c.id)).size === 30,
    "K1: thirty characters (RULE CHANGE 2026-12-15, wave 3: twelve more, was eighteen; was six until 2026-12-07)",
  );
  assert(
    CAST.slice(0, 6).every((c) => c.arrives === 1) &&
      CAST.slice(6, 18)
        .map((c) => c.arrives)
        .join() === "4,7,10,14,18,23,28,34,41,49,58,68" &&
      CAST.slice(18)
        .map((c) => c.arrives)
        .join() === "2,3,5,6,8,12,16,21,26,31,38,45",
    "K6: the first six are there from Level 1; the second twelve arrive at their planned levels; RULE CHANGE 2026-12-15 (wave 3): twelve more, appended, arrive from Level 2 to Level 45",
  );
  {
    // every chest a Level 1 player could ever open, then the same player at the last level
    const everything = (level: number) => {
      const base = fresh();
      let s = {
        ...base,
        levelProgress: { ...base.levelProgress, highestUnlockedLevelId: `level-${level}` },
      };
      for (let i = 0; i < 80; i++) {
        s = nextDay(s);
        s = withChestOpened(withChestEarned(s)).save;
      }
      return collectionOf(s).owned.filter((id) => id.startsWith("card-")).length;
    };
    assert(
      everything(1) === 6 && everything(10) === 14 && everything(91) === 30,
      "K7: a chest never gives a guest who has not arrived (6 at Level 1, 14 at Level 10, 30 at the end; RULE CHANGE 2026-12-15, wave 3: was 6 / 9 / 18)",
      [everything(1), everything(10), everything(91)],
    );
  }
  const lines = CAST.flatMap((c) => [c.name, c.line, c.order]);
  assert(
    lines.every((t) => t.length > 0 && t.length <= 46),
    "K2: every name, line and order is a few words",
    lines.filter((t) => t.length > 46),
  );
  // words that read as another feature (task-gating-qa) or as a brand, a threat or money
  const banned =
    /\b(plate|plates|wash|washing|clean|dish|dishes|hire|buy|cash|money|coin|reward|ad|ads|kill|die|dead|blood|hate|pizza hut|disney|mario)\b|\$/i;
  assert(
    lines.every((t) => !banned.test(t)),
    "K3: no word that reads as another feature, money, a brand or anything scary",
    lines.filter((t) => banned.test(t)),
  );
  assert(
    CAST.every((c) => c.order.length > 0) && CAST.some((c) => /dragon/.test(c.order)),
    "K4: each has an absurd order as flavour text only (a card's words; no recipe or price is touched)",
  );
  const book = read("src/components/kc/collection/CollectionBook.tsx");
  assert(
    /disabled=\{!owned \|\| item\.kind === "card"\}/.test(book) &&
      book.includes("onEquip") &&
      !/credits|ledger|price|\$/.test(book.replace(/\$\{/g, "")),
    "K5: the book only shows cards and switches splashes and belts; it has no price or money",
  );
}

console.log("O. Chests that can be opened");
{
  // three chests stashed at Level 1 with a single thing left to find there
  const base = fresh();
  const reach1 = COLLECTION_ITEMS.filter((i) => canTurnUp(i, 1)).map((i) => i.id);
  const stuck = {
    ...base,
    business: {
      ...base.business,
      collection: { ...emptyCollection(), chests: 3, owned: reach1.slice(1) },
    },
  };
  const after = withChestOpened(stuck).save;
  assert(
    openableChests(stuck) === 1 && openableChests(after) === 0 && collectionOf(after).chests === 2,
    "O1: only a chest with something inside is offered; the rest stay saved",
    [openableChests(stuck), openableChests(after), collectionOf(after).chests],
  );
  // RULE CHANGE (developer 2026-12-15, wave 3): the next guest to arrive is now Noodle Ninja at Level 2 (it was Sensei Garlic at Level 4, but Noodle Ninja and Super Pepper now arrive first)
  const later = {
    ...after,
    levelProgress: { ...after.levelProgress, highestUnlockedLevelId: "level-2" },
  };
  assert(
    openableChests(later) === 1 && withChestOpened(later).item?.id === "card-noodle-ninja",
    "O2: when the next guest arrives, a saved chest can be opened and gives their card",
  );
  const ui = [
    "src/components/kc/collection/CollectionBook.tsx",
    "src/components/kc/Kitchen.tsx",
    "src/ScreensRouter.tsx",
  ];
  assert(
    ui.every((f) => read(f).includes("openableChests(") && !/\.chests/.test(read(f))),
    "O3: the book, the Kitchen tile and Quick Cut offer only openable chests",
  );
}

console.log("A. The art");
{
  const dir = "public/collection";
  const have = new Set(fs.existsSync(dir) ? fs.readdirSync(dir) : []);
  const need = [
    ...CAST.flatMap((c) => [`card-${c.id}.webp`, `card-${c.id}-wide.webp`]),
    // The cut feel's art (2026-12-06): the ingredient's six faces, the cast's 18 close-up heads, three cut-sound icons and four blade-trail icons.
    ...["idle", "ow", "wince", "happy", "golden", "dizzy"].map((n) => `face-${n}.webp`),
    ...CAST.flatMap((c) => ["hype", "wow", "wince"].map((m) => `react-${c.id}-${m}.webp`)),
    ...["bonk", "pop", "crunch"].map((n) => `sound-${n}.webp`),
    ...["ember", "mint", "ice", "rose"].map((n) => `trail-${n}.webp`),
    "card-locked.webp",
    "card-locked-wide.webp",
    "chest-closed.webp",
    "chest-open.webp",
    "chest-glow.webp",
    "chest-badge.webp",
    ...COLLECTION_ITEMS.filter(
      (i) => i.kind !== "card" && i.kind !== "trail" && i.kind !== "sound",
    ).map((i) => `${i.id}.webp`),
    ...Object.values(CHAOS_ICON_FILES).map((f) => `${f}.webp`),
    "golden-sparkle.webp",
    "star-full.webp",
    "star-empty.webp",
    "new-ribbon.webp",
    "tile-quickcut.webp",
    "tile-collection.webp",
    "book-header.webp",
    "book-header-portrait.webp",
    // The mementos (retention Batches 3-5, art 2026-12-11): one picture each, named by the list in collection/mementoList.ts
    ...MEMENTOS.map((m) => `${m.id}.webp`),
  ];
  const missing = need.filter((f) => !have.has(f));
  assert(missing.length === 0, "A1: every picture the code names is in public/collection", missing);
  const unused = [...have].filter((f) => !need.includes(f));
  assert(
    unused.length === 0,
    "A2: nothing in public/collection is unused (it only adds weight)",
    unused,
  );
  const total = [...have].reduce((n, f) => n + fs.statSync(path.join(dir, f)).size, 0);
  assert(
    total < 7 * 1024 * 1024,
    "A3: the whole collection art stays under 7 MB (RULE CHANGE 2026-12-15, wave 3: was 4 MB; twelve more guests add 2.1 MB, fetched three heads a dish and cards only in the book; before that 2.5 MB until 2026-12-07)",
    Math.round(total / 1024),
  );
  assert(
    [...have].every((f) => f.endsWith(".webp") && fs.statSync(path.join(dir, f)).size < 80 * 1024),
    "A4: every picture is a WebP under 80 KB (no Codex PNG in the build)",
  );
  const code = [
    "src/components/kc/collection/CollectionBook.tsx",
    "src/components/kc/prepRush/PrepRush.tsx",
  ]
    .map(read)
    .join("\n");
  const left = (code.match(/🎁|📖|"⭐"\.repeat|"☆"\.repeat/g) ?? []).length;
  assert(left === 0, "A5: the stars, the chest and the book are pictures now, not emoji", left);
  const kitchen = read("src/components/kc/Kitchen.tsx");
  assert(
    kitchen.includes('collectionArt("tile-quickcut")') &&
      kitchen.includes('collectionArt("tile-collection")'),
    "A6: the Kitchen's Quick Cut and Collection tiles wear their pictures",
  );
}

console.log("T. Blade trails and the Masterful dish (cut feel, plan Step 5, developer 2026-12-06)");
{
  const trails = COLLECTION_ITEMS.filter((i) => i.kind === "trail");
  assert(
    trails.length === 4 && trails.every((t) => typeof t.look?.trail === "number"),
    "T1: four blade trails, each a colour (no picture, no sound)",
  );
  const s0 = fresh();
  const dish = withCutChestEarned(s0, "Masterful");
  assert(
    collectionOf(dish).chests === 1 && collectionOf(dish).cutDay > 0,
    "T2: a Masterful dish earns a chest",
  );
  assert(
    withCutChestEarned(s0, "Clean") === s0 &&
      withCutChestEarned(s0, "Honest") === s0 &&
      withCutChestEarned(s0, "Learning") === s0,
    "T3: a dish below Masterful earns nothing",
  );
  assert(
    withCutChestEarned(dish, "Masterful") === dish,
    "T4: a second Masterful dish the same game day earns nothing",
  );
  const both = withChestEarned(dish);
  assert(
    collectionOf(both).chests === 2,
    "T5: Quick Cut's own daily chest is separate (a player who does both earns two)",
  );
  let full = fresh();
  for (let d = 0; d < 6; d++) full = withCutChestEarned(nextDay(full), "Masterful");
  assert(collectionOf(full).chests === CHESTS_KEPT, "T6: the stash still holds at most 3");
  const owned: SaveData = {
    ...s0,
    business: {
      ...s0.business,
      collection: { ...emptyCollection(), owned: ["trail-ice", "trail-rose"] },
    },
  };
  const worn = withEquipped(owned, "trail", "trail-ice");
  assert(
    cutLookOf(worn).trail === 0x6fc8ff &&
      cutLookOf(withEquipped(worn, "trail", null)).trail === undefined &&
      cutLookOf(s0).trail === undefined,
    "T7: a worn trail colours the cutting; none worn (or taken off) leaves it plain",
  );
  assert(
    withEquipped(owned, "trail", "trail-ember") === owned &&
      withEquipped(owned, "belt", "trail-ice") === owned,
    "T8: only an owned trail can be worn, and only in its own slot",
  );
  const opened = withChestOpened({
    ...dish,
    business: {
      ...dish.business,
      collection: {
        ...collectionOf(dish),
        owned: COLLECTION_ITEMS.filter((i) => i.kind !== "trail").map((i) => i.id),
      },
    },
  });
  assert(
    opened.item?.kind === "trail" && collectionOf(opened.save).equipped.trail === opened.item.id,
    "T9: the first trail found is worn at once, like a first splash or belt",
  );
  assert(
    dish.credits === s0.credits &&
      JSON.stringify(dish.economyLedger) === JSON.stringify(s0.economyLedger),
    "T10: no money, no ledger entry",
  );
  const old = {
    ...s0,
    business: {
      ...s0.business,
      collection: { v: 1, owned: [], chests: 1, opened: 0, earnedDay: 3, equipped: {} },
    },
  } as unknown as SaveData;
  const packs = COLLECTION_ITEMS.filter((i) => i.kind === "sound");
  const withPacks: SaveData = {
    ...s0,
    business: {
      ...s0.business,
      collection: { ...emptyCollection(), owned: ["sound-pop", "sound-bonk"] },
    },
  };
  const popWorn = withEquipped(withPacks, "sound", "sound-pop");
  assert(
    packs.length === 3 &&
      packs.every((p) => ["bonk", "pop", "crunch"].includes(p.look?.pack ?? "")) &&
      cutLookOf(popWorn).sound === "pop" &&
      cutLookOf(withEquipped(popWorn, "sound", null)).sound === undefined &&
      withEquipped(withPacks, "sound", "sound-crunch") === withPacks &&
      withEquipped(withPacks, "trail", "sound-pop") === withPacks,
    "T12: three cut-sound packs; only an owned one can be worn, in its own slot, and wearing one shows in the cutting's look",
  );
  assert(
    collectionOf(old).cutDay === 0 && collectionOf(old).chests === 1,
    "T11: a save from before the trails reads cleanly (no cut day yet)",
  );
}

console.log(failures ? `\nCOLLECTION QA: ${failures} FAILURE(S)` : "\nCOLLECTION QA: ALL PASS");
process.exit(failures ? 1 : 0);
