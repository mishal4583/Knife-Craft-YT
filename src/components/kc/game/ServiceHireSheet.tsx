import { KButton } from "../common/primitives";
import { PointerHand } from "../common/PointerHand";
import { InfoTip } from "../common/InfoTip";
import { ToonCard, ToonRibbon } from "../toon/Toon";
import { StaffPortrait } from "../business/StaffCard";
import { staffPortraitFile } from "../business/staffPortraits";
import { formatUsd } from "@/game/money";
import type { ServiceHirePrompt } from "@/game/restaurant/serviceHire";

/**
 * HIRE WHEN THE GAME NEEDS THEM (developer 2026-11-07): a small card over the dining room at the moment a Server (the plate is
 * ready to go out) or a Cashier (the guest has eaten) is missing. The person's own portrait, one Hire button (permanent, paid
 * from the opening cash). Hiring is the only way on (developer 2026-11-07: "they need to be hired anyway, remove the buttons"): it can
 * never block, because a short wallet puts the fee on supplier credit. The hire itself is App's.
 */
export function ServiceHireSheet({
  prompt,
  onHire,
}: {
  prompt: ServiceHirePrompt;
  onHire: () => void;
}) {
  // Cartoon look (plan 2026-12-23, Phase 3): a warm scrim (the old walnut-black one turned the cream card behind it grey-brown), a parchment card with an "orange = spend / hire"
  // button, a big portrait, one line and the longer explanation behind the info button.
  return (
    <div
      data-testid="service-hire"
      data-hire-role={prompt.role}
      className="absolute inset-0 z-[80] flex items-end justify-center bg-[rgb(110_62_18/0.16)] p-3 sm:items-center"
    >
      <ToonCard className="relative w-full max-w-[360px] px-4 pb-3 pt-7">
        <ToonRibbon tone="orange" className="absolute -top-5 left-1/2 -translate-x-1/2">
          Needed!
        </ToonRibbon>
        <div className="flex items-center gap-3">
          <span
            className="h-[84px] w-[84px] shrink-0 overflow-hidden rounded-full border-[3px] border-[var(--toon-outline)] bg-[var(--toon-well)] shadow-[0_3px_0_var(--toon-outline)]"
            data-hire-portrait={prompt.role}
          >
            <StaffPortrait
              file={staffPortraitFile(prompt.role)}
              name={prompt.name}
              emoji={prompt.role === "server" ? "🤵" : "🧾"}
              className="h-full w-full text-[38px]"
            />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-display text-[19px] leading-tight text-[var(--toon-ink)]">
              {prompt.title}
            </p>
            <InfoTip label={`About the ${prompt.name}`} className="-ml-2">
              {prompt.gain}
            </InfoTip>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-2 pb-9">
          <div className="relative flex-1">
            <span
              data-testid="first-run-hand"
              data-hand-for={`hire-${prompt.role}`}
              className="pointer-events-none absolute left-1/2 top-full -mt-1 z-10 -translate-x-1/2"
            >
              <PointerHand size={36} />
            </span>
            <KButton full variant="orange" size="lg" onClick={onHire}>
              Hire {prompt.name} · {formatUsd(prompt.fee)}
            </KButton>
          </div>
        </div>
      </ToonCard>
    </div>
  );
}
