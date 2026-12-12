import { lazy } from "react";

/**
 * Prep Rush pulls in Phaser, so — like Preparation (lazyPreparation.ts) —
 * it is its own chunk and never joins the menu bundle. Phaser itself is
 * shared with the Preparation chunk, so a player who has cut anything has
 * it already.
 */
/** Starts (or joins) the download: the loading screen waits for it for a brand-new player, whose first screen is the Quick Cut taster (App load). */
export const loadPrepRush = () => import("./PrepRush");
export const PrepRush = lazy(() => loadPrepRush().then((m) => ({ default: m.PrepRush })));
