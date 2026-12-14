import type { FestivalEvent } from "@/game/festival/events";
import { posterArt } from "./posterArt";

/**
 * A festival's small mark (the list tile, the start card's title): its painted hero when that picture is built (public/poster/fest-<id>.webp), else the
 * emoji it always had. The poster itself never uses the emoji (developer 2026-12-14); these two small spots keep it only until the picture exists, so
 * they are never blank.
 */
export function FestivalMark({
  event,
  size,
}: {
  event: Pick<FestivalEvent, "id" | "emoji">;
  size: number;
}) {
  const url = posterArt(`fest-${event.id}`);
  return url ? (
    <img
      src={url}
      alt=""
      aria-hidden="true"
      draggable={false}
      style={{
        width: size,
        height: size,
        objectFit: "contain",
        display: "inline-block",
        verticalAlign: "middle",
      }}
    />
  ) : (
    <>{event.emoji}</>
  );
}
