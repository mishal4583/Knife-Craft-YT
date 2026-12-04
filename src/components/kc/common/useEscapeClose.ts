import { useEffect, useRef } from "react";

/**
 * Esc closes the dialog on top (YouTube Playables certification: dialogs and menus should close with Esc;
 * developer 2026-12-04; the Playgama build keeps Esc for leaving full screen, this fork does not).
 *
 * Every open dialog that can be dismissed calls `useEscapeClose(close)`. They register in a stack and ONLY
 * the newest one reacts, so Esc peels one layer at a time. A dialog that the game does not let the player
 * leave (the intro, a cooking clip, a forced card) simply does not call it. A held key never closes two layers.
 */
const stack: Array<{ current: () => void }> = [];
let listening = false;

function onKeyDown(e: KeyboardEvent) {
  if (e.key !== "Escape" || e.repeat) return;
  // YouTube Playables Design 2: a game MUST NOT call preventDefault() on Esc (Safari would not leave full screen).
  stack[stack.length - 1]?.current();
}

export function useEscapeClose(onClose: (() => void) | undefined, active = true): void {
  const ref = useRef<() => void>(() => {});
  ref.current = () => onClose?.();
  const on = active && !!onClose;
  useEffect(() => {
    if (!on) return;
    stack.push(ref);
    if (!listening) {
      window.addEventListener("keydown", onKeyDown);
      listening = true;
    }
    return () => {
      const i = stack.lastIndexOf(ref);
      if (i >= 0) stack.splice(i, 1);
      if (!stack.length && listening) {
        window.removeEventListener("keydown", onKeyDown);
        listening = false;
      }
    };
  }, [on]);
}

/** For tests: how many dialogs are listening for Esc. */
export function escapeStackDepth(): number {
  return stack.length;
}
