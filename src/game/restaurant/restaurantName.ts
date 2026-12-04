/**
 * RESTAURANT NAME (developer 2026-10-17: "ask the user to give the
 * restaurant name before the first level … and make it changeable at the
 * settings"). The player's own name for the restaurant, in
 * `SaveData.settings.restaurantName` (optional, like `measure`; no new
 * top-level field). Absent = never asked: the naming card shows once, after
 * the intro and before Level 1 (or on the next launch for an existing save).
 * Settings changes it at any time. Display only — no money, ledger or
 * progress reads it. Pure.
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

/** True until the player has named the restaurant (or kept the default) once. */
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
 * the default is kept, which also ends the one-time asking.
 */
export function withRestaurantName(save: SaveData, raw: string): SaveData {
  const clean = cleanRestaurantName(raw);
  const name =
    clean && (isChoosableRestaurantName(clean) || clean === save.settings.restaurantName)
      ? clean
      : DEFAULT_RESTAURANT_NAME;
  if (save.settings.restaurantName === name) return save;
  return { ...save, settings: { ...save.settings, restaurantName: name } };
}
