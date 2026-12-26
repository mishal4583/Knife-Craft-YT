import { iconPicture } from "@/lib/paintedIcons";
import type { AdBonusKind } from "@/game/ads/adBonuses";

/**
 * The painted pieces of the income / ad-bonus card (developer 2026-12-21, from their Second Floor Income mock-up; Codex prompt in docs/planning/INCOME-CARD-PLAN-2026-12-21.md).
 * `public/business/incomecard/<name>.webp`. A piece not painted yet is simply absent from this list and the card shows the small icon from `public/icons` in its place:
 * add the file and its name here together (`income-card-qa` checks that every name has its file).
 *   house  the glowing little house on top of the ribbon (transparent, about 360 x 300)
 *   coins  the pile of gold coins with leaves on a checked cloth, the card's left side (about 320 x 280)
 *   bag    the sack of money with a chef's hat, coins at its foot, the card's right side (about 320 x 280)
 */
export const INCOME_ART_FILES: readonly string[] = [];

export type IncomePiece = "house" | "coins" | "bag";

/** The card's two sides (left, right) and the painted piece each one shows (the file names are Codex's: usd-currency-qa G keeps the word out of the UI files). */
export const SIDE_PIECE: Record<"pile" | "bag", IncomePiece> = { pile: "coins", bag: "bag" };

const FALLBACK: Record<IncomePiece, string> = { house: "house", coins: "coin", bag: "money-bag" };

const base = () => import.meta.env.BASE_URL;

/** True when the painted piece is in the build. */
export const hasIncomeArt = (piece: IncomePiece): boolean => INCOME_ART_FILES.includes(piece);

/** The painted piece, or the small icon that stands in until it is painted. */
export const incomeArtUrl = (piece: IncomePiece): string =>
  hasIncomeArt(piece)
    ? `${base()}business/incomecard/${piece}.webp`
    : `${base()}icons/${FALLBACK[piece]}.webp`;

/** A kind's own picture in the card's header (a small icon from public/icons; the welcome-back card uses the house). */
export const KIND_ICON: Record<AdBonusKind | "done", string> = {
  floating_cash: "money-flying",
  level_double: "trophy",
  shortfall: "cart",
  floor_double: "department-store",
  daily_gift: "gift",
  welcome_back: "house",
  flood: "department-store",
  golden: "crown",
  skip: "fast-forward",
  rush: "lightning",
  done: "confetti-ball",
};

export const iconUrl = iconPicture;
