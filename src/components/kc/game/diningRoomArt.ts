import { useEffect, useState } from "react";
import type { KitchenMapArtStage } from "@/game/kitchen/kitchenMapArt";
import { landscapeDiningArt } from "@/game/landscapeArt";

/**
 * THE DINING ROOM IS THERE BEFORE ITS GUESTS (developer 2026-12-28: "the dining background image is not loaded properly and the customer walks on black floor few
 * seconds"). The wide rooms were never fetched ahead and the walk ran on its own clock. Now:
 *  - `warmDiningRoom` fetches the room early (App when idle, Preparation as soon as an order opens) and keeps it in memory, so it is not asked for again;
 *  - `useDiningRoomReady` tells ServiceFloor when the walk may start: the picture loaded and decoded, failed, or `MAX_WAIT_MS` gone (never a trap);
 *  - `DiningRoomPicture` (DiningRoomPicture.tsx) draws a tiny blurred copy of the same room (part of the code) under the real picture, so the floor is never black.
 */
const MAX_WAIT_MS = 8000;

/** Kept for the whole session: a picture still held by the page is drawn at once, without asking the network again. */
const rooms = new Map<string, HTMLImageElement>();
const settled = new Set<string>();

export const diningRoomUrl = (stage: KitchenMapArtStage, wide: boolean, mapUrl: string): string =>
  wide ? landscapeDiningArt(stage) : mapUrl;

function roomImage(url: string): HTMLImageElement {
  const held = rooms.get(url);
  if (held) return held;
  const img = new Image();
  rooms.set(url, img);
  img.onload = () => {
    const done = () => settled.add(url);
    img.decode().then(done, done);
  };
  // a failed picture is let go, so the next visit asks for it again
  img.onerror = () => rooms.delete(url);
  img.src = url;
  return img;
}

export function warmDiningRoom(url: string): void {
  // (browser tests switch warming off to watch a screen wait for what really is not there yet)
  if ((window as Window & { __kcNoWarm?: boolean }).__kcNoWarm) return;
  roomImage(url);
}

/** True once the guests may walk in. It never goes back to false while the room is on screen (a turned phone keeps the walk going). */
export function useDiningRoomReady(url: string): boolean {
  const [ready, setReady] = useState(() => settled.has(url));
  useEffect(() => {
    if (ready) return;
    let alive = true;
    const go = () => {
      if (alive) setReady(true);
    };
    const img = roomImage(url);
    const loaded = () => void img.decode().then(go, go);
    if (img.complete && img.naturalWidth > 0) loaded();
    else {
      img.addEventListener("load", loaded);
      img.addEventListener("error", go);
    }
    const cap = window.setTimeout(go, MAX_WAIT_MS);
    return () => {
      alive = false;
      window.clearTimeout(cap);
      img.removeEventListener("load", loaded);
      img.removeEventListener("error", go);
    };
  }, [url, ready]);
  return ready;
}
