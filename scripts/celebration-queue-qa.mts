/**
 * Celebration queue QA (developer 2026-12-18, cleanup plan item 6).
 * The app used to hold ONE celebration, so a card set while another was open overwrote it. Now they stand in a list: shown in the order they came,
 * the same card twice only once, closing one shows the next, never more than MAX_QUEUED_CELEBRATIONS.
 * A: order and the card in front. B: no overwrite. C: the same card twice. D: the cap. E: App wiring (source). F: the news components wait for an empty slot.
 */
import { readFileSync } from "node:fs";
import {
  MAX_QUEUED_CELEBRATIONS,
  enqueueCelebration,
  nextCelebration,
  type Celebration,
} from "../src/game/restaurant/celebrations";

let failed = 0;
const check = (name: string, ok: boolean, detail?: unknown) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}`, ok ? "" : JSON.stringify(detail));
  if (!ok) failed++;
};
const card = (kind: Celebration["kind"], title: string, lines: string[] = []): Celebration => ({
  kind,
  emoji: "x",
  title,
  lines,
});

// A
{
  let list: Celebration[] = [];
  list = enqueueCelebration(list, card("chest", "A chest"));
  list = enqueueCelebration(list, card("rank", "Rank up", ["#40"]));
  list = enqueueCelebration(list, card("badge", "Badge"));
  check(
    "A1 the first card set is in front",
    list[0]?.title === "A chest",
    list.map((c) => c.title),
  );
  check(
    "A2 they stand in the order they came",
    list.map((c) => c.kind).join() === "chest,rank,badge",
    list.map((c) => c.kind),
  );
  list = nextCelebration(list);
  check(
    "A3 closing the front card shows the next",
    list[0]?.kind === "rank" && list.length === 2,
    list,
  );
  list = nextCelebration(nextCelebration(list));
  check(
    "A4 closing the last leaves none; closing again is harmless",
    list.length === 0 && nextCelebration(list).length === 0,
    list,
  );
}

// B: the old overwrite bug
{
  const first = card("league", "League up");
  const second = card("popularity", "Popularity rose");
  const list = enqueueCelebration(enqueueCelebration([], first), second);
  check(
    "B1 a second card set while the first is open does NOT replace it",
    list[0] === first && list[1] === second,
    list,
  );
  const input = [first];
  enqueueCelebration(input, second);
  check("B2 the input list is never changed", input.length === 1, input);
}

// C
{
  const a = card("rank", "Rank up", ["#40", "passed Dario"]);
  const again = card("rank", "Rank up", ["#40", "passed Dario"]);
  const other = card("rank", "Rank up", ["#39", "passed Nils"]);
  let list = enqueueCelebration(enqueueCelebration([], a), again);
  check("C1 the same card twice is kept once", list.length === 1, list);
  list = enqueueCelebration(list, other);
  check("C2 a card with other lines is a different card", list.length === 2, list);
}

// D
{
  let list: Celebration[] = [];
  for (let i = 0; i < MAX_QUEUED_CELEBRATIONS + 4; i++)
    list = enqueueCelebration(list, card("dare", `Dare ${i}`));
  check(
    "D1 the list never holds more than the cap",
    list.length === MAX_QUEUED_CELEBRATIONS,
    list.length,
  );
  check(
    "D2 past the cap the NEWEST is dropped (the first ones stay in front)",
    list[0]?.title === "Dare 0" &&
      list[list.length - 1]?.title === `Dare ${MAX_QUEUED_CELEBRATIONS - 1}`,
    list.map((c) => c.title),
  );
}

// E: App uses the queue
{
  const app = readFileSync("src/App.tsx", "utf8");
  check(
    "E1 App keeps the cards in a list state",
    /\[celebrationList, setCelebrationList\] = useState<Celebration\[\]>\(\[\]\)/.test(app),
  );
  check(
    "E2 the card in front is the first of the list",
    /const celebration: Celebration \| null = celebrationList\[0\] \?\? null/.test(app),
  );
  check(
    "E3 setCelebration adds with enqueueCelebration and closes with nextCelebration",
    /card === null \? nextCelebration\(list\) : enqueueCelebration\(list, card\)/.test(app),
  );
  check(
    "E4 the card's close button still calls setCelebration(null)",
    /celebration \? setCelebration\(null\)/.test(app),
  );
}

// F: the news components still wait for an empty slot, so they never pile on
{
  const app = readFileSync("src/App.tsx", "utf8");
  const calm = (
    app.match(/calm=\{homeCalm && !celebration && !levelRewardNotice && !storyEvent\}/g) ?? []
  ).length;
  check("F1 BadgeNews, MementoNews and ReputationNews wait for no card in front", calm === 3, calm);
}

console.log(failed ? `\n${failed} FAILED` : "\nCELEBRATION QUEUE QA: ALL PASS");
process.exit(failed ? 1 : 0);
