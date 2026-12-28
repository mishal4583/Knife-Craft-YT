import type { KitchenMapArtStage } from "@/game/kitchen/kitchenMapArt";
import { DINING_BLUR } from "./diningBlur";
import { diningRoomUrl } from "./diningRoomArt";

/** The room itself: the blurred copy at once, the painting over it. */
export function DiningRoomPicture({
  stage,
  wide,
  mapUrl,
}: {
  stage: KitchenMapArtStage;
  wide: boolean;
  mapUrl: string;
}) {
  const url = diningRoomUrl(stage, wide, mapUrl);
  return (
    <>
      <div
        className="sf-soft"
        style={{ backgroundImage: `url("${DINING_BLUR[stage][wide ? "wide" : "tall"]}")` }}
      />
      <img key={url} className="sf-map" src={url} alt="" draggable={false} />
    </>
  );
}
