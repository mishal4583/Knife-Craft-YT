import { useEffect, useRef, useSyncExternalStore } from "react";
import { PauseManager } from "@/game/PauseManager";
import { TOURS, type TourData, type TourId } from "@/game/poster/tourData";

/**
 * THE TOUR BUS (docs/planning/GAME-TOURS-PLAN-2026-12-15.md): the ONE place a first-play tour is offered, gated and shown, the same shape as posterBus.ts.
 * A game calls `useGameTour(id, ready, save)` when it is ready to be played; the host (TourHost, mounted once in App) draws the overlay. Session memory
 * only, nothing is saved (rule D7). While a tour is up the game is PAUSED through PauseManager (the games already stop their clocks for it), and only a pause
 * the tour started is lifted by it, so a pause by the platform or the player is never undone.
 */
let current: TourData | null = null;
/** The tours already shown this visit: at most one each. */
const shown = new Set<TourId>();
let weStoppedIt = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

/** Show the tour of `id` if it is `due` (tourData.ts `tourDue`, read by the game from its save) and has not been shown this visit. Returns whether it was shown. */
export function offerTour(id: TourId, due: boolean): boolean {
  if (current || shown.has(id) || !due) return false;
  shown.add(id);
  current = TOURS[id];
  weStoppedIt = !PauseManager.isPaused();
  if (weStoppedIt) PauseManager.pause();
  emit();
  return true;
}

/** The player tapped (or pressed Esc): the tour is over and the game goes on. */
export function closeTour(): void {
  if (!current) return;
  current = null;
  if (weStoppedIt) PauseManager.resume();
  weStoppedIt = false;
  emit();
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const useTour = (): TourData | null => useSyncExternalStore(subscribe, () => current);
/** True while any tour is up: a game that draws its own "Paused" card uses it to keep that card away (the tour holds the game, it is not the player's pause). */
export const useTourOpen = (): boolean => useTour() !== null;

/** Forget what was shown (tests only). */
export function resetTours(): void {
  shown.clear();
}

/**
 * A game's one line: when `ready` first becomes true (the how-to card is away, and any "Start" card too) the tour is offered. A game that leaves while its
 * tour is up closes it, so a pause is never left behind.
 */
export function useGameTour(id: TourId, ready: boolean, due: boolean): void {
  const asked = useRef(false);
  const dueRef = useRef(due);
  dueRef.current = due;
  useEffect(() => {
    if (!ready || asked.current) return;
    asked.current = true;
    offerTour(id, dueRef.current);
  }, [id, ready]);
  useEffect(() => () => closeTour(), []);
}
