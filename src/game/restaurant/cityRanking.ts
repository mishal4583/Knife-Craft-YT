/**
 * CITY RANKING (developer 2026-10-09): "add some mock restaurants and
 * implement a ranking — gradually progress to the top 1 restaurant after
 * completing the campaign."
 *
 * The city's restaurant guide: 49 made-up rival restaurants and the player's. A restaurant's standing is its REPUTATION in points. The player's:
 * `REPUTATION_PER_LEVEL` for each campaign level completed, plus its Endless stars, plus (RULE CHANGE, developer 2026-11-29: "design another hype ...
 * to outrank each restaurant there needs a certain amount") everything else that makes the restaurant better known (`reputation.ts`: happy guests,
 * three-star mini-games and festivals, dares, Grade A inspections, upgrades, rewarded ads, the daily gift).
 *
 * THE RIVALS' TOTALS rose with it: each rival sits just under what a TYPICAL player has at its level (`typicalReputationAt`), so that player passes
 * rivals at the old pace, and one who only finishes levels climbs more slowly. THE CITY'S BEST can only be passed once ALL the campaign levels are
 * finished (developer: "let players only reach #1 when the campaign levels are finished"), and still needs its points.
 *
 * Pure and derived from the save: nothing moves money.
 */
import type { SaveData } from "../SaveManager";
import { LAST_CAMPAIGN_LEVEL } from "./restaurantProgression";
import { RANKING_NEWS_FROM_LEVEL } from "../config/earlyLevels";
import { extraReputation, reputationStateOf, withReputation } from "./reputation";

export const REPUTATION_PER_LEVEL = 40;
/** Endless stars add a little reputation after the campaign (you are #1 by then). */
export const REPUTATION_PER_ENDLESS_STAR = 5;
/** How quickly the early rivals fall (> 1: early ones come faster, the top ones slower). */
const PASS_CURVE = 1.35;

export type Rival = {
  id: string;
  name: string;
  emoji: string;
  cuisine: string;
  district: string;
};

/** Weakest first: RIVALS[0] is passed first, the last one (the city's best) at Level 250. */
const RIVAL_LIST: readonly Rival[] = [
  {
    id: "corner-toast",
    name: "Corner Toast Co.",
    emoji: "🍞",
    cuisine: "Café",
    district: "Old Market",
  },
  {
    id: "noodle-nook",
    name: "Noodle Nook",
    emoji: "🍜",
    cuisine: "Noodles",
    district: "Station Row",
  },
  { id: "sunny-side", name: "Sunny Side Diner", emoji: "🍳", cuisine: "Diner", district: "Harbor" },
  {
    id: "pita-pocket",
    name: "The Pita Pocket",
    emoji: "🥙",
    cuisine: "Street food",
    district: "Old Market",
  },
  {
    id: "bean-there",
    name: "Bean There Café",
    emoji: "☕",
    cuisine: "Café",
    district: "University",
  },
  { id: "salad-days", name: "Salad Days", emoji: "🥗", cuisine: "Salads", district: "Riverside" },
  {
    id: "the-soup-pot",
    name: "The Soup Pot",
    emoji: "🍲",
    cuisine: "Soups",
    district: "Old Market",
  },
  { id: "taco-hut", name: "Taco Hut", emoji: "🌮", cuisine: "Mexican", district: "Station Row" },
  {
    id: "mamas-kitchen",
    name: "Mama's Kitchen",
    emoji: "🥘",
    cuisine: "Home cooking",
    district: "Hillside",
  },
  {
    id: "curry-corner",
    name: "Curry Corner",
    emoji: "🍛",
    cuisine: "Indian",
    district: "Spice Lane",
  },
  {
    id: "little-bistro",
    name: "The Little Bistro",
    emoji: "🥖",
    cuisine: "French",
    district: "Riverside",
  },
  {
    id: "wok-n-roll",
    name: "Wok 'n' Roll",
    emoji: "🥡",
    cuisine: "Chinese",
    district: "Station Row",
  },
  {
    id: "green-fork",
    name: "The Green Fork",
    emoji: "🌿",
    cuisine: "Vegetarian",
    district: "University",
  },
  {
    id: "pasta-fresca",
    name: "Pasta Fresca",
    emoji: "🍝",
    cuisine: "Italian",
    district: "Hillside",
  },
  { id: "harbor-grill", name: "Harbor Grill", emoji: "🐟", cuisine: "Seafood", district: "Harbor" },
  {
    id: "olive-and-fig",
    name: "Olive & Fig",
    emoji: "🫒",
    cuisine: "Mediterranean",
    district: "Riverside",
  },
  { id: "seoul-food", name: "Seoul Food", emoji: "🥢", cuisine: "Korean", district: "Spice Lane" },
  {
    id: "bangkok-bowl",
    name: "Bangkok Bowl",
    emoji: "🍤",
    cuisine: "Thai",
    district: "Station Row",
  },
  {
    id: "the-copper-pan",
    name: "The Copper Pan",
    emoji: "🍽️",
    cuisine: "Bistro",
    district: "Old Market",
  },
  { id: "casa-verde", name: "Casa Verde", emoji: "🌶️", cuisine: "Mexican", district: "Hillside" },
  {
    id: "maple-and-sage",
    name: "Maple & Sage",
    emoji: "🍁",
    cuisine: "Farm-to-table",
    district: "Hillside",
  },
  {
    id: "spice-route",
    name: "The Spice Route",
    emoji: "🧆",
    cuisine: "Middle Eastern",
    district: "Spice Lane",
  },
  {
    id: "luigis",
    name: "Luigi's Trattoria",
    emoji: "🍕",
    cuisine: "Italian",
    district: "Old Market",
  },
  {
    id: "blue-anchor",
    name: "The Blue Anchor",
    emoji: "⚓",
    cuisine: "Seafood",
    district: "Harbor",
  },
  { id: "zen-garden", name: "Zen Garden", emoji: "🍣", cuisine: "Japanese", district: "Riverside" },
  {
    id: "the-rustic-table",
    name: "The Rustic Table",
    emoji: "🪵",
    cuisine: "Country",
    district: "Hillside",
  },
  {
    id: "saffron-house",
    name: "Saffron House",
    emoji: "🌼",
    cuisine: "Indian",
    district: "Spice Lane",
  },
  {
    id: "petit-jardin",
    name: "Le Petit Jardin",
    emoji: "🌷",
    cuisine: "French",
    district: "Riverside",
  },
  {
    id: "golden-ladle",
    name: "The Golden Ladle",
    emoji: "🥄",
    cuisine: "Soups & stews",
    district: "Old Market",
  },
  { id: "hanami", name: "Hanami", emoji: "🌸", cuisine: "Japanese", district: "University" },
  { id: "aegean-blue", name: "Aegean Blue", emoji: "🐙", cuisine: "Greek", district: "Harbor" },
  {
    id: "jade-dragon",
    name: "Jade Dragon",
    emoji: "🐉",
    cuisine: "Chinese",
    district: "Spice Lane",
  },
  {
    id: "hearth-and-ember",
    name: "Hearth & Ember",
    emoji: "🔥",
    cuisine: "Wood-fired",
    district: "Hillside",
  },
  {
    id: "la-cantina",
    name: "La Cantina Real",
    emoji: "🫔",
    cuisine: "Mexican",
    district: "Station Row",
  },
  {
    id: "the-orchard",
    name: "The Orchard Room",
    emoji: "🍎",
    cuisine: "Seasonal",
    district: "Riverside",
  },
  {
    id: "marigold",
    name: "Marigold",
    emoji: "🏵️",
    cuisine: "Modern Indian",
    district: "Spice Lane",
  },
  {
    id: "silver-birch",
    name: "Silver Birch",
    emoji: "🌲",
    cuisine: "Nordic",
    district: "University",
  },
  {
    id: "trattoria-sole",
    name: "Trattoria del Sole",
    emoji: "☀️",
    cuisine: "Italian",
    district: "Hillside",
  },
  {
    id: "kimchi-house",
    name: "Kimchi House",
    emoji: "🥬",
    cuisine: "Korean",
    district: "Station Row",
  },
  {
    id: "the-velvet-spoon",
    name: "The Velvet Spoon",
    emoji: "🍷",
    cuisine: "Fine dining",
    district: "Old Market",
  },
  {
    id: "lotus-and-lime",
    name: "Lotus & Lime",
    emoji: "🍋",
    cuisine: "Thai",
    district: "Riverside",
  },
  {
    id: "the-iron-chef",
    name: "The Iron Skillet",
    emoji: "🍳",
    cuisine: "Chef's table",
    district: "Harbor",
  },
  {
    id: "cedar-and-salt",
    name: "Cedar & Salt",
    emoji: "🧂",
    cuisine: "Coastal",
    district: "Harbor",
  },
  {
    id: "chez-margaux",
    name: "Chez Margaux",
    emoji: "🥂",
    cuisine: "French",
    district: "Riverside",
  },
  {
    id: "kaiseki-mori",
    name: "Kaiseki Mori",
    emoji: "🍱",
    cuisine: "Japanese",
    district: "University",
  },
  {
    id: "the-grand-larder",
    name: "The Grand Larder",
    emoji: "🏛️",
    cuisine: "Grand brasserie",
    district: "Old Market",
  },
  { id: "aurora", name: "Aurora", emoji: "✨", cuisine: "Tasting menu", district: "Hillside" },
  {
    id: "the-crown-kitchen",
    name: "The Crown Kitchen",
    emoji: "👑",
    cuisine: "Modern classics",
    district: "Riverside",
  },
  {
    id: "maison-lumiere",
    name: "Maison Lumière",
    emoji: "🌟",
    cuisine: "Haute cuisine",
    district: "Old Market",
  },
];

/** The level whose completion passes each rival: strictly rising, the last at Level 250. */
function passLevels(count: number): number[] {
  const levels: number[] = [];
  for (let k = 0; k < count; k++) {
    const curve = Math.round(LAST_CAMPAIGN_LEVEL * Math.pow((k + 1) / count, PASS_CURVE));
    levels.push(Math.min(LAST_CAMPAIGN_LEVEL, Math.max(curve, (levels[k - 1] ?? 0) + 1)));
  }
  levels[count - 1] = LAST_CAMPAIGN_LEVEL;
  return levels;
}

export type RankedRival = Rival & {
  /** The rival's reputation (points). */
  reputation: number;
  /** Completing this campaign level passes it. */
  passedAtLevel: number;
};

const PASS_LEVELS = passLevels(RIVAL_LIST.length);

/**
 * What a typical player has earned ON TOP of the levels by the end of level `n`: nothing in the first three (the early climb is as it was), 10 a
 * level to Level 9, then 24 a level (festivals, games and dares open). A deliberately modest figure (about 2,000 by Level 91), so a player who
 * plays the extras is not left short of #1 at the end; the lock below keeps a keener one from it early. `reputation-qa` holds the three kinds of
 * player to it.
 */
export const typicalExtraAt = (n: number): number =>
  n <= 3 ? 0 : (Math.min(n, 9) - 3) * 10 + Math.max(0, n - 9) * 24;

export const typicalReputationAt = (n: number): number =>
  n * REPUTATION_PER_LEVEL + typicalExtraAt(n);

/** How far under its level's figure a rival sits. */
const under = (k: number): number => 10 + (k % 3) * 5;

/** The city's other restaurants, weakest first. A rival sits just below what a typical player has at its level. */
export const RIVALS: readonly RankedRival[] = RIVAL_LIST.map((r, k) => ({
  ...r,
  passedAtLevel: PASS_LEVELS[k]!,
  reputation: typicalReputationAt(PASS_LEVELS[k]!) - under(k),
}));

/** Every restaurant in the guide, the player's included. */
export const CITY_RESTAURANTS = RIVALS.length + 1;

/** Campaign services completed (distinct campaign levels). */
export function completedCampaignLevels(save: Pick<SaveData, "levelProgress">): number {
  return new Set(save.levelProgress.completedLevelIds.filter((id) => /^level-\d+$/.test(id))).size;
}

/** The player's reputation: `completed` campaign levels, `endlessStars`, and `extra` from everything else (reputation.ts). */
export function reputationFor(completed: number, endlessStars = 0, extra = 0): number {
  return completed * REPUTATION_PER_LEVEL + endlessStars * REPUTATION_PER_ENDLESS_STAR + extra;
}

export type CityRanking = {
  /** 1 = the city's best. */
  rank: number;
  total: number;
  reputation: number;
  /** The rival just above (the next to pass), or null at #1. */
  next: RankedRival | null;
  /** The rival just below (the last one passed), or null at the bottom. */
  passed: RankedRival | null;
  /** 0–1 of the way from the last rival passed to the next one. */
  fraction: number;
  /** The next rival is the city's best and the campaign is not finished: #1 waits for it. */
  needsCampaign: boolean;
  /** The whole guide, best first; `player: true` marks the player's restaurant. */
  table: ReadonlyArray<{
    rank: number;
    reputation: number;
    player: boolean;
    rival: RankedRival | null;
  }>;
};

/** The guide after `completed` campaign levels, with `extra` Reputation from everything else. */
export function cityRankingAt(completed: number, endlessStars = 0, extra = 0): CityRanking {
  const reputation = reputationFor(completed, endlessStars, extra);
  const top = RIVALS[RIVALS.length - 1]!;
  const unfinished = completed < LAST_CAMPAIGN_LEVEL;
  // The city's best is never passed before the campaign is finished, whatever the points.
  const ahead = (r: RankedRival) => r.reputation >= reputation || (unfinished && r === top);
  const above = RIVALS.filter(ahead);
  const below = RIVALS.filter((r) => !ahead(r));
  const next = above[0] ?? null; // weakest of those still ahead
  const passed = below[below.length - 1] ?? null;
  const lo = passed?.reputation ?? 0;
  const fraction = next ? Math.min(1, Math.max(0, (reputation - lo) / (next.reputation - lo))) : 1;
  // Where the player's row is sorted: held under the city's best while the campaign is unfinished.
  const standing = unfinished ? Math.min(reputation, top.reputation) : reputation;
  const rows = [
    ...RIVALS.map((r) => ({
      reputation: r.reputation,
      at: r.reputation,
      player: false,
      rival: r as RankedRival | null,
    })),
    { reputation, at: standing, player: true, rival: null },
  ]
    // Best first; a tie goes to the rival (you pass it only by beating it).
    .sort((a, b) => b.at - a.at || Number(a.player) - Number(b.player))
    .map(({ at: _at, ...row }, i) => ({ ...row, rank: i + 1 }));
  return {
    rank: above.length + 1,
    total: CITY_RESTAURANTS,
    reputation,
    next,
    passed,
    fraction,
    needsCampaign: unfinished && next === top,
    table: rows,
  };
}

/** How many points still stand between the player and the next rival (0 once they are enough). */
export const toPass = (c: CityRanking): number =>
  c.next ? Math.max(0, c.next.reputation + 1 - c.reputation) : 0;

/** The save's city ranking. */
export function cityRanking(save: SaveData): CityRanking {
  return cityRankingAt(
    completedCampaignLevels(save),
    save.business.endlessStars?.total ?? 0,
    extraReputation(save),
  );
}

/**
 * A SAVE FROM BEFORE REPUTATION (2026-11-29) keeps its place: the rivals it had passed under the old totals (40 a level) it still has passed. The
 * difference is given once, as `credit`. Never lowers a rank; a new game gets nothing.
 */
export function withLegacyReputation(save: SaveData): SaveData {
  const done = completedCampaignLevels(save);
  const endless = save.business.endlessStars?.total ?? 0;
  const old = done * REPUTATION_PER_LEVEL + endless * REPUTATION_PER_ENDLESS_STAR;
  let had = 0;
  while (had < RIVALS.length && PASS_LEVELS[had]! * REPUTATION_PER_LEVEL - under(had) < old) had++;
  const state = reputationStateOf(save);
  const now = reputationFor(done, endless, extraReputation(save));
  const credit = had === 0 ? 0 : Math.max(0, RIVALS[had - 1]!.reputation + 1 - now);
  return withReputation(save, { ...state, credit: state.credit + credit });
}

/** What changed between two saves: the old and new rank and the rivals passed, or null (no climb, or too early to be news). */
export function rankChange(
  before: SaveData,
  after: SaveData,
): { from: number; to: number; passed: RankedRival[] } | null {
  // Not news in the first levels (developer 2026-11-11): the first serve must not announce a climb from #50.
  if (completedCampaignLevels(after) < RANKING_NEWS_FROM_LEVEL) return null;
  const from = cityRanking(before).rank;
  const to = cityRanking(after).rank;
  if (to >= from) return null;
  // rank r has passed (total - r) rivals; the newest first
  const passed = RIVALS.slice(CITY_RESTAURANTS - from, CITY_RESTAURANTS - to).reverse();
  return { from, to, passed };
}
