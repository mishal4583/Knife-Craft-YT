/**
 * STOCKROOM SORT QA (developer 2026-11-06): the rules of the "Stock the shelves" mini-game, business/stockroomSort.ts.
 *   A  it opens at Level 6 (the first shopping list; was 10) and has five tiers
 *   B  the crate: only real supplies, one line each, sets of three by packs bought, a cap, a new seed for a new delivery, look-alikes wait
 *   C  the board: legal moves, three alike pop, hidden rows slide forward, locks open, no triple at the start, sizes by tier
 *   D  every dealt board is proven solvable (thousands of seeds per tier), deterministic, and replayable from its solution
 *   E  the clock, points, combo and stars
 *   F  finishing a board: the stocked sets leave the crate, best / stars / badges / Hype, practice changes nothing, the Prep Cook gives nothing
 *   G  it NEVER touches money or stock: credits, inventory, supplies and the ledger are identical before and after
 *   H  saves: old saves, garbage and a JSON round trip
 *   I  no randomness and no wallet in the rules file
 *   J  wiring: the purchase commit, the chips, the screen, the news line, the art files
 * Prints a line per check and exits 1 on any failure.
 */
import fs from "node:fs";
import path from "node:path";
import { DEFAULT_SAVE, type SaveData } from "../src/game/SaveManager.ts";
import { SUPPLY_CATALOG } from "../src/game/business/businessSupplies.ts";
import { secondFloorOf } from "../src/game/restaurant/secondFloor.ts";
import { HYPE_BY_STARS } from "../src/game/business/fridgeSort.ts";
import { hasNewsToShow, restaurantNewsAt } from "../src/game/restaurant/restaurantNews.ts";
import {
  COMBO_MAX,
  LOOKALIKES,
  MAX_BADGES,
  MAX_CUBBIES,
  MAX_SETS_PER_LINE,
  STAR_AT,
  STOCKROOM_FIRST_LEVEL,
  TIERS,
  wideColumnChoices,
  addToSupplyCrate,
  applyMove,
  autoStock,
  badgesOf,
  boardsFor,
  boardsLeft,
  comboMultiplier,
  dealBoard,
  finishRound,
  isCleared,
  isStockroomOpen,
  legalMoves,
  packSets,
  piecesLeft,
  pointsFor,
  practiceShelf,
  progressOf,
  roundFor,
  scoreBoard,
  setsFor,
  setsWaiting,
  starsFor,
  stockroomSortOf,
  tierAt,
  timeLimitMs,
  type Board,
  type Cubby,
  type Piece,
} from "../src/game/business/stockroomSort.ts";

const ROOT = path.resolve(import.meta.dirname, "..");
let failures = 0;
function assert(cond: unknown, msg: string, detail?: unknown) {
  console.log(`  ${cond ? "ok " : "FAIL"} ${msg}`);
  if (!cond) {
    failures++;
    if (detail !== undefined) console.log("       ", JSON.stringify(detail));
  }
}
const fresh = (): SaveData => ({ ...structuredClone(DEFAULT_SAVE), credits: 123_456 });
const ids = SUPPLY_CATALOG.map((s) => s.id);
const buy = (save: SaveData, lines: [string, number][], level = 20) =>
  addToSupplyCrate(
    save,
    lines.map(([id, packs]) => ({ id, packs })),
    level,
  );
const P = (id: string, uid: number): Piece => ({ id, uid });
const cub = (front: (Piece | null)[], back: Piece[] = [], lockAt = 0): Cubby => ({
  front: [...front, null, null, null].slice(0, 3) as (Piece | null)[],
  back,
  lockAt,
});

console.log("A. When it opens");
{
  // RULE CHANGE (developer 2026-11-28, maximum engagement early): it opens at Level 2 (was 6). The tiers below are unchanged.
  assert(STOCKROOM_FIRST_LEVEL === 2, "A1: it opens at Level 2, right after the first level");
  assert(
    !isStockroomOpen(1) && isStockroomOpen(2) && isStockroomOpen(150),
    "A2: closed at Level 1, open from Level 2",
  );
  const s = fresh();
  assert(
    addToSupplyCrate(s, [{ id: ids[0]!, packs: 1 }], 1) === s && roundFor(s, 1) === null,
    "A3: below Level 2 nothing is put on the crate",
  );
  // RULE CHANGE (developer 2026-12-10: "currently the easiest and slowest levels look same ... as the game gradually progress increase the number of rows
  // and columns and reduce the time available"): the cabinet GROWS, 6 / 8 / 10 / 12 / 12 cubbies (it was twelve at every level since 2026-11-29), so a board holds
  // 4 / 6 / 9 / 12 / 12 sets (was 10 / 10 / 11 / 12 / 12), and the clock tightens a step more at the top: x2 / 1.6 / 1.3 / 1 / 0.9 (was 2 / 1.6 / 1.3 / 1.1 / 1).
  // RULE CHANGE (developer 2026-12-15, bug document "Stock the shelves: make the shelf big ... extra items hidden behind and coming forward", answer "don't add
  // columns, add rows"): the cabinet starts BIGGER, 8 / 10 / 12 / 12 / 12 cubbies (4 / 5 / 6 / 6 / 6 rows on a phone, still two across; it was 6 / 8 / 10 / 12 / 12 and 3 / 4 / 5 / 6 / 6
  // rows), so a plain shelf holds 6 / 9 / 10 / 12 / 12 sets (was 4 / 6 / 9 / 12 / 12) and a run 12 / 16 / 18 / 22 / 20 sets (was 8 / 12 / 18 / 22 / 20); goods stand hidden
  // behind a cubby from the second tier on (depth 0 / 1 / 1 / 1 / 2, was 0 / 0 / 0 / 1 / 2). The clock and hints are unchanged.
  assert(
    TIERS.map((t) => t.from).join() === "6,19,31,44,74" &&
      TIERS.map((t) => t.cubbies).join() === "8,10,12,12,12" &&
      TIERS.map((t) => t.maxSets).join() === "6,9,10,12,12" &&
      // RULE CHANGE (developer 2026-12-10: "let the sorted items bring the unsorted items from behind"): a run holds up to twice the filled cubbies
      TIERS.map((t) => t.runSets).join() === "12,16,18,22,20" &&
      TIERS.map((t) => t.timeFactor).join() === "2,1.6,1.3,1,0.9" &&
      TIERS.map((t) => t.hint).join() === "always,always,after-miss,never,never",
    "A4: five tiers: a cabinet of 8 / 10 / 12 / 12 / 12 cubbies holding 6 / 9 / 10 / 12 / 12 sets, clock x2 / 1.6 / 1.3 / 1 / 0.9, hints fade out",
  );
  assert(
    TIERS.every(
      (t, i) =>
        t.cubbies <= MAX_CUBBIES &&
        t.cubbies >= (i === 0 ? 0 : TIERS[i - 1]!.cubbies) &&
        t.maxSets === t.cubbies - t.spare - t.locks + t.depth &&
        // every filled cubby can hide one row behind its front one: a run is twice the filled cubbies, never fewer than the plain shelf
        t.runSets === 2 * (t.cubbies - t.spare - t.locks) &&
        t.runSets >= t.maxSets &&
        // a phone shows two across: its rows are 4 / 5 / 6 / 6 / 6 (RULE CHANGE 2026-12-15, was 3 / 4 / 5 / 6 / 6)
        Math.ceil(t.cubbies / 2) === [4, 5, 6, 6, 6][i],
    ) && TIERS[0]!.cubbies < TIERS[4]!.cubbies,
    "A4b: the cabinet never shrinks as the tiers rise; a plain shelf = cubbies - free - locked + hidden rows, a run (runSets) = twice the filled cubbies; a phone's rows are 4 / 5 / 6 / 6 / 6",
  );
  assert(
    wideColumnChoices(6).join() === "3,2" &&
      wideColumnChoices(8).join() === "4,2" &&
      wideColumnChoices(10).join() === "5,2" &&
      wideColumnChoices(12).join() === "4,3,2" &&
      wideColumnChoices(5).join() === "2" &&
      wideColumnChoices(9).join() === "3,2" &&
      [4, 5, 6, 7, 8, 9, 10, 11, 12].every((n) =>
        wideColumnChoices(n).every(
          (c) => c === 2 || (n % c === 0 && n / c >= 2 && c >= 2 && c <= 5),
        ),
      ),
    "A4c: a wide window's columns: 6 = 3 x 2, 8 = 4 x 2, 10 = 5 x 2, 12 = 4 x 3, never an empty place (two across is always the last choice)",
  );
  assert(
    tierAt(6).from === 6 &&
      tierAt(18).from === 6 &&
      tierAt(19).from === 19 &&
      tierAt(43).from === 31 &&
      tierAt(500).from === 74,
    "A5: tierAt picks the last tier reached",
  );
  assert(
    // Changed 2026-11-13 (developer: "add more shelves as the levels pass"): one deep cubby at Level 44 (was two), so its 10 products stand on
    // 10 shelves instead of 9; the last tier keeps two.
    // RULE CHANGE (developer 2026-12-15): hidden rows from the SECOND tier (Level 19; they were from Level 44), so a player sees the goods come forward early
    TIERS[3]!.depth === 1 &&
      TIERS[4]!.depth === 2 &&
      TIERS[2]!.depth === 1 &&
      TIERS[1]!.depth === 1 &&
      TIERS[0]!.depth === 0 &&
      TIERS[4]!.locks === 1 &&
      TIERS[4]!.mystery === 2,
    "A6: hidden rows from Level 19, locks and wrapped parcels from Level 74",
  );
}

console.log("B. The crate");
{
  assert(
    setsFor(1) === 1 &&
      setsFor(2) === 2 &&
      setsFor(3) === 2 &&
      setsFor(4) === 3 &&
      setsFor(6) === 3 &&
      setsFor(7) === 4 &&
      setsFor(99) === MAX_SETS_PER_LINE &&
      MAX_SETS_PER_LINE === 4,
    "B1: 1 pack = 1 set, 2-3 = 2 sets, 4-6 = 3 sets, 7 or more = 4 sets (never more than 4; it was 1-2 / 3-5 / 6+ and 3 until 2026-11-12: buy more, sort more)",
  );
  let s = buy(fresh(), [
    ["dinner-plates", 1],
    ["tongs", 3],
    ["not-a-supply", 2],
    ["ladles", 0],
  ]);
  const st = stockroomSortOf(s);
  assert(
    JSON.stringify(st.crate) ===
      JSON.stringify([
        { id: "dinner-plates", sets: 1 },
        { id: "tongs", sets: 2 },
      ]) && setsWaiting(s) === 3,
    "B2: only real supplies with packs bought go on the crate, with their sets",
    st.crate,
  );
  assert(st.seed === 1, "B3: a new delivery starts a new seed");
  const s2 = buy(s, [["dinner-plates", 6]]);
  assert(
    stockroomSortOf(s2).crate!.find((l) => l.id === "dinner-plates")!.sets === 4 &&
      stockroomSortOf(s2).seed === 1,
    "B4: a supply already waiting gets more sets (1 + 3 = 4, capped at 4) and keeps the seed",
  );
  assert(
    buy(s2, [["dinner-plates", 6]]) === s2 && buy(s2, []) === s2,
    "B5: nothing new changes nothing",
  );
  const many = buy(
    fresh(),
    ids.map((id) => [id, 1] as [string, number]),
  );
  assert(
    stockroomSortOf(many).crate!.length === 30 && ids.length === 62,
    "B6: the crate holds at most 30 lines (62 supplies exist); the rest are simply not queued",
    stockroomSortOf(many).crate!.length,
  );
  const pk = packSets(
    [
      { id: "dinner-forks", sets: 1 },
      { id: "dessert-forks", sets: 1 },
      { id: "ladles", sets: 1 },
    ],
    8,
  );
  assert(
    pk.take.join() === "dinner-forks,ladles" && pk.rest.map((l) => l.id).join() === "dessert-forks",
    "B7: two look-alikes never share a board (the second waits)",
    pk,
  );
  assert(
    LOOKALIKES.every((g) => g.every((id) => ids.includes(id))),
    "B8: every look-alike group names real supplies",
  );
  const lone = packSets(
    [
      { id: "dessert-forks", sets: 2 },
      { id: "dinner-forks", sets: 1 },
    ],
    8,
  );
  assert(
    lone.take.join() === "dessert-forks,dessert-forks" && lone.rest[0]!.id === "dinner-forks",
    "B9: the same product twice is fine, its look-alike waits",
    lone,
  );
  const six = buy(
    fresh(),
    ["tongs", "ladles", "whisks", "peelers", "graters", "skimmers", "sheet-pans"].map(
      (id) => [id, 1] as [string, number],
    ),
    20,
  );
  /** A delivery of `n` different goods, `packs` of each. */
  const bigDelivery = (packs: number, level: number) =>
    buy(
      fresh(),
      [
        "tongs",
        "ladles",
        "whisks",
        "peelers",
        "graters",
        "skimmers",
        "sheet-pans",
        "mixing-bowls",
        "tamper-labels",
        "dish-soap",
        "sponges-cloths",
        "hand-soap",
        "bin-liners",
      ].map((id) => [id, packs] as [string, number]),
      level,
    );
  // RULE CHANGE (developer 2026-11-29: "sort them together in a single level, and only if it exceeds the rows add multiple sections"); since 2026-12-10 the
  // cabinet is as big as the tier says (4 / 6 / 9 / 12 sets), so the same delivery is more boards early and fewer late
  // (a fresh save is on its FIRST board ever, which is a plain shelf of `maxSets`; the refill runs below are for a player who has played one)
  // RULE CHANGE (developer 2026-12-15, a bigger shelf): Level 20's cabinet holds 9 sets, not 6, so 7 sets are one board there (were 2), 13 sets two (were 3), 26 sets three (were 5)
  assert(
    boardsLeft(six, 20) === 1 &&
      boardsLeft(six, 80) === 1 &&
      boardsLeft(bigDelivery(1, 20), 20) === 2 &&
      boardsLeft(bigDelivery(1, 20), 80) === 2 &&
      boardsLeft(bigDelivery(2, 20), 20) === 3 &&
      boardsLeft(bigDelivery(2, 20), 80) === 3 &&
      boardsLeft(fresh(), 20) === 0 &&
      boardsLeft(six, 1) === 0,
    "B10: a delivery that fits the cabinet is one board (7 sets: 1 at Level 20, whose cabinet holds 9, and 1 at Level 80, whose holds 12); 13 sets: 2 and 2; 26 sets: 3 and 3",
    [boardsLeft(six, 20), boardsLeft(bigDelivery(1, 20), 20), boardsLeft(bigDelivery(2, 20), 20)],
  );
  // RULE CHANGE (developer 2026-12-10: "instead of completing multiple shelves when more ingredients are purchased let the sorted items bring the unsorted
  // items from behind"): after the first board a delivery is ONE run of up to `runSets` sets (the rest stands hidden behind the cubbies), not one board a shelf
  const played = (sv: SaveData): SaveData => ({
    ...sv,
    business: { ...sv.business, stockroomSort: { ...stockroomSortOf(sv), rounds: 3 } },
  });
  // RULE CHANGE (developer 2026-12-15): a run at Level 20 now holds 16 sets (was 12), so 13 sets are one run there (were 2) and 26 sets two (were 3)
  assert(
    boardsLeft(played(six), 20) === 1 &&
      boardsLeft(played(six), 80) === 1 &&
      boardsLeft(played(bigDelivery(1, 20)), 20) === 1 &&
      boardsLeft(played(bigDelivery(1, 20)), 80) === 1 &&
      boardsLeft(played(bigDelivery(2, 20)), 20) === 2 &&
      boardsLeft(played(bigDelivery(2, 20)), 80) === 2 &&
      boardsFor(played(six), 20, [{ id: "mixing-bowls", packs: 1 }]) === 1 &&
      boardsFor(played(bigDelivery(1, 20)), 20, [{ id: "toilet-paper", packs: 2 }]) === 1,
    "B10b: after the first board a delivery is one RUN of up to 16 / 20 sets (Level 20 / 80): 7 and 13 sets are 1 run, 26 sets are 2 runs (Level 20 was 12 sets a run: 1 / 2 / 3 runs)",
    [
      boardsLeft(played(six), 20),
      boardsLeft(played(bigDelivery(1, 20)), 20),
      boardsLeft(played(bigDelivery(2, 20)), 20),
    ],
  );
  assert(
    boardsFor(fresh(), 20, [{ id: "tongs", packs: 1 }]) === 1 &&
      boardsFor(six, 20, [
        { id: "mixing-bowls", packs: 1 },
        { id: "tamper-labels", packs: 1 },
      ]) === 1 &&
      boardsFor(six, 80, [
        { id: "mixing-bowls", packs: 1 },
        { id: "tamper-labels", packs: 1 },
      ]) === 1 &&
      boardsFor(bigDelivery(1, 20), 20, [{ id: "toilet-paper", packs: 2 }]) === 2 &&
      boardsFor(fresh(), 1, [{ id: "tongs", packs: 1 }]) === 0,
    "B11: boardsFor counts what a purchase would add: 9 sets are 1 board at Level 20 (cabinet of 9 sets, was 2 boards of 6) and 1 at Level 80 (12 sets), 15 sets are 2 (was 3)",
  );
  const r = roundFor(s, 20)!;
  const waiting = stockroomSortOf(s).crate!.flatMap((l) => Array(l.sets).fill(l.id) as string[]);
  const filled = r?.sets.slice(waiting.length) ?? [];
  // RULE CHANGE (developer 2026-11-29, 2026-12-10): the board is the tier's whole cabinet (10 cubbies at Level 20 since 2026-12-15, was 8); what the delivery does not fill comes from the kitchen's own shelves
  assert(
    !!r &&
      r.queued === 0 &&
      r.sets.length === tierAt(20).maxSets &&
      waiting.length === 3 &&
      r.sets.slice(0, 3).join() === waiting.join() &&
      r.board.cubbies.length === tierAt(20).cubbies &&
      tierAt(20).cubbies === 10 &&
      filled.every((id) => !waiting.includes(id)) &&
      JSON.stringify(stockroomSortOf(s).crate) === JSON.stringify(stockroomSortOf(s).crate),
    "B12: roundFor: the whole delivery on one board of the tier's cabinet (10 cubbies, 9 sets at Level 20; was 8 and 6 until 2026-12-15), filled with other goods that are not part of it",
    r?.sets,
  );
  const stockedAll = finishRound(s, { stars: 3, score: 900, stocked: r.sets }).save;
  const before = JSON.stringify([s.credits, s.economyLedger, s.business.supplies]);
  assert(
    stockroomSortOf(stockedAll).crate === undefined &&
      JSON.stringify([
        stockedAll.credits,
        stockedAll.economyLedger,
        stockedAll.business.supplies,
      ]) === before,
    "B12b: stocking the filled board empties the delivery and moves no money or supplies",
  );
  assert(
    JSON.stringify(roundFor(s, 20)!.board) === JSON.stringify(r.board) &&
      roundFor(fresh(), 20) === null,
    "B13: the same crate gives the same board (seeded); an empty crate gives none",
  );
  void s2;
  s = fresh();
}

console.log("C. The board");
{
  const a = P("a", 1),
    b = P("a", 2),
    c = P("a", 3),
    d = P("b", 4);
  const board: Board = {
    cubbies: [cub([a, b]), cub([c, d]), cub([]), cub([])],
    sets: 1,
    stocked: 0,
  };
  const m = applyMove(board, { from: 1, slot: 0, to: 0 })!;
  assert(
    m &&
      m.events.stocked.length === 1 &&
      m.events.stocked[0]!.id === "a" &&
      m.board.stocked === 1 &&
      m.board.cubbies[0]!.front.every((p) => p === null),
    "C1: three alike in one cubby pop (stocked +1, the cubby is free again)",
  );
  assert(
    JSON.stringify(board).includes('"stocked":0') && board.cubbies[0]!.front[0] === a,
    "C2: a move returns a NEW board (the old one is untouched)",
  );
  assert(
    applyMove(board, { from: 0, slot: 2, to: 1 }) === null &&
      applyMove(board, { from: 0, slot: 0, to: 0 }) === null &&
      applyMove(board, { from: 9, slot: 0, to: 0 }) === null,
    "C3: an empty slot, the same cubby or a missing cubby is no move",
  );
  const full: Board = {
    cubbies: [cub([a, d, P("c", 5)]), cub([b, P("c", 6), P("b", 7)]), cub([])],
    sets: 3,
    stocked: 0,
  };
  assert(
    applyMove(full, { from: 2, slot: 0, to: 0 }) === null &&
      applyMove(full, { from: 0, slot: 0, to: 1 }) === null,
    "C4: a full cubby takes nothing",
  );
  const hid: Board = {
    cubbies: [
      cub([P("x", 1), P("x", 2)], [P("y", 3), P("y", 4), P("y", 5)]),
      cub([P("x", 6), P("z", 7)]),
      cub([]),
    ],
    sets: 2,
    stocked: 0,
  };
  const h1 = applyMove(hid, { from: 1, slot: 0, to: 0 })!;
  assert(
    h1.events.stocked.length === 2 && h1.board.stocked === 2 && h1.events.slid.includes(0),
    "C5: a hidden row slides forward and its triple pops as a chain",
    h1.events,
  );
  const slideOnly: Board = {
    cubbies: [cub([P("x", 1)], [P("y", 2), P("z", 3), P("x", 4)]), cub([]), cub([P("w", 5)])],
    sets: 2,
    stocked: 0,
  };
  const s1 = applyMove(slideOnly, { from: 0, slot: 0, to: 1 })!;
  assert(
    s1.board.cubbies[0]!.front.filter(Boolean).length === 3 &&
      s1.board.cubbies[0]!.back.length === 0,
    "C6: emptying a front row reveals the hidden row",
  );
  const locked: Board = { cubbies: [cub([a, d]), cub([], [], 1), cub([])], sets: 1, stocked: 0 };
  assert(
    applyMove(locked, { from: 0, slot: 0, to: 1 }) === null &&
      applyMove({ ...locked, stocked: 1 }, { from: 0, slot: 0, to: 1 }) !== null,
    "C7: a locked cubby takes nothing until enough sets are stocked",
  );
  assert(
    legalMoves(locked).every((mv) => mv.to !== 1),
    "C8: legalMoves skips locked cubbies",
  );
  // the tiers' boards
  for (const t of TIERS) {
    const lvl = t.from;
    const sets = [
      "tongs",
      "ladles",
      "whisks",
      "peelers",
      "graters",
      "skimmers",
      "sheet-pans",
      "mixing-bowls",
      "dish-soap",
      "sponges-cloths",
      "hand-soap",
      "bin-liners",
    ].slice(0, t.maxSets);
    const dl = dealBoard(sets, lvl, 7);
    const bd = dl.board;
    const pcs = bd.cubbies.reduce(
      (n, cb) => n + cb.front.filter(Boolean).length + cb.back.length,
      0,
    );
    assert(
      pcs === sets.length * 3 &&
        bd.sets === sets.length &&
        // the cabinet is the tier's own size (a plain fallback board may be one over, and never happens: D2)
        (dl.lite ? bd.cubbies.length <= MAX_CUBBIES + 1 : bd.cubbies.length === t.cubbies) &&
        !bd.cubbies.some((cb) => cb.front.every((p) => p && p.id === cb.front[0]!.id)),
      `C9: Level ${lvl}: ${sets.length} sets = ${pcs} pieces on ${bd.cubbies.length} cubbies (the tier's ${t.cubbies}), no triple at the start`,
      [pcs, bd.cubbies.length],
    );
    const hasBack = bd.cubbies.some((cb) => cb.back.length > 0);
    const hasLock = bd.cubbies.some((cb) => cb.lockAt > 0);
    const hasMyst = bd.cubbies.some(
      (cb) => cb.front.some((p) => p?.mystery) || cb.back.some((p) => p.mystery),
    );
    assert(
      hasBack === (t.depth > 0 && !dl.lite) &&
        hasLock === (t.locks > 0 && !dl.lite) &&
        hasMyst === (t.mystery > 0 && !dl.lite),
      `C10: Level ${lvl}: hidden rows ${hasBack}, locks ${hasLock}, wrapped parcels ${hasMyst} as the tier says`,
    );
  }
}

console.log("D. Every board is solvable");
{
  const pool = [
    "tongs",
    "ladles",
    "whisks",
    "peelers",
    "graters",
    "skimmers",
    "sheet-pans",
    "mixing-bowls",
    "tamper-labels",
  ];
  let lite = 0;
  let worst = 0;
  let boards = 0;
  const t0 = Date.now();
  for (const t of TIERS) {
    for (let n = 1; n <= t.maxSets; n++) {
      const seeds = n >= 6 ? 60 : 150;
      for (let seed = 1; seed <= seeds; seed++) {
        const dl = dealBoard(pool.slice(0, n), t.from, seed);
        boards++;
        if (dl.lite && (t.depth > 0 || t.locks > 0 || t.mystery > 0) && n >= 3) lite++;
        let b = dl.board;
        for (const mv of dl.solution) {
          const r = applyMove(b, mv);
          if (!r) break;
          b = r.board;
        }
        if (!isCleared(b) || piecesLeft(b) !== 0) {
          assert(
            false,
            `D1: Level ${t.from}, ${n} sets, seed ${seed}: the stored solution does not clear the board`,
          );
          break;
        }
        worst = Math.max(worst, dl.solution.length);
      }
    }
  }
  assert(
    boards > 1500,
    `D1: ${boards} boards over all tiers and sizes: each one's solution replays to a cleared shelf`,
  );
  assert(
    lite === 0,
    "D2: no hard board had to fall back to a plain one (hidden rows / locks / parcels all deal)",
    lite,
  );
  assert(worst <= 60, `D3: the longest solution is ${worst} moves (the clock stays fair)`, worst);
  console.log(`       (${boards} boards in ${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  const x = dealBoard(pool.slice(0, 5), 31, 11);
  const y = dealBoard(pool.slice(0, 5), 31, 11);
  const z = dealBoard(pool.slice(0, 5), 31, 12);
  assert(
    JSON.stringify(x) === JSON.stringify(y) && JSON.stringify(x.board) !== JSON.stringify(z.board),
    "D4: the same seed gives the same board, another seed another",
  );
  assert(
    legalMoves(x.board).length > 0 && x.solution.length >= 3,
    "D5: a 5-set board has moves to make and a proven way out",
  );
}

console.log("E. The clock, points and stars");
{
  // RULE CHANGE (developer 2026-11-29: "as levels progress reduce the time allocated for them to sort"): the factor now shrinks level by level
  // between the tiers (it stepped only at their first levels), and keeps shrinking after the last one.
  assert(
    timeLimitMs(2, 6) === 32_000 &&
      timeLimitMs(10, 31) === 40_000 &&
      timeLimitMs(20, 74) === 45_000 &&
      timeLimitMs(0, 6) === 24_000 &&
      [2, 10, 25, 37, 50, 80].every(
        (l) =>
          timeLimitMs(10, l) ===
          Math.max(20, Math.round((12 + 1.9 * 10) * tierAt(l).timeFactor)) * 1000,
      ),
    "E1: (12 s + 1.9 s a move) x the level's factor: 2 moves at Level 6 = 32 s, 10 at Level 31 = 40 s, 20 at Level 74 = 45 s (it was 50: RULE CHANGE 2026-12-10, a tighter top)",
    [timeLimitMs(2, 6), timeLimitMs(10, 31), timeLimitMs(20, 74), timeLimitMs(0, 6)],
  );
  const factors = Array.from({ length: 90 }, (_, i) => tierAt(i + 2).timeFactor);
  assert(
    factors.every((f, i) => i === 0 || f <= factors[i - 1]!) &&
      factors[0] === 2 &&
      tierAt(91).timeFactor === 0.8 &&
      tierAt(12).timeFactor < tierAt(6).timeFactor &&
      tierAt(60).timeFactor < tierAt(44).timeFactor,
    "E1b: the time for the same board never grows as the levels rise, and shrinks between the tiers too",
  );
  // RULE CHANGE (developer 2026-12-10, "reduce the time available"): the boards grow, so the whole clock cannot fall with them; what the player is given for
  // each move falls tier by tier, to under a third of the first tier's at the top.
  const perMove = TIERS.map((t) => {
    const pool12 = Array.from({ length: 12 }, (_, i) => `g${i}`);
    let moves = 0;
    for (let seed = 1; seed <= 20; seed++)
      moves += dealBoard(pool12.slice(0, t.maxSets), t.from, seed).solution.length;
    const avg = moves / 20;
    return timeLimitMs(Math.round(avg), t.from) / 1000 / avg;
  });
  assert(
    perMove.every((v, i) => i === 0 || v < perMove[i - 1]!) &&
      // RULE CHANGE (developer 2026-12-15, a bigger shelf): the first tier's shelf is 6 sets, not 4, so its fixed 12 s start-up is shared by more moves and its seconds a move
      // are lower than before (5.9 s); the top (2.1 s) is now 0.36 of it, not under a third. Nothing at the top moved: the clock factors are unchanged.
      perMove[4]! <= perMove[0]! * 0.4 &&
      timeLimitMs(0, 91) >= 20_000,
    "E1c: the seconds given per move of the proven solution fall at every tier (to under 0.4 of the first tier's by Level 74; it was a third until 2026-12-15)",
    perMove.map((v) => Math.round(v * 10) / 10),
  );
  assert(timeLimitMs(0, 80) >= 20_000, "E2: never under 20 s");
  assert(
    comboMultiplier(0) === 1 &&
      comboMultiplier(4) === 2 &&
      comboMultiplier(99) === COMBO_MAX &&
      pointsFor(0) === 100 &&
      pointsFor(4) === 200,
    "E3: 100 a set, +25 % a fast set in a row, at most x3",
  );
  assert(
    scoreBoard([3000, 3000, 3000], 3, 10_000) === 100 + 125 + 150 + 200 &&
      scoreBoard([3000, 9000, 3000], 3, 0) === 100 + 100 + 125 &&
      scoreBoard([3000], 3, 20_000) === 100,
    "E4: score = the sets' points with the combo, plus 20 a second left once ALL are stocked",
  );
  assert(
    starsFor(0, 4, 10_000, 40_000) === 0 &&
      starsFor(1, 4, 10_000, 40_000) === 0 &&
      starsFor(2, 4, 10_000, 40_000) === 1 &&
      starsFor(4, 4, 1_000, 40_000) === 2 &&
      starsFor(4, 4, 15_000, 40_000) === 2 &&
      starsFor(4, 4, 16_000, 40_000) === 3,
    "E5: 1 star = half the sets, 2 = all of them, 3 = all of them with 40 % of the clock left",
  );
  assert(
    progressOf(0, 4, 5, 40_000) === 0 &&
      Math.abs(progressOf(2, 4, 0, 40_000) - STAR_AT[0]) < 1e-9 &&
      Math.abs(progressOf(4, 4, 0, 40_000) - STAR_AT[1]) < 1e-9 &&
      Math.abs(progressOf(4, 4, 40_000, 40_000) - STAR_AT[2]) < 1e-9,
    "E6: the star bar sits on the 1-, 2- and 3-star marks",
  );
}

console.log("F. Finishing a board");
{
  const s0 = buy(fresh(), [
    ["tongs", 1],
    ["ladles", 1],
    ["whisks", 3],
  ]);
  const f = finishRound(s0, {
    stars: 3,
    score: 900,
    stocked: ["tongs", "ladles", "whisks", "whisks"],
  });
  const st = stockroomSortOf(f.save);
  assert(
    st.crate === undefined &&
      st.rounds === 1 &&
      st.stars === 3 &&
      st.perfect === 1 &&
      st.best === 900 &&
      f.effects.hype === HYPE_BY_STARS[3] &&
      f.effects.newBest,
    "F1: the stocked sets leave the crate (the key goes when empty); stars, perfect, best and Hype are kept",
    st,
  );
  assert(
    secondFloorOf(f.save).hype === HYPE_BY_STARS[3],
    "F2: 3 stars add 15 Hype to the Second Floor",
  );
  const part = finishRound(s0, { stars: 1, score: 200, stocked: ["tongs", "whisks"] });
  assert(
    JSON.stringify(stockroomSortOf(part.save).crate) ===
      JSON.stringify([
        { id: "ladles", sets: 1 },
        { id: "whisks", sets: 1 },
      ]) && stockroomSortOf(part.save).chain === 1,
    "F3: unstocked sets stay for the next board, and the delivery's run is 1",
    stockroomSortOf(part.save),
  );
  const prac = finishRound(s0, { stars: 3, score: 9999, stocked: ["tongs"], practice: true });
  assert(
    prac.save === s0 && prac.effects.hype === 0,
    "F4: practice changes nothing and gives nothing",
  );
  const none = finishRound(s0, { stars: 0, score: 0, stocked: [] });
  assert(none.save === s0, "F5: a board with nothing stocked changes nothing");
  const zero = finishRound(s0, { stars: 0, score: 100, stocked: ["tongs"] });
  assert(
    zero.effects.hype === 0 && stockroomSortOf(zero.save).chain === undefined,
    "F6: 0 stars give no Hype and start the run over",
  );
  // a big delivery: 3 boards (Level 6: 3 sets a board, 9 sets), every one with a star, the last one empties the crate
  // RULE CHANGE (developer 2026-11-29): a board holds 10 sets at Level 6, so a three-board delivery is 26 sets (13 goods, two of each)
  const sB = buy(
    fresh(),
    [
      "tongs",
      "ladles",
      "whisks",
      "peelers",
      "graters",
      "skimmers",
      "sheet-pans",
      "mixing-bowls",
      "tamper-labels",
      "dish-soap",
      "sponges-cloths",
      "hand-soap",
      "bin-liners",
    ].map((id) => [id, 2] as [string, number]),
    6,
  );
  let cur = sB;
  let last = { hype: 0, bigHype: 0, boards: 0 } as {
    hype: number;
    bigHype?: number;
    boards?: number;
  };
  let n = 0;
  while (roundFor(cur, 6)) {
    const r = roundFor(cur, 6)!;
    const out = finishRound(cur, { stars: 2, score: 500, stocked: r.sets });
    cur = out.save;
    last = out.effects;
    n++;
  }
  // RULE CHANGE (developer 2026-12-10, goods slide forward from behind): the first board is the plain shelf, then runs; RULE CHANGE (developer 2026-12-15, a bigger shelf):
  // the shelf is 6 sets and a run 12, so 6 + 12 + 8 = 26 sets, 3 runs (4 + 8 + 8 + 6 = 4 runs until then)
  assert(
    n === 3 &&
      last.bigHype === 20 &&
      last.boards === 3 &&
      stockroomSortOf(cur).crate === undefined &&
      stockroomSortOf(cur).chain === undefined,
    "F7: a 3-run delivery (26 sets at Level 6: the plain first shelf of 6, then runs of 12; it was 4 runs until 2026-12-15 and 7 boards of 4 until 2026-12-10) with a star each pays the big-delivery bonus (+20 Hype) when the last board empties the crate",
    [n, last],
  );
  const broke = finishRound(sB, { stars: 0, score: 50, stocked: roundFor(sB, 19)!.sets });
  assert(
    stockroomSortOf(broke.save).chain === undefined,
    "F8: a 0-star board in the middle starts the delivery's run over",
  );
  let pf = buy(fresh(), [["tongs", 1]]);
  let gotBadge = false;
  for (let i = 0; i < 3; i++) {
    pf = buy(pf, [["tongs", 1]]);
    const out = finishRound(pf, { stars: 3, score: 100 + i, stocked: ["tongs"] });
    pf = out.save;
    gotBadge = gotBadge || out.effects.badge;
  }
  assert(
    gotBadge && badgesOf(pf) === 1 && badgesOf(fresh()) === 0,
    "F9: every 3 three-star boards earn a shelf badge (at most 12)",
    stockroomSortOf(pf),
  );
  assert(MAX_BADGES === 12, "F10: 12 badges exist");
  const auto = autoStock(s0);
  assert(
    stockroomSortOf(auto).crate === undefined &&
      secondFloorOf(auto).hype === secondFloorOf(s0).hype &&
      autoStock(fresh()).business.stockroomSort === undefined,
    "F11: the Prep Cook clears the crate and gives no Hype",
  );
}

console.log("G. It never touches money or stock");
{
  const s0 = buy(fresh(), [
    ["tongs", 1],
    ["ladles", 1],
  ]);
  const out = finishRound(s0, { stars: 3, score: 900, stocked: ["tongs", "ladles"] }).save;
  const strip = (x: SaveData) => {
    const c = structuredClone(x) as SaveData;
    delete c.business.stockroomSort;
    delete c.business.secondFloor;
    return JSON.stringify(c);
  };
  assert(
    out.credits === s0.credits &&
      JSON.stringify(out.business.supplies) === JSON.stringify(s0.business.supplies) &&
      JSON.stringify(out.business.inventory) === JSON.stringify(s0.business.inventory) &&
      JSON.stringify(out.economyLedger) === JSON.stringify(s0.economyLedger) &&
      strip(out) === strip(s0),
    "G1: credits, supplies, inventory, the ledger and everything else are identical before and after a board (only the sort state and Hype change)",
  );
  const bought = addToSupplyCrate(fresh(), [{ id: "tongs", packs: 2 }], 20);
  assert(
    bought.credits === fresh().credits &&
      JSON.stringify(bought.economyLedger) === JSON.stringify(fresh().economyLedger) &&
      JSON.stringify(bought.business.supplies) === JSON.stringify(fresh().business.supplies),
    "G2: putting a purchase on the crate moves no money and no stock",
  );
}

console.log("H. Saves");
{
  const old = fresh();
  assert(
    old.business.stockroomSort === undefined &&
      stockroomSortOf(old).seed === 0 &&
      setsWaiting(old) === 0 &&
      roundFor(old, 80) === null,
    "H1: an old save (no field) reads as nothing waiting",
  );
  const junk = fresh();
  (junk.business as unknown as Record<string, unknown>).stockroomSort = {
    crate: [
      { id: "tongs", sets: 9 },
      { id: "nope", sets: 1 },
      { id: "tongs", sets: 1 },
      null,
      { id: "ladles", sets: -3 },
      { id: "whisks", sets: "2" },
    ],
    seed: -5,
    best: "x",
    stars: 1.9,
    perfect: NaN,
    rounds: 2,
    chain: 999,
  };
  const g = stockroomSortOf(junk);
  assert(
    JSON.stringify(g.crate) ===
      JSON.stringify([
        { id: "tongs", sets: 4 },
        { id: "whisks", sets: 2 },
      ]) &&
      g.seed === 0 &&
      g.best === 0 &&
      g.stars === 1 &&
      g.perfect === 0 &&
      g.rounds === 2 &&
      g.chain === 50,
    "H2: garbage is dropped (unknown or repeated supplies, bad numbers), sets are 1-4, the run is capped",
    g,
  );
  const s = buy(fresh(), [["tongs", 1]]);
  const back = JSON.parse(JSON.stringify(s)) as SaveData;
  assert(
    JSON.stringify(stockroomSortOf(back)) === JSON.stringify(stockroomSortOf(s)),
    "H3: a JSON round trip keeps the state",
  );
}

console.log("I. The rules file");
{
  const src = fs.readFileSync(path.join(ROOT, "src/game/business/stockroomSort.ts"), "utf8");
  assert(!/Math\.random\s*\(/.test(src), "I1: no Math.random (the deal is seeded)");
  assert(
    !/EconomyLedger|appendLedgerEntry|debitWallet|economy\/wallet|credits\s*[:+\-=]/.test(
      src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, ""),
    ),
    "I2: the rules file has no wallet, ledger or credits code",
  );
}

console.log("J. Wiring");
{
  const read = (f: string) => fs.readFileSync(path.join(ROOT, f), "utf8");
  const app = read("src/App.tsx");
  const router = read("src/ScreensRouter.tsx");
  const game = read("src/components/kc/inventory/StockroomSortGame.tsx");
  const news = read("src/game/restaurant/restaurantNews.ts");
  assert(
    /addToSupplyCrate\(/.test(app) &&
      /stockroomSortAction/.test(app) &&
      /stockroom-sort/.test(router) &&
      /StockroomSortGame/.test(router),
    "J1: the supply purchase commit fills the crate, and the app and router route the screen",
  );
  assert(
    /STOCKROOM_FIRST_LEVEL/.test(news) &&
      restaurantNewsAt(STOCKROOM_FIRST_LEVEL).minigame === "stockroom-sort" &&
      restaurantNewsAt(3).minigame === "delivery-inspection" &&
      // RULE CHANGE (developer 2026-11-28): Fridge Sort is announced at Level 5 (was 4).
      restaurantNewsAt(5).minigame === "fridge-sort" &&
      restaurantNewsAt(11).minigame === null &&
      hasNewsToShow(restaurantNewsAt(STOCKROOM_FIRST_LEVEL)),
    "J2: Level 6's Pre-Service Check shows a Stockroom Sort line (Level 3 shows Delivery Inspection, Level 5 Fridge Sort)",
  );
  assert(
    !game.includes("stock-slip") &&
      [
        "stock-guide",
        "stock-help",
        "stock-big-delivery",
        "stock-chain",
        "stock-more-boards",
        "stock-undo",
        "stock-hint",
      ].every((t) => game.includes(t)),
    // Changed 2026-11-13 (developer: "remove the unnecessary things that take space"): the delivery slip is gone, the shelves have its room.
    "J3: the screen has the how-to card, the ? button, Undo, Hint, and the run and bonus lines (no delivery slip)",
  );
  const art = path.join(ROOT, "public/business/stockroom");
  const need = [
    "backdrop",
    "cubby",
    "unit-top",
    "unit-plinth",
    // the cabinet of 2026-12-09 (scripts/make-shelf-assets.py): its pillar and name board
    "unit-post",
    "unit-sign",
    "lock-closed",
    "lock-open",
    "parcel-closed",
    "parcel-open",
    "truck",
    "stamp",
    "ribbon-sage",
    "ribbon-gold",
    "ribbon-copper",
    "burst",
    "boost-undo",
    "boost-hint",
    "boost-shelf",
    "boost-time",
    "boost-shuffle",
    "boost-blank",
    "boost-locked",
    "boost-ad",
    ...Array.from({ length: 12 }, (_, i) => `badge-${String(i + 1).padStart(2, "0")}`),
    ...Array.from({ length: 4 }, (_, i) => `spark-${i + 1}`),
    ...Array.from({ length: 4 }, (_, i) => `puff-${i + 1}`),
  ];
  const missing = need.filter((n) => !fs.existsSync(path.join(art, `${n}.webp`)));
  assert(missing.length === 0, "J4: every painted piece of the kit exists as WebP", missing);
  const missingGoods = SUPPLY_CATALOG.filter(
    (x) => !fs.existsSync(path.join(art, "goods", `${x.id}.webp`)),
  ).map((x) => x.id);
  assert(
    missingGoods.length === 0 && SUPPLY_CATALOG.length === 62,
    "J5: all 62 supplies have a painted good",
    missingGoods,
  );
  let bytes = 0;
  const walk = (d: string) =>
    fs
      .readdirSync(d, { withFileTypes: true })
      .forEach((e) =>
        e.isDirectory()
          ? walk(path.join(d, e.name))
          : (bytes += fs.statSync(path.join(d, e.name)).size),
      );
  walk(art);
  assert(
    bytes <= 470 * 1024,
    `J6: the whole folder stays within 470 KB (${Math.round(bytes / 1024)} KB)`,
    bytes,
  );
  const big = fs
    .readdirSync(path.join(art, "goods"))
    .filter((f) => fs.statSync(path.join(art, "goods", f)).size > 9 * 1024);
  assert(big.length === 0, "J7: no good is over 9 KB", big);
}

console.log("K. The shelf refills from behind");
{
  // RULE CHANGE (developer 2026-12-10: "instead of completing multiple shelves when more ingredients are purchased let the disappeared or sorted items bring the
  // unsorted items from behind"): a longer delivery than the shelf is NOT another board; its extra sets stand hidden behind the cubbies (one row each) and slide
  // forward as a cubby empties, so one run holds up to `runSets` sets. The first board a player ever plays (and the practice shelf) stays a plain shelf.
  const lookalike = new Set(LOOKALIKES.flat());
  const pool = ids.filter((id) => !lookalike.has(id));
  const played = (sv: SaveData): SaveData => ({
    ...sv,
    business: { ...sv.business, stockroomSort: { ...stockroomSortOf(sv), rounds: 3 } },
  });
  const crateOf = (n: number, level: number, first = false) => {
    const sv = buy(
      fresh(),
      pool.slice(0, n).map((id) => [id, 1] as [string, number]),
      level,
    );
    return first ? sv : played(sv);
  };
  for (const t of TIERS) {
    const lvl = t.from;
    const filledMax = t.cubbies - t.spare - t.locks;
    const full = roundFor(crateOf(t.runSets, lvl), lvl)!;
    const rows = full.board.cubbies.filter((c) => c.back.length > 0);
    assert(
      full.sets.length === t.runSets &&
        full.queued === 0 &&
        boardsLeft(crateOf(t.runSets, lvl), lvl) === 1 &&
        full.board.cubbies.length === t.cubbies &&
        rows.length === t.runSets - filledMax &&
        rows.every((c) => c.back.length === 3) &&
        full.board.cubbies.reduce(
          (n, c) => n + c.front.filter(Boolean).length + c.back.length,
          0,
        ) ===
          t.runSets * 3,
      `K1: Level ${lvl}: a delivery of ${t.runSets} sets is ONE run on the tier's ${t.cubbies} cubbies, ${rows.length} of them with a row of 3 hidden behind (${filledMax} filled cubbies), every piece on the board`,
      [full.sets.length, full.queued, full.board.cubbies.length, rows.length],
    );
    const over = roundFor(crateOf(t.runSets + 3, lvl), lvl)!;
    assert(
      over.sets.length === t.runSets &&
        over.queued === 3 &&
        boardsLeft(crateOf(t.runSets + 3, lvl), lvl) === 2,
      `K2: Level ${lvl}: more than ${t.runSets} sets: the run takes ${t.runSets} and the other 3 wait for the next run`,
      [over.sets.length, over.queued],
    );
    const first = roundFor(crateOf(t.runSets, lvl, true), lvl)!;
    const practice = practiceShelf(fresh(), lvl)!;
    const practiceLater = practiceShelf(played(fresh()), lvl)!;
    const hiddenIn = (r: typeof first) => r.board.cubbies.filter((c) => c.back.length > 0).length;
    assert(
      first.sets.length === t.maxSets &&
        first.queued === t.runSets - t.maxSets &&
        hiddenIn(first) === t.depth &&
        practice.sets.length <= t.maxSets &&
        practiceLater.sets.length <= t.maxSets &&
        hiddenIn(practice) <= t.depth &&
        hiddenIn(practiceLater) <= t.depth,
      `K3: Level ${lvl}: the FIRST board a player ever plays and the practice shelf stay the plain shelf (${t.maxSets} sets, only the tier's own ${t.depth} hidden rows)`,
      [first.sets.length, first.queued, hiddenIn(first), practice.sets.length],
    );
    // every board from a plain shelf to a full run deals solvable, never as the plain fallback, and its stored solution clears the shelf
    let slidTotal = 0;
    let rowsTotal = 0;
    let lite = 0;
    let longest = 0;
    let boardsDealt = 0;
    for (let n = t.maxSets + 1; n <= t.runSets; n++) {
      for (let seed = 1; seed <= 25; seed++) {
        const dl = dealBoard(pool.slice(0, n), lvl, seed);
        boardsDealt++;
        if (dl.lite) lite++;
        const start = dl.board.cubbies.filter((c) => c.back.length > 0).length;
        let b = dl.board;
        let slid = 0;
        for (const mv of dl.solution) {
          const r = applyMove(b, mv);
          if (!r) break;
          slid += r.events.slid.length;
          b = r.board;
        }
        if (!isCleared(b) || piecesLeft(b) !== 0 || b.stocked !== n) {
          assert(
            false,
            `K4: Level ${lvl}, ${n} sets, seed ${seed}: the solution does not clear the shelf`,
          );
          break;
        }
        slidTotal += slid;
        rowsTotal += start;
        longest = Math.max(longest, dl.solution.length);
      }
    }
    assert(
      lite === 0 && slidTotal === rowsTotal && rowsTotal > 0,
      `K4: Level ${lvl}: ${boardsDealt} boards of ${t.maxSets + 1} to ${t.runSets} sets all deal solvable (none as the plain fallback) and EVERY hidden row slides forward exactly once on the way (${rowsTotal} rows)`,
      { lite, slidTotal, rowsTotal },
    );
    const clock = timeLimitMs(longest, lvl);
    assert(
      // (first guess was 4 moves a set; measured at most 4.05, the Level 74 run of 20 sets: 81 moves)
      longest <= 4.5 * t.runSets && clock <= 200_000,
      `K5: Level ${lvl}: the longest run takes ${longest} moves and its clock is ${Math.round(clock / 1000)} s (at most 4.5 moves a set and 200 s)`,
      [longest, clock],
    );
  }
  // the refill itself: the cubby that empties brings the goods from behind it forward, and a slide that makes a triple pops again (a chain)
  const A = (u: number) => P("a", u);
  const mixed: Board = {
    cubbies: [
      cub([A(1), A(2)], [P("x", 10), P("y", 11), P("x", 12)]),
      cub([A(3), P("b", 4)]),
      cub([]),
    ],
    sets: 2,
    stocked: 0,
  };
  const m1 = applyMove(mixed, { from: 1, slot: 0, to: 0 })!;
  assert(
    m1.events.stocked.length === 1 &&
      m1.events.slid.join() === "0" &&
      m1.board.cubbies[0]!.front.map((p) => p?.id).join() === "x,y,x" &&
      m1.board.cubbies[0]!.back.length === 0 &&
      m1.board.stocked === 1 &&
      m1.board.cubbies[1]!.front.filter(Boolean).length === 1,
    "K6: three alike pop and the goods waiting behind that cubby slide into its front row, in their order",
    m1.events,
  );
  const chain: Board = {
    cubbies: [cub([A(1), A(2)], [P("x", 10), P("x", 11), P("x", 12)]), cub([A(3)]), cub([])],
    sets: 2,
    stocked: 0,
  };
  const m2 = applyMove(chain, { from: 1, slot: 0, to: 0 })!;
  assert(
    m2.events.stocked.map((e) => e.id).join() === "a,x" &&
      m2.board.stocked === 2 &&
      m2.board.cubbies[0]!.front.every((p) => p === null) &&
      m2.board.cubbies[0]!.back.length === 0,
    "K7: a slid row that makes three alike pops at once too (a chain of two sets from one move)",
    m2.events,
  );
  // moving the front pieces away by hand brings the goods from behind just the same (no stocking needed)
  const byHand = applyMove(
    applyMove(
      {
        cubbies: [cub([A(1), P("b", 2)], [P("x", 10), P("y", 11), P("z", 12)]), cub([]), cub([])],
        sets: 2,
        stocked: 0,
      },
      { from: 0, slot: 0, to: 1 },
    )!.board,
    { from: 0, slot: 1, to: 2 },
  )!;
  assert(
    byHand.events.slid.join() === "0" &&
      byHand.board.cubbies[0]!.front.map((p) => p?.id).join() === "x,y,z",
    "K8: emptying a cubby by hand also brings its waiting goods forward",
  );
  const game = fs.readFileSync(
    path.join(ROOT, "src/components/kc/inventory/StockroomSortGame.tsx"),
    "utf8",
  );
  const css = fs.readFileSync(path.join(ROOT, "src/styles.css"), "utf8");
  assert(
    /@keyframes sortRise/.test(css) &&
      /sortRise 0\.45s/.test(game) &&
      /events\.slid/.test(game) &&
      /slide forward when it is empty/.test(game),
    "K9: the screen shows the refill (the new row rises into place) and the how-to card says what the shadows are on a board that has them",
  );
}

console.log(
  failures === 0 ? "\nSTOCKROOM SORT QA: ALL PASS" : `\nSTOCKROOM SORT QA: ${failures} FAILURE(S)`,
);
process.exit(failures === 0 ? 0 : 1);
