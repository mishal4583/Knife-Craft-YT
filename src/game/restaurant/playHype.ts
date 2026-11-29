/**
 * DESSERT RUN AND UNLOAD THE VAN PAY HYPE (developer 2026-11-29: "in festival, desert run and unload let players get hype"): a won round gives
 * the same 5 / 10 / 15 by its stars as the other mini-games, once a game day for each of the two (their levels can be replayed at will, so only the
 * day's first win pays). Three stars also count for Reputation (reputation.ts). No money, stock or ledger.
 */
import type { SaveData } from "../SaveManager";
import { HYPE_BY_STARS } from "../business/fridgeSort";
import { playDayOf } from "../business/playDay";
import { addHype } from "./secondFloor";
import { withGameReputation } from "./reputation";

export type FreePlayGame = "dessert-run" | "kitchen-dispatch";

export function withFreePlayWin(save: SaveData, game: FreePlayGame, stars: number): SaveData {
  let out = withGameReputation(save, game, stars);
  const hype = HYPE_BY_STARS[Math.floor(stars) as 0 | 1 | 2 | 3] ?? 0;
  const day = playDayOf(out);
  const kept = out.business.playHype;
  const ids = kept?.day === day ? kept.ids : [];
  if (hype <= 0 || ids.includes(game)) return out;
  out = { ...out, business: { ...out.business, playHype: { day, ids: [...ids, game] } } };
  return addHype(out, hype);
}
