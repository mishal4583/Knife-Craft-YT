import { isSpooned } from "@/game/cooking/hands";
import { garnishOf, garnishPicture } from "@/game/cooking/finishing";
import type { StandId, StationDish, StationId, StationLine } from "@/game/cooking/stationLine";
import { cookUrl, inHand, kitchenUrl, stepArt, type StepArtName } from "./stoveDraw";

/** Where each move is made: the station and what stands on the counter, carried on from the moves before. */
function whereOf(dish: StationDish, move: number): { station: StationId; stand: StandId | null } {
  let station: StationId = "counter";
  let stand: StandId | null = null;
  for (const m of dish.moves.slice(0, move + 1)) {
    if (m.at) [station, stand] = [m.at, m.stand ?? null];
    else if (m.stand) stand = m.stand;
  }
  return { station, stand };
}
const vesselOf = (kitchen: number, station: StationId, stand: StandId | null): string => {
  if (station === "pan" || station === "wok" || station === "pot")
    return kitchenUrl(kitchen, station);
  if (station === "coals") return kitchenUrl(kitchen, "grill");
  if (station === "oven") return cookUrl("oven");
  if (station === "pizzaoven") return cookUrl("eq-peel");
  return cookUrl(
    `eq-${station === "counter" ? (stand === "ironpan" ? "hotpot" : (stand ?? "dish")) : station}`,
  );
};

/** One line of a station's recipe as a picture: what it happens in, what goes in, and the painted mark that says what to do (as StepPicture.tsx does for the stove). */
export function StationPicture({
  dish,
  line,
  kitchen,
}: {
  dish: StationDish;
  line: StationLine;
  kitchen: number;
}) {
  const picture = ((): { vessel: string; food?: string; marks: StepArtName[]; in?: boolean } => {
    if (line.move === "serve") return { vessel: kitchenUrl(kitchen, "bell"), marks: [] };
    if (line.move === "finish") {
      const herb = garnishOf(dish.id);
      return {
        vessel: cookUrl("plate"),
        ...(herb ? { food: cookUrl(garnishPicture(herb)) } : {}),
        marks: [],
      };
    }
    const m = dish.moves[line.move]!;
    const { station, stand } = whereOf(dish, line.move);
    const vessel = vesselOf(kitchen, station, stand);
    switch (m.do) {
      case "add": {
        const food =
          "food" in m.thing
            ? cookUrl(`tray-${m.thing.look}`)
            : cookUrl(isSpooned(m.thing.basic) ? `basic-${m.thing.basic}` : inHand(m.thing.basic));
        return {
          vessel: m.on === "plate" ? cookUrl("plate") : vessel,
          food,
          marks: ["in"],
          in: true,
        };
      }
      case "work":
        return m.how === "pound"
          ? { vessel, food: cookUrl("eq-pestle"), marks: [] }
          : m.how === "drop"
            ? {
                vessel,
                food: cookUrl(`eq-${station}lid`),
                marks: ["in"],
                in: true,
              }
            : { vessel, marks: [m.how === "push" ? "out" : m.how === "hold" ? "timer" : "stir"] };
      case "heat": {
        const how = m.sides.at(-1)!.how;
        return {
          vessel,
          marks: [
            "timer",
            how === "flip" || how === "turn" ? "flip" : how === "toss" ? "shake" : "out",
          ],
        };
      }
      case "flame":
        return { vessel: cookUrl("eq-torch"), marks: ["flame"] };
      case "out":
        return { vessel: cookUrl("plate"), marks: ["in"], in: true, food: vessel };
    }
  })();
  return (
    <span className="sp" data-move={picture.in ? "in" : "work"} aria-hidden="true">
      <img src={picture.vessel} alt="" draggable={false} className="sp-vessel" />
      {picture.food ? (
        <img src={picture.food} alt="" draggable={false} className="sp-food" />
      ) : null}
      {picture.marks.map((name) => (
        <img
          key={name}
          src={stepArt(name)}
          alt=""
          draggable={false}
          className="sp-mark"
          data-mark={name}
        />
      ))}
    </span>
  );
}
