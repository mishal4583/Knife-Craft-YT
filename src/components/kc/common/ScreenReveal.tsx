import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { holdCurtain } from "./sceneCurtain";

/**
 * SCREENS APPEAR WITH THEIR PICTURES (developer 2026-11-11: "sometimes the background images load a little slower than the things in that page and
 * players may start to see it is just images; when navigating from one section to another the contents should load at the perfect time").
 *
 * When the screen changes, any big picture that is on screen but not loaded yet (a backdrop, a banner, a map) keeps the whole screen hidden for a
 * moment; once those pictures are loaded and decoded the screen fades in as one piece (several missing small ones hold it for 2.5 s at most). A screen whose pictures are already there (cached, or it
 * has none) is never hidden at all. It can never trap the player: the wait is capped (`MAX_WAIT_MS`), a failed picture counts as done, and a hidden
 * screen still takes taps.
 */
const BIG_W = 160;
const BIG_H = 100;
/**
 * The longest a screen is held back for its pictures, from the moment it opened (or its pictures arrived late, from the Suspense chunk).
 * RULE CHANGE (bug document 2026-12-29, issue 6: "everything needs to load together"): it was 1.1 s, and on a slow line the screen then opened without its pictures. Meanwhile the game's
 * curtain hangs (sceneCurtain.ts), so the wait is never an empty screen.
 */
const MAX_WAIT_MS = 8000;
/**
 * How long after the screen opened a picture that is added late can still hold it back. A lazy screen (its chunk is still loading, so a
 * "loading" fallback is showing) gets a long window: its content and pictures arrive when the chunk does. A screen that is already
 * on show gets a short one, so a picture the player scrolls to or opens later never hides a screen they are using.
 */
const LATE_WINDOW_LAZY_MS = 12000;
const LATE_WINDOW_MS = 600;
const FALLBACK = "[data-testid='restaurant-loading'], [data-lazy-fallback]";
const FADE_MS = 160;

/** The big pictures in view that are not loaded yet. */
function pendingPictures(root: HTMLElement): HTMLImageElement[] {
  const vh = window.innerHeight;
  const vw = window.innerWidth;
  return Array.from(root.querySelectorAll("img")).filter((img) => {
    if (img.complete) return false;
    const r = img.getBoundingClientRect();
    if (r.width < BIG_W || r.height < BIG_H) return false;
    return !(r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw);
  });
}

/** A new screen also waits a moment for its small pictures when several are missing (rows of empty squares), never long. */
const SMALL_PX = 22;
const SMALL_MANY = 3;
const SMALL_WAIT_MS = 2500;
function pendingSmall(root: HTMLElement): HTMLImageElement[] {
  const [w, h] = [window.innerWidth, window.innerHeight];
  const all = Array.from(root.querySelectorAll("img")).filter((img) => {
    if (img.complete) return false;
    const r = img.getBoundingClientRect();
    return r.width >= SMALL_PX && r.bottom > 0 && r.top < h && r.right > 0 && r.left < w;
  });
  return all.length >= SMALL_MANY ? all : [];
}

const loaded = (img: HTMLImageElement) =>
  new Promise<void>((resolve) => {
    if (img.complete) return resolve();
    const done = () => {
      img.removeEventListener("load", done);
      img.removeEventListener("error", done);
      resolve();
    };
    img.addEventListener("load", done);
    img.addEventListener("error", done);
  });

const decoded = new WeakSet<HTMLImageElement>();
/** Waits for a loaded picture to be decoded too, so it paints with the page and not a frame after it (at most 250 ms). */
async function decodeBig(root: HTMLElement): Promise<void> {
  const vh = window.innerHeight;
  const big = Array.from(root.querySelectorAll("img")).filter((img) => {
    if (decoded.has(img) || !img.complete || img.naturalWidth === 0) return false;
    const r = img.getBoundingClientRect();
    return r.width >= BIG_W && r.height >= BIG_H && r.bottom >= 0 && r.top <= vh;
  });
  if (big.length === 0) return;
  await Promise.race([
    Promise.all(
      big.map((img) =>
        img
          .decode()
          .catch(() => undefined)
          .then(() => {
            decoded.add(img);
          }),
      ),
    ),
    new Promise<void>((r) => window.setTimeout(r, 250)),
  ]);
}

/**
 * Moving between the tabs of ONE section (Business's Overview / Equipment / Staff ..., the Market's and the Inventory's own screens) never blanks the page
 * (developer 2026-11-20: "the Staff page blinks when clicked"): the section's frame, header and tabs stay, and its pictures fade in as they arrive. Only a jump to
 * another section holds the screen for its pictures.
 */
const SAME_SECTION = ["business", "shop", "inventory"];
const sectionOf = (key: string) => {
  const head = key.split("-")[0] ?? key;
  return SAME_SECTION.includes(head) ? head : key;
};

export function ScreenReveal({
  screenKey,
  children,
}: {
  /** Changes when the player goes to another screen. */
  screenKey: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [hidden, setHidden] = useState(false);
  const prevKey = useRef<string | null>(null);

  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const prev = prevKey.current;
    prevKey.current = screenKey;
    if (prev !== null && sectionOf(prev) === sectionOf(screenKey)) return;
    let cancelled = false;
    const opened = performance.now();
    const lateMs = root.querySelector(FALLBACK) ? LATE_WINDOW_LAZY_MS : LATE_WINDOW_MS;
    let waiting = false;
    let timer = 0;
    let letGo = () => {};

    const reveal = () => {
      letGo();
      if (cancelled) return;
      waiting = false;
      setHidden(false);
    };
    const hold = (budget: number) => {
      if (cancelled || waiting) return;
      const big = pendingPictures(root);
      const pending = big.length > 0 ? big : pendingSmall(root);
      if (pending.length === 0) return;
      waiting = true;
      setHidden(true);
      letGo();
      letGo = holdCurtain();
      timer = window.setTimeout(reveal, big.length > 0 ? budget : SMALL_WAIT_MS);
      void Promise.all(pending.map(loaded))
        .then(() => decodeBig(root))
        .then(() => {
          window.clearTimeout(timer);
          // Pictures that appeared meanwhile (a lazy screen finishing its load) are waited for too, inside the same budget.
          const more = pendingPictures(root);
          if (more.length > 0 && performance.now() - opened < MAX_WAIT_MS) {
            waiting = false;
            hold(Math.max(250, opened + MAX_WAIT_MS - performance.now()));
          } else {
            reveal();
          }
        });
    };

    hold(MAX_WAIT_MS);
    // A lazy screen's own pictures arrive after the first render: watch the first moments for them.
    const mo = new MutationObserver(() => {
      // (at once: not one frame of the screen without its picture)
      if (!waiting && performance.now() - opened < lateMs) flushSync(() => hold(MAX_WAIT_MS));
    });
    mo.observe(root, { childList: true, subtree: true });
    const stop = window.setTimeout(() => mo.disconnect(), lateMs);

    return () => {
      cancelled = true;
      letGo();
      window.clearTimeout(timer);
      window.clearTimeout(stop);
      mo.disconnect();
      setHidden(false);
    };
  }, [screenKey]);

  return (
    <div
      ref={ref}
      data-screen-reveal={hidden ? "waiting" : "ready"}
      className="relative h-full w-full"
      style={{
        opacity: hidden ? 0 : 1,
        transition: hidden ? "none" : `opacity ${FADE_MS}ms ease-out`,
      }}
    >
      {children}
    </div>
  );
}
