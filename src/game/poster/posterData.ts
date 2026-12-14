import type { SaveData } from "../SaveManager";
import { FESTIVAL_FIRST_LEVEL, FESTIVAL_STAGES, type FestivalEvent } from "../festival/events";
import { festivalPrize, prizePaid } from "../festival/rewards";
import { festivalsOf, stageToPlay } from "../festival/state";
import { rivalChefOf } from "../restaurant/rivalChefs";
import { formatUsd } from "../money";
import { rivalPortraitPath } from "../chefArt";
import { MINI_GAMES, type MiniGameId, type MiniGameView } from "../business/miniGames";
import { requiredPlayDone, type RequiredPlayId } from "../business/requiredPlays";
import { DESSERT_RUN_FIRST_LEVEL } from "../business/dessertRun";
import { sauceStationOf } from "../business/sauceStation";
import {
  MASTERY_TIER_NAMES,
  masteryLine,
  masteryOf,
  masteryViews,
} from "../progression/miniGameMastery";

/**
 * POSTERS (developer 2026-12-13, "design some posters like this for mini games and other things"; plan docs/planning/POSTERS-PLAN-2026-12-13.md).
 * Pure data: what one poster says. A poster is a presentation layer, never a rule: it reads the save, never writes it, moves no money and has no
 * save field of its own (rule D7). Every fact is read from real data (plan section 4b): a stage bar only where a stage count exists, a prize only
 * where the festival pays one. English only, short lines.
 */
export type PosterTint = "red" | "purple" | "green" | "blue";

export type PosterFact = {
  id: string;
  /** One short line (POSTER_LINE_MAX). */
  text: string;
  /** Segmented bar: `on` of `of` lit (only where a real count exists). */
  bar?: { on: number; of: number };
  /** A small painted icon from public/icons (no extension), drawn before the text: "coin", "trophy", "star"... Decoration for a real fact, never a fact of its own. */
  icon?: string;
  /** A painted face (a path under the app's base URL), drawn before the text: the rival chef. */
  portrait?: string;
};

export type PosterData = {
  /** Stable id, also the analytics id: "festival-burger". */
  id: string;
  tint: PosterTint;
  /** "Event 1" over the title. */
  kicker: string;
  title: string;
  /** The one line of copy. */
  line: string;
  /** The hero: a painted file under public/poster/ (no extension). NEVER an emoji (developer 2026-12-14): a poster whose hero is not drawn yet is not shown (`posterHeroReady`). */
  hero: { file: string };
  /** A small gold tag on the panel's corner. Every poster is due only while its subject is new to the player, so it is honestly "New". */
  badge: string;
  /** Up to POSTER_FACTS_MAX. */
  facts: readonly PosterFact[];
  /** The one big button. */
  cta: string;
};

/** Short copy by design (ui-copy-qa): a line is at most this many characters. */
export const POSTER_LINE_MAX = 48;
export const POSTER_FACTS_MAX = 3;

/** Decorative only: the festivals take the four colours in turn, so neighbours differ. */
const FESTIVAL_TINTS: readonly PosterTint[] = ["red", "green", "purple", "blue"];
export const festivalTint = (event: Pick<FestivalEvent, "number">): PosterTint =>
  FESTIVAL_TINTS[(event.number - 1) % FESTIVAL_TINTS.length]!;

/** The festival's first rival, as the start card names them ("Chef Dolly"). */
const firstRivalName = (event: FestivalEvent): string => {
  const chef = rivalChefOf(event.rivals[0]);
  return chef ? `Chef ${chef.chef.split(" ")[0]}` : "A city rival";
};

/** A festival's poster, read from the save: how many stages are won, which stage is next, what it pays. */
export function festivalPoster(save: SaveData, event: FestivalEvent): PosterData {
  const record = festivalsOf(save).record[event.id];
  const won = Math.min(FESTIVAL_STAGES, Math.max(0, record?.cleared ?? 0));
  const next = stageToPlay(save, event.id, FESTIVAL_STAGES);
  const facts: PosterFact[] = [
    {
      id: "stages",
      text: `Stage ${next} of ${FESTIVAL_STAGES}`,
      bar: { on: won, of: FESTIVAL_STAGES },
    },
    {
      id: "rival",
      text: `vs ${firstRivalName(event)}`,
      ...(rivalPortraitPath(event.rivals[0])
        ? { portrait: rivalPortraitPath(event.rivals[0])! }
        : {}),
    },
  ];
  if (!prizePaid(save, event.id, next))
    facts.push({
      id: "prize",
      text: `Prize ${formatUsd(festivalPrize(event.id, next))}`,
      icon: "coin",
    });
  // the goal, in real money: what the stages still to win pay in all (goal-gradient: it shrinks as stages are won)
  let toWin = 0;
  for (let st = 1; st <= FESTIVAL_STAGES; st++)
    if (!prizePaid(save, event.id, st)) toWin += festivalPrize(event.id, st);
  const left = FESTIVAL_STAGES - won;
  return {
    id: `festival-${event.id}`,
    tint: festivalTint(event),
    kicker: `Event ${event.number}`,
    title: event.name,
    line:
      toWin > 0
        ? `Win ${left === FESTIVAL_STAGES ? "all " : ""}${left} stage${left > 1 ? "s" : ""}: ${formatUsd(toWin)} in prizes.`
        : "Three rivals. Beat them one by one.",
    hero: { file: `fest-${event.id}` },
    badge: "New",
    facts: facts.slice(0, POSTER_FACTS_MAX),
    cta: "Let's go!",
  };
}

/** The festival posters a player has not met yet: a festival never played shows its poster once (no record = not seen; nothing is saved). */
export const festivalPosterDue = (save: SaveData, event: FestivalEvent): boolean =>
  !festivalsOf(save).record[event.id];

/** One plain line per mini-game: what the player does (the how-to cards say the same; a harder tier is never a hidden rule). Each is 48 characters or fewer. */
const MINI_GAME_LINES: Record<MiniGameId, string> = {
  inspection: "Check each basket before it goes to the fridge.",
  "fridge-sort": "Put each food on its right fridge shelf.",
  sauce: "Make today's sauce. Follow the steps.",
  stockroom: "Put every supply on its right shelf.",
  "fridge-check": "Spot the fresh food. Clear out what is off.",
  "car-park": "Clear the cars out. Three honks, start over.",
  "dessert-run": "Tap a lane to serve the guest waiting there.",
  "kitchen-dispatch": "Unload the crates before the clock runs out.",
};

/** Decorative only: the mini-games take the four colours in turn, in the order they unlock. */
const MINI_TINTS: readonly PosterTint[] = ["red", "green", "purple", "blue"];
const miniTint = (id: MiniGameId): PosterTint => {
  const i = [...MINI_GAMES]
    .sort((a, b) => a.firstLevel - b.firstLevel)
    .findIndex((g) => g.id === id);
  return MINI_TINTS[Math.max(0, i) % MINI_TINTS.length]!;
};

/**
 * A mini-game's poster, read from the save and the game's own entry. The facts are the Mastery row (tier of 3 and the count it asks) where the
 * game has a Mastery, and the card's own "what is waiting" line while the game is ready; Dessert Run and Unload the Van have no Mastery, so they
 * say only that they are free play. Never a made-up number.
 */
export function miniGamePoster(save: SaveData, id: MiniGameId, level: number): PosterData {
  const entry = MINI_GAMES.find((g) => g.id === id)!;
  const facts: PosterFact[] = [];
  const mastery = masteryOf(id);
  if (mastery) {
    const tier = masteryViews(save, level).find((v) => v.game.id === id)?.tier ?? 0;
    facts.push({
      id: "mastery",
      text: tier > 0 ? MASTERY_TIER_NAMES[tier - 1]! : "Mastery: not started",
      bar: { on: tier, of: 3 },
    });
    const line = masteryLine(save, id);
    if (line) facts.push({ id: "count", text: line });
  } else facts.push({ id: "free", text: "Free play: try it any time" });
  const now = entry.line(save, level);
  // "Free play" is already said by the Mastery-less line above and means nothing extra beside a Mastery row, so it is never a second fact.
  if (now.ready && now.text !== "Free play" && facts.length < POSTER_FACTS_MAX)
    facts.push({ id: "now", text: now.text });
  return {
    id: `mini-${id}`,
    tint: miniTint(id),
    kicker: "Mini-game",
    title: entry.name,
    line: MINI_GAME_LINES[id],
    hero: { file: `mg-${id}` },
    badge: "New",
    facts: facts.slice(0, POSTER_FACTS_MAX),
    cta: "Let's play!",
  };
}

/** Required plays are read from the record the game already keeps; the Sauce Station from its rounds; Dessert Run keeps none, so it counts as new only on the first two levels it is open. */
const REQUIRED_IDS: readonly MiniGameId[] = [
  "stockroom",
  "inspection",
  "fridge-sort",
  "fridge-check",
  "car-park",
  "kitchen-dispatch",
];
/**
 * Whether this mini-game is still new to the player (its poster is due): derived from what each game already saves, so nothing is stored for it.
 * A game the player has played never shows a poster again; the Mini-games sheet also shows each at most once a visit.
 */
export function miniGamePosterDue(save: SaveData, id: MiniGameId, level: number): boolean {
  if (REQUIRED_IDS.includes(id)) return !requiredPlayDone(save, id as RequiredPlayId);
  if (id === "sauce") return (sauceStationOf(save).rounds ?? 0) === 0;
  return level <= DESSERT_RUN_FIRST_LEVEL + 1;
}

/** One thing the tutorial overlay points at: a real element's selector and a few words (CoachMarks.tsx owns the look). */
export type CoachMarkData = { target: string; label: string };

/**
 * The Mini-games sheet's tutorial overlay (developer 2026-12-14): due until the player has played "Stock the shelves", the first required mini-game, so it is
 * derived from a record the game already keeps (no save field, rule D7); the sheet also shows it at most once a visit. It points at the first game that can
 * be played and, once the festival is open, at the Festival card. Empty when nothing is due or nothing can be pointed at.
 */
export function miniGamesCoach(
  save: SaveData,
  level: number,
  views: readonly Pick<MiniGameView, "entry" | "state">[],
): CoachMarkData[] {
  if (requiredPlayDone(save, "stockroom")) return [];
  const first = views.find((v) => v.state === "ready");
  if (!first) return [];
  const marks: CoachMarkData[] = [
    { target: `[data-testid="minigame-${first.entry.id}"]`, label: "Tap a game to play it." },
  ];
  if (level >= FESTIVAL_FIRST_LEVEL)
    marks.push({ target: '[data-testid="mg-festival"]', label: "Win festival stages for prizes." });
  return marks;
}
