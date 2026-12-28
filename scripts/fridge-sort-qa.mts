/**
 * FRIDGE SORT QA (developer 2026-11-03): the rules of the "Put it away" mini-game, business/fridgeSort.ts.
 *   A  the targets: all 57 ingredients have exactly one, the 25 vegetables exactly one of 4 game-only bins, 10 targets in fridge order
 *   B  it opens at Level 3 (the Pantry stage: the first food bought; developer 2026-11-05, it was Level 14) and not before
 *   C  the basket: only real ingredients, one entry each, the loose PIECES bought (1 lb of tomato = 3 tomatoes), a new seed for a new
 *      basket, a queue, deterministic rounds, the level's size
 *   D  time, points, combo, stars: the numbers of the plan
 *   E  finishing a round: tokens leave the crate, best / stars / magnets / Hype, practice changes nothing, the Prep Cook gives nothing
 *   F  it NEVER touches money or stock: credits, inventory and the ledger are identical before and after
 *   G  saves: old saves, garbage and a JSON round trip
 *   H  simulated players: a perfect one gets three stars at every level, a careful one two or more, a random one none
 *   I  no randomness and no wallet in the rules file
 * Prints a line per check and exits 1 on any failure.
 */
import fs from "node:fs";
import path from "node:path";
import { DEFAULT_SAVE, type SaveData } from "../src/game/SaveManager.ts";
import { INGREDIENTS, type IngredientId } from "../src/game/definitions.ts";
import { fridgeZoneFor } from "../src/game/business/fridgeView.ts";
import { shelfLifeForIngredient } from "../src/game/business/perishability.ts";
import { achievementsFor } from "../src/game/progression/achievements.ts";
import { afterNight, setStandingOrder } from "../src/game/restaurant/deliveries.ts";
import { hasNewsToShow, restaurantNewsAt } from "../src/game/restaurant/restaurantNews.ts";
import { secondFloorOf } from "../src/game/restaurant/secondFloor.ts";
import {
  COMBO_MAX,
  DIFFICULTY,
  FRIDGE_SORT_FIRST_LEVEL,
  FRIDGE_SORT_CRATE_LEVEL,
  HYPE_BY_STARS,
  MAX_BASKETS_WAITING,
  MAX_CRATE_QUEUE,
  BIG_DELIVERY_HYPE_MAX,
  FRESH_DAYS_BY_STARS,
  MAX_FRESH_DAYS_AHEAD,
  MAX_MAGNETS,
  MAX_PIECES_PER_INGREDIENT,
  piecesCapAt,
  STAR_AT,
  TARGETS,
  VEG_BINS,
  addToCrate,
  autoPutAway,
  MAX_EXPIRING_TOKENS,
  basketsLeft,
  bestPossible,
  bigDeliveryHype,
  comboMultiplier,
  difficultyAt,
  expiringTokens,
  expiryDoubleActive,
  finishRound,
  fridgeSortOf,
  fridgeTierOf,
  isFridgeSortOpen,
  magnetsOf,
  piecesFor,
  piecesWaiting,
  pointsFor,
  roundFor,
  scoreRound,
  starsFor,
  targetOf,
  targetsFor,
  timeLimitMs,
  zoneExamples,
} from "../src/game/business/fridgeSort.ts";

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
const all = Object.keys(INGREDIENTS) as IngredientId[];

console.log("A. Targets");
{
  const ids = TARGETS.map((t) => t.id);
  const veg = all.filter((id) => fridgeZoneFor(id) === "vegetables");
  const binned = (Object.keys(VEG_BINS) as (keyof typeof VEG_BINS)[]).flatMap(
    (b) => VEG_BINS[b].ids,
  );
  assert(
    all.length === 57 && all.every((id) => ids.includes(targetOf(id))),
    "A1: every one of the 57 ingredients has a target on the screen",
  );
  assert(
    veg.length === 25 &&
      binned.length === 25 &&
      new Set(binned).size === 25 &&
      veg.every((id) => binned.includes(id)) &&
      binned.every((id) => veg.includes(id)),
    "A2: the 25 vegetables are in exactly one of the 4 bins (none missing, none twice, no non-vegetable)",
    { veg: veg.length, binned: binned.length },
  );
  assert(
    all
      .filter((id) => fridgeZoneFor(id) !== "vegetables")
      .every((id) => targetOf(id) === fridgeZoneFor(id)),
    "A3: everything that is not a vegetable keeps the fridge's own zone (fridgeZoneFor is the single truth)",
  );
  assert(
    ids.length === 10 &&
      new Set(ids).size === 10 &&
      ids[0] === "dairy" &&
      ids.slice(1, 5).join() === "veg-roots,veg-salad,veg-stems,veg-pods" &&
      ids[5] === "protein" &&
      ids[9] === "door-aromatics",
    "A4: 10 targets, top to bottom as they sit in the fridge: dairy, the 4 vegetable bins, meat and bread, drawers, door",
    ids,
  );
  const counts: Record<string, number> = {};
  for (const id of all) counts[targetOf(id)] = (counts[targetOf(id)] ?? 0) + 1;
  assert(
    Math.max(...Object.values(counts)) <= 15,
    "A5: no target holds more than 15 of the 57 (before the bins one shelf held 25)",
    counts,
  );
}

console.log("B. When it opens");
{
  assert(
    // RULE CHANGE (developer 2026-11-28, "fridge sort before level 5 starts and make it mandatory"; was Level 4)
    FRIDGE_SORT_FIRST_LEVEL === 5 && FRIDGE_SORT_CRATE_LEVEL === 3,
    "B1: the game opens at Level 5, after Delivery Inspection (never two new games in one level); the crate waits from Level 3",
    FRIDGE_SORT_FIRST_LEVEL,
  );
  assert(
    !isFridgeSortOpen(4) && isFridgeSortOpen(5) && isFridgeSortOpen(120),
    "B2: closed at Level 4, open from Level 5",
  );
  const s = fresh();
  assert(
    addToCrate(s, ["tomato"], 2) === s &&
      roundFor(s, 2) === null &&
      roundFor(addToCrate(s, ["tomato"], 3), 3) === null &&
      fridgeSortOf(addToCrate(s, ["tomato"], 3)).crate!.length === 1,
    "B3: below Level 3 nothing is put in the basket; at Level 3 the delivery waits in the crate (to be checked) but the game is not open until Level 4",
  );
}

console.log("C. The crate");
{
  const s0 = fresh();
  const s1 = addToCrate(s0, ["tomato", "carrot", "nonsense", "tomato", "cheddar"], 14);
  assert(
    JSON.stringify(fridgeSortOf(s1).crate) === JSON.stringify(["tomato", "carrot", "cheddar"]),
    "C1: only real ingredients, once each, in the order bought",
    fridgeSortOf(s1).crate,
  );
  const more = addToCrate(s1, ["tomato"], 14);
  assert(
    addToCrate(s1, [], 14) === s1 &&
      JSON.stringify(fridgeSortOf(more).crate) === JSON.stringify(fridgeSortOf(s1).crate) &&
      fridgeSortOf(more).counts!.tomato! > fridgeSortOf(s1).counts!.tomato! &&
      fridgeSortOf(more).seed === fridgeSortOf(s1).seed,
    "C2: buying what already waits adds pieces to its entry (no second entry, same seed); buying nothing changes nothing",
    [fridgeSortOf(s1).counts, fridgeSortOf(more).counts],
  );
  const full = addToCrate(fresh(), ["tomato"], 14, { tomato: 30 });
  assert(
    fridgeSortOf(full).counts!.tomato === piecesCapAt(14) &&
      piecesCapAt(14) === 8 &&
      addToCrate(full, ["tomato"], 14, { tomato: 30 }) === full,
    "C2b: a big sack is capped (8 pieces of one ingredient at Level 14; the cap was 5 until 2026-11-12), and a full entry changes nothing",
    fridgeSortOf(full).counts,
  );
  assert(
    piecesFor("tomato", 1) === 3 &&
      piecesFor("tomato", 0.25) === 1 &&
      piecesFor("tomato", 2) === 5 &&
      piecesFor("tomato", 100) === MAX_PIECES_PER_INGREDIENT &&
      piecesFor("tomato", 0) === 1,
    "C2c: 1 lb of tomato is 3 tomatoes (a quarter pound 1, two pounds 5, never fewer than 1 nor more than 5)",
    [piecesFor("tomato", 1), piecesFor("tomato", 0.25), piecesFor("tomato", 2)],
  );
  const tw = roundFor(
    addToCrate(fresh(), ["tomato", "cheddar"], 14, { tomato: 2, cheddar: 0.5 }),
    14,
  )!;
  assert(
    tw.tokens.filter((x) => x === "tomato").length === 7 &&
      tw.ingredients.join() === "tomato,cheddar" &&
      tw.tokens.length === tw.tokens.filter((x) => x === "tomato" || x === "cheddar").length,
    "C2d: the round holds one piece per count (2 lb of tomato = 7 tomatoes at Level 14, the cap is 8), all the ingredients mixed in one basket",
    tw.tokens,
  );
  assert(fridgeSortOf(s1).seed === 1, "C3: a new crate takes a new seed", fridgeSortOf(s1).seed);
  const s2 = addToCrate(s1, ["salmon"], 14);
  assert(
    fridgeSortOf(s2).seed === 1 && fridgeSortOf(s2).crate!.length === 4,
    "C4: adding to a waiting crate keeps its seed",
  );
  const many = addToCrate(fresh(), all, 20);
  assert(
    fridgeSortOf(many).crate!.length === difficultyAt(20).maxTokens &&
      difficultyAt(20).maxTokens <= MAX_CRATE_QUEUE,
    // RULE CHANGE (developer 2026-12-26): a delivery is one basket, so what is over its size never waits (the queue was capped at 24 ingredients).
    "C5: the whole shop bought at once is one full basket of different ingredients, nothing breaks",
    fridgeSortOf(many).crate!.length,
  );
  const sizes = DIFFICULTY.map(
    (d) => roundFor(many, Math.max(d.from, FRIDGE_SORT_FIRST_LEVEL))!.tokens.length,
  );
  assert(
    DIFFICULTY.map((d) => d.maxTokens).join() === "12,15,18,20,22" &&
      // RULE CHANGE (developer 2026-11-28): the first level played of the first tier is 5, where the ramp toward the next tier has begun,
      // so each basket is measured against that level's own limit (the tiers' own limits are asserted above, unchanged).
      sizes.every((n, i) => {
        const limit = difficultyAt(
          Math.max(DIFFICULTY[i]!.from, FRIDGE_SORT_FIRST_LEVEL),
        ).maxTokens;
        return n <= limit && n > limit - 8;
      }),
    "C6: a basket holds up to 12, 15, 18, 20 and 22 pieces by level (3, 14, 27, 44, 74; it was 8 / 10 / 12 / 14 / 16 until 2026-11-12), filled with whole ingredients",
    sizes,
  );
  const r1 = roundFor(many, 20)!;
  assert(
    r1.queued === 0 && r1.ingredients.length === difficultyAt(20).maxTokens,
    "C7: nothing is left for a next round (rule change 2026-12-26; the ingredients that did not fit used to wait)",
    r1.queued,
  );
  const a = roundFor(s1, 14)!;
  const b = roundFor(structuredClone(s1), 14)!;
  assert(
    JSON.stringify(a) === JSON.stringify(b),
    "C8: the same crate and seed always give the same round (no randomness)",
  );
  const other = addToCrate(autoPutAway(s1), ["tomato", "carrot", "cheddar"], 14);
  const orders = new Set<string>();
  let save = s1;
  for (let i = 0; i < 12; i++) {
    orders.add(roundFor(save, 14)!.tokens.join());
    save = addToCrate(
      autoPutAway(save),
      ["tomato", "carrot", "cheddar", "apple", "salmon", "basil"],
      14,
    );
  }
  assert(
    fridgeSortOf(other).seed === 2 && orders.size > 1,
    "C9: a later crate with the same food is shuffled differently",
    orders.size,
  );
  assert(roundFor(fresh(), 30) === null, "C10: nothing waiting = no round");
  const t = targetsFor(["tomato", "cheddar"], 14);
  const order = TARGETS.map((x) => x.id);
  assert(
    t.length === 6 &&
      t.includes("veg-salad") &&
      t.includes("dairy") &&
      JSON.stringify(t) === JSON.stringify(order.filter((id) => t.includes(id))),
    "C11: the crate's own targets are always shown, decoys fill up to the level's minimum (6 at Level 14), all in fridge order",
    t,
  );
  assert(
    [14, 27, 44, 74].map((l) => targetsFor(["tomato"], l).length).join() === "6,7,9,10",
    "C12: 6, 7, 9 and 10 targets by level (14, 27, 44, 74; it was 5 / 6 / 8 / 10)",
  );
  const needMore = targetsFor(
    ["tomato", "carrot", "cheddar", "apple", "salmon", "basil", "garlic", "butter"],
    14,
  );
  assert(
    needMore.length >= 7 && needMore.includes("door-butter"),
    "C13: a crate that needs more targets than the minimum shows them all",
  );
}

console.log("D. Time, points, stars");
{
  assert(
    timeLimitMs(8, 50) === 40_000 && timeLimitMs(12, 80) === 51_000,
    "D1: 15 s + 2.8 s a piece (a piece is quicker than a whole ingredient), x1.08 at Level 44-73 and x1.05 from 74 (they were x1 until 2026-11-12, before the 20-22 piece baskets): 8 pieces at Level 50 = 40 s (40.4), 12 at Level 80 = 51 s (51.0)",
    [timeLimitMs(8, 50), timeLimitMs(12, 80)],
  );
  assert(
    timeLimitMs(8, 5) === 56_000 &&
      timeLimitMs(10, 14) === 54_000 &&
      timeLimitMs(12, 30) === 54_000,
    "D2: more time while learning: x1.5 at Level 3-13 (8 pieces = 56 s), x1.25 at 14-26 (10 = 54 s), x1.12 at 27-43 (12 = 54 s); tighter than the x1.6 / x1.3 / x1.1 of before 2026-11-12",
    [timeLimitMs(8, 5), timeLimitMs(10, 14), timeLimitMs(12, 30)],
  );
  assert(
    [0, 1, 2, 3, 4, 8, 20].map((n) => pointsFor(n)).join() === "100,125,150,175,200,300,300" &&
      COMBO_MAX === 3,
    "D3: 100 a token, +25 % per right in a row, never more than x3",
  );
  assert(
    comboMultiplier(0) === 1 && comboMultiplier(100) === 3,
    "D4: the multiplier starts at 1 and stops at 3",
  );
  assert(
    scoreRound({ drops: [true, true, true], tokens: 3, msLeft: 0 }) === 375 &&
      scoreRound({ drops: [true, true, true], tokens: 3, msLeft: 10_400 }) === 375 + 200,
    "D5: a flawless 3-token round = 375, plus 20 a second left when everything was placed",
  );
  assert(
    scoreRound({ drops: [true, true, false, true, true], tokens: 4, msLeft: 0 }) ===
      100 + 125 + 100 + 125,
    "D6: a wrong drop scores nothing and resets the combo",
  );
  assert(
    scoreRound({ drops: [true, true], tokens: 3, msLeft: 20_000 }) === 225,
    "D7: no time bonus when time ran out with tokens left (the stars earned so far still count)",
  );
  assert(
    scoreRound({ drops: [true, true], tokens: 2, msLeft: 0 }, new Set([1])) === 100 + 250,
    "D8: an expiring (⏳) token is worth double (Level 74 and up)",
  );
  const best = bestPossible(8, 30);
  assert(
    best === 1500 + 20 * Math.floor((timeLimitMs(8, 30) - 8000) / 1000) && best === 2180,
    "D9: the best possible 8-piece round at the reference pace (1 s a piece) = 1500 + 20 a second left = 2180 (42 s at x1.12 from Level 27; it was 2160 at x1.1)",
    best,
  );
  const stars = (score: number) => starsFor(score, 8, 30);
  assert(
    stars(best) === 3 &&
      stars(best * STAR_AT[2]) === 3 &&
      stars(best * STAR_AT[2] - 1) === 2 &&
      stars(best * STAR_AT[1]) === 2 &&
      stars(best * STAR_AT[1] - 1) === 1 &&
      stars(best * STAR_AT[0]) === 1 &&
      stars(best * STAR_AT[0] - 1) === 0 &&
      stars(0) === 0,
    "D10: one, two and three stars at 50 %, 75 % and 95 % of the best possible, exactly on the boundary",
  );
  assert(
    DIFFICULTY.map((d) => d.hint).join() === "always,always,after-miss,never,never" &&
      difficultyAt(10).from === 3 &&
      difficultyAt(20).from === 14 &&
      difficultyAt(30).from === 27 &&
      difficultyAt(500).from === 74 &&
      DIFFICULTY[4]!.expiryBonus &&
      !DIFFICULTY[3]!.expiryBonus,
    "D11: the empty shelves show the basket's own food up to Level 26; the double ⏳ token only from Level 74",
  );
}

console.log("E. Finishing a round");
{
  const s = addToCrate(fresh(), ["tomato", "cheddar"], 20);
  const r = roundFor(s, 20)!;
  const done = finishRound(s, { stars: 3, score: 2000, tokens: r.tokens });
  assert(
    r.queued === 0 &&
      fridgeSortOf(done.save).crate === undefined &&
      fridgeSortOf(done.save).counts === undefined,
    "E1: the shown pieces leave the basket (and the keys go when it is empty)",
  );
  const part = addToCrate(fresh(), all.slice(0, 10), 20);
  const rp = roundFor(part, 20)!;
  const afterPart = finishRound(part, { stars: 1, score: 500, tokens: rp.tokens }).save;
  assert(
    rp.ingredients.length === 10 &&
      rp.queued === 0 &&
      fridgeSortOf(afterPart).crate === undefined &&
      fridgeSortOf(afterPart).counts === undefined,
    // RULE CHANGE (developer 2026-12-26: one session a delivery): ten ingredients used to be two rounds; now each is in the one basket with fewer pieces.
    "E2: a delivery of ten ingredients is one round with all ten in it, and nothing stays for another",
  );
  assert(
    done.effects.hype === 15 &&
      secondFloorOf(done.save).hype === 15 &&
      HYPE_BY_STARS.join() === "0,5,10,15",
    "E3: three stars add 15 Hype (the Second Floor's Rush meter)",
  );
  const one = finishRound(s, { stars: 1, score: 100, tokens: r.tokens });
  const none = finishRound(s, { stars: 0, score: 10, tokens: r.tokens });
  assert(
    secondFloorOf(one.save).hype === 5 &&
      secondFloorOf(none.save).hype === 0 &&
      none.save.business.secondFloor === s.business.secondFloor,
    "E4: one star = 5 Hype; no stars = none (and the floor state is not even touched)",
  );
  assert(
    fridgeSortOf(done.save).best?.basic === 2000 &&
      done.effects.newBest &&
      fridgeSortOf(done.save).stars === 3 &&
      fridgeSortOf(done.save).rounds === 1,
    "E5: the best score (per fridge tier), the stars and the round count are kept",
  );
  const lower = finishRound(done.save, { stars: 1, score: 900, tokens: ["tomato"] });
  assert(
    fridgeSortOf(lower.save).best?.basic === 2000 && !lower.effects.newBest,
    "E6: a lower score does not replace the best",
  );
  const comm = structuredClone(s);
  comm.business.refrigerator = { refrigeratorId: "commercial-refrigerator" };
  assert(
    fridgeTierOf(comm) === "commercial" &&
      fridgeSortOf(finishRound(comm, { stars: 2, score: 700, tokens: r.tokens }).save).best
        ?.commercial === 700,
    "E7: the best is kept per fridge tier",
  );
  let m = fresh();
  const magnets: boolean[] = [];
  for (let i = 0; i < 40; i++) {
    m = addToCrate(m, ["tomato"], 20);
    const out = finishRound(m, { stars: 3, score: 1000, tokens: ["tomato"] });
    magnets.push(out.effects.magnet);
    m = out.save;
  }
  assert(
    magnets.slice(0, 9).join() === "false,false,true,false,false,true,false,false,true" &&
      magnets.filter(Boolean).length === MAX_MAGNETS &&
      magnetsOf(m) === MAX_MAGNETS,
    "E8: a magnet for every 3 three-star rounds, 12 in all, never more",
    magnets.filter(Boolean).length,
  );
  const prac = finishRound(s, { stars: 3, score: 5000, tokens: r.tokens, practice: true });
  assert(
    prac.save === s && prac.effects.hype === 0 && !prac.effects.magnet,
    "E9: a practice round changes nothing at all",
  );
  const auto = autoPutAway(s);
  assert(
    fridgeSortOf(auto).crate === undefined &&
      secondFloorOf(auto).hype === 0 &&
      fridgeSortOf(auto).stars === 0 &&
      autoPutAway(auto) === auto,
    "E10: the Prep Cook puts the crate away: no stars, no Hype, no magnet",
  );
}

console.log("F. It never touches money or stock");
{
  const base = fresh();
  base.business = {
    ...base.business,
    inventory: { tomato: { ingredientId: "tomato", quantity: 3, unitCost: 100, purchaseDay: 1 } },
  } as SaveData["business"];
  base.economyLedger = [
    {
      id: "x",
      category: "inventory-purchase",
      amount: -300,
      description: "tomato",
      at: 1,
    } as never,
  ];
  let s = addToCrate(base, ["tomato", "carrot"], 30);
  const r = roundFor(s, 30)!;
  const out = finishRound(s, { stars: 3, score: 1000, tokens: r.tokens });
  const strip = (x: SaveData) => {
    const c = structuredClone(x) as SaveData;
    delete c.business.fridgeSort;
    delete c.business.secondFloor;
    delete (c.business as { inventory?: unknown }).inventory;
    return JSON.stringify(c);
  };
  const t0 = base.business.inventory.tomato!;
  const t1 = out.save.business.inventory.tomato!;
  assert(
    out.save.credits === base.credits &&
      t1.quantity === t0.quantity &&
      t1.unitCost === t0.unitCost &&
      t1.purchaseDay === Math.min(t0.purchaseDay + 2, base.business.calendar.businessDay + 2) &&
      Object.keys(out.save.business.inventory).join() === "tomato" &&
      JSON.stringify(out.save.economyLedger) === JSON.stringify(base.economyLedger) &&
      strip(out.save) === strip(base),
    "F1: credits, quantities, prices, the ledger and everything else are identical before and after a round; only the sort state, Hype and the stock's purchase day (the freshness reward, +2 days at three stars) change",
    [t0, t1],
  );
  s = autoPutAway(s);
  assert(
    strip(s) === strip(base) && s.credits === base.credits,
    "F2: the Prep Cook's tidy-up moves nothing either",
  );
}

console.log("G. Saves");
{
  const old = fresh();
  assert(
    old.business.fridgeSort === undefined &&
      fridgeSortOf(old).crate === undefined &&
      fridgeSortOf(old).stars === 0,
    "G1: an old save (no field) reads as nothing waiting",
  );
  const junk = fresh();
  junk.business.fridgeSort = {
    crate: ["tomato", 5, "nope", "tomato", null, "apple"] as never,
    seed: -4 as never,
    best: { basic: -3, commercial: "x", professional: 800.9 } as never,
    stars: "many" as never,
    perfect: -1 as never,
    rounds: 2.7 as never,
  };
  const c = fridgeSortOf(junk);
  assert(
    JSON.stringify(c.crate) === JSON.stringify(["tomato", "apple"]) &&
      c.seed === 0 &&
      c.stars === 0 &&
      c.perfect === 0 &&
      c.rounds === 2 &&
      JSON.stringify(c.best) === JSON.stringify({ professional: 800 }),
    "G2: garbage is dropped: unknown ids, duplicates, negative and non-numeric values",
    c,
  );
  const s = addToCrate(fresh(), ["tomato", "carrot"], 30);
  assert(
    JSON.stringify(fridgeSortOf(JSON.parse(JSON.stringify(s)))) === JSON.stringify(fridgeSortOf(s)),
    "G3: the state survives a JSON round trip unchanged",
  );
  const bad = fresh();
  bad.business.fridgeSort = { crate: "not an array" as never };
  assert(
    fridgeSortOf(bad).crate === undefined && roundFor(bad, 30) === null,
    "G4: a crate that is not a list is simply empty",
  );
}

console.log("H. Simulated players");
{
  let seed = 20261103;
  const rnd = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  const levels = [14, 20, 27, 40, 44, 60, 74, 120];
  const crates: IngredientId[][] = [];
  for (let i = 0; i < 60; i++) {
    const n = 4 + Math.floor(rnd() * 12);
    crates.push([...all].sort(() => rnd() - 0.5).slice(0, n));
  }
  // A player: `ms` per drop, and the chance that a drop is on a WRONG target. The round is played with the real rules.
  const play = (level: number, crate: IngredientId[], ms: number, wrong: number) => {
    const r = roundFor(addToCrate(fresh(), crate, level), level)!;
    const drops: boolean[] = [];
    let t = 0;
    for (const _ of r.tokens) {
      let ok = false;
      while (!ok && t < r.timeMs) {
        t += ms;
        if (t > r.timeMs) break;
        ok = rnd() >= wrong;
        drops.push(ok);
      }
      if (!ok) break;
    }
    const score = scoreRound({ drops, tokens: r.tokens.length, msLeft: Math.max(0, r.timeMs - t) });
    return starsFor(score, r.tokens.length, level);
  };
  const profile = (ms: number, wrong: number) => {
    const d = [0, 0, 0, 0];
    for (const level of levels) for (const crate of crates) d[play(level, crate, ms, wrong)]++;
    const n = d.reduce((a, b) => a + b, 0);
    return { d, n, atLeast: (k: number) => d.slice(k).reduce((a, b) => a + b, 0) / n };
  };
  const fast = profile(900, 0);
  assert(
    fast.d[3] === fast.n,
    "H1: a fast, flawless player (0.9 s a token) gets three stars at every level and crate size",
    fast.d,
  );
  const steady = profile(2000, 0);
  assert(
    steady.d[3] === steady.n,
    "H2: a flawless player at 2 s a token also gets three stars (accuracy matters more than speed)",
    steady.d,
  );
  const slowFlawless = profile(2600, 0);
  assert(
    slowFlawless.d[3] === 0 && slowFlawless.atLeast(2) === 1,
    "H3: flawless but slow (2.6 s a token) = two stars, never three",
    slowFlawless.d,
  );
  // RULE CHANGE (developer 2026-12-26, one basket a delivery): the basket is now always FULL (15-22 pieces here; whole ingredients used to be left for the next one), and at
  // 2.2 s a piece a flawless round earns three stars only from 13-18 pieces up. So careful rounds that happen to be flawless (0.95 ^ 15 = 46 %, 0.95 ^ 22 = 32 %) now earn it:
  // 39 % measured, it was 22 %. The scoring rules did not change, and H4b still proves that one mistake always costs the third star.
  const careful = profile(2200, 0.05);
  assert(
    careful.atLeast(1) >= 0.995 && careful.atLeast(2) >= 0.72 && careful.d[3] / careful.n <= 0.42,
    "H4: a careful player (2.2 s, 5 % wrong drops): a star at least 99.5 % of rounds, two or more at least 18 times in 25; the rounds with three stars are the FLAWLESS ones (H4b: a mistake always costs it). Since 2026-11-12 a basket holds 12-22 pieces (was 8-16), a flawless careful round is rarer to miss by luck and a lucky one earns three: at most 42 % of careful rounds (39 % measured; 22 % until 2026-12-26, 6 % with the small baskets), and 1 round in 480 of unlucky wrong drops can end with no star (before: none in 480)",
    careful.d,
  );
  // H4b: the rule itself, not a percentage: at every size and level one wrong drop in the middle never earns three stars, and a careful pace with two
  // wrong drops still earns a star.
  {
    let threeAfterMistake = 0;
    let zeroWithTwo = 0;
    for (const level of [4, 14, 20, 27, 44, 74, 120])
      for (const n of [4, 8, 12, 15, 18, 22]) {
        const limit = timeLimitMs(n, level);
        const drops = Array(n + 1).fill(true);
        drops[Math.floor(n / 2)] = false;
        const one = scoreRound({ drops, tokens: n, msLeft: Math.max(0, limit - 2000 * (n + 1)) });
        if (starsFor(one, n, level) === 3) threeAfterMistake++;
        const two = Array(n + 2).fill(true);
        two[1] = false;
        two[Math.floor(n / 2)] = false;
        const sc = scoreRound({
          drops: two,
          tokens: n,
          msLeft: Math.max(0, limit - 2200 * (n + 2)),
        });
        if (n >= 8 && starsFor(sc, n, level) === 0) zeroWithTwo++;
      }
    assert(
      threeAfterMistake === 0 && zeroWithTwo === 0,
      "H4b: at every level and basket size (4-22 pieces) one wrong drop always costs the third star, and a careful pace with two wrong drops still earns a star",
      { threeAfterMistake, zeroWithTwo },
    );
  }
  const average = profile(3000, 0.1);
  assert(
    average.atLeast(1) >= 0.95 && average.d[3] === 0,
    "H5: an average player (3 s, 10 % wrong) gets a star 95 % of the time and never three",
    average.d,
  );
  const slow = profile(4500, 0.15);
  assert(
    slow.d[3] === 0 && slow.d[0] > 0 && slow.atLeast(2) < 0.35,
    "H6: a slow, sloppy player (4.5 s, 15 % wrong) never gets three and often none",
    slow.d,
  );
  let randomStars = 0;
  let randomThree = 0;
  let randomRuns = 0;
  for (const level of levels)
    for (const crate of crates) {
      const q = play(level, crate, 1500, 1 - 1 / Math.max(5, difficultyAt(level).minTargets));
      randomStars += q;
      randomThree += q === 3 ? 1 : 0;
      randomRuns++;
    }
  assert(
    randomThree === 0 && randomStars / randomRuns < 0.35,
    "H7: a player dropping at random never gets three stars and averages under a third of a star",
    { avg: randomStars / randomRuns, three: randomThree, runs: randomRuns },
  );
}

console.log("J. Expiring food (Level 74+), achievements, magnets");
{
  const day = 12;
  const withStock = (ids: IngredientId[], ageLeft: number[]): SaveData => {
    const s = fresh();
    s.business.calendar = { ...s.business.calendar, businessDay: day };
    ids.forEach((id, i) => {
      s.business.inventory[id] = {
        ingredientId: id,
        quantity: 3,
        unitCost: 100,
        purchaseDay: day - (shelfLifeForIngredient(id) - ageLeft[i]!),
      };
    });
    return s;
  };
  const crate: IngredientId[] = ["tomato", "carrot", "cheddar", "apple", "salmon", "basil"];
  const sv = withStock(["tomato", "cheddar", "salmon", "apple"], [1, 1, 2, 30]);
  const stockBefore = JSON.stringify(sv.business.inventory);
  const at74 = expiringTokens(sv, crate, 74);
  assert(
    at74.size === MAX_EXPIRING_TOKENS &&
      MAX_EXPIRING_TOKENS === 2 &&
      at74.has("tomato") &&
      at74.has("cheddar"),
    "J1: exactly two tokens are expiring (⏳) in the crate: the two spoiling tonight, never more than two",
    [...at74],
  );
  assert(
    expiringTokens(sv, crate, 73).size === 0 && expiringTokens(sv, crate, 20).size === 0,
    "J2: no expiring tokens below Level 74 (the bonus is off there)",
  );
  assert(
    [...at74].every((id) => crate.includes(id) && sv.business.inventory[id]) && !at74.has("apple"),
    "J3: only food in the crate that is really about to spoil counts (a fresh apple never does)",
    [...at74],
  );
  assert(
    JSON.stringify(sv.business.inventory) === stockBefore,
    "J4: looking at expiring food never changes the stock",
  );
  assert(
    expiringTokens(sv, crate, 74).size === at74.size &&
      [...expiringTokens(sv, crate, 74)].join() === [...at74].join(),
    "J5: the same save gives the same ⏳ tokens (deterministic)",
  );
  const flat = scoreRound({ drops: [true, true, true], tokens: 3, msLeft: 0 });
  const dbl = scoreRound({ drops: [true, true, true], tokens: 3, msLeft: 0 }, new Set([2]));
  assert(
    dbl === flat + pointsFor(2),
    "J6: a doubled right drop pays exactly twice its own points, nothing else changes",
    { flat, dbl },
  );
  assert(
    expiryDoubleActive(20_000, 45_000) && !expiryDoubleActive(15_000, 45_000),
    "J7: the double holds while more than a third of the clock is left",
  );
  const b0 = bestPossible(12, 74);
  const b2 = bestPossible(12, 74, 2);
  assert(
    b2 > b0 && b2 - b0 <= 2 * pointsFor(11),
    "J8: the best possible score counts the ⏳ tokens too, so a crate with expiring food is not easier to ace",
    { b0, b2 },
  );
  const idealLeft = timeLimitMs(12, 74) - 12 * 1000;
  const doubledScore = scoreRound(
    { drops: Array.from({ length: 12 }, () => true), tokens: 12, msLeft: idealLeft },
    new Set([10, 11]),
  );
  assert(
    doubledScore === b2 && starsFor(doubledScore, 12, 74, 2) === 3,
    "J9: a flawless round at the reference pace that doubles the two ⏳ tokens at the end of the streak equals the best possible and gets three stars",
    { doubledScore, b2 },
  );
  // achievements: badges only
  const a = fresh();
  a.business.fridgeSort = { rounds: 10, perfect: 5 };
  const ach = achievementsFor(a).filter((x) => /^ach-(tidy|perfect)-/.test(x.id));
  assert(
    ach.length === 4 && ach.every((x) => x.reward === 0),
    "J10: Tidy fridge / Perfect crate are four badge-only achievements (no money, so the economy does not move)",
    ach.map((x) => [x.id, x.reward]),
  );
  assert(
    ach.find((x) => x.id === "ach-tidy-10")?.reached === true &&
      ach.find((x) => x.id === "ach-perfect-5")?.reached === true &&
      ach.find((x) => x.id === "ach-tidy-50")?.reached === false &&
      ach.find((x) => x.id === "ach-perfect-25")?.reached === false,
    "J11: 10 crates reach Tidy fridge, 5 three-star crates reach Perfect crate, the next tiers are not reached",
  );
  const m = fresh();
  m.business.fridgeSort = { perfect: 40 };
  assert(
    magnetsOf(m) === MAX_MAGNETS && magnetsOf(fresh()) === 0,
    "J12: magnets cap at 12 and a new save has none",
  );
}

console.log("K. The morning delivery fills the crate");
{
  const base = fresh();
  base.levelProgress = {
    currentLevelId: "level-40",
    highestUnlockedLevelId: "level-40",
    completedLevelIds: Array.from({ length: 39 }, (_, i) => `level-${i + 1}`),
    campaignVersion: 3,
  } as SaveData["levelProgress"];
  base.credits = 5_000_000;
  base.business.inventory = {};
  base.business.restaurantDay = {
    day: 12,
    opened: false,
    servicesDone: 0,
    servicesPlanned: 0,
    closingDue: false,
    openingCredits: null,
    openingLevel: null,
  } as SaveData["business"]["restaurantDay"];
  const night = afterNight(setStandingOrder(base, "fresh", true), 40);
  const arrived = night.received.flatMap((r) => r.lines.map((l) => l.id));
  const filled = addToCrate(night.save, arrived, 40);
  const crate = fridgeSortOf(filled).crate ?? [];
  assert(arrived.length > 0, "K1: the standing order really delivered something", arrived);
  assert(
    crate.length > 0 && crate.every((id) => arrived.includes(id) && id in INGREDIENTS),
    "K2: what arrived (ingredients only) is on the crate",
    { arrived, crate },
  );
  assert(
    filled.credits === night.save.credits &&
      JSON.stringify(filled.economyLedger) === JSON.stringify(night.save.economyLedger) &&
      JSON.stringify(filled.business.inventory) === JSON.stringify(night.save.business.inventory),
    "K3: filling the crate moves no money, no ledger entry and no stock",
  );
  const app = fs.readFileSync(path.join(ROOT, "src/App.tsx"), "utf8");
  assert(
    /afterNight\([\s\S]{0,400}\)[\s\S]{0,300}addToCrate\(\s*night\.save,\s*night\.received/.test(
      app,
    ),
    "K4: App puts the night's delivery on the crate when the day closes",
  );
}

console.log("L. The basket: pieces, the freshness reward, the pictures on the shelves, Level 3");
{
  // the reward: two stars +1 day, three +2, capped two days ahead of today, only for stock the player has
  const day = 10;
  const stocked = (): SaveData => {
    const s = fresh();
    s.business.calendar = { ...s.business.calendar, businessDay: day };
    s.business.inventory.tomato = {
      ingredientId: "tomato",
      quantity: 2,
      unitCost: 90,
      purchaseDay: day,
    };
    return s;
  };
  const base = addToCrate(stocked(), ["tomato", "cheddar"], 20);
  const r = roundFor(base, 20)!;
  const day0 = (o: { save: SaveData }) => o.save.business.inventory.tomato!.purchaseDay;
  const o1 = finishRound(base, { stars: 1, score: 400, tokens: r.tokens });
  const o2 = finishRound(base, { stars: 2, score: 800, tokens: r.tokens });
  const o3 = finishRound(base, { stars: 3, score: 1200, tokens: r.tokens });
  assert(
    FRESH_DAYS_BY_STARS.join() === "0,0,1,2" &&
      day0(o1) === day &&
      day0(o2) === day + 1 &&
      day0(o3) === day + 2 &&
      o3.effects.freshDays === 2 &&
      o3.effects.freshened!.join() === "tomato" &&
      o1.effects.freshened!.length === 0,
    "L1: 1 star keeps the stock as it is, 2 stars +1 day, 3 stars +2 days of freshness (only on stock the player has)",
    [day0(o1), day0(o2), day0(o3)],
  );
  const again = finishRound(addToCrate(o3.save, ["tomato"], 20), {
    stars: 3,
    score: 1200,
    tokens: ["tomato"],
  });
  assert(
    day0(again) === day + MAX_FRESH_DAYS_AHEAD &&
      o3.save.business.inventory.tomato!.quantity === 2 &&
      o3.save.business.inventory.tomato!.unitCost === 90 &&
      o3.save.credits === base.credits,
    "L2: it never goes more than 2 days past today, and never changes quantity, price or credits",
    day0(again),
  );
  const practice = finishRound(base, { stars: 3, score: 1200, tokens: r.tokens, practice: true });
  assert(practice.save === base, "L3: a practice round gives no freshness either");
  // the pictures on the shelves
  const salad = zoneExamples("veg-salad", ["tomato", "carrot", "cucumber"], 3);
  assert(
    salad.join() === "tomato,cucumber,pepper" &&
      zoneExamples("veg-roots").length === 3 &&
      zoneExamples("veg-roots").every((id) => targetOf(id) === "veg-roots") &&
      zoneExamples("dairy", ["cheddar"], 2)[0] === "cheddar",
    "L4: a shelf shows up to 3 pictures of what lives there, the basket's own first",
    salad,
  );
  // the chip counts pieces
  const w = addToCrate(fresh(), ["tomato", "cheddar"], 20, { tomato: 1, cheddar: 1 });
  assert(
    piecesWaiting(w) === piecesFor("tomato", 1) + piecesFor("cheddar", 1) &&
      piecesWaiting(fresh()) === 0,
    "L5: the 'Put it away' chip counts the loose pieces waiting",
    piecesWaiting(w),
  );
  // Level 5: the news card, the first baskets are small and have hints
  const news = restaurantNewsAt(FRIDGE_SORT_FIRST_LEVEL);
  assert(
    news.minigame === "fridge-sort" &&
      restaurantNewsAt(3).minigame === "delivery-inspection" &&
      restaurantNewsAt(4).minigame === null &&
      hasNewsToShow(news),
    "L6: Level 5's pre-service check announces Fridge Sort (once)",
  );
  const first = roundFor(addToCrate(fresh(), all.slice(0, 12), 3), FRIDGE_SORT_FIRST_LEVEL)!;
  assert(
    first.tokens.length <= 12 && first.difficulty.hint === "always" && first.targets.length >= 4,
    "L7: the first baskets are the smallest (12 pieces at most; 8 until 2026-11-12), with the shelf hint always on",
    first.tokens.length,
  );
  const game = fs.readFileSync(
    path.join(ROOT, "src/components/kc/inventory/FridgeSortGame.tsx"),
    "utf8",
  );
  assert(
    // RULE CHANGE (developer 2026-12-26, "not just essays": the picture guides, kc/howto/GameGuide.tsx)
    /<GameGuide id="fridge-sort" testId="sort-guide"/.test(game) &&
      /fridgeSortOf\(save\)\.rounds \?\? 0\) === 0/.test(game) &&
      /data-testid="sort-help"/.test(game) &&
      // changed 2026-11-07 (developer: "you can add emojis or ingredient assets to show which goes to which box"): each shelf's name chip
      // now carries its emoji next to the painted piece and the ingredient pictures
      /data-shelf-icon/.test(game) &&
      /\{t\.icon\}/.test(game),
    "L8: the screen opens with its picture guide the first time and from the ? button, and each shelf's name chip carries its emoji",
  );
}

// RULE CHANGE (developer 2026-12-26: "instead of multiple fridge sort sessions, buy at least 3 days of ingredients and stock it together in a single session, and don't let it
// come again in 2-3 days"): a delivery is ONE basket (it was up to three, each checked and unpacked, with a run of baskets for the bonus). The bonus is for the DAYS of food
// bought together, same amounts (+10 / +20). The rest between deliveries is checked in `stock-days-qa`.
console.log("M. Big deliveries: one basket, one session, a bonus for the days of food");
{
  assert(
    bigDeliveryHype(1) === 0 &&
      bigDeliveryHype(2) === 10 &&
      bigDeliveryHype(3) === BIG_DELIVERY_HYPE_MAX &&
      bigDeliveryHype(9) === BIG_DELIVERY_HYPE_MAX,
    "M1: +10 Hype for each day of food after the first, never more than +20 (the full bonus with three days)",
  );
  const ids = all.slice(0, 5);
  const hundred = (list: readonly string[]) => Object.fromEntries(list.map((id) => [id, 100]));
  const s = addToCrate(fresh(), ids, 14, hundred(ids));
  const total = basketsLeft(s, 14);
  assert(
    total === 1 &&
      MAX_BASKETS_WAITING === 1 &&
      piecesWaiting(s) === 15 &&
      fridgeSortOf(s).crate!.length === 5 &&
      basketsLeft(fresh(), 14) === 0 &&
      basketsLeft(s, 2) === 0,
    "M2: a big delivery is one basket of 15 pieces at Level 14 (was 3 baskets), every ingredient still in it (0 when nothing waits or the game is closed)",
    { total, pieces: piecesWaiting(s) },
  );
  {
    // Every level, the biggest shopping there is (24 different ingredients, bought twice): one basket within the level's size, and it is full.
    let bad: unknown = null;
    for (let level = FRIDGE_SORT_FIRST_LEVEL; level <= 91; level++) {
      const many = all.slice(0, 24);
      let big = addToCrate(fresh(), many, level, hundred(many));
      big = addToCrate(big, many, level, hundred(many));
      const round = roundFor(big, level)!;
      if (
        !bad &&
        (basketsLeft(big, level) !== 1 ||
          round.queued !== 0 ||
          round.tokens.length !== round.difficulty.maxTokens)
      )
        bad = { level, queued: round.queued, tokens: round.tokens.length };
    }
    const small = addToCrate(fresh(), ["tomato", "onion"], 14, { tomato: 1, onion: 1 });
    assert(
      bad === null && piecesWaiting(small) === piecesFor("tomato", 1, 8) + piecesFor("onion", 1, 8),
      "M2b: at every level the biggest shopping (bought twice) is one full basket of the level's size, nothing left for a second one; a small delivery is untouched",
      bad,
    );
  }
  const done = finishRound(s, { stars: 2, score: 900, tokens: roundFor(s, 14)!.tokens });
  assert(
    fridgeSortOf(done.save).crate === undefined &&
      basketsLeft(done.save, 14) === 0 &&
      roundFor(done.save, 14) === null &&
      (done.effects.bigHype ?? 0) === 0 &&
      secondFloorOf(done.save).hype === 10,
    "M3: one round puts the whole delivery away; a delivery for one day has no bonus",
  );
  const threeDays = addToCrate(fresh(), ids, 14, hundred(ids), { rest: 3, days: 3 });
  const starred = finishRound(threeDays, {
    stars: 2,
    score: 900,
    tokens: roundFor(threeDays, 14)!.tokens,
  });
  const noStar = finishRound(threeDays, {
    stars: 0,
    score: 10,
    tokens: roundFor(threeDays, 14)!.tokens,
  });
  assert(
    starred.effects.bigHype === 20 &&
      starred.effects.days === 3 &&
      secondFloorOf(starred.save).hype === 10 + 20 &&
      (noStar.effects.bigHype ?? 0) === 0 &&
      fridgeSortOf(noStar.save).crate === undefined,
    "M4: three days of food sorted with a star pay the full +20 Hype on top; without a star no bonus, and the delivery is still put away",
  );
  // an old save with several baskets waiting (as they were stored until 2026-12-26)
  const old = fresh();
  old.business = {
    ...old.business,
    fridgeSort: {
      crate: ids,
      counts: Object.fromEntries(ids.map((id) => [id, 8])),
      chain: 2,
    } as never,
  };
  const oldDone = finishRound(old, { stars: 3, score: 900, tokens: roundFor(old, 14)!.tokens });
  assert(
    basketsLeft(old, 14) === 1 &&
      fridgeSortOf(oldDone.save).crate === undefined &&
      !("chain" in fridgeSortOf(old)),
    "M5: an old save with three baskets waiting has one session left, and its run of baskets is forgotten",
  );
  assert(
    finishRound(threeDays, {
      stars: 3,
      score: 1500,
      tokens: roundFor(threeDays, 14)!.tokens,
      practice: true,
    }).save === threeDays &&
      fridgeSortOf(autoPutAway(threeDays)).days === undefined &&
      fridgeSortOf(autoPutAway(threeDays)).crate === undefined,
    "M6: practice changes nothing; the Prep Cook puts the whole delivery away",
  );
  const junk = fridgeSortOf({
    ...fresh(),
    business: {
      ...fresh().business,
      fridgeSort: { crate: ["tomato"], day: -4, restUntil: "x", days: 99 } as never,
    },
  });
  assert(
    junk.day === undefined && junk.restUntil === undefined && junk.days === 3,
    "M7: bad saved days read as none, and a delivery is never for more than three days",
    junk,
  );
  const panel = fs.readFileSync(path.join(ROOT, "src/components/kc/MarketPlanPanel.tsx"), "utf8");
  const gameSrc = fs.readFileSync(
    path.join(ROOT, "src/components/kc/inventory/FridgeSortGame.tsx"),
    "utf8",
  );
  assert(
    /market-plan-stock-up/.test(panel) &&
      /sort-big-delivery/.test(gameSrc) &&
      !/sort-chain|sort-more-baskets/.test(gameSrc),
    "M8: the Market plan says the food is for three days in one go, and the game shows the bonus and never another basket",
  );
}

console.log("I. The rules file");
{
  const src = fs.readFileSync(path.join(ROOT, "src/game/business/fridgeSort.ts"), "utf8");
  assert(!/Math\.random\s*\(/.test(src), "I1: no Math.random (the token order is seeded)");
  assert(
    !/EconomyLedger|appendLedgerEntry|debitWallet|economy\/wallet|credits\s*[:+\-=]/.test(
      src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, ""),
    ),
    "I2: the rules file has no wallet, ledger or credits code",
  );
}

console.log("J. The held piece's shelf (developer 2026-12-27)");
{
  const game = fs
    .readFileSync(path.join(ROOT, "src/components/kc/inventory/FridgeSortGame.tsx"), "utf8")
    .replace(/\r\n/g, "\n");
  assert(
    /const litTarget = selected !== null \? targetOf\(tokens\[selected\]!\) : null;/.test(game) &&
      /const lit = litTarget === t\.id \|\| hint === t\.id;/.test(game),
    "J1: a piece tapped or dragged lights its own shelf, at every level (no tier switches it off)",
  );
}

console.log(
  failures === 0 ? "\nFRIDGE SORT QA: ALL PASS" : `\nFRIDGE SORT QA: ${failures} FAILURE(S)`,
);
process.exit(failures === 0 ? 0 : 1);
