import { useState } from "react";
import { KButton } from "../common/primitives";
import { InfoTip } from "@/components/kc/common/InfoTip";
import { formatUsd } from "@/game/money";
import type { ToolEquipNeed, ToolNeed } from "@/game/restaurant/requiredTools";

/**
 * The Pre-Service Check's required knife or board (restaurant/requiredTools.ts, developer 2026-12-15). Display only; App buys.
 * It shows only when the wallet is far above the price (the rule asks nobody who is short), so there is a single Buy button and no "pay later".
 */
export function RequiredToolCard({ need, onBuy }: { need: ToolNeed; onBuy: () => boolean }) {
  const [failed, setFailed] = useState(false);
  const knife = need.kind === "knife";
  return (
    <div
      className="mb-2 rounded-2xl border-2 border-copper/60 bg-gold/15 p-3"
      id="psc-tool-need"
      data-testid="psc-tool-need"
      data-item={need.id}
      data-kind={need.kind}
    >
      <p className="flex items-center gap-1.5 font-ui text-[11px] font-extrabold uppercase tracking-[0.12em] text-copper">
        {knife ? "🔪 Time for a better knife" : "🪵 Time for a better board"}
        <InfoTip label="Why this is needed">
          A restaurant with money to spare keeps its tools sharp. This one is asked for only when
          you can easily afford it. Bought once, it stays, and the better one goes in your hand.
        </InfoTip>
      </p>
      <p className="mt-0.5 font-display text-[17px] font-extrabold leading-snug text-walnut-dark">
        {need.name}
      </p>
      <p className="font-ui text-[12.5px] font-bold leading-snug text-walnut/70">{need.gives}</p>
      <KButton
        full
        variant="copper"
        className="mt-2 h-auto min-h-12 py-2 leading-tight"
        data-testid="psc-tool-buy"
        onClick={() => setFailed(!onBuy())}
      >
        Buy · {formatUsd(need.price)}
      </KButton>
      {failed ? (
        <p className="mt-1 font-ui text-[12.5px] font-bold leading-snug text-copper">
          Could not buy it · try again
        </p>
      ) : null}
    </div>
  );
}

/**
 * A bought knife or board is owned but the free starter is still in hand (requiredTools.ts `toolEquipNeedFor`, developer 2026-12-18). Display only; App equips.
 * Free, one button, START waits.
 */
export function RequiredToolEquipCard({
  need,
  onEquip,
}: {
  need: ToolEquipNeed;
  onEquip: () => boolean;
}) {
  const [failed, setFailed] = useState(false);
  const knife = need.kind === "knife";
  return (
    <div
      className="mb-2 rounded-2xl border-2 border-copper/60 bg-gold/15 p-3"
      id="psc-tool-equip"
      data-testid="psc-tool-equip"
      data-item={need.id}
      data-kind={need.kind}
    >
      <p className="flex items-center gap-1.5 font-ui text-[11px] font-extrabold uppercase tracking-[0.12em] text-copper">
        {knife ? "🔪 Put your new knife in hand" : "🪵 Put your new board in use"}
        <InfoTip label="Why this is needed">
          You own a better one, but the plain starter is still in use. Equipping it is free and
          takes one tap.
        </InfoTip>
      </p>
      <p className="mt-0.5 font-display text-[17px] font-extrabold leading-snug text-walnut-dark">
        {need.name}
      </p>
      <KButton
        full
        variant="copper"
        className="mt-2 h-auto min-h-12 py-2 leading-tight"
        data-testid="psc-tool-equip-btn"
        onClick={() => setFailed(!onEquip())}
      >
        Equip it
      </KButton>
      {failed ? (
        <p className="mt-1 font-ui text-[12.5px] font-bold leading-snug text-copper">
          Could not equip it · try again
        </p>
      ) : null}
    </div>
  );
}
