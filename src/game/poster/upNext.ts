import type { SaveData } from "../SaveManager";
import {
  FESTIVAL_EVENTS,
  FESTIVAL_FIRST_LEVEL,
  FESTIVAL_WAIT_SERVICES,
  type FestivalEvent,
} from "../festival/events";
import { festivalStatus, waitingFestival } from "../festival/schedule";
import { festivalsOf, servicesOf } from "../festival/state";
import { MINI_GAMES, miniGameViews, type MiniGameId } from "../business/miniGames";
import { REQUIRED_FESTIVAL, pendingRequiredPlays } from "../business/requiredPlays";
import { opensInText, servicesLeft } from "../restaurant/servicesToGo";
import {
  POSTER_FACTS_MAX,
  festivalPoster,
  miniGamePoster,
  miniGamePosterDue,
  type PosterData,
  type PosterFact,
} from "./posterData";

/**
 * UP NEXT (developer 2026-12-18, "wire it inside the mini game section according to upcoming mini games and festivals and along with the services left to complete to unlock that event.
 * Also pop up necessary posters when a serve is done and next we have to do a mini game or festival"; plan docs/planning/POSTERS-NEXT-UP-PLAN-2026-12-18.md).
 * Pure data, like the rest of game/poster: it reads the save and writes nothing, moves no money, keeps no field of its own (rule D7). Every number is a real count of services
 * (the same `servicesLeft` the lock labels use); there is no clock, because these things do not expire. Three pieces:
 *   `upNext`        the (at most two) things to come, for the strip at the top of the Mini-games sheet;
 *   `previewPoster` the poster of a locked game or festival, with no button (the X and Esc close it);
 *   `nextUpPoster`  the poster the Kitchen may show once a service is over and the next thing is a required game or something that has just opened.
 */

export type UpNextItem = {
  /** Stable key: "mini-sauce" / "festival-burger". */
  key: string;
  kind: "minigame" | "festival";
  /** A MiniGameId or a festival id. */
  id: string;
  name: string;
  /** "Play before the next service" or "Opens in 3 services" (never a made-up time, never a level number). */
  text: string;
  /** A required game that can be played right now. */
  mustPlay: boolean;
  /** Segmented bar, only where a real count exists (services played toward the opening). */
  bar?: { on: number; of: number };
};

/** The strip lists at most this many (a wall of locked things is noise). */
export const UP_NEXT_MAX = 2;
/** A bar never has more segments than this. */
const BAR_MAX = 6;

/** A required game's line: it blocks this service (`beforeLevel` is already here) or the one after. The restaurant never names a level (service-loop-qa U1). */
const playBefore = (beforeLevel: number, level: number): string =>
  beforeLevel <= level ? "Play before this service" : "Play before the next service";

const plural = (n: number) => `${n} service${n === 1 ? "" : "s"}`;

/** Every level at which something opens, ascending: the bar of the next one starts at the one before. */
function openingLevels(): number[] {
  return [...new Set([...MINI_GAMES.map((g) => g.firstLevel), FESTIVAL_FIRST_LEVEL])].sort(
    (a, b) => a - b,
  );
}

/** The bar for something that opens at `openLevel` while the player is at `level`: the services played since the last opening, of the services between the two. */
function levelBar(openLevel: number, level: number): { on: number; of: number } {
  const before = openingLevels().filter((l) => l <= level);
  const from = before.length ? before[before.length - 1]! : 1;
  const of = Math.min(BAR_MAX, Math.max(1, openLevel - from));
  const left = servicesLeft(openLevel, level);
  return { on: Math.max(0, Math.min(of, of - left)), of };
}

/** The next festival that is not open yet and has never been played (one that can be played: it has its rounds). */
function festivalToCome(save: SaveData): FestivalEvent | undefined {
  return FESTIVAL_EVENTS.find(
    (e) => e.round && !festivalsOf(save).record[e.id] && festivalStatus(save, e).state !== "open",
  );
}

/** The things still to come (up to UP_NEXT_MAX), nearest first; required games that can be played now come first. Empty when nothing is left to come. */
export function upNext(save: SaveData, level: number): UpNextItem[] {
  const items: UpNextItem[] = [];
  const views = miniGameViews(save, level);
  // required games that are open and still to be played (the same lookahead the tiles' "Must play" uses)
  for (const r of pendingRequiredPlays(save, level + 1)) {
    if (r.id === "festival") {
      if (level >= FESTIVAL_FIRST_LEVEL)
        items.push({
          key: `festival-${REQUIRED_FESTIVAL.id}`,
          kind: "festival",
          id: REQUIRED_FESTIVAL.id,
          name: REQUIRED_FESTIVAL.name,
          text: playBefore(r.beforeLevel, level),
          mustPlay: true,
        });
      continue;
    }
    const v = views.find((x) => x.entry.id === r.id);
    if (v && v.state === "ready")
      items.push({
        key: `mini-${r.id}`,
        kind: "minigame",
        id: r.id,
        name: v.entry.name,
        text: playBefore(r.beforeLevel, level),
        mustPlay: true,
      });
  }
  // what is still locked, nearest opening first
  const coming: (UpNextItem & { left: number })[] = [];
  for (const v of views) {
    if (v.state !== "locked") continue;
    const left = servicesLeft(v.entry.firstLevel, level);
    coming.push({
      key: `mini-${v.entry.id}`,
      kind: "minigame",
      id: v.entry.id,
      name: v.entry.name,
      text: `Opens ${opensInText(v.entry.firstLevel, level)}`,
      mustPlay: false,
      bar: levelBar(v.entry.firstLevel, level),
      left,
    });
  }
  if (level < FESTIVAL_FIRST_LEVEL)
    coming.push({
      key: `festival-${REQUIRED_FESTIVAL.id}`,
      kind: "festival",
      id: REQUIRED_FESTIVAL.id,
      name: REQUIRED_FESTIVAL.name,
      text: `Opens ${opensInText(FESTIVAL_FIRST_LEVEL, level)}`,
      mustPlay: false,
      bar: levelBar(FESTIVAL_FIRST_LEVEL, level),
      left: servicesLeft(FESTIVAL_FIRST_LEVEL, level),
    });
  else {
    const next = festivalToCome(save);
    if (next) {
      const st = festivalStatus(save, next);
      if (st.state === "services")
        coming.push({
          key: `festival-${next.id}`,
          kind: "festival",
          id: next.id,
          name: next.name,
          text: `Opens in ${plural(st.left)}`,
          mustPlay: false,
          bar: {
            on: Math.max(0, Math.min(FESTIVAL_WAIT_SERVICES, FESTIVAL_WAIT_SERVICES - st.left)),
            of: FESTIVAL_WAIT_SERVICES,
          },
          left: st.left,
        });
      // (a festival that waits for a win is listed only once the festival before it has been started: otherwise it is far away)
      else if (st.state === "previous" && festivalsOf(save).record[st.previous.id])
        coming.push({
          key: `festival-${next.id}`,
          kind: "festival",
          id: next.id,
          name: next.name,
          text: `Win ${st.previous.name} first`,
          mustPlay: false,
          left: 1000,
        });
    }
  }
  coming.sort((a, b) => a.left - b.left);
  for (const c of coming) {
    const { left: _left, ...item } = c;
    void _left;
    items.push(item);
  }
  return items.slice(0, UP_NEXT_MAX);
}

/** The poster of something not open yet: the same picture and real facts, a gold "Soon" tag, and a plain line where the button would be. */
function toPreview(base: PosterData, soonFact: PosterFact, line: string): PosterData {
  return {
    ...base,
    id: `preview-${base.id}`,
    placement: "preview",
    kicker: "Coming soon",
    badge: "Soon",
    soon: line,
    cta: line,
    facts: [soonFact, ...base.facts.filter((f) => f.id !== "now" && f.id !== "stages")].slice(
      0,
      POSTER_FACTS_MAX,
    ),
  };
}

/** The preview of a mini-game that is still locked. */
export function previewMiniGame(save: SaveData, id: MiniGameId, level: number): PosterData {
  const entry = MINI_GAMES.find((g) => g.id === id)!;
  return toPreview(
    miniGamePoster(save, id, level),
    {
      id: "soon",
      text: `Opens ${opensInText(entry.firstLevel, level)}`,
      bar: levelBar(entry.firstLevel, level),
    },
    `Unlocks ${opensInText(entry.firstLevel, level)}`,
  );
}

/** The preview of a festival that is not open yet. */
export function previewFestival(save: SaveData, event: FestivalEvent, level: number): PosterData {
  const st = festivalStatus(save, event);
  const base = festivalPoster(save, event);
  if (st.state === "previous")
    return toPreview(
      base,
      { id: "soon", text: `Win ${st.previous.name} first` },
      // (developer 2026-12-21: a locked card shows how long it waits, never a button-like "Win ... to open it"; the wait starts when the festival before it is won)
      `Unlocks ${plural(FESTIVAL_WAIT_SERVICES)} after you win it`,
    );
  if (st.state === "services")
    return toPreview(
      base,
      {
        id: "soon",
        text: `Opens in ${plural(st.left)}`,
        bar: {
          on: Math.max(0, Math.min(FESTIVAL_WAIT_SERVICES, FESTIVAL_WAIT_SERVICES - st.left)),
          of: FESTIVAL_WAIT_SERVICES,
        },
      },
      `Unlocks in ${plural(st.left)}`,
    );
  const open = st.state === "level" ? st.level : FESTIVAL_FIRST_LEVEL;
  return toPreview(
    base,
    { id: "soon", text: `Opens ${opensInText(open, level)}`, bar: levelBar(open, level) },
    `Unlocks ${opensInText(open, level)}`,
  );
}

/** The preview poster for a strip item. */
export function previewForItem(save: SaveData, item: UpNextItem, level: number): PosterData | null {
  if (item.kind === "minigame") return previewMiniGame(save, item.id as MiniGameId, level);
  const event = FESTIVAL_EVENTS.find((e) => e.id === item.id);
  return event ? previewFestival(save, event, level) : null;
}

const asNext = (
  base: PosterData,
  kicker: string,
  badge: string,
  cta: string,
  target: string,
): PosterData => ({
  ...base,
  id: `next-${base.id}`,
  placement: "next-up",
  kicker,
  badge,
  cta,
  target,
});

/**
 * The poster for the calm Kitchen after a service, when `level` is the service the player is about to play. By priority: (1) a required game that must be played before this
 * service and can be played now: "Before your next service", the button goes straight to it; (2) a game that has just opened (its first level is this one) and was never played; (3) a
 * later festival whose wait has just ended. Otherwise null: no poster is better than a poster. Never for Level 1 (the guide's hand leads that).
 */
export function nextUpPoster(save: SaveData, level: number): PosterData | null {
  if (level < 2) return null;
  const views = miniGameViews(save, level);
  for (const r of pendingRequiredPlays(save, level)) {
    if (r.id === "festival") {
      if (level >= FESTIVAL_FIRST_LEVEL)
        return asNext(
          festivalPoster(save, REQUIRED_FESTIVAL),
          "Before your next service",
          "Must play",
          "Play now",
          "festival",
        );
      continue;
    }
    const v = views.find((x) => x.entry.id === r.id);
    if (v && v.state === "ready")
      return asNext(
        miniGamePoster(save, v.entry.id, level),
        "Before your next service",
        "Must play",
        "Play now",
        v.entry.screen,
      );
  }
  for (const v of views) {
    if (
      v.entry.firstLevel === level &&
      v.state === "ready" &&
      miniGamePosterDue(save, v.entry.id, level)
    )
      return asNext(
        miniGamePoster(save, v.entry.id, level),
        "Now open",
        "New",
        "Play now",
        v.entry.screen,
      );
  }
  const waiting = waitingFestival(save);
  if (waiting && waiting.number > 1) {
    const previous = FESTIVAL_EVENTS[waiting.number - 2]!;
    const wonAt = festivalsOf(save).record[previous.id]?.wonAt;
    const since = wonAt === undefined ? -1 : servicesOf(save) - wonAt;
    // only in the couple of services after its wait ends, so a player who ignores it is never nagged for ever
    if (since >= FESTIVAL_WAIT_SERVICES && since <= FESTIVAL_WAIT_SERVICES + 2)
      return asNext(festivalPoster(save, waiting), "Now open", "New", "Play now", "festival");
  }
  return null;
}
