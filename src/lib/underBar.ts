/**
 * UNDER SAFARI'S ADDRESS BAR (bug document 2026-12-29, issue 5: "the brown area in the bottom is free, check if that can be full").
 *
 * On an iPhone (iOS 26) Safari's address bar floats OVER the page: the page gets the window above it, and what shows round the bar is the page's own background, which was one flat brown
 * (measured on the developer's screenshot: exactly the #2b1a0e of index.html). Nothing may be put there that must be tapped, so the game keeps its size, and the bottom edge of whatever
 * screen is open runs on under the bar: the screen's own picture goes on below the game (the part of it that is cut off there, else its mirror image; a panel's colours where a panel ends
 * the screen), and the middle colour is the page's background (Safari paints flat strips with that one).
 *
 * Only in a browser tab on an iPhone or iPad. YouTube has no such bar: there the game has the whole window already (Playables "Design": fill the space you are given), and nothing here runs.
 * Looks only: it never touches a screen, a tap or the save. Test: tools/e2e/underbar.mjs.
 */
type Rgba = [number, number, number, number];

/** How many colours the row has. */
const N = 16;
const EVERY_MS = 900;

/** An iPhone or iPad (an iPad says it is a Mac, with a touch screen), in a browser tab. */
export function hasFloatingBar(nav: Navigator = navigator): boolean {
  const ios = /iPhone|iPad|iPod/.test(nav.userAgent);
  const pad = /Macintosh/.test(nav.userAgent) && nav.maxTouchPoints > 1;
  return (ios || pad) && !(nav as Navigator & { standalone?: boolean }).standalone;
}

const rgba = (text: string): Rgba | null => {
  const n = /rgba?\(([^)]+)\)/
    .exec(text)?.[1]
    ?.split(/[\s,/]+/)
    .map(Number);
  return n && n.length >= 3 ? [n[0]!, n[1]!, n[2]!, n[3] ?? 1] : null;
};

/** Which part of a picture lies on a point of its box ("cover" and "contain" keep its shape, the rest is stretched). */
export function partAt(box: number, natural: number, scale: number | null, at: number): number {
  if (!scale) return (at / box) * natural;
  return (at - (box - natural * scale) / 2) / scale;
}

export function startUnderBar(): void {
  const root = document.documentElement;
  root.classList.add("kc-under-bar");
  const strip = document.createElement("canvas");
  strip.className = "kc-under-bar-strip";
  strip.setAttribute("aria-hidden", "true");
  document.body.prepend(strip);
  const out = strip.getContext("2d");
  const scratch = document.createElement("canvas");
  scratch.width = N;
  scratch.height = 1;
  const pen = scratch.getContext("2d", { willReadFrequently: true });
  if (!out || !pen) return;

  const pictures = new Map<string, HTMLImageElement>();
  const picture = (url: string) => {
    let im = pictures.get(url);
    if (!im) {
      if (pictures.size > 24) pictures.clear();
      im = new Image();
      im.src = url;
      pictures.set(url, im);
    }
    return im.complete && im.naturalWidth ? im : null;
  };

  /** The colour of a picture on the point (x, y) of the window. */
  const pixel = (
    source: HTMLImageElement | HTMLCanvasElement,
    box: DOMRect,
    fit: string,
    x: number,
    y: number,
  ): Rgba | null => {
    const w = source instanceof HTMLImageElement ? source.naturalWidth : source.width;
    const h = source instanceof HTMLImageElement ? source.naturalHeight : source.height;
    if (!w || !h || !box.width || !box.height) return null;
    const scale =
      fit === "cover"
        ? Math.max(box.width / w, box.height / h)
        : fit === "contain"
          ? Math.min(box.width / w, box.height / h)
          : null;
    const px = partAt(box.width, w, scale, x - box.left);
    const py = partAt(box.height, h, scale, y - box.top);
    if (px < 0 || py < 0 || px >= w || py >= h) return null;
    pen.clearRect(0, 0, 1, 1);
    // (a small patch, not one pixel: a speck in the picture is no colour of the edge)
    const d = Math.min(w, h, Math.max(2, w / 40));
    const inside = (v: number, size: number) => Math.min(size - d, Math.max(0, v - d / 2));
    pen.drawImage(source, inside(px, w), inside(py, h), d, d, 0, 0, 1, 1);
    const [cr, cg, cb, ca] = pen.getImageData(0, 0, 1, 1).data;
    return [cr!, cg!, cb!, ca! / 255];
  };

  type Source = HTMLImageElement | HTMLCanvasElement;
  /** The picture the screen ends with, if one runs across the whole width: the part under the game's edge, or the last bit of it upside down. */
  const goOn = (box: DOMRect, high: number): boolean => {
    const x = box.left + box.width / 2;
    let seen = 0;
    const over = [0, 0, 0];
    for (const el of document.elementsFromPoint(x, box.bottom - 3)) {
      if (el === document.body || el === root) return false;
      const style = getComputedStyle(el);
      const opacity = Number(style.opacity);
      if (!opacity || el === strip) continue;
      const at = el.getBoundingClientRect();
      const url = /url\("([^"]+)"\)/.exec(style.backgroundImage)?.[1];
      const source: Source | null =
        el instanceof HTMLImageElement || el instanceof HTMLCanvasElement
          ? el
          : url
            ? picture(url)
            : null;
      const wide = at.left <= box.left + 4 && at.right >= box.right - 4;
      const colour = source && pixel(source, at, "", at.left + at.width / 2, at.bottom - 3);
      if (source && wide && opacity > 0.9 && colour && colour[3] > 0.95) {
        const w = source instanceof HTMLImageElement ? source.naturalWidth : source.width;
        const h = source instanceof HTMLImageElement ? source.naturalHeight : source.height;
        const fit = source === el ? style.objectFit : style.backgroundSize;
        const scale = fit === "cover" ? Math.max(at.width / w, at.height / h) : null;
        const x0 = partAt(at.width, w, scale, box.left - at.left);
        const x1 = partAt(at.width, w, scale, box.right - at.left);
        const edge = partAt(at.height, h, scale, box.bottom - at.top);
        const tall = partAt(at.height, h, scale, box.bottom - at.top + high) - edge;
        out.save();
        if (edge + tall <= h)
          out.drawImage(source, x0, edge, x1 - x0, tall, 0, 0, strip.width, strip.height);
        else {
          out.translate(0, strip.height);
          out.scale(1, -1);
          out.drawImage(source, x0, edge - tall, x1 - x0, tall, 0, 0, strip.width, strip.height);
        }
        out.restore();
        if (seen > 0.02) {
          // (a veil over the whole screen lies over this too)
          out.fillStyle = `rgba(${over.map((v) => Math.round(v / seen)).join(",")},${seen})`;
          out.fillRect(0, 0, strip.width, strip.height);
        }
        return true;
      }
      for (const c of [colour && wide ? null : colour, rgba(style.backgroundColor)]) {
        if (!c) continue;
        const a = c[3] * opacity * (1 - seen);
        for (let k = 0; k < 3; k++) over[k]! += c[k]! * a;
        seen += a;
      }
      if (seen > 0.8) return false;
    }
    return false;
  };

  /** Everything that lies on this point, from the front to the back, mixed as the eye sees it. */
  const colourAt = (x: number, y: number): Rgba => {
    const sum = [0, 0, 0];
    let seen = 0;
    const lay = (c: Rgba | null, opacity: number) => {
      if (!c) return;
      const a = c[3] * opacity * (1 - seen);
      for (let k = 0; k < 3; k++) sum[k]! += c[k]! * a;
      seen += a;
    };
    for (const el of document.elementsFromPoint(x, y)) {
      if (seen > 0.97 || el === document.body || el === root) break;
      const style = getComputedStyle(el);
      const opacity = Number(style.opacity);
      if (!opacity || el === strip) continue;
      const box = el.getBoundingClientRect();
      if (el instanceof HTMLImageElement || el instanceof HTMLCanvasElement)
        lay(pixel(el, box, style.objectFit, x, y), opacity);
      const image = style.backgroundImage;
      const url = /url\("([^"]+)"\)/.exec(image)?.[1];
      const im = url ? picture(url) : null;
      if (im) lay(pixel(im, box, style.backgroundSize, x, y), opacity);
      else if (image.includes("gradient")) {
        // (its last colour is the one at the bottom)
        const colours = image.match(/rgba?\([^)]+\)/g);
        lay(colours ? rgba(colours[colours.length - 1]!) : null, opacity);
      }
      lay(rgba(style.backgroundColor), opacity);
    }
    return [sum[0]!, sum[1]!, sum[2]!, seen];
  };

  let last = "";
  const paint = () => {
    const shell = document.querySelector(".kc-shell") ?? document.getElementById("boot-splash");
    if (!shell) return;
    const box = shell.getBoundingClientRect();
    if (box.width < 10 || box.height < 10) return;
    const row: Rgba[] = [];
    const high = strip.getBoundingClientRect().height;
    let picked = false;
    const width = Math.min(480, Math.round(box.width));
    const height = Math.max(1, Math.round((high * width) / box.width));
    // (setting a canvas's size empties it)
    if (strip.width !== width) strip.width = width;
    if (strip.height !== height) strip.height = height;
    // (the painted rooms let taps through, so the browser would not find them: for this one look everything can be found)
    root.classList.add("kc-under-bar-look");
    try {
      for (let i = 0; i < N; i++)
        row.push(colourAt(box.left + ((i + 0.5) / N) * box.width, box.bottom - 3));
      picked = high > 4 && goOn(box, high);
    } finally {
      root.classList.remove("kc-under-bar-look");
    }
    const known = row.filter((c) => c[3] > 0.6);
    if (known.length < N / 2) return; // (a screen that is still loading keeps the last colours)
    const middle = [0, 1, 2].map((k) =>
      Math.round(known.map((c) => c[k]! / c[3]).sort((a, b) => a - b)[known.length >> 1]!),
    );
    if (!picked) {
      const across = out.createLinearGradient(0, 0, strip.width, 0);
      row.forEach((c, i) => {
        // (a hand or a figure that stands at the edge does not run on under the bar)
        const own = [0, 1, 2].map((k) => Math.round(c[k]! / (c[3] || 1)));
        const near = own.every((v, k) => Math.abs(v - middle[k]!) < 46);
        const [r, g, b] = c[3] > 0.6 && near ? own : middle;
        across.addColorStop((i + 0.5) / N, `rgb(${r},${g},${b})`);
      });
      out.fillStyle = across;
      out.fillRect(0, 0, strip.width, strip.height);
    }
    const flat = `rgb(${middle.join(",")})`;
    if (flat === last) return;
    last = flat;
    root.style.backgroundColor = flat;
    document.body.style.backgroundColor = flat;
  };

  // never while a finger is down: a cut or a drag has the phone to itself
  let down = false;
  addEventListener("pointerdown", () => (down = true), { capture: true, passive: true });
  for (const up of ["pointerup", "pointercancel"] as const)
    addEventListener(up, () => (down = false), { capture: true, passive: true });
  const again = () => {
    if (!down)
      try {
        paint();
      } catch {
        // looks only
      }
    setTimeout(() => requestAnimationFrame(again), EVERY_MS);
  };
  again();
}
