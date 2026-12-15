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
  // WAVE 3 (developer 2026-12-15)
  "noodle-ninja": { hype: "Swift and silent!", wow: "Ninja-credible!", wince: "Cover blown!" },
  "super-pepper": {
    hype: "Up, up and chop!",
    wow: "Super-sonic slicing!",
    wince: "My cape got caught!",
  },
  "surfer-pineapple": { hype: "Totally tubular!", wow: "Hang ten, chef!", wince: "Wipeout!" },
  "granny-ginger": {
    hype: "Fresh from the oven, dear!",
    wow: "Catch me if you can!",
    wince: "Oh, my crumbly bits!",
  },
  "coach-pretzel": {
    hype: "Great hustle, team!",
    wow: "That's a new record!",
    wince: "Shake it off, champ!",
  },
  "ballerina-pear": {
    hype: "Graceful, darling!",
    wow: "A perfect pirouette!",
    wince: "I lost my balance!",
  },
  "dumpling-dragon": {
    hype: "Roar of approval!",
    wow: "Spectacular steam!",
    wince: "My tail got tangled!",
  },
  "doctor-eggplant": {
    hype: "Splendid results!",
    wow: "Eureka! It works!",
    wince: "A lab mishap!",
  },
  "opera-olive": { hype: "Bravo, bravissimo!", wow: "Encore, my dear!", wince: "Oh, the drama!" },
  "lumberjack-leek": {
    hype: "Timber! Nice work!",
    wow: "Mighty fine chopping!",
    wince: "Splinters!",
  },
  "frosty-cone": { hype: "Cool as ice!", wow: "Brain freeze! Wow!", wince: "I'm melting!" },
  "pharaoh-pumpkin": {
    hype: "A treasure of a cut!",
    wow: "Wonders of the world!",
    wince: "A sandy mishap!",
  },
};

/**
 * MORE THINGS TO SAY (developer 2026-12-15, "add more different characters, add more different words ... to make cutting less boring"): two more lines for every mood of every
 * character, so a regular player no longer hears the same line each time. The scene picks one of the three (the main line above and these two) by the cut count: no random, so the
 * same run reads the same. The same rules as the main lines (`cut-feel-qa` H2 / H3: short, plain English, nothing that reads as another feature).
 */
export const CAST_MORE_LINES: Record<string, Record<CastMood, readonly [string, string]>> = {
  "sir-slice": {
    hype: ["Onward, brave blade!", "A knightly slice!"],
    wow: ["Legendary, good sir!", "The realm applauds!"],
    wince: ["A dent in my honor!", "Retreat! Retreat!"],
  },
  toasty: {
    hype: ["Lightly buttered, nice!", "That's the good stuff!"],
    wow: ["Golden brown glory!", "Crunch of the century!"],
    wince: ["I'm burnt out!", "Oh, crumbs again!"],
  },
  "judge-onion": {
    hype: ["The court approves!", "Sustained! Nice cut!"],
    wow: ["Case closed, wow!", "The bench is stunned!"],
    wince: ["Overruled!", "Mistrial! Oh my!"],
  },
  "captain-carrot": {
    hype: ["Steady as she goes!", "Wind in our sails!"],
    wow: ["Shiver me timbers!", "Treasure ahead!"],
    wince: ["Rough seas, mate!", "Batten the hatches!"],
  },
  "baron-bagel": {
    hype: ["Quite the performance!", "Rolling in style!"],
    wow: ["A hole-y marvel!", "Simply magnifique!"],
    wince: ["Utter crumbs, dear!", "My poor dough!"],
  },
  "professor-pickle": {
    hype: ["Relish the moment!", "Pickle-perfect work!"],
    wow: ["Absolutely sour-prising!", "A dill-emma solved!"],
    wince: ["In a bit of a pickle!", "Brine-ing me down!"],
  },
  "sensei-garlic": {
    hype: ["The blade flows well.", "Calm hands, sharp mind."],
    wow: ["Master of the cut!", "One with the knife!"],
    wince: ["Breathe. Try again.", "A lesson in humility."],
  },
  "rockstar-chili": {
    hype: ["Shred it up!", "Turn it up to eleven!"],
    wow: ["That's a platinum cut!", "Crowd goes wild!"],
    wince: ["A broken string!", "Out of tune!"],
  },
  "queen-berry": {
    hype: ["Fit for a queen!", "Positively regal!"],
    wow: ["Bow to the blade!", "A jewel of a cut!"],
    wince: ["How unbecoming!", "Off with the mess!"],
  },
  "wizard-broccoli": {
    hype: ["The spell is working!", "Sparkle, sparkle, chop!"],
    wow: ["A truly epic charm!", "Magic in motion!"],
    wince: ["A wand malfunction!", "Hocus-pocus, oops!"],
  },
  "dj-donut": {
    hype: ["Feel that rhythm!", "Keep the groove going!"],
    wow: ["Mic drop moment!", "The bass just dropped!"],
    wince: ["Off beat there!", "Skip to the next track!"],
  },
  "auntie-avocado": {
    hype: ["Lovely work, darling!", "Ripe and ready, dear!"],
    wow: ["Well, bless my pit!", "Goodness gracious!"],
    wince: ["Oh, bruised again!", "Mind the mush, dear!"],
  },
  "detective-mushroom": {
    hype: ["Elementary, my dear!", "The trail is warm!"],
    wow: ["The plot thickens!", "Mystery solved, wow!"],
    wince: ["A clue slipped away!", "Hmm, a red herring."],
  },
  "cowboy-corn": {
    hype: ["Ride 'em, chef!", "Now that's a cut!"],
    wow: ["Well, I'll be a pickle!", "Gee-whiz, partner!"],
    wince: ["Dust in my eyes!", "Buckle up, partner!"],
  },
  "viking-potato": {
    hype: ["Mighty chop, friend!", "To glory we slice!"],
    wow: ["The longboat cheers!", "A saga-worthy slice!"],
    wince: ["Shield wall broken!", "By the thunder, no!"],
  },
  "astro-lemon": {
    hype: ["All systems go!", "Smooth orbit, chef!"],
    wow: ["One giant slice!", "Houston, we're amazed!"],
    wince: ["Houston, a problem!", "Gravity wins again!"],
  },
  "skater-radish": {
    hype: ["Totally gnarly!", "Shred the board!"],
    wow: ["Sick trick, dude!", "That was epic!"],
    wince: ["Wiped out, dude!", "Ouch, that stung!"],
  },
  "sleepy-cheese": {
    hype: ["Mm, that's cozy.", "Nice and gentle."],
    wow: ["Wide awake now!", "Whoa, I woke up!"],
    wince: ["Just five more minutes.", "Yawn... oh dear."],
  },
  // WAVE 3 (developer 2026-12-15)
  "noodle-ninja": {
    hype: ["Quick as a noodle!", "A stealthy slice!"],
    wow: ["Shadow-fast slicing!", "Master of the broth!"],
    wince: ["Spotted by a guest!", "My hood slipped!"],
  },
  "super-pepper": {
    hype: ["Hero work, chef!", "Saving the salad!"],
    wow: ["Faster than a knife!", "What a heroic slice!"],
    wince: ["Villain-ous mess!", "Curses, a crumb!"],
  },
  "surfer-pineapple": {
    hype: ["Ride that blade!", "Gnarly, chef!"],
    wow: ["Epic wave, dude!", "Barrel of fun!"],
    wince: ["Dunked by a wave!", "Sand in my shorts!"],
  },
  "granny-ginger": {
    hype: ["Sweet as sugar, dear!", "Crispy edges, just right!"],
    wow: ["Bless my icing!", "Goodness, what a cut!"],
    wince: ["Oh, my poor biscuit!", "Crumbled again, dear!"],
  },
  "coach-pretzel": {
    hype: ["Keep that rhythm up!", "Winning streak, champ!"],
    wow: ["Hall of fame cut!", "Gold medal slicing!"],
    wince: ["Fumble! Next play!", "Walk it off, champ!"],
  },
  "ballerina-pear": {
    hype: ["Lovely arabesque!", "Light on your feet!"],
    wow: ["Standing ovation!", "Pure poetry, darling!"],
    wince: ["A wobbly landing!", "Oh, my ribbons!"],
  },
  "dumpling-dragon": {
    hype: ["Fired up and fluffy!", "Puff puff hooray!"],
    wow: ["A steamy triumph!", "Dragon-sized skill!"],
    wince: ["Oops, a leaky fold!", "Tail in the steamer!"],
  },
  "doctor-eggplant": {
    hype: ["The data agrees!", "Fascinating technique!"],
    wow: ["Breakthrough, chef!", "A scientific marvel!"],
    wince: ["Experiment failed!", "Back to the lab!"],
  },
  "opera-olive": {
    hype: ["A flawless aria!", "What a performance!"],
    wow: ["Curtain call, darling!", "Brava! Pure art!"],
    wince: ["A sour note, darling!", "Cue the dramatic gasp!"],
  },
  "lumberjack-leek": {
    hype: ["Right on the grain!", "Splendid chopping!"],
    wow: ["Strong as an oak!", "Best chop in the woods!"],
    wince: ["Knot in the wood!", "My beanie slipped!"],
  },
  "frosty-cone": {
    hype: ["Smooth and chilled!", "Ice-cold precision!"],
    wow: ["Frozen in awe!", "Cherry on top, wow!"],
    wince: ["A scoop slipped!", "Drip drip, oh no!"],
  },
  "pharaoh-pumpkin": {
    hype: ["A royal decree, nice!", "Fit for a pyramid!"],
    wow: ["Carved in gold, wow!", "Ancient skills, wow!"],
    wince: ["Curse of the crumbs!", "Sand in my crown!"],
  },
};

/** The line the character says this time: the main line or one of the two more, picked by `n` (the cut count). */
export function castLine(who: string, mood: CastMood, n: number): string | undefined {
  const main = CAST_REACTIONS[who]?.[mood];
  if (!main) return undefined;
  const all = [main, ...(CAST_MORE_LINES[who]?.[mood] ?? [])];
  return all[Math.abs(n) % all.length];
}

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
  // WAVE 3 (developer 2026-12-15): twelve more pitches, none the same as another (`cut-feel-qa` K8). Their own recordings come with the sound pack.
  "noodle-ninja": 0.79,
  "super-pepper": 1.1,
  "surfer-pineapple": 0.94,
  "granny-ginger": 1.15,
  "coach-pretzel": 0.85,
  "ballerina-pear": 1.38,
  "dumpling-dragon": 1.27,
  "doctor-eggplant": 1.02,
  "opera-olive": 1.33,
  "lumberjack-leek": 0.66,
  "frosty-cone": 1.06,
  "pharaoh-pumpkin": 0.74,
};
