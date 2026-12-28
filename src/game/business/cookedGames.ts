/**
 * A GAME THE PREP COOK DOES when nothing waits for it (developer 2026-12-27): Unload the Van and Dessert Run. It counts as done, so the player goes on: a van
 * level gets one clear, the next dessert opens. No stars, no score, no Hype, no Reputation, no prize. The player pays him for the job (restaurant/helperHire.ts).
 * RULE CHANGE (developer 2026-12-27, "dont add hire prep cook for festivals and parking game"): never a festival. Pure.
 */
import type { SaveData } from "../SaveManager";
import { payCookJob } from "../restaurant/helperHire";
import { withDessertCleared } from "./dessertProgress";
import { withVanClear } from "./vanClears";

export type CookedGame = { game: "kitchen-dispatch" | "dessert-run"; at: number };

/** The save with the job done and paid, or the same save (too early, nothing left to do there, not enough money). */
export function withGameByCook(save: SaveData, job: CookedGame): SaveData {
  const van = job.game === "kitchen-dispatch";
  const done = van ? withVanClear(save, job.at) : withDessertCleared(save, job.at);
  return payCookJob(save, done, van ? "Unload the Van" : "Dessert Run") ?? save;
}
