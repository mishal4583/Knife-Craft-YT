import { useEscapeClose } from "../common/useEscapeClose";
import { RoutineCard, RoutineHero, StepList, StepPic } from "./RoutineCard";
import { useEffect, useState } from "react";
import { useAdBonus } from "@/components/kc/ads/adBonusApi";
import { InfoTip } from "@/components/kc/common/InfoTip";
import { KButton } from "@/components/kc/common/primitives";
import type { FlowStep, FlowStepId, ServiceGate } from "@/game/business/deliveryFlow";
import { formatUsd } from "@/game/money";

/**
 * THE DELIVERY ROUTINE on screen (developer 2026-11-11: check the delivery, unpack, stock the shelves, Fridge Check, the day's sauce; each one mandatory, in order;
 * a player who does not want to play a step can skip it by watching a rewarded ad, a few a day).
 * Two pieces, both reading game/business/deliveryFlow.ts:
 *   - `DeliveryRoutineCard`: at the TOP of the Inventory, so the games are never hidden below the fold: the waiting steps in order, the one to do now
 *     highlighted, a later one locked until the earlier one is done.
 *   - `ServiceGateSheet`: what the Kitchen shows instead of starting a service while a step waits: the same list and one button to the next step.
 */

/** The steps that are about a delivery: only then may the card speak of one. */
const DELIVERY_STEPS: Readonly<Partial<Record<FlowStepId, string>>> = {
  inspect: "Check the new food to open the kitchen.",
  unpack: "Put the food in the fridge to open the kitchen.",
  shelves: "Restock the essential supplies to open the kitchen.",
};

/** The card's picture and its two lines. */
function gateCopy(gate: ServiceGate): { pic: FlowStepId | "crate"; title: string; sub: string } {
  const { next, steps } = gate;
  if (next?.required)
    return {
      pic: next.id,
      title: "Play this first",
      sub: "Play it once to open. No skips this time.",
    };
  const many = `${steps.length} steps, then the kitchen opens.`;
  if (steps.some((s) => s.required))
    return { pic: next?.id ?? "crate", title: "Finish these first", sub: many };
  if (steps.some((s) => DELIVERY_STEPS[s.id]))
    return {
      pic: "crate",
      title: "Finish the delivery first",
      sub: steps.length === 1 ? DELIVERY_STEPS[steps[0]!.id]! : many,
    };
  return {
    pic: next?.id ?? "crate",
    title: steps.length === 1 ? "One thing first" : "Finish these first",
    sub: steps.length === 1 ? "Then the kitchen opens." : many,
  };
}

/** "Skip this step: watch an ad" (rewarded `skip_step`). It says what it gives before the ad; renders nothing when no skip is on offer. */
function SkipButton({
  step,
  only,
  left,
  onSkip,
}: {
  step: FlowStep;
  /** The one step on the card: its number says nothing. */
  only: boolean;
  left: number;
  onSkip: (stepId: string) => Promise<"ok" | "no">;
}) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  if (left <= 0 || step.lockedBy || step.required) return null;
  return (
    <div>
      <KButton
        full
        variant="gold"
        className="h-auto min-h-12 px-3 py-1.5 text-[13.5px] leading-tight"
        disabled={busy}
        adRep
        data-testid={`flow-skip-${step.id}`}
        onClick={async () => {
          setBusy(true);
          setFailed(false);
          const r = await onSkip(step.id);
          setBusy(false);
          if (r === "no") setFailed(true);
        }}
      >
        ▶ Skip {only ? "" : `step ${step.n} `}with an ad · {left} left today
      </KButton>
      {failed ? (
        <p className="mt-1 font-ui text-[12px] font-bold text-walnut-dark/90">
          No ad right now. You can still play it.
        </p>
      ) : null}
    </div>
  );
}

/** The ⓘ that says why the routine comes before service (the longer explanation sits behind it). */
function WhyTip() {
  return (
    <InfoTip label="Why these steps?" tone="copper">
      In a real kitchen every delivery is checked for damaged food, unpacked and put in the fridge,
      and the supplies go on their shelves, before service. Finish these steps and you can open. A
      new game is yours to play the first time; after that, an ad can skip a daily step, a few times
      a day.
    </InfoTip>
  );
}

/** The Inventory's top card: the routine's waiting steps. Renders nothing when none waits. */
export function DeliveryRoutineCard({
  steps,
  go,
  className,
}: {
  steps: FlowStep[];
  go: (to: string) => void;
  className?: string;
}) {
  const ads = useAdBonus();
  if (steps.length === 0) return null;
  const next = steps.find((s) => !s.lockedBy);
  return (
    <section data-testid="delivery-routine" aria-label="Delivery routine" className={className}>
      <RoutineCard>
        <span className="rt-tip">
          <WhyTip />
        </span>
        <StepList steps={steps} nextId={next?.id} onGo={go} />
        {next ? (
          <div className="rt-help">
            <SkipButton
              only={steps.length === 1}
              step={next}
              left={ads.skipStepsLeft()}
              onSkip={ads.skipStep}
            />
          </div>
        ) : null}
      </RoutineCard>
    </section>
  );
}

/** The Kitchen's answer to "Open for service" while the routine is not done. */
export function ServiceGateSheet({
  gate,
  hasPrepCook,
  canHirePrepCook = false,
  prepCookWage = 0,
  prepCookSteps = [],
  onHirePrepCook,
  onPrepCookStep,
  go,
  onClose,
  skipsLeft = 0,
  onSkip,
}: {
  gate: ServiceGate;
  hasPrepCook: boolean;
  /** The Prep Cook can be hired now (his level is reached and he is not on the team). */
  canHirePrepCook?: boolean;
  /** His wage for a day, cents (he is paid by the hour at closing; hiring is free). */
  prepCookWage?: number;
  /** The steps he does (deliveryFlow PREP_COOK_STEPS). */
  prepCookSteps?: readonly string[];
  onHirePrepCook?: () => boolean;
  /** He does the next step, as his button inside the game does (no stars, no reward). */
  onPrepCookStep?: (stepId: string) => boolean;
  go: (to: string) => void;
  onClose: () => void;
  /** Rewarded skips left today (0 = none on offer) and the skip itself. */
  skipsLeft?: number;
  onSkip?: (stepId: string) => Promise<"ok" | "no">;
}) {
  useEscapeClose(onClose);
  // The last step was skipped: nothing waits any more, so the sheet goes away by itself.
  useEffect(() => {
    if (gate.open) onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gate.open]);
  const copy = gateCopy(gate);
  return (
    <div
      data-testid="service-gate"
      className="absolute inset-0 z-[70] flex overflow-y-auto overscroll-contain bg-walnut-dark/55 p-3 backdrop-blur-[3px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label="Before you open"
        // m-auto, not items-center: a card taller than the window scrolls instead of losing its title and its buttons (found 2026-12-25)
        className="m-auto w-full max-w-[420px] land:max-w-[760px]"
        onClick={(e) => e.stopPropagation()}
      >
        <RoutineCard sheet onClose={onClose}>
          <RoutineHero
            pic={copy.pic}
            title={copy.title}
            sub={copy.sub}
            subTestId={gate.next?.required ? "gate-required" : undefined}
            tip={<WhyTip />}
          />
          <StepList steps={gate.steps} nextId={gate.next?.id} onGo={go} />
          <div className="rt-help">
            {/* Not in the mood to play (developer 2026-11-13): the hired Prep Cook does the next step from here; when he can be hired and is
            not on the team, the sheet offers him. */}
            {hasPrepCook &&
            gate.next &&
            !gate.next.required &&
            onPrepCookStep &&
            prepCookSteps.includes(gate.next.id) ? (
              <div className="rt-cook">
                <KButton
                  variant="cream"
                  className="h-auto min-h-12 px-2 py-1.5 text-[14px] leading-tight"
                  data-testid="gate-prep-cook"
                  onClick={() => onPrepCookStep(gate.next!.id)}
                >
                  🧑‍🍳 Prep Cook does “{gate.next.label}”<small>No stars, no reward</small>
                </KButton>
                <InfoTip label="About the Prep Cook">
                  He does the step for you, here or from inside each game. You earn stars, Hype and
                  pins only when you play it yourself.
                </InfoTip>
              </div>
            ) : null}
            {!hasPrepCook && !gate.next?.required && canHirePrepCook && onHirePrepCook ? (
              <div className="rt-cook" data-testid="gate-hire-prep-cook-box">
                <KButton
                  variant="orange"
                  className="h-auto min-h-12 px-2 py-1.5 text-[14px] leading-tight"
                  data-testid="gate-hire-prep-cook"
                  onClick={() => onHirePrepCook()}
                >
                  🧑‍🍳 Hire a Prep Cook · {formatUsd(prepCookWage)} a day
                  <small>He can do these steps for you</small>
                </KButton>
                <InfoTip label="About the Prep Cook">
                  Hiring is free; he is paid {formatUsd(prepCookWage)} at each closing. He checks
                  the delivery, unpacks it, stocks the shelves and makes the sauce when you ask him.
                  You earn stars and Hype only when you play a step yourself.
                </InfoTip>
              </div>
            ) : null}
            {gate.next && onSkip ? (
              <SkipButton
                only={gate.steps.length === 1}
                step={gate.next}
                left={skipsLeft}
                onSkip={onSkip}
              />
            ) : null}
          </div>
          <div className="rt-buttons">
            {gate.next ? (
              <KButton
                full
                variant="green"
                className="cd-rim rt-main"
                onClick={() => go(gate.next!.to)}
                data-testid="gate-go"
              >
                <StepPic id={gate.next.id} className="rt-main-pic" />
                {gate.next.label}
              </KButton>
            ) : null}
            <KButton
              full
              variant="cream"
              className="rt-later"
              onClick={onClose}
              data-testid="gate-close"
            >
              Not Now
            </KButton>
          </div>
        </RoutineCard>
      </div>
    </div>
  );
}
