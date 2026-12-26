import { GRID } from "@/game/business/dessertGallery";
import { blocksFor, type RunState } from "@/game/business/dessertRun";
import { coachLane, frontOpen } from "@/game/business/dessertCoach";

/**
 * The first plate's help, drawn on the board itself (developer 2026-12-26, "add proper instruction of how to play"): a tick or a cross on every front waiter, and, for the first
 * taps and whenever the player stops, the hand on the right waiter with that waiter's blocks lit on the plate. Gone once a plate has been won. What it says is
 * business/dessertCoach.ts; both boards (upright and wide) draw it through here.
 */
export type TeachView = {
  /** The lane the hand is on, or -1. */
  lane: number;
  /** The blocks that waiter would take, as many as the number says. */
  cells: number[];
  /** That waiter's own colour: the blocks light up in it, so the two are seen to belong together (the plate's cream tiles have a browner waiter). */
  hex: string;
  /** For each lane: its front waiter has a block to fetch (null: nobody there). */
  open: Array<boolean | null>;
};

/** Taps the hand leads; after them it comes back only when the player has not tapped for a while. */
export const TEACH_TAPS = 3;
export const TEACH_IDLE_S = 5;

export function teachView(state: RunState, sent: number, idle: number): TeachView {
  const lane = sent < TEACH_TAPS || idle >= TEACH_IDLE_S ? coachLane(state) : -1;
  const front = lane >= 0 ? state.lanes[lane]?.[0] : undefined;
  return {
    lane,
    cells: front ? blocksFor(state, front.k, front.n) : [],
    hex: front?.hex ?? "#ffffff",
    open: frontOpen(state),
  };
}

/** Light on the blocks the pointed-at waiter takes. The caller has clipped to the plate's well. */
export function drawLitBlocks(
  ctx: CanvasRenderingContext2D,
  { cells, hex }: TeachView,
  ox: number,
  oy: number,
  cell: number,
  beat: number,
) {
  if (!cells.length) return;
  ctx.save();
  ctx.fillStyle = hex;
  ctx.strokeStyle = "#fff8d8";
  ctx.lineWidth = Math.max(1.2, cell * 0.13);
  ctx.beginPath();
  for (const i of cells) ctx.rect(ox + (i % GRID) * cell, oy + ((i / GRID) | 0) * cell, cell, cell);
  ctx.globalAlpha = 0.65 + 0.35 * beat;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.stroke();
  ctx.restore();
}

/** The green tick (their colour can be reached) or the red cross (it is covered) on a front waiter's tile. */
export function drawMark(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  open: boolean,
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = open ? "#3f9a2c" : "#c0392b";
  ctx.fill();
  ctx.strokeStyle = "#fff6dc";
  ctx.lineWidth = r * 0.2;
  ctx.stroke();
  ctx.lineWidth = r * 0.3;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#fff";
  ctx.beginPath();
  if (open) {
    ctx.moveTo(x - r * 0.45, y + r * 0.02);
    ctx.lineTo(x - r * 0.1, y + r * 0.38);
    ctx.lineTo(x + r * 0.48, y - r * 0.36);
  } else {
    const d = r * 0.36;
    ctx.moveTo(x - d, y - d);
    ctx.lineTo(x + d, y + d);
    ctx.moveTo(x + d, y - d);
    ctx.lineTo(x - d, y + d);
  }
  ctx.stroke();
  ctx.restore();
}

/** The game's tutorial hand with its fingertip at x, y. */
export function drawHand(
  ctx: CanvasRenderingContext2D,
  hand: HTMLImageElement | null | undefined,
  x: number,
  y: number,
  w: number,
) {
  if (!hand) return;
  ctx.save();
  ctx.shadowColor = "rgba(20,8,0,.55)";
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  ctx.drawImage(hand, x - w * 0.35, y, w, (w * hand.naturalHeight) / hand.naturalWidth);
  ctx.restore();
}
