import { useEffect } from "react";
import { booted } from "@/lib/bootSplash";
import type { OpeningBet } from "@/game/restaurant/openingHook";

/** How long the challenge stays over the first cut before it fades by itself (a tap anywhere on it closes it sooner). */
export const OPENING_BET_MS = 5500;

/**
 * THE OPENING CHALLENGE (developer 2026-12-19, plan docs/planning/PLAYER-HOOKS-EGO-PLAN-2026-12-19.md, release H1): a card over the top of Level 1's first cut, with the picked
 * restaurant's name, "Can you put it on the map?" and the next rival chef's own dare. It never blocks the knife (the wrapper takes no taps; only the card can be tapped away),
 * waits for nothing and leaves by itself.
 */
export function OpeningBetBanner({ bet, onDone }: { bet: OpeningBet; onDone: () => void }) {
  useEffect(() => {
    // (the opening starts under the loading screen since 2026-12-28: the challenge's time counts from when the player can see it)
    let t = 0;
    let gone = false;
    void booted.then(() => {
      if (!gone) t = window.setTimeout(onDone, OPENING_BET_MS);
    });
    return () => {
      gone = true;
      window.clearTimeout(t);
    };
  }, [onDone]);
  return (
    <div
      className="pointer-events-none absolute inset-x-0 top-[72px] z-[66] flex justify-center px-3"
      data-testid="opening-bet"
    >
      <button
        type="button"
        onClick={onDone}
        aria-label="Dismiss the challenge"
        className="anim-up pointer-events-auto w-full max-w-[380px] rounded-[22px] border border-copper/40 bg-ivory px-4 py-3 text-left shadow-lift"
      >
        <span className="block font-display text-[18px] font-black leading-tight text-walnut-dark">
          {bet.title}
        </span>
        <span className="mt-0.5 block font-display text-[15px] text-caramel">{bet.ask}</span>
        <span className="mt-1.5 block font-hand text-[16px] leading-snug text-walnut/90">
          {bet.chef} of {bet.from}: “{bet.dare}”
        </span>
      </button>
    </div>
  );
}
