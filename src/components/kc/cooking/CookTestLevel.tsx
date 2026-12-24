import { Preparation } from "../game/lazyPreparation";
import type { LevelDefinition } from "@/game/levels/levelTypes";
import type { SaveData } from "@/game/SaveManager";
import type { BoardDefinition } from "@/game/boards/boardTypes";
import type { KnifeDefinition } from "@/game/knives/knifeTypes";
import { kitchenMapArtStage, kitchenMapImageUrl } from "@/game/kitchen/kitchenMapArt";

/**
 * One level's dish by itself, from the Mini-games sheet's cooking test (config/cookTest.ts, TESTING ONLY): the real cutting, oven, stove and Knife Report.
 * Nothing is handed over that could pay, count, save or tell the platform.
 */
export function CookTestLevel({
  level,
  save,
  knife,
  board,
  art,
  skin,
  onExit,
}: {
  level: LevelDefinition;
  save: SaveData;
  knife: KnifeDefinition;
  board: BoardDefinition;
  art: string | undefined;
  skin: string | undefined;
  onExit: () => void;
}) {
  return (
    <Preparation
      key={level.id}
      level={level}
      onExit={onExit}
      onComplete={() => 0}
      credits={save.credits}
      previousBest={0}
      knife={knife}
      board={board}
      {...(art ? { kitchenArt: art } : {})}
      {...(skin ? { kitchenSkin: skin } : {})}
      floor={{
        stage: kitchenMapArtStage(save.equippedKitchenUpgradeId),
        mapUrl: kitchenMapImageUrl(save.equippedKitchenUpgradeId),
        reducedMotion: save.settings.reducedMotion,
      }}
      ovenCooking
    />
  );
}
