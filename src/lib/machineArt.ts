import type { StationId } from "../game/restaurant/secondFloor.ts";

/** The Second Floor's machines as painted pictures: file names in `public/icons/` (224 px, `scripts/make-proper-icons.py`). The food a machine makes keeps its own icon. */
export const MACHINE_PICTURES: Readonly<Record<StationId, string>> = {
  coffee: "machine-coffee",
  drinks: "machine-drinks",
  pizza: "machine-pizza",
  burger: "machine-burger",
  iceCream: "machine-icecream",
  hotFood: "machine-fries",
};
