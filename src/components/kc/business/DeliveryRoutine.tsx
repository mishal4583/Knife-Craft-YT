import { useEscapeClose } from "../common/useEscapeClose";
import { ToonDialog } from "../toon/ToonDialog";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { useAdBonus } from "@/components/kc/ads/adBonusApi";
import { InfoTip } from "@/components/kc/common/InfoTip";
import { KButton } from "@/components/kc/common/primitives";
import type { FlowStep, ServiceGate } from "@/game/business/deliveryFlow";
import { formatUsd } from "@/game/money";

/**
 * THE DELIVERY ROUTINE on screen (developer 2026-11-11: check the delivery, unpack, stock the shelves, Fridge Check, the day's sauce; each one mandatory, in order;
 * a player who does not want to play a step can skip it by watching a rewarded ad, a few a day).
 * Two pieces, both reading game/business/deliveryFlow.ts:
 *   - `DeliveryRoutineCard`: at the TOP of the Inventory, so the games are never hidden below the fold: the waiting steps in order, the one to do now
 *     highlighted, a later one locked until the earlier one is done.
 *   - `ServiceGateSheet`: what the Kitchen shows instead of starting a service while a step waits: the same list and one button to the next step.
 */

function StepRow({
  step,
  active,
  onGo,
  compact,
}: {
  step: FlowStep;
  active: boolean;
  onGo: (to: string) => void;
  compact?: boolean;
}) {
  const locked = !!step.lockedBy;
  return (
    <button
      type="button"
      disabled={locked}
      data-testid={`flow-step-${step.id}`}
      data-state={locked ? "locked" : active ? "next" : "waiting"}
      onClick={() => onGo(step.to)}
      className={cn(
        "press flex w-full items-center gap-3 rounded-2xl border-2 px-3 text-left font-ui",
        compact ? "min-h-12 py-1.5" : "min-h-14 py-2",
        locked
          ? "border-walnut/15 bg-ivory/50 text-walnut/90"
          : active
            ? "border-[#b4552f] bg-[linear-gradient(170deg,#fbdcc9,#eeb08f)] text-walnut-dark shadow-soft"
            : "border-[#b8873f] bg-[linear-gradient(170deg,#f7e3b0,#e8c27a)] text-walnut-dark",
      )}
    >
      <span
        aria-hidden
        className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-walnut-dark font-display text-[15px] font-black text-gold"
      >
        {step.n}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-extrabold leading-tight">
          <span aria-hidden>{step.icon}</span> {step.label}
        </span>
        <span className="block truncate text-[12px] font-bold text-walnut-dark/90">
          {locked
            ? `🔒 ${step.lockedBy}`
            : step.required
              ? `⭐ Must play · ${step.detail}`
              : step.detail}
        </span>
      </span>
      {!locked ? (
        <span aria-hidden className="text-[18px] font-black text-walnut-dark">
          ›
        </span>
      ) : null}
    </button>
  );
}

/** "Skip this step: watch an ad" (rewarded `skip_step`). It says what it gives before the ad; renders nothing when no skip is on offer. */
function SkipButton({
  step,
  left,
  onSkip,
}: {
  step: FlowStep;
  left: number;
  onSkip: (stepId: string) => Promise<"ok" | "no">;
}) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  if (left <= 0 || step.lockedBy || step.required) return null;
  return (
    <div className="mt-1.5">
      <KButton
        full
        variant="ghost"
        className="h-12 px-2 text-[12.5px]"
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
        ▶ Skip “{step.label}” with an ad · {left} left today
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
    <section
      data-testid="delivery-routine"
      aria-label="Delivery routine"
      className={cn(
        "rounded-[20px] border border-[#f3d9a9] bg-[linear-gradient(145deg,#fff9e9,#f6dfb5)] p-3 shadow-soft",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="font-display text-[13.5px] uppercase tracking-[0.05em] text-[#95602c]">
          📦 Before you open
        </p>
        <WhyTip />
      </div>
      <div className="mt-1.5 grid gap-1.5">
        {steps.map((s) => (
          <StepRow key={s.id} step={s} active={s.id === next?.id} onGo={go} compact />
        ))}
      </div>
      {next ? <SkipButton step={next} left={ads.skipStepsLeft()} onSkip={ads.skipStep} /> : null}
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
        className="m-auto w-full max-w-[340px] land:max-w-[760px]"
        onClick={(e) => e.stopPropagation()}
      >
        <ToonDialog
          inline
          title="Before you open"
          emblem="t-checklist"
          maxWidth={760}
          className="land:[&_.td-emblem]:!hidden landx:[&_.td-emblem]:!block land:[&_.td-ribbon]:!mt-3 landx:[&_.td-ribbon]:!-mt-1.5"
          onClose={onClose}
          closeTestId="gate-x"
        >
          <div className="flex items-start justify-between gap-2">
            <h2 className="text-left font-display text-[21px] font-black leading-tight text-[#4a2c14]">
              {gate.next?.required
                ? "Play this first"
                : gate.steps.some((s) => s.required)
                  ? "Finish these first"
                  : "Finish the delivery first"}
            </h2>
            <WhyTip />
          </div>
          <div className="mt-3 grid gap-2 land:mt-2 land:grid-cols-3">
            {gate.steps.map((s) => (
              <StepRow key={s.id} step={s} active={s.id === gate.next?.id} onGo={go} />
            ))}
          </div>
          <div className="land:grid land:grid-cols-2 land:items-start land:gap-x-3 land:[&>*:only-child]:col-span-2">
            {/* Not in the mood to play (developer 2026-11-13): the hired Prep Cook does the next step from here; when he can be hired and is
            not on the team, the sheet offers him. */}
            {gate.next?.required ? (
              <p
                className="mt-2 text-center font-ui text-[12.5px] font-bold text-walnut/90"
                data-testid="gate-required"
              >
                Play it once to open. No skips this time.
              </p>
            ) : null}
            {hasPrepCook &&
            gate.next &&
            !gate.next.required &&
            onPrepCookStep &&
            prepCookSteps.includes(gate.next.id) ? (
              <div className="mt-2">
                <KButton
                  full
                  variant="sage"
                  className="h-auto min-h-12 px-2 py-1.5 text-[13px] leading-tight"
                  data-testid="gate-prep-cook"
                  onClick={() => onPrepCookStep(gate.next!.id)}
                >
                  🧑‍🍳 Prep Cook does “{gate.next.label}”
                </KButton>
                <p className="mt-1 flex items-center gap-1.5 font-ui text-[12px] font-bold text-walnut-dark/90">
                  No stars, no reward
                  <InfoTip label="About the Prep Cook">
                    He does the step for you, here or from inside each game. You earn stars, Hype
                    and pins only when you play it yourself.
                  </InfoTip>
                </p>
              </div>
            ) : null}
            {!hasPrepCook && !gate.next?.required && canHirePrepCook && onHirePrepCook ? (
              <div className="mt-2" data-testid="gate-hire-prep-cook-box">
                <KButton
                  full
                  variant="orange"
                  className="h-auto min-h-12 px-2 py-1.5 text-[13px] leading-tight"
                  data-testid="gate-hire-prep-cook"
                  onClick={() => onHirePrepCook()}
                >
                  🧑‍🍳 Hire a Prep Cook · {formatUsd(prepCookWage)} a day
                </KButton>
                <p className="mt-1 flex items-center gap-1.5 font-ui text-[12px] font-bold text-walnut-dark/90">
                  He can do these steps for you
                  <InfoTip label="About the Prep Cook">
                    Hiring is free; he is paid {formatUsd(prepCookWage)} at each closing. He checks
                    the delivery, unpacks it, stocks the shelves and makes the sauce when you ask
                    him. You earn stars and Hype only when you play a step yourself.
                  </InfoTip>
                </p>
              </div>
            ) : null}
            {gate.next && onSkip ? (
              <SkipButton step={gate.next} left={skipsLeft} onSkip={onSkip} />
            ) : null}
          </div>
          <div className="mt-3 grid gap-2 land:mt-2 land:grid-cols-2 land:[&>*:only-child]:col-span-2">
            {gate.next ? (
              <KButton full onClick={() => go(gate.next!.to)} data-testid="gate-go">
                {gate.next.icon} {gate.next.label}
              </KButton>
            ) : null}
            <KButton full variant="ghost" onClick={onClose} data-testid="gate-close">
              Not now
            </KButton>
          </div>
        </ToonDialog>
      </div>
    </div>
  );
}
