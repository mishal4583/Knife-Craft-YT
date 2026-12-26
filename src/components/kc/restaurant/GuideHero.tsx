import type { ReactNode } from "react";
import { getKitchenUpgrade } from "@/game/kitchen/KitchenUpgradeManager";
import type { GuideStep } from "@/game/restaurant/restaurantGuide";
import { StaffPortrait } from "../business/StaffCard";
import { staffFallbackEmoji, staffPortraitFile } from "../business/staffPortraits";
import { SupplyIcon } from "../common/SupplyIcon";
import { KitchenBackground } from "../KitchenBackground";
import { Art } from "../progress/ProgressKit";
import { guideArt } from "./guideArt";

/**
 * The picture on the "Next step" card (developer 2026-12-26, "instead of using stupid cartoonish emojis use proper assets"): the THING the step is
 * about, from the game's own art, never an icon in its place: the next kitchen itself, the knife, the board, the fridge, the person to hire, the
 * supply that ran out. `small` is the one inside Paige's speech bubble.
 */
export function GuideHero({ step, small = false }: { step: GuideStep; small?: boolean }) {
  const frame = small
    ? "mr-1.5 h-9 w-9 rounded-full border-2 align-middle"
    : "h-[78px] w-[78px] rounded-full border-[3px]";
  const round = (inside: ReactNode) => (
    <span
      data-guide-hero="portrait"
      className={`relative inline-block overflow-hidden border-[#8a5a1c] bg-[#fff3d6] ${frame}`}
    >
      {inside}
    </span>
  );

  const role = step.focus ?? (step.id === "cleaner" ? "cleaner" : undefined);
  const file = step.id === "floor-server" ? "floor-server" : role ? staffPortraitFile(role) : null;
  if (file)
    return round(
      <StaffPortrait
        file={file}
        name={step.title}
        emoji={staffFallbackEmoji(role ?? "server")}
        className="h-full w-full text-[34px]"
      />,
    );

  const kitchen = step.id.startsWith("kitchen:") ? getKitchenUpgrade(step.id.slice(8)) : undefined;
  if (kitchen)
    return (
      <span
        data-guide-hero="kitchen"
        className={`relative inline-block overflow-hidden border-[#8a5a1c] ${
          small
            ? "mr-1.5 h-9 w-9 rounded-lg border-2 align-middle"
            : "h-[64px] w-[112px] rounded-[14px] border-[3px] shadow-[0_3px_0_#8a5a1c]"
        }`}
      >
        <KitchenBackground skin={kitchen.asset} thumb />
      </span>
    );

  const box = small
    ? "mr-1.5 inline-block h-9 w-9 align-middle"
    : "relative h-[78px] w-auto max-w-[120px] drop-shadow-[0_4px_4px_rgba(70,35,5,0.4)]";
  if (step.supply)
    return (
      <span data-guide-hero="supply" className={small ? box : "relative block h-[78px] w-[78px]"}>
        <SupplyIcon id={step.supply} fallback={step.icon} className="!h-full !w-full" />
      </span>
    );
  return (
    <span data-guide-hero="art" className="contents">
      <Art
        name={guideArt(step.id)}
        className={box}
        fallback={<span className={small ? "" : "text-[58px] leading-none"}>{step.icon}</span>}
      />
    </span>
  );
}
