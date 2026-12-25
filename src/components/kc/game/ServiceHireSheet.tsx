import { KButton } from "../common/primitives";
import { PointerHand } from "../common/PointerHand";
import { InfoTip } from "../common/InfoTip";
import { toonArt } from "../toon/Toon";
import { DressRibbon, DressShine } from "../toon/CardDress";
import "./hireCard.css";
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
  // Developer 2026-12-25 (mock-up "Needed!"): a gold frame, an orange ribbon with the chef's hat, the person in a gold ring, one line, what they work with, and a green Hire button
  // with a gold rim (green here on the developer's own picture: hiring is the way on, never a choice to spend).
  const prop = prompt.role === "cashier" ? "dress-till" : "cloche";
  return (
    <div
      data-testid="service-hire"
      data-hire-role={prompt.role}
      className="absolute inset-0 z-[80] flex items-end justify-center bg-[rgb(110_62_18/0.16)] px-3 pb-6 pt-20 sm:items-center"
    >
      <div className="cd-frame hc-card" data-tone="gold">
        <DressRibbon tone="orange" shine>
          Needed!
        </DressRibbon>
        {(["tl", "tr", "bl", "br"] as const).map((at) => (
          <i key={at} className="cd-corner" data-at={at} aria-hidden="true" />
        ))}
        <div className="hc-row">
          <span className="hc-face" data-hire-portrait={prompt.role}>
            <StaffPortrait
              file={staffPortraitFile(prompt.role)}
              name={prompt.name}
              emoji={prompt.role === "server" ? "🤵" : "🧾"}
              className="h-full w-full text-[38px]"
            />
          </span>
          <div className="hc-words">
            <p>{prompt.title}</p>
            <InfoTip label={`About the ${prompt.name}`} className="-ml-2">
              {prompt.gain}
            </InfoTip>
          </div>
          <span className="hc-prop" aria-hidden="true">
            <img src={toonArt(prop)} alt="" draggable={false} />
            <DressShine flip className="hc-prop-shine" />
          </span>
        </div>
        <div className="hc-go">
          <KButton full variant="green" size="lg" className="cd-rim hc-btn" onClick={onHire}>
            <img src={toonArt(prop)} alt="" className="cd-btn-pic" />
            <span>
              Hire {prompt.name} · {formatUsd(prompt.fee)}
            </span>
          </KButton>
          <span
            data-testid="first-run-hand"
            data-hand-for={`hire-${prompt.role}`}
            className="hc-hand"
          >
            <PointerHand size={38} />
          </span>
        </div>
      </div>
    </div>
  );
}
