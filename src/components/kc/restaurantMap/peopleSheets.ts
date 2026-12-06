import { useEffect, useState, type CSSProperties } from "react";
import {
  FLOOR_CLEANER_LOOKS,
  FLOOR_SERVER_LOOKS,
  GUEST_LOOKS,
  PEOPLE_LOOKS,
  PEOPLE_SHEETS,
  REGULAR_LOOKS,
  peopleUrl,
} from "@/game/restaurant/peopleLooks";

/**
 * Loading and cutting the painted people's sheets (NPC realism, developer 2026-11-07): the load state of each sheet (a sheet that fails to
 * load leaves the old SVG puppet) and the background style that shows one cell of it. The components are in CharacterSprite.tsx.
 */
export type SheetName = "a" | "b" | "bust";
type Status = "loading" | "ok" | "fail";

const status = new Map<string, Status>();
const waiting = new Set<() => void>();

const urlOf = (id: string, sheet: SheetName) => peopleUrl(id, sheet, import.meta.env.BASE_URL);

function probe(id: string, sheet: SheetName) {
  const url = urlOf(id, sheet);
  if (status.has(url)) return;
  status.set(url, "loading");
  const img = new Image();
  img.onload = () => {
    status.set(url, "ok");
    waiting.forEach((f) => f());
  };
  img.onerror = () => {
    status.set(url, "fail");
    waiting.forEach((f) => f());
  };
  img.src = url;
  // Already in the browser's memory (preloaded, or seen on another screen): it is ready THIS render, so a guest never starts as an empty chair for a frame (developer 2026-12-07).
  if (img.complete && img.naturalWidth > 0) status.set(url, "ok");
  // A sheet that neither loads nor fails (a stalled link) is treated as failed after 10 s, so the figure the screen shows is the puppet, never nothing; a late onload still wins.
  window.setTimeout(() => {
    if (status.get(url) === "loading") {
      status.set(url, "fail");
      waiting.forEach((f) => f());
    }
  }, 10000);
}

/**
 * Fetches the people's sheets in the background (developer 2026-12-07: "customers are still not visible while serving, fix the loading"): a guest's painted sheet used to start loading
 * only when that guest first appeared, so each new customer was missing for the length of the download (plus the puppet's short hide). Now every look's sheet A (about 2.3 MB in all)
 * is fetched after the first screen is up, two at a time and the guests first, so by the first service the figures are already in memory. Looks that are on the floor right now keep
 * their own (earlier) request. Idempotent; a failed sheet is left to the puppet as before.
 */
let preloadStarted = false;
export function preloadPeopleSheets(delayMs = 3000): void {
  if (preloadStarted || typeof window === "undefined") return;
  preloadStarted = true;
  const order = [...GUEST_LOOKS, ...REGULAR_LOOKS, ...FLOOR_SERVER_LOOKS, ...FLOOR_CLEANER_LOOKS];
  const rest = Object.keys(PEOPLE_LOOKS).filter((id) => !order.includes(id));
  const queue = [...order, ...rest];
  const next = () => {
    const id = queue.shift();
    if (!id) return;
    const url = urlOf(id, "a");
    if (status.has(url)) return next();
    probe(id, "a");
    // an instantly-ready (cached) sheet never notifies: carry on at once
    if (status.get(url) !== "loading") return next();
    waiting.add(function once() {
      if (status.get(url) === "loading") return;
      waiting.delete(once);
      next();
    });
  };
  window.setTimeout(() => {
    next();
    next();
  }, delayMs);
}

/** The loading state of `id`'s sheet (starts the load the first time it is asked). */
export function sheetStatus(id: string, sheet: SheetName): Status {
  probe(id, sheet);
  return status.get(urlOf(id, sheet)) ?? "loading";
}

/** Re-renders when any people sheet finishes loading; returns the status lookup. */
export function usePeopleSheets(
  ids: readonly string[],
  sheet: SheetName = "a",
): (id: string) => Status {
  const [, bump] = useState(0);
  useEffect(() => {
    const f = () => bump((n) => n + 1);
    waiting.add(f);
    return () => {
      waiting.delete(f);
    };
  }, []);
  for (const id of ids) probe(id, sheet);
  return (id) => sheetStatus(id, sheet);
}

const pos = (i: number, n: number) => (n > 1 ? `${(i / (n - 1)) * 100}%` : "0%");

/** Background style showing cell (col, row) of a sheet. */
export function cellStyle(id: string, sheet: SheetName, col: number, row = 0): CSSProperties {
  const g = PEOPLE_SHEETS[sheet];
  return {
    backgroundImage: `url(${urlOf(id, sheet)})`,
    backgroundSize: `${g.cols * 100}% ${g.rows * 100}%`,
    backgroundPosition: `${pos(col, g.cols)} ${pos(row, g.rows)}`,
  };
}
