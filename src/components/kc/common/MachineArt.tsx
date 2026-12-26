import { useState } from "react";
import type { StationId } from "@/game/restaurant/secondFloor";
import { MACHINE_PICTURES } from "@/lib/machineArt";
import { cn } from "@/lib/utils";

/** One Second Floor machine, painted (developer 2026-12-26: proper assets, not emoji). Its food's icon stands in when the picture cannot load. */
export function MachineArt({
  id,
  fallback,
  className,
}: {
  id: StationId;
  fallback: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) return <>{fallback}</>;
  return (
    <img
      src={`${import.meta.env.BASE_URL}icons/${MACHINE_PICTURES[id]}.webp`}
      alt=""
      aria-hidden="true"
      draggable={false}
      data-machine-art={id}
      className={cn("block h-[1.45em] w-[1.45em] object-contain", className)}
      onError={() => setFailed(true)}
    />
  );
}
