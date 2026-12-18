import Phaser from "phaser";

/**
 * Makes a Phaser game in `Scale.RESIZE` mode work inside GameShell, which lays the UI out at one size and scales it with CSS to fill the window. Used by BOTH cutting games
 * (the normal cutting, `GameBridge`, and Endless Prep Rush, `PrepRushBridge`): the second one did not have it and came out 1.27 to 1.5 x too wide in a wide window (found 2026-12-07).
 * Call it once, right after `new Phaser.Game`.
 */
export function fitScaleToLayout(game: Phaser.Game): void {
  // The shell lays the UI out at one size and scales it with CSS to fill the window (GameShell / fitLayout, developer 2026-11-19). Phaser's RESIZE mode
  // measures its parent with getBoundingClientRect(), which includes that CSS scale, so on a window where the scale is not 1 the canvas came out
  // scale x too big (the board cut off at 1920 x 1080). Measure the parent's LAYOUT box instead (clientWidth / clientHeight ignore transforms); the
  // canvas's own on-screen box is still read for input, which is what keeps the pointer accurate under the scale.
  const scaleManager = game.scale as unknown as {
    parent: HTMLElement | null;
    parentSize: { width: number; height: number; setSize(w: number, h: number): void };
    canvas: HTMLCanvasElement | null;
    canvasBounds: { x: number; y: number; width: number; height: number };
    displayScale: { x: number; y: number };
    baseSize: { width: number; height: number };
    getParentBounds(): boolean;
    refresh(): void;
  };
  scaleManager.getParentBounds = function (this: typeof scaleManager) {
    const parent = this.parent;
    if (!parent) return false;
    const w = parent.clientWidth;
    const h = parent.clientHeight;
    if (this.parentSize.width !== w || this.parentSize.height !== h) {
      this.parentSize.setSize(w, h);
      return true;
    }
    if (this.canvas) {
      // The canvas's on-screen box AND the scale Phaser turns a pointer into game pixels with. GameShell scales the whole game with CSS when the window changes (full screen,
      // a bigger monitor), so the box can change in size alone, or Phaser's cached bounds can be updated by something else while `displayScale` is left behind: the pointer
      // was then read at the OLD scale (up to 1.5 x too far) and the knife, taps and peels did nothing (developer 2026-12-07: "in full screen the knife stays idle").
      // Compare all of it, so any difference makes the Scale Manager refresh (which recomputes the bounds and the scale together).
      const rect = this.canvas.getBoundingClientRect();
      const b = this.canvasBounds;
      if (rect.x !== b.x || rect.y !== b.y || rect.width !== b.width || rect.height !== b.height)
        return true;
      if (
        rect.width > 0 &&
        rect.height > 0 &&
        (Math.abs(this.baseSize.width / rect.width - this.displayScale.x) > 0.001 ||
          Math.abs(this.baseSize.height / rect.height - this.displayScale.y) > 0.001)
      )
        return true;
    }
    return false;
  };
  scaleManager.refresh();
  // The pointer's scale, readable from outside (the browser test `fullscreeninput.mjs` compares it with the canvas's real on-screen size).
  const publishInputScale = () => {
    const c = game.canvas;
    if (c)
      c.dataset["inputScale"] =
        `${scaleManager.displayScale.x.toFixed(4)},${scaleManager.displayScale.y.toFixed(4)},${scaleManager.baseSize.width},${scaleManager.baseSize.height}`;
  };
  game.scale.on(Phaser.Scale.Events.RESIZE, publishInputScale);
  publishInputScale();
}
