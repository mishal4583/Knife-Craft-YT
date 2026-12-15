/**
 * THE VAN'S DOORS TAKE THEIR CRATES' COLOUR (developer 2026-12-15: "the product is green, the crate is green, but the way-out background is purple, it makes players
 * confused: make it match, in premium colours"). The painted door pill (`gate-capsule-purple.webp`) is violet inside a gold rim; this recolours ONLY its violet
 * pixels to the colour of the crates that fit the door, keeping the pill's own light and dark (so its gloss and depth stay), the gold rim, the white highlights and
 * everything drawn on top (chevrons, the cargo medallion). Pure: a pixel in, a pixel out, so it can be tested without a canvas.
 */

/** The painted violet runs from blue-violet to magenta. */
const HUE_LO = 255;
const HUE_HI = 335;
/** The violet body is dark: its lightness spans about this range (the gloss above it is near white and is left alone). */
const L_DARK = 0.1;
const L_LIGHT = 0.5;

export type Hsl = { h: number; s: number; l: number };

export function rgbToHsl(r: number, g: number, b: number): Hsl {
  const R = r / 255;
  const G = g / 255;
  const B = b / 255;
  const max = Math.max(R, G, B);
  const min = Math.min(R, G, B);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === R ? ((G - B) / d) % 6 : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
  return { h: (h * 60 + 360) % 360, s, l };
}

export function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const hp = (((h % 360) + 360) % 360) / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  const [r1, g1, b1] =
    hp < 1
      ? [c, x, 0]
      : hp < 2
        ? [x, c, 0]
        : hp < 3
          ? [0, c, x]
          : hp < 4
            ? [0, x, c]
            : hp < 5
              ? [x, 0, c]
              : [c, 0, x];
  const m = l - c / 2;
  return [Math.round((r1 + m) * 255), Math.round((g1 + m) * 255), Math.round((b1 + m) * 255)];
}

export function hexToHsl(hex: string): Hsl {
  const n = parseInt(hex.replace("#", ""), 16);
  return rgbToHsl((n >> 16) & 255, (n >> 8) & 255, n & 255);
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** How violet a pixel is, 0 (not at all: gold, white, dark outline) to 1 (the pill's body). Soft at the edges so no violet fringe is left beside the rim. */
export function violetness(r: number, g: number, b: number): number {
  const { h, s, l } = rgbToHsl(r, g, b);
  if (l > 0.75) return 0; // the white gloss
  return (
    smooth(HUE_LO - 12, HUE_LO + 8, h) *
    (1 - smooth(HUE_HI - 8, HUE_HI + 12, h)) *
    smooth(0.18, 0.4, s)
  );
}

/**
 * The pixel as it should look on a door of `target`'s colour: the violet body takes the crate colour's hue and saturation, and its own dark-to-light ramp is laid
 * over a deep-to-bright version of that colour (deep jewel tones, not flat paint). Non-violet pixels come back unchanged.
 */
export function tintDoorPixel(
  r: number,
  g: number,
  b: number,
  target: Hsl,
): [number, number, number] {
  const w = violetness(r, g, b);
  if (w <= 0) return [r, g, b];
  const { l } = rgbToHsl(r, g, b);
  const t = Math.min(1, Math.max(0, (l - L_DARK) / (L_LIGHT - L_DARK)));
  // a very light crate colour (cream, yellow) still needs a body that reads against the chevrons: its dark end is deeper than its bright end by a fixed spread
  const deep = Math.max(0.16, target.l * 0.5);
  const bright = Math.min(0.78, Math.max(deep + 0.18, target.l * 1.06 + 0.06));
  const s = Math.min(1, target.s * 0.96 + 0.04);
  const [tr, tg, tb] = hslToRgb(target.h, s, deep + (bright - deep) * t);
  return [Math.round(r + (tr - r) * w), Math.round(g + (tg - g) * w), Math.round(b + (tb - b) * w)];
}
