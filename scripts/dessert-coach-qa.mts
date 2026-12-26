// Dessert Run says how to play (developer 2026-12-26, testers: "how do I play?"; "add proper instruction of how to play"). It only explains: no rule, plate or star changes.
//   H1 the hand's advice is right: a player who only follows it wins every plate tried with three stars, quick or slow
//   H2 the hand never points at an empty lane, or at a waiter who would get stuck while others still work
//   H3 the tick and the cross tell the truth: a tick has a block to fetch, a cross has none left for it
//   H4 the line on the board: every state has one, short, and it changes nothing in the round
//   H5 the first plate only: the marks, the lit blocks and the hand stop once a plate is won; the line stays at every level, on both boards
// Run: npx tsx scripts/dessert-coach-qa.mts   (about 10 seconds)
import { readFileSync } from "node:fs";
import { COACH_LINE_MAX, coachLane, coachLine, frontOpen } from "../src/game/business/dessertCoach";
import {
  STEP,
  blocksFor,
  isWaiting,
  makeRun,
  reachableCells,
  starsForPeakWaiting,
  stepRun,
  tapLane,
} from "../src/game/business/dessertRun";
import { dessertRunFor } from "../src/game/business/dessertRunContent";

let failures = 0;
const assert = (ok: boolean, what: string, detail?: unknown) => {
  if (!ok) failures++;
  console.log(`${ok ? "PASS" : "FAIL"} ${what}`, ok ? "" : JSON.stringify(detail ?? ""));
};
const deal = (round: number, day: number) => {
  const p = dessertRunFor(14, day, round);
  return { id: p.dessertId, state: makeRun(p.dessertId, p.seed, p.tier) };
};

const lines = new Map<string, string>();
const lost: string[] = [];
const wrongHand: string[] = [];
const wrongMark: string[] = [];
let plates = 0;
// the first ten desserts (a new player's), then one from each harder band
const rounds = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 15, 25, 35, 45];
for (const round of rounds)
  for (const delay of round < 3 ? [6, 45, 120] : [45]) {
    const { id, state } = deal(round, 1);
    let wait = delay;
    let sent = 0;
    for (let i = 0; state.phase === "play" && i < 60_000; i++) {
      if (i % 10 === 0) {
        const says = coachLine(state, sent, true);
        lines.set(says.id, says.text);
        frontOpen(state).forEach((open, l) => {
          const w = state.lanes[l]![0];
          if ((open === null) !== !w) wrongMark.push(`${id} lane ${l}`);
          if (w && open && !reachableCells(state, w.k).length) wrongMark.push(`${id} tick ${l}`);
        });
      }
      if (--wait <= 0) {
        const lane = coachLane(state);
        if (lane >= 0) {
          const w = state.lanes[lane]?.[0];
          const others = state.spots.some((s) => s && !isWaiting(state, s));
          if (!w) wrongHand.push(`${id}: empty lane`);
          else if (others && blocksFor(state, w.k, w.n).length !== w.n)
            wrongHand.push(`${id}: ${w.n} blocks asked, fewer lit`);
          else if (others && reachableCells(state, w.k).length < w.n)
            wrongHand.push(`${id}: ${w.n} asked, ${reachableCells(state, w.k).length} in reach`);
          tapLane(state, lane);
          sent++;
          wait = delay;
        } else wait = 5;
      }
      stepRun(state, STEP, 1);
    }
    plates++;
    if (state.phase !== "won" || starsForPeakWaiting(state.peakWaiting) < 3)
      lost.push(`${id} delay ${delay}: ${state.phase}, ${state.peakWaiting} stuck`);
  }
assert(
  !lost.length,
  `H1: following the hand wins all ${plates} plates tried with three stars`,
  lost,
);
assert(
  !wrongHand.length,
  "H2: the hand only points at a waiter who can do the whole job, and lights exactly that many blocks",
  wrongHand,
);
assert(
  !wrongMark.length,
  "H3: a tick always has a block to fetch, an empty lane has no mark",
  wrongMark,
);

// a player who taps the crosses: covered, stuck and full lines, down to the jam
{
  const { state } = deal(9, 1);
  let sent = 0;
  for (let i = 0; state.phase === "play" && i < 60_000; i++) {
    if (i % 10 === 0) {
      const says = coachLine(state, sent, false);
      lines.set(says.id, says.text);
      const open = frontOpen(state);
      const bad = open.findIndex((o) => o === false);
      const lane = bad >= 0 ? bad : open.findIndex((o) => o !== null);
      if (lane >= 0 && tapLane(state, lane) === "sent") sent++;
    }
    stepRun(state, STEP, 1);
  }
  assert(
    state.phase === "jam",
    "H4: tapping only the crossed waiters is how a plate is lost",
    state.phase,
  );
}
{
  const need = ["start", "number", "tap", "covered", "stuck", "full", "last"];
  const missing = need.filter((k) => !lines.has(k));
  assert(
    !missing.length,
    "H4: the line speaks at the start, in play, when covered, stuck, full and at the end",
    {
      missing,
      lines: [...lines],
    },
  );
  const long = [...lines.values()].filter((t) => t.length > COACH_LINE_MAX);
  assert(!long.length, `H4: every line is ${COACH_LINE_MAX} characters or fewer`, long);
  const { state } = deal(0, 1);
  const before = JSON.stringify(state);
  coachLine(state, 0, true);
  coachLane(state);
  frontOpen(state);
  blocksFor(state, 1, 19);
  assert(JSON.stringify(state) === before, "H4: asking changes nothing in the round");
}
{
  const read = (p: string) => readFileSync(p, "utf8").replace(/\r\n/g, "\n");
  const K = "src/components/kc/inventory/";
  const game = read(K + "DessertRunGame.tsx");
  assert(
    /view\.teaching = guideDue\(saveRef\.current, "dessert-run"\)/.test(game) &&
      /view\.teach = view\.teaching \? teachView\(/.test(game),
    "H5: the hand, the lit blocks and the marks are for a player who has not won a plate yet",
  );
  assert(
    /coachLine\(state, view\.sent, view\.teaching\)/.test(game) &&
      /phase === "play" && line && !guide \?/.test(game) &&
      /more=\{<RunRules \/>\}/.test(game),
    "H5: the line is there at every level, and the guide has its page of what to tap and what to leave",
  );
  assert(
    /view\.shown = \{ key: "", at: -Infinity, sent: -1 \};\s*setLine\(null\);/.test(game),
    "H5: a new round or a restart says its first line again",
  );
  const boards = ["dessertRunDraw.ts", "dessertRunWide.ts"].filter((f) => {
    const s = read(K + f);
    return !/drawLitBlocks\(/.test(s) || !/drawMark\(/.test(s) || !/drawHand\(/.test(s);
  });
  assert(!boards.length, "H5: the upright and the wide board both show them", boards);
  assert(
    /const still = window\.matchMedia\("\(prefers-reduced-motion: reduce\)"\)\.matches/.test(
      game,
    ) && /beat: still \? 0\.5/.test(game),
    "H5: nothing pulses under Reduced motion",
  );
}
assert(
  /"dessert-run": "Send waiters to carry the dessert away\."/.test(
    readFileSync("src/game/poster/posterData.ts", "utf8"),
  ),
  "H6: the pop-up says what the player really does (it said: tap a lane to serve the guest waiting there)",
);
console.log(
  failures ? `\nDESSERT COACH QA: ${failures} FAILURE(S)` : "\nDESSERT COACH QA: ALL PASS",
);
process.exit(failures ? 1 : 0);
