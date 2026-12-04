/**
 * COLLECTION QA (YouTube build, developer 2026-12-04; checklist steps 6 and 7; src/game/collection/).
 * Cosmetic chests from Quick Cut and the cast of silly guests.
 *
 *  C  The collection: one chest a game day for a 3-star run, a stash of 3, never a repeat, seeded, all 15 findable
 *  M  No money: no credits, ledger, Reputation or stock moves through any of it
 *  S  Save: an optional nested key, an old save reads empty, a damaged one is cleaned
 *  K  The cast: original, short, ad-safe, no word that reads as another feature
 *  A  The art (Codex pictures built by scripts/make-collection-assets.py): every picture the code names exists, small, WebP, used
 *
 * Run: npx tsx scripts/collection-qa.mts
 */
import fs from "node:fs";
import path from "node:path";
import { DEFAULT_SAVE, type SaveData } from "../src/game/SaveManager";
import { CHAOS_ICON_FILES } from "../src/game/collection/art";
import { CAST } from "../src/game/collection/cast";
import {
  CHESTS_KEPT,
  COLLECTION_ITEMS,
  collectionOf,
  emptyCollection,
  nextChestItem,
  quickLookOf,
  withChestEarned,
  withChestOpened,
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
  assert(COLLECTION_ITEMS.length === 15, "C1: fifteen collectibles (5 splashes, 4 belts, 6 cards)");
  assert(
    new Set(COLLECTION_ITEMS.map((i) => i.id)).size === 15,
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
    f1.length === 15 && new Set(f1).size === 15,
    "C6: a chest never repeats an item; all fifteen are found",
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
    collectionOf(after).chests === 0 && collectionOf(after).owned.length === 15,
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
  assert(CAST.length === 6 && new Set(CAST.map((c) => c.id)).size === 6, "K1: six characters");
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

console.log("A. The art");
{
  const dir = "public/collection";
  const have = new Set(fs.existsSync(dir) ? fs.readdirSync(dir) : []);
  const need = [
    ...CAST.flatMap((c) => [`card-${c.id}.webp`, `card-${c.id}-wide.webp`]),
    "card-locked.webp",
    "card-locked-wide.webp",
    "chest-closed.webp",
    "chest-open.webp",
    "chest-glow.webp",
    "chest-badge.webp",
    ...COLLECTION_ITEMS.filter((i) => i.kind !== "card").map((i) => `${i.id}.webp`),
    ...Object.values(CHAOS_ICON_FILES).map((f) => `${f}.webp`),
    "golden-sparkle.webp",
    "star-full.webp",
    "star-empty.webp",
    "new-ribbon.webp",
    "tile-quickcut.webp",
    "tile-collection.webp",
    "book-header.webp",
    "book-header-portrait.webp",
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
    total < 1.5 * 1024 * 1024,
    "A3: the whole collection art stays under 1.5 MB",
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

console.log(failures ? `\nCOLLECTION QA: ${failures} FAILURE(S)` : "\nCOLLECTION QA: ALL PASS");
process.exit(failures ? 1 : 0);
