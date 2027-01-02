/**
 * PAINTED PICTURES ON THE CUTTING BOARD (bug document 2026-12-29: the loaf looked like a pale sack, and grilled meat was a raw picture with a brown wash). Most foods
 * are drawn by code (textures/*Texture.ts); these few are Codex's paintings, made in the very outline the board cuts along (public/board/, scripts/make-bread-art.py and
 * make-cooked-meat-art.py), so no cut, peel, grade or piece changes. A picture that is not there yet is null: the drawn food is shown, and `onBoardPhoto` paints it over.
 */
export type BoardPhoto =
  | "bread"
  | "baguette"
  | "cooked-chicken"
  | "cooked-steak"
  | "cooked-salmon"
  | "cooked-wellington"
  | "cooked-croute";
export const BOARD_PHOTOS: readonly BoardPhoto[] = [
  "bread",
  "baguette",
  "cooked-chicken",
  "cooked-steak",
  "cooked-salmon",
  "cooked-wellington",
  "cooked-croute",
];

const url = (name: BoardPhoto) => `${import.meta.env?.BASE_URL ?? "./"}board/${name}.webp`;
export const boardPhotoUrls = (): string[] => BOARD_PHOTOS.map(url);

const pictures = new Map<BoardPhoto, HTMLImageElement>();
const waiting = new Map<BoardPhoto, Set<() => void>>();

/** The picture if it is ready to be drawn; asking for it fetches it. */
export function boardPhoto(name: BoardPhoto): HTMLImageElement | null {
  let im = pictures.get(name);
  if (!im) {
    im = new Image();
    im.decoding = "async";
    im.onload = () => {
      const told = waiting.get(name);
      waiting.delete(name);
      for (const tell of told ?? []) tell();
    };
    // (a failed download is asked for again the next time the food is drawn)
    im.onerror = () => pictures.delete(name);
    im.src = url(name);
    pictures.set(name, im);
  }
  return im.complete && im.naturalWidth > 0 ? im : null;
}

/** Tells once, when this picture arrives (never when it is there already). Returns the undo. */
export function onBoardPhoto(name: BoardPhoto, tell: () => void): () => void {
  if (boardPhoto(name)) return () => {};
  const list = waiting.get(name) ?? new Set();
  waiting.set(name, list.add(tell));
  return () => list.delete(tell);
}

/** Draws the picture over the whole of a food that is `rx` by `ry` round (cx, cy), inside the clip the painter has set. False: it is not here yet. */
export function drawBoardPhoto(
  ctx: CanvasRenderingContext2D,
  name: BoardPhoto,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
): boolean {
  const im = boardPhoto(name);
  if (!im) return false;
  ctx.imageSmoothingQuality = "high";
  // (a hair larger than its outline, so no edge shows)
  const x = rx * 1.008;
  const y = ry * 1.015;
  ctx.drawImage(im, cx - x, cy - y, x * 2, y * 2);
  return true;
}
