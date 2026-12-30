import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { formatUsd } from "@/game/money";

/** The first bag comes after this much time in the game… */
export const FLOATING_CASH_FIRST_MS = 60_000;
/** …then one every this much… */
export const FLOATING_CASH_EVERY_MS = 180_000;
/** …and each one drifts away if left alone this long. */
export const FLOATING_CASH_SHOW_MS = 15_000;
/** A tap within this time of it appearing is ignored (it never lands under a finger by surprise). */
export const FLOATING_CASH_ARM_MS = 700;

/** Session time of the next bag (memory only, not saved: a reload starts the wait again). */
let nextAt = 0;

/** What the bag never lies on: every button, the bar with its whole column, and what the Kitchen marks (the wallet row, Today's Order with its day strip). */
const KEEP_CLEAR = "button, nav[data-bottom-nav], [data-keep-clear]";
/** Air round the bag, and how finely the free spot is searched (logical px). */
const AIR = 4;
const STEP = 6;

/**
 * Puts the bag on its mid-left home, or on the free spot nearest to it. On a short phone the rank, gift and next-kitchen cards reach down past the
 * home spot (2026-12-07: the bag covered "next kitchen" at 360x640), and a second fixed position would only move the clash to another screen size.
 * Offsets are in the game's logical pixels; the shell's CSS scale is divided out of the rectangles.
 */
function placeBag(bag: HTMLElement) {
  const root = bag.offsetParent as HTMLElement | null;
  if (!root) return;
  bag.style.removeProperty("left");
  bag.style.removeProperty("top");
  const home = { x: bag.offsetLeft, y: bag.offsetTop };
  const w = bag.offsetWidth;
  const h = bag.offsetHeight;
  const base = root.getBoundingClientRect();
  const scale = base.width / root.offsetWidth || 1;
  const taken = [...root.querySelectorAll(KEEP_CLEAR)]
    .filter((el) => el !== bag)
    .map((el) => el.getBoundingClientRect())
    .filter((r) => r.width > 0 && r.height > 0)
    .map((r) => ({
      left: (r.left - base.left) / scale - AIR,
      top: (r.top - base.top) / scale - AIR,
      right: (r.right - base.left) / scale + AIR,
      bottom: (r.bottom - base.top) / scale + AIR,
    }));
  const free = (x: number, y: number) =>
    taken.every((r) => x + w <= r.left || x >= r.right || y + h <= r.top || y >= r.bottom);
  if (free(home.x, home.y)) return;
  let best: { x: number; y: number; d: number } | null = null;
  for (let y = AIR; y + h <= root.offsetHeight - AIR; y += STEP)
    for (let x = AIR; x + w <= root.offsetWidth - AIR; x += STEP) {
      const d = (x - home.x) ** 2 + (y - home.y) ** 2;
      if ((!best || d < best.d) && free(x, y)) best = { x, y, d };
    }
  if (!best) return;
  bag.style.left = `${best.x}px`;
  bag.style.top = `${best.y}px`;
}

/**
 * FLOATING CASH (ads/adBonuses.ts, kind floating_cash): a small bag of cash
 * that drifts in now and then over the Kitchen's painted shelves (mid-left, or
 * the nearest bare wall: it never covers a card, button or Today's Order). Only on the
 * Kitchen: the map is all tappable rooms. Tapping it opens the ad-bonus sheet ("📺 Watch · +$X"); nothing
 * is paid by the tap itself. `active` is App's "nothing else on screen"
 * (no card, sheet, tutorial pointer or ad), so it never covers a choice.
 */
export function FloatingCash({
  amount,
  active,
  onOpen,
}: {
  amount: number;
  active: boolean;
  onOpen: () => void;
}) {
  const [shownAt, setShownAt] = useState<number | null>(null);
  const shownRef = useRef<number | null>(null);
  shownRef.current = shownAt;

  useEffect(() => {
    if (nextAt === 0) nextAt = Date.now() + FLOATING_CASH_FIRST_MS;
  }, []);

  useEffect(() => {
    if (!active) {
      setShownAt(null);
      return;
    }
    const tick = () => {
      const now = Date.now();
      const s = shownRef.current;
      if (s !== null) {
        if (now - s > FLOATING_CASH_SHOW_MS) {
          nextAt = now + FLOATING_CASH_EVERY_MS;
          setShownAt(null);
        }
      } else if (now >= nextAt) setShownAt(now);
    };
    tick();
    const t = window.setInterval(tick, 1000);
    return () => window.clearInterval(t);
  }, [active]);

  // placed before it is first drawn, then checked each second (a card may arrive under it, or the screen turn)
  const button = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    const bag = button.current;
    if (!bag) return;
    placeBag(bag);
    const t = window.setInterval(() => placeBag(bag), 1000);
    return () => window.clearInterval(t);
  }, [shownAt, active]);

  if (shownAt === null || !active || amount <= 0) return null;
  return (
    <button
      ref={button}
      type="button"
      data-testid="floating-cash"
      aria-label={`Found cash: watch an ad for ${formatUsd(amount)}`}
      onClick={() => {
        if (Date.now() - shownAt < FLOATING_CASH_ARM_MS) return;
        nextAt = Date.now() + FLOATING_CASH_EVERY_MS;
        setShownAt(null);
        onOpen();
      }}
      className="press anim-pop absolute left-3 top-[44%] z-30 flex min-h-12 min-w-12 flex-col items-center land:left-[calc(var(--kc-rail)+12px)]"
    >
      {/* (a little smaller on the narrowest phones: the gap beside the cards at 320 px is 89 px) */}
      <span className="anim-breathe grid h-14 w-14 place-items-center rounded-full border-2 border-gold bg-[radial-gradient(circle_at_35%_30%,#fff6d8,#f2cf74)] text-[30px] shadow-lift [@media(max-width:359px)]:h-12 [@media(max-width:359px)]:w-12 [@media(max-width:359px)]:text-[26px]">
        💰
      </span>
      <span className="-mt-2 whitespace-nowrap rounded-full border border-walnut-dark/40 bg-walnut-dark/90 px-2 py-0.5 font-display text-[14px] text-ivory shadow-soft [@media(max-width:359px)]:px-1 [@media(max-width:359px)]:text-[11px]">
        📺 +{formatUsd(amount)}
      </span>
    </button>
  );
}
