/**
 * THE SAUCE STATION'S SIZES, from the height the station REALLY has (bug report 2026-11-29, a real iPhone: "the pot is very small and not correctly
 * placed in the table"). The station used `100vh` and `max-height` media rules. On iPhone Safari both speak of the screen with the toolbar rolled
 * away, about 100 px taller than what is shown, so on a 393 x 710 view the shelf took a tall screen's room and the pot got what was left. The screen
 * now measures its own box and asks here. Pure numbers.
 */

/** An upright station shorter than this puts the shelf tabs away (the first tab shows everything anyway) and tightens its top. */
export const SAUCE_SHORT_BELOW = 780;
/** A very short station (a small phone, a phone on its side) shrinks the swatches and the buttons too. */
export const SAUCE_TINY_BELOW = 620;

export const isSauceShort = (height: number, wide: boolean): boolean =>
  !wide && height < SAUCE_SHORT_BELOW;
export const isSauceTiny = (height: number): boolean => height < SAUCE_TINY_BELOW;

const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

/**
 * The height of one shelf row in px (a tile is 4 px less, never under 48). Upright, the rows give way to the pot: a short station's are smaller.
 * A wide window's shelf stands beside the pot, so it only follows the height.
 */
export function sauceTile(height: number, wide: boolean): number {
  if (wide) return Math.round(clamp(height * 0.11, 56, 112));
  return isSauceShort(height, wide)
    ? Math.round(clamp((height - 500) / 3, 52, 72))
    : Math.round(clamp((height - 600) / 3, 64, 100));
}

/**
 * How a product's name tag sits in a row of this height: "full" two lines under the picture; "slim" a smaller tag, still under the picture; "over"
 * (only a very small row) a tag laid over the picture's foot, so the product can still be seen.
 */
export type SauceTags = "full" | "slim" | "over";
export const sauceTags = (tile: number): SauceTags =>
  tile >= 76 ? "full" : tile >= 60 ? "slim" : "over";

/** The pot's picture is 540 x 360 stage units; the table's back edge lies this far down the stage (the rim stands above it, the base on the wood). */
export const SAUCE_STAGE_RATIO = 540 / 360;
export const TABLE_EDGE_ON_STAGE = 0.4;

/**
 * Where the upright table starts inside the pot's area, from the area's own size: the stage fills the area's height (less the room under it) but is
 * never wider than the area, and stands on the area's foot.
 */
export function tableTop(area: { w: number; h: number }, under: number, sides: number): number {
  const stageH = Math.max(0, Math.min(area.h - under, (area.w - sides) / SAUCE_STAGE_RATIO));
  return Math.round(area.h - under - stageH * (1 - TABLE_EDGE_ON_STAGE));
}

/**
 * WHERE THE STEEL COUNTER IS in the wide bottling picture (`game-sauce-station-bottle.webp`, 1600 x 900): its back edge at row 612 and its front edge at row 768. The picture is `cover`ed and
 * anchored to the bottom, so for any window the two rows can be computed. The belt and the bottle stand 45 % of the way from the back edge to the front (never lower than the area above
 * the Pour button), the bottle about a third of the picture's height (developer 2026-12-07: "the bottle is not sitting properly on the table").
 */
const WIDE_COUNTER = { w: 1600, h: 900, back: 612, front: 768 } as const;
export function wideBottling(
  W: number,
  H: number,
  boxTop: number,
  boxH: number,
): { base: number; bottleH: number; beltH: number } {
  const s = Math.max(W / WIDE_COUNTER.w, H / WIDE_COUNTER.h);
  const oy = H - WIDE_COUNTER.h * s;
  const back = oy + WIDE_COUNTER.back * s;
  const front = oy + WIDE_COUNTER.front * s;
  const wanted = back + 0.45 * (front - back);
  const base = Math.round(Math.max(boxH * 0.55, Math.min(wanted - boxTop, boxH - 10)));
  const bottleH = Math.round(Math.max(120, Math.min(WIDE_COUNTER.h * s * 0.34, base - 12)));
  return { base, bottleH, beltH: Math.round(Math.max(28, WIDE_COUNTER.h * s * 0.045)) };
}
