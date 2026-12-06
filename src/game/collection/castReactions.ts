/**
 * THE CAST REACTS (cut feel, plan Step 3, developer 2026-12-06): one of the six guest-card characters peeks in the corner of the cutting screen and says a few words when something
 * happens: the combo climbs (hype), a run reaches its top tier (wow), a heap of vegetables tumbles onto the board (wince). Words only; the picture is the character's own card
 * (`cardArt`), so no new art. Original lines for the developer's approval, short, friendly and ad-safe; `cut-feel-qa` H keeps them clear of words that read as another feature.
 * Looks only: no cut, grade, pay, Reputation or save reads any of it.
 */
import { CAST } from "./cast";

export type CastMood = "hype" | "wow" | "wince";

/** The face shown beside each line. */
export const CAST_FACE: Record<CastMood, string> = { hype: "🤩", wow: "😮", wince: "😬" };

export const CAST_REACTIONS: Record<string, Record<CastMood, string>> = {
  "sir-slice": { hype: "Huzzah! Sharp as a lance!", wow: "By my blade!", wince: "Oh, my armor!" },
  toasty: { hype: "Toasty approves!", wow: "Simply golden!", wince: "Crumbs! Oh no!" },
  "judge-onion": { hype: "Court is amazed!", wow: "Order! Order! Wow!", wince: "Objection!" },
  "captain-carrot": { hype: "Full sail ahead!", wow: "Land ho! Wow!", wince: "Man overboard!" },
  "baron-bagel": {
    hype: "Splendid, simply round!",
    wow: "Bagel-ievable!",
    wince: "Oh, the dough!",
  },
  "professor-pickle": { hype: "A brine-liant cut!", wow: "Dill-ightful!", wince: "A sour moment!" },
};

/** The character for a dish: the same dish always meets the same one (a hash of its ingredients, never a random). */
/**
 * WHO REACTS (same review): by the kind of moment, not one character a dish. The cheerers celebrate a tier-up, the judges and the professor are impressed at the top and by a golden cut, the
 * toaster and the knight wince at an avalanche. The pick is by the dish's seed and the cut count (no random), so a run reads the same every time.
 */
export const CAST_ROLES: Record<CastMood, readonly string[]> = {
  hype: ["sir-slice", "captain-carrot", "baron-bagel"],
  wow: ["judge-onion", "professor-pickle", "baron-bagel"],
  wince: ["toasty", "professor-pickle", "sir-slice"],
};

export function castForMood(mood: CastMood, seed: string, nth: number): string {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  const list = CAST_ROLES[mood];
  return list[(h + Math.abs(Math.floor(nth))) % list.length]!;
}

export function castForSeed(seed: string): string {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return CAST[h % CAST.length]!.id;
}

/** Each character's own pitch for the shared vocal recordings (the voice's playback rate): six characters from two recordings a mood. */
export const CAST_VOICE_RATE: Record<string, number> = {
  "sir-slice": 0.82,
  toasty: 1.18,
  "judge-onion": 0.72,
  "captain-carrot": 0.92,
  "baron-bagel": 1.04,
  "professor-pickle": 1.3,
};
