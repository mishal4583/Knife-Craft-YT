/**
 * RESTAURANT NAME (developer 2026-10-17: "ask the user to give the
 * restaurant name before the first level … and make it changeable at the
 * settings"). The player's own name for the restaurant, in
 * `SaveData.settings.restaurantName` (optional, like `measure`; no new
 * top-level field). Settings changes it at any time. Display only — no
 * money, ledger or progress reads it. Pure.
 *
 * RULE CHANGE (developer 2026-12-28: "instead of starting the game from
 * choosing a name start from the cutting itself, and after the second level
 * display this card"): a new game picks a name from the list by itself
 * (`withGameName`, marked `settings.restaurantNameByGame`), and the naming
 * card is offered once, on the Kitchen, after NAME_OFFER_AFTER finished
 * services (`nameOfferDue`). Any answer, or a change in Settings, ends it. A
 * save that already has a name of its own is never asked.
 */
import type { SaveData } from "../SaveManager";

export const DEFAULT_RESTAURANT_NAME = "Your Restaurant";
export const RESTAURANT_NAME_MAX = 24;

/**
 * YouTube Playables build (developer 2026-12-04; certification Privacy 4.2: a game must not ask the player
 * to type a name): the restaurant is named by PICKING from this list, never by typing. Every entry fits
 * RESTAURANT_NAME_MAX. A name already in a save (typed in an older build) is still shown and kept.
 */
export const RESTAURANT_NAME_CHOICES = [
  "The Copper Pan",
  "Golden Ladle",
  "Corner Bistro",
  "Nonna's Table",
  "The Sharp Knife",
  "Saffron & Sage",
  "The Cozy Spoon",
  "Maple & Thyme",
  "The Blue Plate",
  "Fire & Fork",
  "The Hungry Fox",
  "Sunny Side Cafe",
] as const;

/** A name as the game stores it: single spaces, trimmed, at most RESTAURANT_NAME_MAX characters. */
export function cleanRestaurantName(raw: string): string {
  return [...raw.replace(/\s+/g, " ").trim()].slice(0, RESTAURANT_NAME_MAX).join("").trim();
}

/** The name to show: the player's, or the default before one is chosen. */
export function restaurantNameOf(save: Pick<SaveData, "settings">): string {
  const name = cleanRestaurantName(save.settings.restaurantName ?? "");
  return name || DEFAULT_RESTAURANT_NAME;
}

/** The naming card comes after this many finished services. */
export const NAME_OFFER_AFTER = 2;

/** A new game's own name: one from the list, chosen by `roll` (0 to 1). A save that already has a name is returned as it is. */
export function withGameName(save: SaveData, roll: number): SaveData {
  if (!needsRestaurantName(save)) return save;
  const n = RESTAURANT_NAME_CHOICES.length;
  const name = RESTAURANT_NAME_CHOICES[Math.min(n - 1, Math.max(0, Math.floor(roll * n)))]!;
  return {
    ...save,
    settings: { ...save.settings, restaurantName: name, restaurantNameByGame: true },
  };
}

/** True when the player should be offered the naming card: the game chose the name (or none was ever chosen) and the first services are done. */
export function nameOfferDue(save: Pick<SaveData, "settings" | "levelProgress">): boolean {
  return (
    (save.settings.restaurantNameByGame === true || needsRestaurantName(save)) &&
    save.levelProgress.completedLevelIds.length >= NAME_OFFER_AFTER
  );
}

/** True until the restaurant has a name (the game's or the player's). */
export function needsRestaurantName(save: Pick<SaveData, "settings">): boolean {
  return save.settings.restaurantName === undefined;
}

/** True when `raw` is a name the player may pick: the default or one of RESTAURANT_NAME_CHOICES. */
export function isChoosableRestaurantName(raw: string): boolean {
  const name = cleanRestaurantName(raw);
  return (
    name === DEFAULT_RESTAURANT_NAME ||
    (RESTAURANT_NAME_CHOICES as readonly string[]).includes(name)
  );
}

/**
 * The save with the restaurant named `raw` (an empty name keeps the default). Only settings change. A name
 * that is neither on the list nor already in the save is refused (the game never stores typed text) and
 * the default is kept. Any answer, the same name too, ends the one-time offer.
 */
export function withRestaurantName(save: SaveData, raw: string): SaveData {
  const clean = cleanRestaurantName(raw);
  const name =
    clean && (isChoosableRestaurantName(clean) || clean === save.settings.restaurantName)
      ? clean
      : DEFAULT_RESTAURANT_NAME;
  if (save.settings.restaurantName === name && !save.settings.restaurantNameByGame) return save;
  const { restaurantNameByGame: _offered, ...settings } = save.settings;
  return { ...save, settings: { ...settings, restaurantName: name } };
}
