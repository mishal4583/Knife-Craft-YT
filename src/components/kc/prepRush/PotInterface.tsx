/**
 * The Quick Cut pot version's PAINTED interface (developer 2026-12-16; art: public/quick-cut-pot/ui-*.webp from the artist's sheet 6, list `POT_UI_FILES`).
 * Looks only: the pause button, the stopwatch, the score and combo pills, the stars pill, the Skip pill and the coach's bubble and hand. Every word and number on
 * them is drawn here (the pictures carry none). The screen (PrepRush.tsx) keeps its plain chips until `usePotUi` says the pieces have arrived, and for good if one fails.
 * Test hooks (data-testid, aria-label, data-lit) are the same as the plain chips'.
 */
import type { ReactNode } from "react";
import { POT_UI_FILES, potUiUrl, type PotUi } from "@/game/config/potMode";

const Pic = ({ name, className = "" }: { name: PotUi; className?: string }) => (
  <img
    src={potUiUrl(name)}
    alt=""
    draggable={false}
    className={`pointer-events-none select-none ${className}`}
  />
);

/** The pause button: the painted wood-and-gold round (52 px: over the 48 px touch minimum). */
export function PotPauseButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label="Pause"
      onClick={onClick}
      className="press grid h-[52px] w-[52px] shrink-0 place-items-center drop-shadow-md"
    >
      <Pic name="ui-pause" className="h-full w-full object-contain" />
    </button>
  );
}

/** The stopwatch with the seconds left on its face. */
export function PotTimer({ seconds }: { seconds: number }) {
  return (
    <span
      className="relative inline-block h-[58px] w-[44px] shrink-0 drop-shadow-md"
      data-testid="rush-time"
    >
      <Pic name="ui-stopwatch" className="h-full w-full object-contain" />
      <span className="absolute left-1/2 top-[62%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#fbf1dc] px-1 text-center font-display text-[15px] font-black leading-none text-walnut-dark">
        {seconds}
      </span>
      <span className="sr-only"> seconds left</span>
    </span>
  );
}

/** A cream pill with something on it: the score (a painted star and the number) or the combo. */
function PotPill({
  children,
  testId,
  className = "",
}: {
  children: ReactNode;
  testId: string;
  className?: string;
}) {
  return (
    <span
      className={`relative inline-flex h-[40px] min-w-[80px] items-center justify-center gap-1 px-3.5 font-display text-[16px] font-black leading-none text-walnut-dark drop-shadow-md ${className}`}
      data-testid={testId}
    >
      <Pic name="ui-pill" className="absolute inset-0 h-full w-full" />
      <span className="relative inline-flex items-center gap-1">{children}</span>
    </span>
  );
}

export function PotScore({ score }: { score: number }) {
  return (
    <PotPill testId="rush-score">
      <Pic name="ui-star" className="h-[19px] w-[19px] object-contain" />
      {score}
    </PotPill>
  );
}

export function PotCombo({ combo }: { combo: number }) {
  return (
    <PotPill testId="rush-combo" className="text-copper">
      ×{combo}
    </PotPill>
  );
}

/** The three-star pill: a lit painted star over each outline the run has earned. */
export function PotStars({ lit }: { lit: number }) {
  return (
    <span
      className="relative inline-block h-[46px] w-[88px] shrink-0 drop-shadow-md"
      data-testid="quick-meter"
      data-lit={lit}
      role="img"
      aria-label={`${lit} of 3 stars so far`}
    >
      <Pic name="ui-stars-pill" className="h-full w-full" />
      {[0.235, 0.504, 0.771].map((x, i) =>
        i < lit ? (
          <span
            key={i}
            className="absolute top-1/2 block h-[44%] w-[24%] -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${x * 100}%` }}
          >
            <Pic name="ui-star" className="kc-star-pop h-full w-full object-contain" />
          </span>
        ) : null,
      )}
    </span>
  );
}

/**
 * Skip (the taster only): leaves the 30-second taster for the restaurant. A 52 px tall pill with a 104 px reach, bottom right, away from the belt and the pause button.
 * The painted pill when the art is on, a plain one otherwise.
 */
export function SkipPill({ painted, onClick }: { painted: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      data-testid="taster-skip"
      aria-label="Skip to your restaurant"
      onClick={onClick}
      className={
        painted
          ? "press absolute bottom-3 right-3 z-30 grid h-[52px] min-w-[104px] place-items-center drop-shadow-md"
          : "press absolute bottom-3 right-3 z-30 grid h-[52px] min-w-[96px] place-items-center rounded-full border border-walnut/20 bg-ivory/90 px-5 font-display text-[16px] font-black text-walnut-dark shadow-soft"
      }
    >
      {painted ? (
        <>
          <Pic name="ui-next-pill" className="absolute inset-0 h-full w-full" />
          <span className="relative pr-[22%] font-display text-[16px] font-black leading-none text-walnut-dark">
            Skip
          </span>
        </>
      ) : (
        "Skip ›"
      )}
    </button>
  );
}

/**
 * The first-screen coach: a speech bubble that says what to do, with the painted hand sweeping under it, just above the belt. Smaller on a short window (under 640 px tall:
 * a small phone, or a phone on its side), so it never reaches the HUD.
 */
export function PotCoach() {
  return (
    <div
      className="pointer-events-none absolute inset-x-0 bottom-[67%] z-20 flex flex-col items-center land:bottom-[76%]"
      data-testid="quick-coach"
    >
      <span className="relative block h-[96px] w-[112px] [@media(max-height:640px)]:h-[72px] [@media(max-height:640px)]:w-[84px] [@media(max-height:420px)]:hidden">
        <Pic name="ui-bubble" className="absolute inset-0 h-full w-full drop-shadow-md" />
        <span className="absolute inset-x-[16%] top-[17%] bottom-[28%] flex items-center justify-center text-center font-ui text-[13px] font-extrabold leading-tight text-walnut-dark [@media(max-height:640px)]:text-[10.5px]">
          Swipe through the food!
        </span>
      </span>
      <span className="hidden rounded-full bg-ivory/95 px-3 py-1 font-ui text-[12px] font-extrabold text-walnut-dark shadow-soft [@media(max-height:420px)]:block">
        Swipe through the food!
      </span>
      <span
        className="kc-coach-swipe -mt-1 block w-[60px] [@media(max-height:640px)]:w-[44px] [@media(max-height:420px)]:w-[34px]"
        aria-hidden
      >
        <Pic name="ui-hand" className="w-full object-contain drop-shadow-md" />
      </span>
    </div>
  );
}
