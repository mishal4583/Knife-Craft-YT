/**
 * The Collection's pictures (YouTube build, developer 2026-12-04; made by scripts/make-collection-assets.py from the Codex art in `Collection Assets/`).
 * One place knows the file names: the book, the result card, the Kitchen tiles and the Quick Cut scene all read them from here.
 */
const base = (): string =>
  (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? "./";

export const collectionArt = (name: string): string => `${base()}collection/${name}.webp`;

/** A guest card (portrait for upright windows, wide for landscape ones) with the frame already painted round the character. */
export const cardArt = (castId: string, wide = false): string =>
  collectionArt(`card-${castId}${wide ? "-wide" : ""}`);
/** A close-up head of a cast character for a mood (cut feel, 2026-12-06): `react-<id>-<hype|wow|wince>`. */
export const castHeadArt = (castId: string, mood: string): string =>
  collectionArt(`react-${castId}-${mood}`);
/** The ingredient's face overlays (cut feel): idle, ow, wince, happy, golden, dizzy. */
export const faceArt = (name: string): string => collectionArt(`face-${name}`);
/** The card back of a guest not met yet. */
export const lockedCardArt = (wide = false): string =>
  collectionArt(`card-locked${wide ? "-wide" : ""}`);

/** A splash or belt item's picture (ids are `splash-<colour>` and `belt-<theme>`, the same as the file names). */
export const itemArt = (itemId: string): string => collectionArt(itemId);

/** A memento's picture (ids are `memento-...`, the same as the file names; scripts/make-collection-assets.py reads Collection Assets/mementos/). */
export const mementoArt = (mementoId: string): string => collectionArt(mementoId);

/** Quick Cut's chaos moments: the icon beside each banner. */
export const CHAOS_ICON_FILES = {
  storm: "chaos-storm",
  double: "chaos-double",
  giant: "chaos-giant",
  golden: "chaos-golden",
} as const;
