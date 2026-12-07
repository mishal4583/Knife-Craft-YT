/**
 * THE CAST REACTS (cut feel, plan Step 3, developer 2026-12-06): one of the guest-card characters peeks in the corner of the cutting screen and says a few words when something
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
  "sensei-garlic": {
    hype: "Swift as the wind!",
    wow: "Hi-ya! Perfect form!",
    wince: "My balance!",
  },
  "rockstar-chili": { hype: "Rock that knife!", wow: "Encore! Encore!", wince: "Wrong note!" },
  "queen-berry": { hype: "Royally done!", wow: "Crown that cut!", wince: "My royal nerves!" },
  "wizard-broccoli": { hype: "Abra-ca-chop!", wow: "Pure magic!", wince: "That spell fizzled!" },
  "dj-donut": { hype: "Drop that beat!", wow: "Remix! Remix!", wince: "Record scratch!" },
  "auntie-avocado": { hype: "Smashing, dear!", wow: "Well, I never!", wince: "Oh, my pit!" },
  "detective-mushroom": { hype: "A fine clue!", wow: "Case closed!", wince: "Suspicious!" },
  "cowboy-corn": { hype: "Yee-haw!", wow: "Hold your horses!", wince: "Whoa there, partner!" },
  "viking-potato": { hype: "For glory!", wow: "By the great spud!", wince: "My longboat!" },
  "astro-lemon": { hype: "We have liftoff!", wow: "Out of this world!", wince: "Abort! Abort!" },
  "skater-radish": { hype: "Radical!", wow: "What a kickflip!", wince: "Bail! Bail!" },
  "sleepy-cheese": { hype: "Mm, very nice.", wow: "Now I'm awake!", wince: "Five more minutes!" },
};

/** Who has arrived by the level the player has reached (cast.ts `arrives`). */
export const castArrived = (reach: number): string[] =>
  CAST.filter((c) => c.arrives <= Math.max(1, reach)).map((c) => c.id);

/**
 * THIS DISH'S THREE GUESTS, one a mood (developer 2026-12-07, 18 characters): so only three pictures are fetched for a dish. Picked from those who have arrived, by the dish's own
 * ingredients and the player's level (a hash, never a random). On a newcomer's own arrival level they take the cheer, which every clean run reaches, so the player meets them.
 */
export function castTrio(seed: string, reach: number): Record<CastMood, string> {
  const key = `${seed}|${reach}`;
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  const pool = castArrived(reach);
  const take = (at: number): string => pool.splice(at % pool.length, 1)[0]!;
  const newcomer = CAST.find((c) => c.arrives > 1 && c.arrives === reach);
  const hype = take(newcomer ? pool.indexOf(newcomer.id) : h);
  const wow = take(h >>> 5);
  const wince = take(h >>> 11);
  return { hype, wow, wince };
}

/** Each character's own pitch for the shared vocal recordings (the voice's playback rate): every character from two recordings a mood. */
export const CAST_VOICE_RATE: Record<string, number> = {
  "sir-slice": 0.82,
  toasty: 1.18,
  "judge-onion": 0.72,
  "captain-carrot": 0.92,
  "baron-bagel": 1.04,
  "professor-pickle": 1.3,
  "sensei-garlic": 0.76,
  "rockstar-chili": 1.12,
  "queen-berry": 1.24,
  "wizard-broccoli": 0.68,
  "dj-donut": 1.08,
  "auntie-avocado": 0.96,
  "detective-mushroom": 0.88,
  "cowboy-corn": 1.0,
  "viking-potato": 0.64,
  "astro-lemon": 1.2,
  "skater-radish": 1.36,
  "sleepy-cheese": 0.6,
};
