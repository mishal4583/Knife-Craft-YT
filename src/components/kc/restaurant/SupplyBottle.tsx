import { cn } from "@/lib/utils";
import { SupplyIcon } from "@/components/kc/common/SupplyIcon";
import { CheckRow, RestockButton } from "./CheckRow";
import type { BottleView } from "@/game/restaurant/serviceSupplies";

const NAME: Record<BottleView["id"], string> = {
  "dish-soap": "Dish soap",
  "cleaning-liquid": "Cleaning liquid",
};
const LIQUID: Record<BottleView["id"], string> = {
  "dish-soap": "#7cc4a4",
  "cleaning-liquid": "#8fb4e3",
};

/**
 * A dish-soap / cleaning-liquid bottle (Unified Restaurant phase G): the open
 * bottle's level drawn as liquid, its %, the sealed spares, and "~N services
 * left", with a low / empty warning (marker AND word). Read-only, from
 * `bottleView`; CSS only.
 */
export function SupplyBottle({
  bottle,
  per,
  onRestock,
  compact = false,
}: {
  bottle: BottleView;
  /** The Pre-Service Check's own row (CheckRow). */
  compact?: boolean;
  /** What one use is: "wash" (dish soap: one wash-up) or "closing" (cleaning liquid). */
  per: string;
  onRestock?: () => void;
}) {
  const level = Math.round(bottle.openPct);
  const left = `~${bottle.servicesLeft} ${
    bottle.servicesLeft === 1 ? per : `${per}${per.endsWith("sh") ? "es" : "s"}`
  }`;
  if (compact)
    return (
      <CheckRow
        as="div"
        status={bottle.status === "ok" ? "ok" : bottle.status === "empty" ? "missing" : "warning"}
        data-bottle={bottle.id}
        data-bottle-status={bottle.status}
        pic={<SupplyIcon id={bottle.id} fallback="🧴" />}
        name={NAME[bottle.id]}
        // sealed bottles in store: a full bar that counts them ("0 %" beside a tick read as empty)
        bar={
          bottle.spare > 0
            ? {
                value: 1,
                label: `${bottle.spare + (level > 0 ? 1 : 0)} bottle${bottle.spare + (level > 0 ? 1 : 0) === 1 ? "" : "s"}`,
              }
            : { value: level / 100, label: `${level}%` }
        }
        sub={
          bottle.status === "empty"
            ? "⛔ Empty"
            : `${bottle.status === "low" ? "⚠️ Low · " : ""}${left} left`
        }
        action={
          onRestock && bottle.status !== "ok" ? (
            <RestockButton onClick={onRestock}>Restock</RestockButton>
          ) : null
        }
      />
    );
  return (
    <div
      className="flex min-h-12 items-center gap-3 py-1.5"
      data-bottle={bottle.id}
      data-bottle-status={bottle.status}
    >
      <div aria-hidden className="relative mt-1.5 h-11 w-7 shrink-0">
        <span className="absolute left-1/2 top-[-6px] h-2 w-3 -translate-x-1/2 rounded-sm bg-walnut/50" />
        <div className="absolute inset-0 overflow-hidden rounded-[8px_8px_6px_6px] border-2 border-walnut/40 bg-ivory">
          <span
            className="absolute inset-x-0 bottom-0 transition-[height]"
            style={{ height: `${level}%`, background: LIQUID[bottle.id] }}
          />
        </div>
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-ui text-[14.5px] font-bold text-walnut-dark">
          {NAME[bottle.id]} — {level}%{bottle.spare > 0 ? ` + ${bottle.spare} spare` : ""}
        </p>
        <p
          className={cn(
            "font-ui text-[12.5px]",
            bottle.status === "ok" ? "text-walnut/90" : "text-brick",
          )}
        >
          {bottle.status === "empty"
            ? `⛔ Empty — buy another bottle`
            : `${bottle.status === "low" ? "⚠️ Low · " : ""}${left} remaining`}
        </p>
      </div>
      {onRestock && bottle.status !== "ok" ? (
        <button
          type="button"
          onClick={onRestock}
          className="press min-h-12 shrink-0 rounded-full border-2 border-[#b9740f] bg-[linear-gradient(180deg,#ffe17a,#f4b02a)] px-3 font-ui text-[13.5px] font-extrabold text-[#4a2610] shadow-[0_3px_0_#b9740f]"
        >
          Restock →
        </button>
      ) : null}
    </div>
  );
}
