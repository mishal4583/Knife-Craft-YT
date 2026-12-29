import { useEffect, useRef } from "react";
import type { CookRecipe, CookState } from "@/game/cooking/cookLine";
import { recipeSteps, stepDone } from "@/game/cooking/cookSteps";
import { cn } from "@/lib/utils";
import { KButton } from "../common/primitives";
import { useEscapeClose } from "../common/useEscapeClose";
import { DressRibbon } from "../toon/CardDress";
import { StepPicture } from "./StepPicture";
import { pictureOfStep } from "./stepPic";
import { stepArt } from "./stoveDraw";

/**
 * THE RECIPE CARD (developer 2026-12-28, the second mock-up): every step of the dish with its picture and number, what is done and where the player is. Opened by a tap on
 * the strip, never by itself (players do better with the one step they need now); the stove stands still meanwhile, so nothing burns while they read.
 */
export function RecipeCard({
  recipe,
  state,
  now,
  kitchen,
  onClose,
}: {
  recipe: CookRecipe;
  state: CookState;
  /** The step the player is on. */
  now: number;
  kitchen: number;
  onClose: () => void;
}) {
  useEscapeClose(onClose);
  const nowRef = useRef<HTMLLIElement>(null);
  useEffect(() => {
    // (in braces: newer browsers answer with a promise, which React would take for a clean-up)
    nowRef.current?.scrollIntoView({ block: "nearest" });
  }, []);
  const steps = recipeSteps(recipe);
  return (
    <div className="ck-book" data-testid="cook-book" onClick={onClose}>
      <div
        className="ck-book-card cd-frame"
        role="dialog"
        aria-modal="true"
        aria-label="How to cook"
        onClick={(e) => e.stopPropagation()}
      >
        <DressRibbon tone="orange" picture={stepArt("ribbon")}>
          How to cook
        </DressRibbon>
        <ol
          className="ck-book-list"
          style={{ "--rows": Math.ceil(steps.length / 2) } as React.CSSProperties}
        >
          {steps.map((s, i) => {
            const done = i !== now && stepDone(recipe, state, s);
            return (
              <li
                key={i}
                ref={i === now ? nowRef : undefined}
                className={cn("ck-book-row", done && "ck-book-done", i === now && "ck-book-now")}
                aria-current={i === now ? "step" : undefined}
                data-testid="cook-book-row"
              >
                {done ? (
                  <img src={stepArt("ready")} alt="Done" className="ck-book-tick" />
                ) : (
                  <b className="ck-num">{i + 1}</b>
                )}
                <StepPicture kitchen={kitchen} {...pictureOfStep(recipe, s)} />
                <span>{s.text}</span>
              </li>
            );
          })}
        </ol>
        <KButton
          variant="green"
          className="ck-book-close"
          data-testid="cook-book-close"
          onClick={onClose}
        >
          Back to cooking
        </KButton>
      </div>
    </div>
  );
}
