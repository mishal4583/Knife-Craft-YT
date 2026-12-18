/**
 * THE POSTER GATE (developer 2026-12-14, "plan how and where to integrate the posters efficiently"; plan docs/planning/POSTERS-INTEGRATION-PLAN-2026-12-14.md).
 * Pure session logic, no React and no save (rule D7): WHEN a poster may be shown. The rules are the research's answer to "event fatigue" (a stack of banners
 * is noise) and Google's Playables guidance (contextual prompts, not a wall before play):
 *  - ONE poster at a time, never a second over the first.
 *  - A poster is shown at most once per session (by its id).
 *  - A "tap" poster answers the player's own tap (a festival or a mini-game they chose): shown whenever it is new to them.
 *  - A "push" poster arrives on its own (a champion, an unlock): only when nothing else is on screen (`calm`), not in the first seconds of a session,
 *    at most POSTER_PUSH_CAP a session, and POSTER_PUSH_GAP_MS apart. One that loses the gate is DROPPED, never queued, so the player never meets old news.
 * The numbers are a first proposal, to be tuned from the analytics (`poster_shown` / `poster_cta` / `poster_closed`, per placement).
 */
/** "peek": a tap on something locked (a preview): allowed whenever nothing else is up, and again on every tap (it starts nothing, so a re-read is harmless). */
export type PosterKind = "tap" | "push" | "peek";

export const POSTER_PUSH_CAP = 3;
export const POSTER_PUSH_GAP_MS = 90_000;
export const POSTER_QUIET_START_MS = 45_000;

export type PosterGate = {
  /** Whether a poster with this id and kind may be shown now (does not change anything). */
  canShow(id: string, kind: PosterKind, now: number, calm: boolean): boolean;
  /** The poster is up. */
  open(id: string, kind: PosterKind, now: number): void;
  /** The poster was closed or its button pressed. */
  close(id: string, now: number): void;
  /** Whether a poster is up right now. */
  isOpen(): boolean;
  /** Counters for tests and the analytics. */
  stats(): { shown: number; pushes: number };
};

/** A gate for one session; `startedAt` is the moment the session began (ms). `quietMs` is how long a push waits at the start (a test may shorten it). */
export function createPosterGate(
  startedAt: number,
  quietMs: number = POSTER_QUIET_START_MS,
): PosterGate {
  const shown = new Set<string>();
  let openId: string | null = null;
  let pushes = 0;
  let lastClosedAt = -Infinity;
  return {
    canShow(id, kind, now, calm) {
      if (openId !== null) return false;
      if (kind === "peek") return true;
      if (shown.has(id)) return false;
      if (kind === "tap") return true;
      return (
        calm &&
        now - startedAt >= quietMs &&
        pushes < POSTER_PUSH_CAP &&
        now - lastClosedAt >= POSTER_PUSH_GAP_MS
      );
    },
    open(id, kind) {
      openId = id;
      shown.add(id);
      if (kind === "push") pushes += 1;
    },
    close(id, now) {
      if (openId === id) {
        openId = null;
        lastClosedAt = now;
      }
    },
    isOpen: () => openId !== null,
    stats: () => ({ shown: shown.size, pushes }),
  };
}
