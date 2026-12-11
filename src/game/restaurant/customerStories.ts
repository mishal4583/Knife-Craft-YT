/**
 * LIGHT CUSTOMER STORIES (retention roadmap Batch 5, developer 2026-12-11): a few warm lines about the regular guest, in the place that already speaks (the notes of the
 * Level Complete card, where `regularIntroNote` says she will be back). NO dialogue engine, NO new guest, NO save field.
 *
 * Every line is tied to a REAL event: the first completion of a level from Level 13 is Sofia's N-th visit (regularGuest.ts: the visit number is the level number minus 12,
 * and she is the first guest of every level played for the first time), so a line about "her 8th visit" is true exactly when it is shown. Once by construction: the caller
 * asks only on a level's first completion, which happens once, so nothing is stored (`chefRecord.seen` keeps only the last 60 ids and is not safe for this). A replay
 * never asks. A line never names anything the player has not unlocked and never mentions money. Pure: no clock, no random.
 */
import { CUSTOMERS } from "../customers/customerDefinitions";
import { REGULAR_FROM_LEVEL, REGULAR_ID, regularVisit } from "./regularGuest";

/** The level whose first completion says it, and what Sofia did. Short, warm, English only. */
export const STORY_LINES: readonly { level: number; text: (visit: number) => string }[] = [
  { level: 16, text: () => "told a neighbour about your kitchen" },
  { level: 20, text: (v) => `is on her ${ordinal(v)} visit and asked for the usual table` },
  { level: 25, text: () => "says this is her favourite place in town" },
  { level: 35, text: () => "brought her family to meet the chef" },
  { level: 50, text: (v) => `is on her ${ordinal(v)} visit and still orders first` },
  { level: 75, text: () => "says she knew this kitchen would go far" },
];

/** 1st, 2nd, 3rd, 4th ... 11th, 12th, 13th ... 21st. */
export function ordinal(n: number): string {
  const r = n % 100;
  if (r >= 11 && r <= 13) return `${n}th`;
  return `${n}${["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
}

/** The story line for the first completion of `finishedLevel`, or null. */
export function customerStoryNote(finishedLevel: number): string | null {
  const level = Math.floor(finishedLevel);
  const line = STORY_LINES.find((l) => l.level === level);
  if (!line || level < REGULAR_FROM_LEVEL) return null;
  const guest = CUSTOMERS.find((c) => c.id === REGULAR_ID);
  return guest ? `⭐ ${guest.name} ${line.text(regularVisit(level))}` : null;
}
