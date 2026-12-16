/** The Quick Cut pot version's painted-interface loader (see PotInterface.tsx). */
import { useEffect, useState } from "react";
import { POT_UI_FILES, potUiUrl } from "@/game/config/potMode";

export type PotUiState = "off" | "wait" | "art" | "plain";

/**
 * Preloads the painted pieces while the HUD is still invisible. "art" once every one has arrived; "plain" if one fails or a moment (4 s) passes (the plain chips stay);
 * "off" when the pot version is not on.
 */
export function usePotUi(active: boolean): PotUiState {
  const [state, setState] = useState<PotUiState>(active ? "wait" : "off");
  useEffect(() => {
    if (!active) return;
    let live = true;
    let left = POT_UI_FILES.length;
    const timer = window.setTimeout(() => {
      if (live) setState((s) => (s === "wait" ? "plain" : s));
    }, 4000);
    for (const name of POT_UI_FILES) {
      const img = new Image();
      img.onload = () => {
        left -= 1;
        if (live && left === 0) setState("art");
      };
      img.onerror = () => {
        if (live) setState("plain");
      };
      img.src = potUiUrl(name);
    }
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [active]);
  return state;
}
