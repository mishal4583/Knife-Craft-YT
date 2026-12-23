import { useState } from "react";
import { ToonRibbon } from "./toon/Toon";
import { Check, Store } from "lucide-react";
import { KButton } from "./common/primitives";
import { cn } from "@/lib/utils";
import { AudioManager } from "@/game/AudioManager";
import {
  DEFAULT_RESTAURANT_NAME,
  RESTAURANT_NAME_CHOICES,
  cleanRestaurantName,
} from "@/game/restaurant/restaurantName";

/**
 * The restaurant's name, PICKED from a list (YouTube Playables build, developer 2026-12-04: certification
 * Privacy 4.2 forbids asking the player to type a name). Used by the one-time naming card and by Settings.
 * `onSave` gets the chosen name.
 */
export function RestaurantNameField({
  initial,
  onSave,
  saveLabel,
  testId,
  instant = false,
}: {
  initial: string;
  onSave: (name: string) => void;
  saveLabel: string;
  testId: string;
  /** Settings (developer 2026-12-20, the mock-up): a tap on a name saves it at once, with no Save button, and the chosen one turns green with a tick. */
  instant?: boolean;
}) {
  const [picked, setPicked] = useState(cleanRestaurantName(initial) || DEFAULT_RESTAURANT_NAME);
  if (instant)
    return (
      <div data-testid={testId}>
        <p className="stg-current" data-testid={`${testId}-picked`} role="status">
          <Store aria-hidden="true" strokeWidth={2.2} />
          <span>{picked}</span>
        </p>
        <div className="stg-names" role="radiogroup" aria-label="Restaurant names">
          {RESTAURANT_NAME_CHOICES.map((choice) => (
            <button
              key={choice}
              type="button"
              role="radio"
              aria-checked={picked === choice}
              onClick={() => {
                if (picked === choice) return;
                AudioManager.playSfx("tap");
                setPicked(choice);
                onSave(choice);
              }}
              className="stg-name press"
            >
              {picked === choice ? <Check aria-hidden="true" strokeWidth={3} /> : null}
              {choice}
            </button>
          ))}
        </div>
      </div>
    );
  return (
    <div data-testid={testId}>
      <p
        className="toon-well min-h-12 px-4 py-2.5 text-center font-display text-[22px] leading-tight text-[var(--toon-ink)]"
        data-testid={`${testId}-picked`}
        role="status"
      >
        {picked}
      </p>
      <div
        className="mt-2 grid grid-cols-2 gap-1.5"
        role="radiogroup"
        aria-label="Restaurant names"
      >
        {RESTAURANT_NAME_CHOICES.map((choice) => (
          <button
            key={choice}
            type="button"
            role="radio"
            aria-checked={picked === choice}
            onClick={() => {
              AudioManager.playSfx("tap");
              setPicked(choice);
            }}
            className={cn(
              "toon-chip min-h-12 justify-center rounded-2xl px-2 text-[15px] leading-tight",
              picked === choice && "!bg-[linear-gradient(180deg,#9be86a,#52bb3d)] text-[#1d3a0c]",
            )}
          >
            {choice}
          </button>
        ))}
      </div>
      <KButton full variant="green" size="lg" className="mt-4" onClick={() => onSave(picked)}>
        {saveLabel}
      </KButton>
    </div>
  );
}

/**
 * Shown once, after the intro and before Level 1 (an existing save sees it on
 * its next launch). Not dismissible without a name: "Keep" keeps the default.
 */
export function RestaurantNameCard({
  initial,
  onSave,
}: {
  initial: string;
  onSave: (name: string) => void;
}) {
  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center bg-walnut-dark/55 p-4 backdrop-blur-[2px]"
      data-testid="restaurant-name-card"
      role="dialog"
      aria-modal="true"
      aria-label="Name your restaurant"
    >
      <div className="anim-up toon-card max-h-full w-full max-w-[400px] overflow-y-auto rounded-[26px] p-5 pb-7">
        <p className="text-center text-[56px] leading-none" aria-hidden>
          🍽️
        </p>
        <div className="mb-3 mt-2 flex justify-center">
          <ToonRibbon tone="gold">
            <h2 className="text-[22px] leading-tight">Name your restaurant</h2>
          </ToonRibbon>
        </div>
        <p className="mb-3 text-center font-display text-[16px] leading-tight text-[var(--toon-ink)]">
          Pick the sign above the door
        </p>
        <RestaurantNameField
          initial={initial}
          onSave={onSave}
          saveLabel="Open the doors →"
          testId="restaurant-name-form"
        />
        <button
          type="button"
          onClick={() => onSave(DEFAULT_RESTAURANT_NAME)}
          className="press mt-3 min-h-12 w-full rounded-full font-display text-[15px] text-[var(--toon-ink)]/70 underline decoration-dotted underline-offset-4"
        >
          Keep "{DEFAULT_RESTAURANT_NAME}"
        </button>
      </div>
    </div>
  );
}
