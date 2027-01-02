import { memo } from "react";
import { cn } from "@/lib/utils";
import { cookUrl, kitchenUrl, stepArt } from "./stoveDraw";
import type { StepMove, StepPic } from "./stepPic";
import type { StepArtName } from "./stoveDraw";

/**
 * The painted marks of each move (public/cook/step-*.webp, scripts/make-cook-steps-art.py): the arrow that says what to do, and a small sign: the timer while it cooks,
 * a flame while the pan heats up, bubbles while water comes to the boil, a golden tick on food that is ready, smoke on burnt food.
 */
const marksOf = (move: StepMove, into: StepPic["into"], wet: boolean): readonly StepArtName[] => {
  switch (move) {
    case "in":
      return ["in"];
    case "flip":
      return ["flip"];
    case "toss":
      return [into === "pot" ? "stir" : "shake"];
    case "out":
      return ["out", "ready"];
    case "burnt":
      return ["bin", "burnt"];
    case "heat":
      return [wet ? "boil" : "flame"];
    case "cook":
      return into === "plate" || into === "oven" ? ["timer"] : ["steam", "timer"];
    case "finish":
    case "bell":
      return [];
  }
};

/** One step drawn (what it shows: stepPic.ts). */
export const StepPicture = memo(function StepPicture({
  kitchen,
  move,
  into,
  food,
  liquid,
  garnish,
}: StepPic & { kitchen: number }) {
  const vessel =
    move === "bell"
      ? kitchenUrl(kitchen, "bell")
      : into === "plate"
        ? cookUrl("plate")
        : into === "oven"
          ? cookUrl("oven")
          : into === "fryer"
            ? cookUrl("eq-fryer")
            : kitchenUrl(kitchen, into);
  return (
    <span className="sp" data-move={move} data-into={into} aria-hidden="true">
      <img src={vessel} alt="" draggable={false} className="sp-vessel" />
      {liquid ? <img src={liquid} alt="" draggable={false} className="sp-liquid" /> : null}
      {food ? (
        <img
          src={food}
          alt=""
          draggable={false}
          className={cn("sp-food", move !== "in" && "sp-food-inside")}
        />
      ) : null}
      {garnish ? <img src={garnish} alt="" draggable={false} className="sp-tool" /> : null}
      {marksOf(move, into, !!liquid).map((name) => (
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
});
