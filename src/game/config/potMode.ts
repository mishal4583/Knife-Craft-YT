/**
 * POT MODE (developer 2026-12-16: "we will go with the pot version"; the carrot replaces the orange): Quick Cut's cut pieces drop into a
 * simmering soup pot under the belt (instead of a plate that was never reached), the belt's end feeds a small bucket for the foods that get
 * past, and the foods are tomato, onion, potato and carrot. Looks and the food order only: scoring, stars, chaos, pay and Reputation are exactly Quick Cut's.
 *
 * Plan: docs/planning/QUICK-CUT-POT-PLAN-2026-12-16.md. RULE CHANGE (developer 2026-12-17, on seeing the plain belt and plate on the live page: "why are the assets not
 * integrated"): ON by default in every Vite build. `VITE_YT_POT=0` builds the old plate version, and `?pot=0` on the address shows it on any build (test hooks like
 * `?quickCut`, never a player-facing setting). Outside Vite (tsx QA scripts) it is off unless the address asks (`?pot`).
 */
export const YOUTUBE_POT_BUILD: boolean =
  typeof import.meta.env !== "undefined" && import.meta.env.VITE_YT_POT !== "0";

/** Whether this run of Quick Cut wears the pot: `?pot=0` turns it off, the build flag turns it on, and `?pot` asks for it where the build did not. */
export function potOn(): boolean {
  const q = typeof location === "undefined" ? "" : location.search;
  if (/[?&]pot=0(?:&|$)/.test(q)) return false;
  if (YOUTUBE_POT_BUILD) return true;
  return /[?&]pot(?:&|$)/.test(q);
}

/**
 * The pot version's painted pieces (`public/quick-cut-pot/<name>.webp`, made by `scripts/make-pot-assets.py` from the artist's sheets of 2026-12-16).
 * They are fetched in the background AFTER the first touch (the scene never waits for them) and, until they arrive or if one fails, the scene
 * draws its own plain shapes. `pot-mode-qa` E keeps this list and the folder in step.
 */
export const POT_ART_FILES = [
  "backdrop",
  "backdrop-wide",
  "belt",
  "chute",
  "bucket",
  "stove-1",
  "stove-2",
  "stove-3",
  "pot",
  "broth",
  "star-lit",
  "tomato",
  "tomato-face",
  "onion",
  "onion-face",
  "potato",
  "potato-face",
  "carrot",
  "carrot-face",
  "steam-1",
  "steam-3",
  "splash-1",
  "splash-2",
  "splash-3",
  "splash-4",
  "splash-5",
  "splash-6",
  "bubble-2",
] as const;
export type PotArt = (typeof POT_ART_FILES)[number];

/** The backdrop this window needs (the wide kitchen from aspect 1.15, as `PrepRushScene` draws it): the other one is fetched only if the window turns. */
export const potBackdropFor = (w: number, h: number): PotArt =>
  w >= h * 1.15 ? "backdrop-wide" : "backdrop";

const warmImages: HTMLImageElement[] = [];
let potWarmed = false;
/**
 * Fetches the pot's painted pieces into the browser's cache before the scene asks (developer 2026-12-17, "assets load slower than the game"): a new player's taster
 * starts it with the belt's code, Quick Cut's screen starts it on mount, so by the first touch the scene's own load is answered from the cache. Only the backdrop this
 * window needs is fetched. Presentation only; a failed picture changes nothing (the scene keeps its plain shapes until its own load succeeds).
 */
export function warmPotArt(): void {
  if (potWarmed || typeof Image === "undefined" || !potOn()) return;
  potWarmed = true;
  const base = (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? "./";
  const skip =
    potBackdropFor(window.innerWidth, window.innerHeight) === "backdrop"
      ? "backdrop-wide"
      : "backdrop";
  for (const name of POT_ART_FILES) {
    if (name === skip) continue;
    const img = new Image();
    img.decoding = "async";
    img.src = `${base}quick-cut-pot/${name}.webp`;
    warmImages.push(img);
  }
}
/** The splash's frames, in order. */
export const POT_SPLASH_FRAMES = 6;

/**
 * The pot version's painted interface pieces (`public/quick-cut-pot/ui-<name>.webp`, from sheet 6): shown by the Quick Cut screen itself (not Phaser) as the pause button, the stopwatch,
 * the score pill, the stars pill, the Skip pill, the coach's bubble and hand. They are preloaded behind an invisible HUD; if one does not arrive within a moment the screen keeps
 * its plain chips. Every word and number on them is drawn by the screen.
 */
export const POT_UI_FILES = [
  "ui-pause",
  "ui-stopwatch",
  "ui-star",
  "ui-pill",
  "ui-stars-pill",
  "ui-next-pill",
  "ui-bubble",
  "ui-hand",
] as const;
export type PotUi = (typeof POT_UI_FILES)[number];
export const potUiUrl = (name: PotUi): string =>
  `${(import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? "./"}quick-cut-pot/${name}.webp`;
