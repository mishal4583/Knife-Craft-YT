/**
 * The painted pieces of a poster (public/poster/*.webp, built by scripts/make-poster-assets.py from the Codex set in "Poster Assets/"; prompt
 * docs/planning/POSTERS-CODEX-PROMPT-2026-12-13.md). Every piece is OPTIONAL: `has(name)` says whether the file exists (posterManifest.ts, so no request
 * is ever made for a missing one) and a missing piece is drawn by a plain CSS look (a plate, a button, the panel). The HERO is the one piece with no stand-in:
 * never an emoji (developer 2026-12-14), so a poster whose hero is not drawn yet is not shown at all (`posterHeroReady`). Presentation only: it never touches a save.
 */
import type { PosterTint } from "@/game/poster/posterData";
import { POSTER_FILES } from "./posterManifest";

export const posterUrl = (name: string) => `${import.meta.env.BASE_URL}poster/${name}.webp`;

const here = new Set<string>(POSTER_FILES);
/** Whether the painted file `name` exists. */
export const hasPoster = (name: string): boolean => here.has(name);
/** The url of a painted file, or null when it does not exist (the CSS look is drawn instead). */
export const posterArt = (name: string): string | null => (here.has(name) ? posterUrl(name) : null);

export const plateOf = (tint: PosterTint): string => `plate-${tint}`;

/** Whether the poster's hero picture exists. A poster with no hero is not shown (the player goes straight on, as before posters existed). */
export const posterHeroReady = (file: string): boolean => here.has(file);

/** A small painted icon of the game's own set (public/icons/<name>.webp). */
export const iconUrl = (name: string): string => `${import.meta.env.BASE_URL}icons/${name}.webp`;
/** A path the data names (a rival's portrait), under the app's base URL. */
export const assetUrl = (path: string): string => `${import.meta.env.BASE_URL}${path}`;
