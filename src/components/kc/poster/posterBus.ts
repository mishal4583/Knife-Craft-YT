import { useSyncExternalStore } from "react";
import type { PosterData } from "@/game/poster/posterData";
import { createPosterGate, type PosterKind } from "@/game/poster/posterGate";
import { posterArt, posterHeroReady } from "./posterArt";

/**
 * THE POSTER BUS (plan docs/planning/POSTERS-INTEGRATION-PLAN-2026-12-14.md section 4.1): the ONE place a poster is offered, gated and shown. A screen calls
 * `offerPoster(...)`; when it returns false nothing was shown and the screen carries on with its own action (a poster never blocks anything). The host
 * (PosterHost, mounted once in App) draws the poster. Small and eager on purpose: it only holds state; the poster itself is the lazy chunk (lazyPoster.ts).
 * Session memory only: nothing is saved (rule D7).
 */
export type PosterOffer = {
  data: PosterData;
  /** "tap": the player's own tap asked for it. "push": it arrived on its own (gated by calm, the cap and the gap: posterGate.ts). */
  kind: PosterKind;
  /** The big button. */
  onGo: () => void;
  /** The X or Esc. */
  onClose?: () => void;
};

type Win = { __KC_POSTER_QUIET_MS?: number };
const quietOverride = (): number | undefined =>
  typeof window !== "undefined" ? (window as unknown as Win).__KC_POSTER_QUIET_MS : undefined;

let gate = createPosterGate(Date.now(), quietOverride());
let current: PosterOffer | null = null;
/** Whether nothing else is on screen (App publishes it): a "push" poster needs it. */
let calm = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function setPosterCalm(next: boolean): void {
  calm = next;
}

/** Show a poster if its picture is painted and the gate allows it. Returns whether it was shown. */
export function offerPoster(offer: PosterOffer): boolean {
  if (!posterHeroReady(offer.data.hero.file)) return false;
  const now = Date.now();
  if (!gate.canShow(offer.data.id, offer.kind, now, calm)) return false;
  gate.open(offer.data.id, offer.kind, now);
  current = offer;
  emit();
  return true;
}

/** The player pressed the button ("go") or stepped back ("close"); the poster is released first, then the screen's own callback runs. */
export function resolvePoster(how: "go" | "close"): void {
  const offer = current;
  if (!offer) return;
  gate.close(offer.data.id, Date.now());
  current = null;
  emit();
  (how === "go" ? offer.onGo : offer.onClose)?.();
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const usePosterOffer = (): PosterOffer | null =>
  useSyncExternalStore(subscribe, () => current);
export const usePosterOpen = (): boolean => usePosterOffer() !== null;

const warmed = new Set<string>();
/**
 * Fetch a due poster's hero when the browser is idle, so the poster opens with its picture already there (plan 4.3). Only for a poster that is due and
 * painted, once, and never at start-up: a screen calls it when it knows a poster may follow. A manifest piece only, so it never 404s.
 */
export function warmPoster(file: string): void {
  if (typeof window === "undefined" || warmed.has(file) || !posterHeroReady(file)) return;
  const url = posterArt(file);
  if (!url) return;
  warmed.add(file);
  const load = () => {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
  };
  const idle = (window as unknown as { requestIdleCallback?: (f: () => void, o?: object) => void })
    .requestIdleCallback;
  if (idle) idle(load, { timeout: 3000 });
  else window.setTimeout(load, 800);
}

/** Tests only (a QA script resets the session). */
export function resetPosterBusForTests(startedAt = Date.now(), quietMs?: number): void {
  gate = createPosterGate(startedAt, quietMs);
  current = null;
  calm = false;
  warmed.clear();
  emit();
}
