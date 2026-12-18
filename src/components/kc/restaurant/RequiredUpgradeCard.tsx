import { useState } from "react";
import { KButton } from "../common/primitives";
import { InfoTip } from "@/components/kc/common/InfoTip";
import { formatUsd } from "@/game/money";
import type { UpgradeNeed } from "@/game/restaurant/requiredUpgrades";

/**
 * The Pre-Service Check's required kitchen / machine (restaurant/requiredUpgrades.ts, developer 2026-12-08). Display only; App buys.
 *
 *  - the wallet covers it: one Buy button;
 *  - the wallet cannot take it and today's shopping: "Pay later" (from the next earnings). START waits until one of the two is done.
 */
export function RequiredUpgradeCard({
  need,
  onBuy,
}: {
  need: UpgradeNeed;
  onBuy: (onCredit: boolean) => boolean;
}) {
  const [failed, setFailed] = useState(false);
  const kitchen = need.upgrade.kind === "kitchen";
  const staff = need.upgrade.kind === "server";
  const buy = (onCredit: boolean) => setFailed(!onBuy(onCredit));

  return (
    <div
      className="mb-2 rounded-2xl border-2 border-copper/60 bg-gold/15 p-3"
      id="psc-upgrade-need"
      data-testid="psc-upgrade-need"
      data-item={need.upgrade.id}
    >
      <p className="flex items-center gap-1.5 font-ui text-[11px] font-extrabold uppercase tracking-[0.12em] text-copper">
        {kitchen
          ? "🏠 Your kitchen must grow"
          : staff
            ? "🤵 Your second floor needs staff"
            : "⚙️ Your second floor must grow"}
        <InfoTip label="Why this is needed">
          Bigger bookings need a bigger restaurant. Bought once, it stays. If you are short, take it
          now and it is paid from what you earn next.
        </InfoTip>
      </p>
      <p className="mt-0.5 font-display text-[17px] font-extrabold leading-snug text-walnut-dark">
        {need.name}
      </p>
      <p className="font-ui text-[12.5px] font-bold leading-snug text-walnut/70">{need.gives}</p>
      {need.canPay ? (
        <KButton
          full
          variant="copper"
          className="mt-2 h-auto min-h-12 py-2 leading-tight"
          data-testid="psc-upgrade-buy"
          onClick={() => buy(false)}
        >
          {kitchen ? "Build" : staff ? "Hire" : "Buy"} · {formatUsd(need.price)}
        </KButton>
      ) : (
        <p className="mt-1 font-ui text-[12.5px] font-bold text-tomato">
          {formatUsd(need.price)} · {formatUsd(need.shortBy)} short
        </p>
      )}
      {need.onCredit ? (
        <KButton
          full
          variant={need.canPay ? "ghost" : "copper"}
          className="mt-2 h-auto min-h-12 py-2 leading-tight"
          data-testid="psc-upgrade-credit"
          onClick={() => buy(true)}
        >
          💳 Pay later · from your next earnings
        </KButton>
      ) : null}
      {failed ? (
        <p className="mt-1 font-ui text-[12.5px] font-bold leading-snug text-copper">
          Could not buy it · try again
        </p>
      ) : null}
    </div>
  );
}
