/**
 * COLLECTION QA (YouTube build; src/game/collection/): the guest cards and the mementos.
 *
 * RULE CHANGE (developer 2026-12-18, "remove the quick cut from the entire game and all these collection shits"): the juice splashes, belt themes, blade trails,
 * cut-sound packs, their pictures and Quick Cut's own chest are gone. The suite now holds the collection to CARDS AND MEMENTOS ONLY: the old checks for
 * wearing cosmetics (C10, C11, K5's switches, T1, T7-T9, T12) went with the feature, and new ones (C10, K5, S5, T7) check that nothing of it is left.
 *
 *  C  The collection: one chest a game day for a Masterful dish, a stash of 3, never a repeat, seeded, all 30 cards findable
 *  M  No money: no credits, ledger, Reputation or stock moves through any of it
 *  S  Save: an optional nested key, an old save reads empty, a damaged one is cleaned, one with removed cosmetics still loads
 *  K  The cast: original, short, ad-safe, no word that reads as another feature
 *  T  The Masterful dish: the only way to earn a chest
 *  A  The art: every picture the code names exists, small, WebP, used
 *
 * Run: npx tsx scripts/collection-qa.mts
 */
import fs from "node:fs";
import path from "node:path";
import { DEFAULT_SAVE, type SaveData } from "../src/game/SaveManager";
import { CAST } from "../src/game/collection/cast";
import { MEMENTOS } from "../src/game/collection/mementoList";
import {
  CHESTS_KEPT,
  COLLECTION_ITEMS,
  collectionOf,
  cutLookOf,
  emptyCollection,
  nextChestItem,
  withChestOpened,
  canTurnUp,
  openableChests,
  withCutChestEarned,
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
const atLevel = (s: SaveData, level: number): SaveData => ({
  ...s,
  levelProgress: { ...s.levelProgress, highestUnlockedLevelId: `level-${level}` },
});
const earn = (s: SaveData): SaveData => withCutChestEarned(s, "Masterful");
/** A player at `level` who plays 40 game days, a Masterful dish and a chest opened each day. */
const playOut = (level: number): { save: SaveData; found: string[] } => {
  let cur = atLevel(fresh(), level);
  const found: string[] = [];
  for (let i = 0; i < 40; i++) {
    const { save, item } = withChestOpened(earn(nextDay(cur)));
    cur = save;
    if (item) found.push(item.id);
  }
  return { save: cur, found };
};

console.log("C. The collection");
{
  assert(
    COLLECTION_ITEMS.length === 30 && COLLECTION_ITEMS.every((i) => i.kind === "card"),
    "C1: thirty collectibles, all guest cards (RULE CHANGE 2026-12-18: was 46 with splashes, belts, trails and sound packs)",
  );
  assert(
    new Set(COLLECTION_ITEMS.map((i) => i.id)).size === 30,
    "C2: every collectible has its own id",
  );
  const s0 = fresh();
  const a = earn(s0);
  assert(
    collectionOf(a).chests === 1 && earn(a) === a,
    "C3: a Masterful dish earns one chest; a second the same game day earns nothing",
  );
  let s = a;
  for (let d = 0; d < 6; d++) s = earn(nextDay(s));
  assert(
    collectionOf(s).chests === CHESTS_KEPT,
    `C4: the stash holds at most ${CHESTS_KEPT} chests`,
    collectionOf(s).chests,
  );
  assert(nextChestItem(s0) === null, "C5: no chest, no item");

  const f1 = playOut(91);
  assert(
    f1.found.length === 30 && new Set(f1.found).size === 30,
    "C6: a chest never repeats a card; all thirty are found",
    f1.found,
  );
  assert(
    f1.found.join() === playOut(91).found.join(),
    "C7: the picks are seeded: the same play gives the same cards",
  );
  const after = earn(nextDay(f1.save));
  assert(
    collectionOf(after).chests === 0 && collectionOf(after).owned.length === 30,
    "C8: once everything is found no more chests are earned",
  );
  const opened = withChestOpened(earn(fresh()));
  const c = collectionOf(opened.save);
  assert(
    opened.item?.kind === "card" && c.owned.length === 1 && c.chests === 0 && c.opened === 1,
    "C9: opening a chest uses it up and owns the card",
    c,
  );
  assert(
    !("equipped" in c) && !("earnedDay" in c),
    "C10: nothing is worn and there is no second kind of chest (RULE CHANGE 2026-12-18)",
    c,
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
  for (let i = 0; i < 40; i++) cur = withChestOpened(earn(nextDay(cur))).save;
  assert(
    cur.credits === s.credits &&
      cur.economyLedger.length === s.economyLedger.length &&
      JSON.stringify(cur.business.reputation) === JSON.stringify(s.business.reputation) &&
      JSON.stringify(cur.business.inventory) === JSON.stringify(s.business.inventory),
    "M2: filling the whole book leaves the wallet, ledger, Reputation and stock exactly as they were",
  );
  const app = read("src/App.tsx");
  assert(
    /withCutChestEarned\(/.test(app) && !/withChestEarned\(|quickCutDone/.test(app),
    "M3: the app gives a chest only through the Masterful dish (RULE CHANGE 2026-12-18: the 3-star Quick Cut is gone)",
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
    c.owned.length === 0 && c.chests === CHESTS_KEPT && c.opened === 0 && c.cutDay === 0,
    "S2: a damaged collection is cleaned (unknown and removed ids dropped, counts whole and capped)",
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
  const before = {
    ...old,
    business: {
      ...old.business,
      quickCut: { best: 900, streak: 4 },
      collection: {
        v: 1,
        owned: ["splash-lime", "card-sir-slice", "trail-ice", "sound-pop", "belt-mint"],
        chests: 2,
        opened: 5,
        earnedDay: 7,
        cutDay: 8,
        equipped: { splash: "splash-lime", trail: "trail-ice" },
      },
    },
  } as unknown as SaveData;
  const kept = collectionOf(before);
  const next = withChestOpened(before).save;
  assert(
    kept.owned.join() === "card-sir-slice" &&
      kept.chests === 2 &&
      kept.opened === 5 &&
      kept.cutDay === 8 &&
      (next.business as { quickCut?: { best: number } }).quickCut?.best === 900,
    "S5: a save from the Quick Cut build keeps its cards and chests; the removed cosmetics are not read, and nothing else of the save is dropped",
    kept,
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
    const everything = (level: number) =>
      collectionOf(playOut(level).save).owned.filter((id) => id.startsWith("card-")).length;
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
    !/onEquip|splash|belt|trail|Quick Cut|quick-cut|soundPack/i.test(book) &&
      !/credits|ledger|price|\$/.test(book.replace(/\$\{/g, "")),
    "K5: the book shows cards and mementos only; nothing to wear, no Quick Cut, no price or money",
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
  const ui = ["src/components/kc/collection/CollectionBook.tsx", "src/components/kc/Kitchen.tsx"];
  assert(
    ui.every((f) => read(f).includes("openableChests(") && !/\.chests/.test(read(f))),
    "O3: the book and the Kitchen tile offer only openable chests",
  );
}

console.log("A. The art");
{
  const dir = "public/collection";
  const have = new Set(fs.existsSync(dir) ? fs.readdirSync(dir) : []);
  const need = [
    ...CAST.flatMap((c) => [`card-${c.id}.webp`, `card-${c.id}-wide.webp`]),
    // The cut feel's art (2026-12-06): the ingredient's six faces and the cast's close-up heads.
    ...["idle", "ow", "wince", "happy", "golden", "dizzy"].map((n) => `face-${n}.webp`),
    ...CAST.flatMap((c) => ["hype", "wow", "wince"].map((m) => `react-${c.id}-${m}.webp`)),
    "card-locked.webp",
    "card-locked-wide.webp",
    "chest-badge.webp",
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
  const code = read("src/components/kc/collection/CollectionBook.tsx");
  const left = (code.match(/🎁|📖|"⭐"\.repeat|"☆"\.repeat/g) ?? []).length;
  assert(left === 0, "A5: the chest and the book are pictures, not emoji", left);
  assert(
    read("src/components/kc/Kitchen.tsx").includes('collectionArt("tile-collection")'),
    "A6: the Kitchen's Collection tile wears its picture",
  );
}

console.log("T. The Masterful dish (cut feel, plan Step 5, developer 2026-12-06)");
{
  const s0 = fresh();
  const dish = earn(s0);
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
  assert(earn(dish) === dish, "T4: a second Masterful dish the same game day earns nothing");
  let full = fresh();
  for (let d = 0; d < 6; d++) full = earn(nextDay(full));
  assert(collectionOf(full).chests === CHESTS_KEPT, "T6: the stash still holds at most 3");
  const scene = read("src/game/scenes/PreparationScene.ts");
  assert(
    Object.keys(cutLookOf(s0)).join() === "reach" &&
      !/trailColor|soundPack|playCutPack/.test(scene),
    "T7: the cutting reads only who of the cast has arrived; no blade trail or sound pack is left (RULE CHANGE 2026-12-18)",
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
  assert(
    collectionOf(old).cutDay === 0 && collectionOf(old).chests === 1,
    "T11: a save from before the trails reads cleanly (no cut day yet)",
  );
}

console.log(failures ? `\nCOLLECTION QA: ${failures} FAILURE(S)` : "\nCOLLECTION QA: ALL PASS");
process.exit(failures ? 1 : 0);
