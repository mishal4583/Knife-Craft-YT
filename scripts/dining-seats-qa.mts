/**
 * DINING SEATS (developer 2026-12-08: "why is customer sitting not arranged properly for all screens"). The chairs are part of the paintings, so:
 *   A. every party table of every room (6 wide, 6 upright) has four DIFFERENT chairs, the first one with its back to us
 *   B. a guest's spot is on their chair, inside the picture, and each guest is cut along their own chair's line (nothing is drawn below it)
 *   C. an adult does not move when they sit down; a child is raised so their head still shows
 *   D. the plates lie on the table top, one per guest
 *   E. both dining views and the other diners take their chairs from this one place; a walker turns without fading
 *   F. the Restaurant map's walking guests (12 plans) and the Second Floor's (2) each sit on a painted chair of their own, drawn there while they sit
 *   G. no guest's sitting picture is drawn too low to be seen, every guest look is measured, and map guests still move as they eat
 * Pure; the pictures themselves were checked by eye (see docs/REFERENCE.md "Dining room seating").
 */
import { readFileSync } from "node:fs";
import {
  TALL_ASPECT,
  TALL_CELL,
  WIDE_ASPECT,
  WIDE_CELL,
  SEATED_HEAD,
  SEATED_SHOWS,
  chairSpot,
  edgeY,
  floorSeat,
  seatedFit,
  seatedLift,
  tallTable,
  type Chair,
} from "../src/game/restaurant/diningSeats.ts";
import { FLOOR_SPOTS, FLOOR_SPOTS_WIDE } from "../src/game/restaurant/floorLife.ts";
import { firstFloorGuests } from "../src/game/restaurant/guestLife.ts";
import { wideOf } from "../src/game/restaurant/guestWalk.ts";
import { ambientDiners } from "../src/game/restaurant/ambientDiners.ts";
import {
  FLOOR_SEATS,
  chairOf,
  floorGeo,
  partySpotsOf,
  plateSpotOf,
} from "../src/game/restaurant/serviceFloor.ts";
import { GUEST_LOOKS, REGULAR_LOOKS } from "../src/game/restaurant/peopleLooks.ts";

let failures = 0;
const check = (ok: boolean, id: string, detail?: unknown) => {
  console.log(`${ok ? "ok  " : "FAIL"} ${id}`, ok ? "" : JSON.stringify(detail));
  if (!ok) failures++;
};
const read = (p: string) => readFileSync(p, "utf8");
const STAGES = Object.keys(FLOOR_SEATS) as (keyof typeof FLOOR_SEATS)[];

const rooms = STAGES.flatMap((stage) =>
  [false, true].flatMap((wide) => {
    const g = floorGeo(wide);
    return g.seats(stage).map((seat, table) => ({ stage, wide, g, seat, table }));
  }),
);

{
  const bad: string[] = [];
  for (const r of rooms) {
    const name = `${r.stage} ${r.wide ? "wide" : "tall"} t${r.table}`;
    const spots = partySpotsOf(r.seat, 4, r.g);
    if (spots.length !== 4) bad.push(`${name}: ${spots.length} spots`);
    for (let i = 0; i < 4; i++)
      for (let j = i + 1; j < 4; j++)
        if (Math.hypot(spots[i]!.x - spots[j]!.x, spots[i]!.y - spots[j]!.y) < 3)
          bad.push(`${name}: guests ${i} and ${j} on top of each other`);
    if (chairOf(r.seat, 0).facing !== "up") bad.push(`${name}: the first chair faces us`);
    if (partySpotsOf(r.seat, 1, r.g)[0] !== r.seat.seat) bad.push(`${name}: a lone guest's seat`);
  }
  check(
    rooms.length === 24 && bad.length === 0,
    "A1: 24 party tables, four separate chairs each, the first with its back to us",
    bad,
  );
}

type Sitter = {
  name: string;
  chair: Chair;
  spot: { x: number; y: number };
  cell: number;
  aspect: number;
};
const sitters: Sitter[] = [
  ...rooms.flatMap((r) =>
    partySpotsOf(r.seat, 4, r.g).map((spot, i) => ({
      name: `${r.stage} ${r.wide ? "wide" : "tall"} t${r.table} #${i}`,
      chair: chairOf(r.seat, i),
      spot,
      cell: r.g.cell(r.stage),
      aspect: r.g.aspect,
    })),
  ),
  ...STAGES.flatMap((stage) =>
    ambientDiners(stage).map((d) => ({
      name: d.id,
      chair: d.chair,
      spot: d.at,
      cell: WIDE_CELL[stage],
      aspect: WIDE_ASPECT,
    })),
  ),
];

{
  const bad: string[] = [];
  for (const s of sitters) {
    const want = chairSpot(s.chair, s.cell, s.aspect);
    if (Math.abs(want.x - s.spot.x) > 0.01 || Math.abs(want.y - s.spot.y) > 0.01)
      bad.push(`${s.name}: not on its chair`);
    if (s.spot.x < 5 || s.spot.x > 95 || s.spot.y < 20 || s.spot.y > 90)
      bad.push(`${s.name}: outside the room`);
    if (!s.chair.edge.every(([x], i, a) => i === 0 || x > a[i - 1]![0]))
      bad.push(`${s.name}: the cut line runs backwards`);
    // the cut: the lowest drawn point of the cell is the chair's own line, between the head (0.125) and the feet (0.925)
    const fit = seatedFit(s.chair, s.spot, s.cell, s.aspect);
    const low = Math.max(...fit.clip.map(([, y]) => y));
    if (!(low > 35 && low < 85)) bad.push(`${s.name}: cut at ${low.toFixed(0)} % of the figure`);
  }
  check(
    sitters.length >= 110 && bad.length === 0,
    `B1: all ${sitters.length} seated guests sit on their own chair, in the room, cut along its line`,
    bad.slice(0, 12),
  );
}

{
  const bad: string[] = [];
  for (const s of sitters) {
    const adult = seatedFit(s.chair, s.spot, s.cell, s.aspect, 1);
    // (a side chair's figure is shifted across its cell: only the height must not jump)
    if (Math.abs(adult.dy) > 8) bad.push(`${s.name}: drops ${adult.dy.toFixed(1)} % on sitting`);
    if (seatedFit(s.chair, s.spot, s.cell, s.aspect, 0.74).dy >= adult.dy - 5)
      bad.push(`${s.name}: a child is not raised`);
  }
  check(
    bad.length === 0,
    "C1: an adult sits without jumping; a child is raised over the chair back",
    bad.slice(0, 8),
  );
}

{
  const bad: string[] = [];
  for (const r of rooms) {
    const t = r.seat.top;
    const plates = [0, 1, 2, 3].map((i) => plateSpotOf(r.seat, i));
    if (plates.some((p) => Math.abs(p.x - t.x) > t.rx || Math.abs(p.y - t.y) > t.ry))
      bad.push(`${r.stage} ${r.wide} t${r.table}: a plate off the table`);
    if (new Set(plates.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)).size !== 4)
      bad.push(`${r.stage} ${r.wide} t${r.table}: two plates in one place`);
  }
  check(bad.length === 0, "D1: every guest's plate lies on the table top, in its own place", bad);
}

{
  const floor = read("src/components/kc/game/ServiceFloor.tsx");
  const cash = read("src/components/kc/game/DiningCashView.tsx");
  const poses = read("src/components/kc/restaurantMap/GuestPoses.tsx");
  check(
    /chair: chairOf\(table, i\)/.test(floor) &&
      /chair: chairOf\(table, i\)/.test(cash) &&
      /chair: d\.chair/.test(floor) &&
      /seatedFit\(chair, spot, cell, aspect, scale, seatedLift\(id, chair\.facing\)\)/.test(poses),
    "E1: the order screen, the served card's room and the other diners all seat by the same chairs",
  );
  check(
    /animation-timing-function:step-end/.test(floor),
    "E2: a walker turns at once (the four facings never fade into a see-through figure)",
  );
  check(
    tallTable("humble", 0).chairs.length === 4 &&
      TALL_CELL > 0 &&
      TALL_ASPECT < 1 &&
      edgeY(sitters[0]!.chair.edge, -999) > 0,
    "E3: the upright maps are measured too",
  );
}

{
  const bad: string[] = [];
  let n = 0;
  for (const stage of STAGES) {
    for (const plan of [stage, wideOf(stage)] as const) {
      const guests = firstFloorGuests(plan);
      const seats = guests.map((g) => g.seat);
      if (guests.length !== 7 || seats.some((s) => !s)) {
        bad.push(`${plan}: ${seats.filter(Boolean).length} of 7 have a chair`);
        continue;
      }
      n += seats.length;
      const spots = seats.map((s) => chairSpot(s!.chair, s!.cell, s!.aspect));
      // (neighbouring chairs of a small table overlap in this view; one chair would be the same point)
      for (let i = 0; i < spots.length; i++)
        for (let j = i + 1; j < spots.length; j++)
          if (Math.hypot(spots[i]!.x - spots[j]!.x, spots[i]!.y - spots[j]!.y) < 1.2)
            bad.push(`${plan}: ${guests[i]!.id} and ${guests[j]!.id} in one chair`);
      guests.forEach((g, i) => {
        // the chair is the one of the table they walked to: a step away, never across the room
        const sit = g.stops.find((x) => x.pose === "sit")!;
        if (Math.hypot(spots[i]!.x - sit.x, spots[i]!.y - sit.y) > 9)
          bad.push(`${plan}: ${g.id} jumps from their walk to their chair`);
      });
    }
  }
  for (const wide of [false, true]) {
    const spotsOf = wide ? FLOOR_SPOTS_WIDE : FLOOR_SPOTS;
    spotsOf.seats.forEach((walk, i) => {
      const s = floorSeat(wide, i);
      if (!s) return bad.push(`second floor ${wide}: seat ${i} has no chair`);
      n++;
      const at = chairSpot(s.chair, s.cell, s.aspect);
      if (Math.hypot(at.x - walk.x, at.y - walk.y) > 5)
        bad.push(`second floor ${wide}: seat ${i} is far from where its guest walks`);
    });
  }
  const life = read("src/components/kc/restaurantMap/FloorLife.tsx");
  check(
    n === 106 && bad.length === 0 && /data-testid="floor-seated"/.test(life),
    "F1: all 84 map seats and 22 Second Floor seats are painted chairs, drawn while the guest sits",
    { n, bad: bad.slice(0, 10) },
  );
}

{
  const looks = [...REGULAR_LOOKS, ...GUEST_LOOKS];
  const missing = looks.filter((id) => !SEATED_HEAD[id]);
  check(looks.length >= 29 && missing.length === 0, "G1: every guest look is measured", missing);
  // the cut line of each facing, as seatedFit draws it: how much of the cell's height is above it is the cut itself
  const chair = (facing: Chair["facing"]): Chair => ({
    facing,
    x: 50,
    edge: [
      [40, 60],
      [60, 60],
    ],
  });
  const low: string[] = [];
  for (const id of looks)
    for (const facing of ["down", "r", "l"] as const) {
      const fit = seatedFit(chair(facing), { x: 50, y: 70 }, 10, 1, 1, seatedLift(id, facing));
      const cut = Math.max(...fit.clip.map(([, y]) => y)) / 100;
      const shows = cut - SEATED_HEAD[id]![facing === "down" ? 0 : 1] / 160;
      if (shows < SEATED_SHOWS - 0.001) low.push(`${id} ${facing}: ${shows.toFixed(2)}`);
    }
  check(
    low.length === 0,
    "G2: no guest is hidden behind the chair line (Tobias showed only hair)",
    low,
  );
  check(
    /className="floor-seated-eat"/.test(read("src/components/kc/restaurantMap/FloorLife.tsx")),
    "G3: a seated guest on the map still moves as they eat",
  );
}

console.log(failures ? `DINING SEATS QA: ${failures} FAILURE(S)` : "DINING SEATS QA: ALL PASS");
process.exit(failures ? 1 : 0);
