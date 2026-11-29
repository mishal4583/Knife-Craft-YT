/**
 * PLAYING THE KITCHEN'S STEAM FILM (bug report 2026-11-29: "the steam is not in proper flow, it shivers or its frame rate has an issue ... only in
 * mobile browsers"). The film used to be two CSS layers: the frame was changed by moving a background picture, which a phone redraws on its main
 * thread, while the fade between the two layers ran on the graphics chip. On a busy phone the two fell out of step, so the fade landed on the wrong
 * frame: the shiver and the stalls. Now each pot has one small canvas (one frame in size) and every screen refresh draws the frame and the next one,
 * blended, in ONE paint: they cannot drift apart, and the steam flows at the screen's own rate instead of 8 steps a second.
 *
 * The same film and the same look: the two frames are added together with weights that sum to one. Two draws of 160 x 260 a pot a refresh. One loop
 * serves every pot; the browser stops it by itself while the page is out of sight, and it draws nothing while the layer is hidden (Reduced motion).
 */
import { STEAM_PLUME } from "./kitchenAmbient";

/** The two frames to show at a time of the loop, and how far it is from the first to the second (0 to 1). */
export function steamFrameAt(seconds: number): { frame: number; next: number; mix: number } {
  const count = STEAM_PLUME.cols * STEAM_PLUME.rows;
  const per = STEAM_PLUME.seconds / count;
  const loop = ((seconds % STEAM_PLUME.seconds) + STEAM_PLUME.seconds) % STEAM_PLUME.seconds;
  const at = loop / per;
  const frame = Math.min(count - 1, Math.floor(at));
  return { frame, next: (frame + 1) % count, mix: Math.min(1, Math.max(0, at - frame)) };
}

/** Where a frame sits in the film picture. */
export const steamFrameBox = (frame: number): { x: number; y: number } => ({
  x: (frame % STEAM_PLUME.cols) * STEAM_PLUME.frameW,
  y: Math.floor(frame / STEAM_PLUME.cols) * STEAM_PLUME.frameH,
});

export function drawSteam(
  ctx: CanvasRenderingContext2D,
  film: CanvasImageSource,
  seconds: number,
): void {
  const { frame, next, mix } = steamFrameAt(seconds);
  const w = STEAM_PLUME.frameW;
  const h = STEAM_PLUME.frameH;
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
  ctx.clearRect(0, 0, w, h);
  // "lighter" adds the two, so a half-and-half blend is as full as either frame: the steam never dims between frames
  ctx.globalCompositeOperation = "lighter";
  const a = steamFrameBox(frame);
  ctx.globalAlpha = 1 - mix;
  ctx.drawImage(film, a.x, a.y, w, h, 0, 0, w, h);
  const b = steamFrameBox(next);
  ctx.globalAlpha = mix;
  ctx.drawImage(film, b.x, b.y, w, h, 0, 0, w, h);
  ctx.globalAlpha = 1;
}

type Pot = { canvas: HTMLCanvasElement; offset: number };

/** Starts the loop for the pots' canvases; returns the way to stop it. `film` must already be loaded. */
export function playSteam(pots: readonly Pot[], film: CanvasImageSource): () => void {
  const contexts = pots.map((p) => p.canvas.getContext("2d"));
  let id = 0;
  const tick = (now: number) => {
    pots.forEach((pot, i) => {
      const ctx = contexts[i];
      // a hidden layer (Reduced motion, another screen on top) has no box: nothing to draw
      if (!ctx || pot.canvas.offsetWidth === 0) return;
      drawSteam(ctx, film, now / 1000 + pot.offset);
    });
    id = requestAnimationFrame(tick);
  };
  id = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(id);
}
