import { createContext, useContext } from "react";
import type { SaveData } from "@/game/SaveManager";
import { cookJobOffer } from "@/game/restaurant/helperHire";

/** What App gives the hire buttons (HelperHire.tsx): the save and its one hire function. Null outside App (a preview): no buttons. */
export type Helpers = { save: SaveData; hire: (role: "cleaner") => boolean };
export const HelperContext = createContext<Helpers | null>(null);

/** Whether the Prep Cook's button may stand in a game now. */
export const useCookOffered = (): boolean => {
  const h = useContext(HelperContext);
  return !!h && cookJobOffer(h.save) !== null;
};
