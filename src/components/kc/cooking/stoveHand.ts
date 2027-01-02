/** What the stove (CookGame.tsx) and the other stations (StationGame.tsx) share: their timings, their boxes and how a button is taken hold of. */
import { stepArt } from "./stoveDraw";
import type { Box } from "./stoveLayout";

/** The painted wooden number badge, for the style sheet (cook.css `.ck-num`). */
export const BADGE = `url("${new URL(stepArt("badge"), document.baseURI).href}")`;
export const PAINT_MS = 90;
export const HINT_MS = 1700;
/** From the bell to the result. */
export const SERVE_MS = 1900;
export const grow = (b: Box, by: number): Box => ({
  x: b.x - b.w * by,
  y: b.y - b.h * by,
  w: b.w * (1 + 2 * by),
  h: b.h * (1 + 2 * by),
});
export const inBox = (b: Box, x: number, y: number) =>
  x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
/** The picture is held a little above the finger, so it can be seen. */
export const LIFT = 26;
export const box = (b: Box) => ({ left: b.x, top: b.y, width: b.w, height: b.h });
export const middle = (b: Box) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });

/** Taken hold of the moment it is touched; a keyboard's or a switch's click does the whole step at once. */
export const grab = (hold: (e: React.PointerEvent) => void, key: () => void) => ({
  onPointerDown: (e: React.PointerEvent) => {
    if (e.button === 0) hold(e);
  },
  onClick: (e: React.MouseEvent) => {
    if (e.detail === 0) key();
  },
});
/** The bell and "Toss & garnish" are tapped. */
export const press = (fn: () => void) => grab(fn, fn);
