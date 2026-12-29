import { posterUrl } from "../poster/posterArt";
import { toonArt } from "../toon/Toon";

/** The painted pieces of the Daily Gift and the Added card (`public/toon/gift-*.webp`, made by `scripts/make-gift-card-art.py`). */
const PIECES = {
  gift: ["hero", "drape", "corner", "wreath", "one", "ribbon", "twig", "close", "pile", "flame"],
  added: ["cloche", "leaf", "corner-soft", "ribbon", "twig", "close", "pile", "flame"],
} as const;

export type GiftLook = keyof typeof PIECES;

export const giftPiece = (name: string): string => toonArt(`gift-${name}`);

/** Everything one of the two cards draws, so it is shown whole, never piece by piece. */
export const giftCardPictures = (look: GiftLook): string[] => [
  posterUrl("rays"),
  ...PIECES[look].map(giftPiece),
];
