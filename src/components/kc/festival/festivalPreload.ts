import { menuOf, type FestivalMenu } from "@/game/festival/menus";
import { backdropArt, festivalUrl, roundArt } from "./festivalArt";

/**
 * Fetching a festival's pictures (developer 2026-12-17: the round took more than 12 seconds to show its pictures on the live page, and played on a bare brown stage meanwhile).
 * It starts the moment the player opens the festival list, or taps Play on a festival, long before the round mounts; one festival is fetched once per session
 * (the map keeps the promise), and the start card waits for it (`FestivalGame`), so a round never begins on missing pictures. The backdrops come first, then the stall, the
 * foods, the faces. Nothing here touches the save, the wallet or the platform; a failed picture is counted as done (the round copes without one).
 */
type Warm = { promise: Promise<void>; done: number; total: number; listeners: Set<() => void> };
const warm = new Map<string, Warm>();
/** The images are held so the browser cannot drop them before the round draws them. */
const held: HTMLImageElement[] = [];

/** The picture names of a festival in the order they are fetched. */
export const warmOrder = (menu: FestivalMenu): string[] => {
  const place = backdropArt(menu.id);
  return [...new Set([place.wide, place.tall, ...roundArt(menu)])];
};

/** Starts (or joins) the fetch of a festival's round art; the progress is `festivalProgress`. */
export function warmFestival(menu: FestivalMenu | undefined): Promise<void> {
  if (!menu || typeof Image === "undefined") return Promise.resolve();
  const have = warm.get(menu.id);
  if (have) return have.promise;
  const names = warmOrder(menu);
  const entry: Warm = {
    promise: Promise.resolve(),
    done: 0,
    total: names.length,
    listeners: new Set(),
  };
  entry.promise = new Promise<void>((resolve) => {
    if (names.length === 0) return resolve();
    const one = () => {
      entry.done += 1;
      entry.listeners.forEach((l) => l());
      if (entry.done >= entry.total) resolve();
    };
    for (const name of names) {
      const img = new Image();
      img.decoding = "async";
      img.onload = one;
      img.onerror = one;
      img.src = festivalUrl(name);
      held.push(img);
    }
  });
  warm.set(menu.id, entry);
  return entry.promise;
}

/** Warms a festival by its event id (the festival list knows events, not menus). */
export const warmFestivalById = (eventId: string): Promise<void> => warmFestival(menuOf(eventId));

/** How much of a festival's art has arrived, 0 to 1 (0 until it is asked for), and a way to hear it change. */
export function festivalProgress(menu: FestivalMenu): number {
  const e = warm.get(menu.id);
  return e ? (e.total === 0 ? 1 : e.done / e.total) : 0;
}
export function onFestivalProgress(menu: FestivalMenu, fn: () => void): () => void {
  const e = warm.get(menu.id);
  e?.listeners.add(fn);
  return () => void e?.listeners.delete(fn);
}
