// WARM MANIFEST QA (developer 2026-12-17, load audit): src/game/warmManifest.ts names the pictures each screen fetches ahead of time. A path that does not exist in
// public/ would be a wasted request on every player's phone and a sign the audit is stale, so:
//   A  every path of COMMON_ART, MAP_ART, ZONE_ART and GAME_ART is a real file in public/ (and a .webp)
//   B  no path appears twice in one list
//   C  every mini-game id in the manifest is one the registry knows (business/miniGames.ts)
//   D  a game's board list is not empty and not huge (a board over 1.5 MB would be a poster-length wait even warmed)
//   E  the idle lists stay small: the small pictures of the main screens and the map rooms under 1800 KB together
//      (RULE CHANGE note, 2026-12-17: the limit was 1200 KB for the first audit; the second audit added the Restaurant map's rooms and the Kitchen home's screens, which
//      fetched ~560 KB late. The list is exactly what those screens were measured to fetch; the limit still stops it growing unchecked.)
import fs from "node:fs";
import { COMMON_ART, GAME_ART, MAP_ART, ZONE_ART } from "../src/game/warmManifest";
import { MINI_GAMES } from "../src/game/business/miniGames";

let failed = 0;
const check = (id: string, ok: boolean, detail?: unknown) => {
  if (!ok) failed++;
  console.log(
    `${ok ? "PASS" : "FAIL"} ${id}`,
    ok || detail === undefined ? "" : JSON.stringify(detail),
  );
};
const lists: Record<string, readonly string[]> = {
  COMMON_ART,
  MAP_ART,
  ZONE_ART,
  ...Object.fromEntries(Object.entries(GAME_ART).map(([k, v]) => [`GAME_ART.${k}`, v])),
};
const missing = Object.entries(lists).flatMap(([k, v]) =>
  v.filter((n) => !n.endsWith(".webp") || !fs.existsSync(`public/${n}`)).map((n) => `${k}: ${n}`),
);
check(
  "A every manifest path is a real .webp in public/",
  missing.length === 0,
  missing.slice(0, 5),
);
const dupes = Object.entries(lists)
  .filter(([, v]) => new Set(v).size !== v.length)
  .map(([k]) => k);
check("B no list repeats a path", dupes.length === 0, dupes);
const ids = new Set(MINI_GAMES.map((g) => g.id));
const unknown = Object.keys(GAME_ART).filter((id) => !ids.has(id as never));
check("C every game in the manifest is a registered mini-game", unknown.length === 0, unknown);
const kb = (v: readonly string[]) =>
  Math.round(
    v.reduce(
      (a, n) => a + (fs.existsSync(`public/${n}`) ? fs.statSync(`public/${n}`).size : 0),
      0,
    ) / 1024,
  );
const odd = Object.entries(GAME_ART)
  .filter(([, v]) => v.length === 0 || kb(v) > 1500)
  .map(([k, v]) => `${k}: ${v.length} files ${kb(v)} KB`);
check("D every board list has files and stays under 1.5 MB", odd.length === 0, odd);
check("E the idle lists stay small", kb(COMMON_ART) + kb(MAP_ART) + kb(ZONE_ART) < 1800, {
  common: kb(COMMON_ART),
  map: kb(MAP_ART),
  zones: kb(ZONE_ART),
});
console.log(failed ? `WARM MANIFEST QA: ${failed} FAILED` : "WARM MANIFEST QA: ALL PASS");
process.exit(failed ? 1 : 0);
