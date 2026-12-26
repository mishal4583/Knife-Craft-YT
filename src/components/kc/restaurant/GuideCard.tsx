import { useEscapeClose } from "../common/useEscapeClose";
import { KButton } from "../common/primitives";
import type { GuideStep } from "@/game/restaurant/restaurantGuide";
import { PaigeStage } from "../assistant/PaigeStage";
import { ToonDialog, ToonDlgButton } from "../toon/ToonDialog";
import { GuideHero } from "./GuideHero";

/**
 * The Restaurant Guide's card (restaurant/restaurantGuide.ts): one "what to do
 * next, and why" step over the Kitchen. Both buttons count as seen; "Show me"
 * also opens the section. Presentation only.
 */
export function GuideCard({
  step,
  paige = false,
  onLater,
  onGo,
}: {
  step: GuideStep;
  /** Paige is hired: the card speaks in her voice (her face and name), same step, same buttons. */
  paige?: boolean;
  onLater: () => void;
  onGo: () => void;
}) {
  useEscapeClose(onLater);
  if (paige) {
    // Paige's voice (developer 2026-11-12: it looked like an app notification): the same cutout and speech bubble as every tip, over a blurred, dimmed
    // Kitchen. The same step, the same two buttons, the same test ids.
    return (
      <div
        data-testid="guide-card"
        data-guide-step={step.id}
        className="absolute inset-0 z-40 bg-[rgba(30,20,12,0.55)] backdrop-blur-[3px]"
      >
        <div
          role="dialog"
          aria-label={step.title}
          className="absolute inset-x-0 bottom-0 flex justify-center land:pl-[calc(var(--kc-rail)+16px)]"
        >
          <PaigeStage pose="point">
            <p className="paige-kicker" data-testid="guide-card-paige">
              Next step
            </p>
            <p className="paige-title font-display text-walnut-dark">
              <GuideHero step={step} small /> {step.title}
            </p>
            <p className="paige-hand">{step.why}</p>
            <div className="paige-actions">
              <KButton variant="ghost" className="paige-btn" onClick={onLater}>
                Later
              </KButton>
              <KButton variant="copper" className="paige-btn paige-main" onClick={onGo}>
                {step.button} ›
              </KButton>
            </div>
          </PaigeStage>
        </div>
      </div>
    );
  }
  return (
    <div
      data-testid="guide-card"
      data-guide-step={step.id}
      className="anim-up absolute inset-0 z-40 flex items-end bg-[rgba(30,20,12,0.55)] px-4 pb-[78px] land:items-center land:justify-center land:pb-4 land:pl-[calc(var(--kc-rail)+16px)]"
    >
      <div role="dialog" aria-label={step.title} className="w-full max-w-[420px]">
        <ToonDialog inline title="Next step" maxWidth={420} emblem={<GuideHero step={step} />}>
          <p className="mt-1 font-display text-[22px] leading-tight text-[#4a2c14]">{step.title}</p>
          <p className="td-note !mt-1 !text-[15px]">{step.why}</p>
          <div className="td-buttons">
            <ToonDlgButton look="green" onClick={onGo}>
              {step.button}
            </ToonDlgButton>
            <ToonDlgButton look="cream" onClick={onLater}>
              Later
            </ToonDlgButton>
          </div>
        </ToonDialog>
      </div>
    </div>
  );
}
