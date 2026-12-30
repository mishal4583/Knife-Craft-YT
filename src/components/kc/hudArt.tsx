import type { CSSProperties } from "react";

/**
 * The painted HUD of the Kitchen (developer 2026-12-30, their mock-up): the City Ranking board, the Daily Gift card and the side bar's panel. The three frames are nine-slice pictures
 * (`scripts/make-hud-art.py` -> `public/hud/`), hung by the `kc-hud-*` classes in styles.css through the variables below.
 */
const FRAMES = ["board", "card", "rail", "sign"] as const;

export const hudUrl = (name: string): string => `${import.meta.env.BASE_URL}hud/${name}.webp`;

/** The frames as CSS variables, for an element round the ones that wear them. Whole addresses, as in toonCssUrl: a path in a variable is read from the stylesheet's folder. */
export const HUD_VARS = Object.fromEntries(
  FRAMES.map((n) => [`--hud-${n}`, `url("${new URL(hudUrl(n), document.baseURI).href}")`]),
) as CSSProperties;

/** The frames as unseen pictures: the loading curtain (common/sceneCurtain.ts) waits for pictures, not for a border's image. */
export function HudFrames() {
  return (
    <span hidden aria-hidden>
      {FRAMES.map((n) => (
        <img key={n} src={hudUrl(n)} alt="" />
      ))}
    </span>
  );
}
