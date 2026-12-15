import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AudioManager } from "@/game/AudioManager";
import { sendAnalyticsEvent } from "@/game/PlayablesSDK";
import { useEscapeClose } from "../common/useEscapeClose";
import "./coach.css";

/**
 * THE TUTORIAL POSTER (developer 2026-12-14, from a reference: the live screen dimmed, a few real elements left bright, a short white label and a
 * curved gold arrow for each, "Tap to Continue"). It teaches a screen by pointing at the REAL things on it, so it never draws a fake copy of them.
 * Marks are found by CSS selector at show time (a missing one is skipped, never a crash); the whole window is one tap that goes on; Esc leaves
 * through `useEscapeClose` and never calls preventDefault. It reads nothing from the save and writes nothing (rule D7), moves no money.
 * Its own chunk (lazyPoster.ts), never part of the first load.
 */
export type CoachMark = {
  /** A CSS selector for the real element (a `[data-testid="..."]` one). */
  target: string;
  /** A few words, 40 characters at most. */
  label: string;
  /** Only this part of the element is lit: x, y, width, height as fractions (0 to 1) of its box (a canvas is one element with several things drawn in it). */
  part?: readonly [number, number, number, number];
  /** The same, for a wide window (aspect 1.3 up), where the game lays itself out differently. */
  partWide?: readonly [number, number, number, number];
};
export const COACH_LABEL_MAX = 40;
export const COACH_MARKS_MAX = 3;

type Box = { x: number; y: number; w: number; h: number };
type Placed = { mark: CoachMark; box: Box };

const PAD = 7;

/**
 * Where the label goes: under the element, over it, to its left or right, or (a tall element with no room round it) inside its lower part with no arrow.
 * A side is taken only if there is room for the label there AND it would not sit on another bright element.
 */
function sideFor(
  box: Box,
  vw: number,
  vh: number,
  others: readonly Box[],
): "below" | "above" | "left" | "right" | "inside" {
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const free = (r: Box) =>
    others.every(
      (o) =>
        r.x + r.w < o.x - PAD ||
        r.x > o.x + o.w + PAD ||
        r.y + r.h < o.y - PAD ||
        r.y > o.y + o.h + PAD,
    );
  // the bottom 100 px belong to "Tap to Continue": a label below an element stops above it
  const below = vh - 100 - (box.y + box.h) >= 130;
  const above = box.y >= 150;
  if (below && free({ x: cx - 130, y: box.y + box.h, w: 260, h: 130 })) return "below";
  if (above && free({ x: cx - 130, y: box.y - 130, w: 260, h: 130 })) return "above";
  if (box.x >= 340 && free({ x: box.x - 340, y: cy - 30, w: 340, h: 100 })) return "left";
  if (vw - (box.x + box.w) >= 340 && free({ x: box.x + box.w, y: cy - 30, w: 340, h: 100 }))
    return "right";
  // a tall element has room inside it for its label; a short one (a clock, a row of hearts) must never be written over, so it takes the roomier side
  if (box.h >= 150) return "inside";
  return vh - 100 - (box.y + box.h) >= box.y ? "below" : "above";
}

/**
 * The game's window is laid out at a logical size and SCALED to the real one (GameShell, fitLayout), and a fixed element inside it is placed in those
 * logical units; a real element's rect is in screen units. So the rects are converted through the overlay's own box: scale = its screen width / its logical width.
 */
function place(root: HTMLElement, marks: readonly CoachMark[]): Placed[] {
  const out: Placed[] = [];
  const rr = root.getBoundingClientRect();
  const k = root.offsetWidth > 0 && rr.width > 0 ? rr.width / root.offsetWidth : 1;
  for (const mark of marks.slice(0, COACH_MARKS_MAX)) {
    const el = document.querySelector(mark.target);
    if (!el) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    const wide = root.offsetHeight > 0 && root.offsetWidth / root.offsetHeight >= 1.3;
    const [fx, fy, fw, fh] = (wide ? mark.partWide : undefined) ?? mark.part ?? [0, 0, 1, 1];
    // only the part that is on screen is lit (a scrolling list can be taller than the window)
    const W = root.offsetWidth;
    const H = root.offsetHeight;
    const x0 = Math.max(0, (r.left - rr.left + r.width * fx) / k);
    const y0 = Math.max(0, (r.top - rr.top + r.height * fy) / k);
    const x1 = Math.min(W, (r.left - rr.left + r.width * (fx + fw)) / k);
    const y1 = Math.min(H, (r.top - rr.top + r.height * (fy + fh)) / k);
    if (x1 - x0 < 2 || y1 - y0 < 2) continue;
    out.push({ mark, box: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } });
  }
  return out;
}

export function CoachMarks({
  id,
  marks,
  onDone,
}: {
  /** For analytics only. */
  id: string;
  marks: readonly CoachMark[];
  /** Any tap, or Esc: the coach is over. */
  onDone: () => void;
}) {
  useEscapeClose(onDone);
  const [placed, setPlaced] = useState<Placed[]>([]);
  const [win, setWin] = useState({ w: 0, h: 0 });
  const shown = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    // the screen under it may still be settling (a sheet sliding in, GameShell fitting the layout after a resize): read the real elements every frame
    // for as long as the overlay is up (three selectors, so it is cheap) and set state only when something moved
    let last = "";
    const measure = () => {
      const root = rootRef.current;
      if (!root) return;
      const next = place(root, marks);
      const w = root.offsetWidth;
      const h = root.offsetHeight;
      const key = `${w}x${h}|${next.map((p) => [p.box.x, p.box.y, p.box.w, p.box.h].map(Math.round).join(",")).join(";")}`;
      if (key === last) return;
      last = key;
      setPlaced(next);
      setWin({ w, h });
    };
    measure();
    let raf = requestAnimationFrame(function tick() {
      measure();
      raf = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(raf);
  }, [marks]);

  // nothing to point at (the screen has none of them): do not trap the player behind a dim screen
  const empty = placed.length === 0;
  useEffect(() => {
    if (shown.current) return;
    shown.current = true;
    sendAnalyticsEvent("coach_shown", { id });
  }, [id]);
  useEffect(() => {
    if (!empty) return;
    const t = window.setTimeout(onDone, 400);
    return () => window.clearTimeout(t);
  }, [empty, onDone]);

  const { w: vw, h: vh } = win;
  // "Tap to Continue" is at the bottom, unless a lit element reaches into the bottom 100 px: then it moves to the top (if that is free)
  const reaches = (y0: number, y1: number) =>
    placed.some(({ box }) => box.y - PAD < y1 && box.y + box.h + PAD > y0);
  const continueTop = reaches(vh - 100, vh) && !reaches(0, 80);
  return (
    <div
      ref={rootRef}
      className="kc-coach"
      data-testid="coach"
      data-coach={id}
      role="dialog"
      aria-modal="true"
      aria-label="Tutorial"
    >
      <svg className="kc-coach-dim" width={vw} height={vh} aria-hidden="true">
        <defs>
          <mask id="kc-coach-mask">
            <rect width={vw} height={vh} fill="#fff" />
            {placed.map(({ box }, i) => (
              <rect
                key={i}
                x={box.x - PAD}
                y={box.y - PAD}
                width={box.w + PAD * 2}
                height={box.h + PAD * 2}
                rx={16}
                fill="#000"
              />
            ))}
          </mask>
        </defs>
        <rect width={vw} height={vh} fill="rgb(6 2 16 / 0.82)" mask="url(#kc-coach-mask)" />
      </svg>

      {placed.map(({ mark, box }, i) => {
        const side = sideFor(
          box,
          vw,
          vh,
          placed.filter((_, j) => j !== i).map((p) => p.box),
        );
        // a label is up to 260 px wide and centred here, so the centre keeps 135 px from both edges
        const cx = Math.min(Math.max(box.x + box.w / 2, 135), vw - 135);
        const cy = box.y + box.h / 2;
        const flip = box.x + box.w / 2 > vw / 2;
        // the arrow sits between the label and the real element and points at it
        const arrow =
          side === "below"
            ? {
                left: box.x + box.w / 2 - 32,
                top: box.y + box.h + PAD + 2,
                t: flip ? "scaleX(-1)" : "",
              }
            : side === "above"
              ? {
                  left: box.x + box.w / 2 - 32,
                  top: box.y - PAD - 54,
                  t: `scaleY(-1) ${flip ? "scaleX(-1)" : ""}`,
                }
              : side === "left"
                ? { left: box.x - PAD - 68, top: cy - 26, t: "" }
                : side === "right"
                  ? { left: box.x + box.w + PAD + 4, top: cy - 26, t: "scaleX(-1)" }
                  : null;
        const label =
          side === "below"
            ? { left: cx, top: box.y + box.h + PAD + 56, t: "translateX(-50%)" }
            : side === "above"
              ? { left: cx, top: box.y - PAD - 58, t: "translate(-50%, -100%)" }
              : side === "left"
                ? { left: box.x - PAD - 72, top: cy + 18, t: "translate(-100%, 0)" }
                : side === "right"
                  ? { left: box.x + box.w + PAD + 72, top: cy + 18, t: "translate(0, 0)" }
                  : {
                      left: Math.min(Math.max(cx, 130), vw - 130),
                      top: box.y + box.h - 14,
                      t: "translate(-50%, -100%)",
                    };
        return (
          <div key={i} className="kc-coach-mark" data-testid="coach-mark" data-side={side}>
            <i
              className="kc-coach-ring"
              style={{
                left: box.x - PAD,
                top: box.y - PAD,
                width: box.w + PAD * 2,
                height: box.h + PAD * 2,
              }}
            />
            {arrow ? (
              <svg
                className="kc-coach-arrow"
                viewBox="0 0 64 52"
                width="64"
                height="52"
                aria-hidden="true"
                style={{ left: arrow.left, top: arrow.top, transform: arrow.t }}
              >
                <path
                  d="M14 48 C 8 26, 22 10, 44 10"
                  fill="none"
                  stroke="#5a2a00"
                  strokeWidth="11"
                  strokeLinecap="round"
                />
                <polygon
                  points="40,0 62,10 40,24"
                  fill="#5a2a00"
                  stroke="#5a2a00"
                  strokeWidth="6"
                  strokeLinejoin="round"
                />
                <path
                  d="M14 48 C 8 26, 22 10, 44 10"
                  fill="none"
                  stroke="#ffc125"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
                <polygon points="41,2.5 58,10 41,21" fill="#ffd54a" />
              </svg>
            ) : null}
            <p
              className="kc-coach-label"
              style={{ left: label.left, top: label.top, transform: label.t }}
            >
              {mark.label}
            </p>
          </div>
        );
      })}

      <p className="kc-coach-continue" aria-hidden="true" data-top={continueTop ? "" : undefined}>
        Tap to Continue
      </p>
      <button
        type="button"
        className="kc-coach-tap"
        data-testid="coach-next"
        aria-label="Continue"
        onClick={() => {
          AudioManager.playSfx("tap");
          sendAnalyticsEvent("coach_done", { id });
          onDone();
        }}
      />
    </div>
  );
}
