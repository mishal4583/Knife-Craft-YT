/**
 * A ROOM NEVER SHOWS ITS THINGS BEFORE ITSELF (bug document 2026-12-29, issue 6: "the dirt loads first and then after few seconds only the background kitchen image loads. Everything needs to
 * load together. Verify this is fixed in all the screens").
 *
 * The one rule for every screen, mini-game and room that opens over a screen: when something appears whose own big picture (a room, a board, a backdrop: at least `BIG` of the window) is
 * still on its way, a curtain in the game's own brown hangs over the window until that picture is loaded and decoded, and the smaller pictures that belong to it have had their moment too.
 * Then everything is there at once. After a short while the curtain says so with the game's logo (which the loading screen fetched already).
 *
 *  - It looks at what is really on the page, so a new screen or game needs nothing of its own. (ScreenReveal.tsx hangs the same curtain while a section waits for its smaller banners.)
 *  - It never traps the player: a picture that fails counts as there, the wait ends after `MAX_MS`, and taps go through it as before.
 *  - A picture that is already here (fetched ahead by preloadArt.ts, the normal case) never raises it.
 *  - What shows a waiting picture of its own (the dining room's blurred copy, the loading screen) says so with `data-own-wait`.
 * Test: tools/e2e/scenefirst.mjs (every screen, every picture held back).
 */
const BIG = 0.42;
/** The longest the curtain waits for a room's picture, and for the smaller pictures in it. */
const MAX_MS = 8000;
const SMALL_MS = 2500;
const LOGO_AFTER_MS = 350;

/** Backgrounds from the stylesheets that are known to be here. */
const here = new Set<string>();

function isBig(el: Element): boolean {
  const r = el.getBoundingClientRect();
  const [w, h] = [window.innerWidth, window.innerHeight];
  const seenW = Math.min(r.right, w) - Math.max(r.left, 0);
  const seenH = Math.min(r.bottom, h) - Math.max(r.top, 0);
  return seenW > 0 && seenH > 0 && seenW * seenH >= BIG * w * h;
}

/** The picture an element is painted with, if it is not here yet. */
function missing(el: Element): HTMLImageElement | null {
  if (el instanceof HTMLImageElement) return el.complete || !el.src ? null : el;
  const url = /url\("([^"]+)"\)/.exec(getComputedStyle(el).backgroundImage)?.[1];
  if (!url || url.startsWith("data:") || here.has(url)) return null;
  const im = new Image();
  im.src = url;
  if (im.complete) {
    here.add(url);
    return null;
  }
  im.addEventListener("load", () => here.add(url), { once: true });
  return im;
}

const arrived = async (im: HTMLImageElement): Promise<void> => {
  if (!im.complete)
    await new Promise<void>((done) => {
      im.addEventListener("load", () => done(), { once: true });
      im.addEventListener("error", () => done(), { once: true });
    });
  await im.decode().catch(() => undefined);
};
const after = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

/** Everybody who asked for the curtain (a section that waits for its banners, ScreenReveal.tsx): it stays while one of them holds it. */
const holds = new Set<Promise<void>>();
let wake: (() => void) | null = null;

/** Hangs the curtain until the function it gives back is called (8 s at most). */
export function holdCurtain(): () => void {
  let done = () => {};
  const hold = new Promise<void>((r) => (done = r));
  holds.add(hold);
  wake?.();
  return () => {
    holds.delete(hold);
    done();
  };
}

/** Pictures the page does not show yet (a game that draws on a canvas, a board that adds its backdrop once it is here): the curtain hangs until they have come or failed. */
export function curtainFor(pictures: readonly HTMLImageElement[]): void {
  const coming = pictures.filter((im) => !im.complete);
  if (coming.length) void Promise.all(coming.map(arrived)).then(holdCurtain());
}

export function startSceneCurtain(): void {
  const wanted = new Set<HTMLImageElement>();
  let curtain: HTMLElement | null = null;
  let since = 0;

  const raise = () => {
    if (curtain?.isConnected) return;
    const shell = document.querySelector(".kc-shell");
    if (!shell) return;
    curtain = document.createElement("div");
    curtain.className = "kc-curtain";
    curtain.dataset["testid"] = "scene-curtain";
    curtain.setAttribute("role", "status");
    curtain.setAttribute("aria-label", "Loading");
    shell.append(curtain);
    since = performance.now();
    const mine = curtain;
    window.setTimeout(() => {
      if (!mine.isConnected || mine.classList.contains("kc-curtain-up")) return;
      const logo = new Image();
      logo.src = `${import.meta.env.BASE_URL}loading/logo.webp`;
      logo.alt = "";
      logo.draggable = false;
      mine.append(logo);
    }, LOGO_AFTER_MS);
  };
  const lift = () => {
    const mine = curtain;
    curtain = null;
    if (!mine) return;
    mine.classList.add("kc-curtain-up");
    window.setTimeout(() => mine.remove(), 260);
  };
  /** The curtain hangs: wait for the rooms, then (briefly) for the small things in view. */
  const wait = async () => {
    const left = () => Math.max(0, since + MAX_MS - performance.now());
    while (wanted.size + holds.size && left() > 0) {
      const now = [...wanted];
      await Promise.race([Promise.all([...now.map(arrived), ...holds]), after(left())]);
      now.forEach((im) => wanted.delete(im));
    }
    wanted.clear();
    const small = [...document.querySelectorAll<HTMLImageElement>(".kc-shell img, body > * img")]
      .filter((im) => !im.complete && im.loading !== "lazy")
      .filter((im) => !im.closest(".kc-curtain"));
    if (small.length)
      await Promise.race([Promise.all(small.map(arrived)), after(Math.min(SMALL_MS, left()))]);
    // (one frame, so that the pictures are painted under it)
    requestAnimationFrame(() =>
      requestAnimationFrame(() => (wanted.size + holds.size && left() > 0 ? void wait() : lift())),
    );
  };

  const hang = () => {
    if (curtain) return;
    raise();
    if (curtain) void wait();
    else wanted.clear();
  };
  wake = () => {
    if (!document.getElementById("boot-splash")) hang();
  };

  const look = (node: Element) => {
    if (node.closest("[data-own-wait], #boot-splash, .kc-curtain") || !isBig(node)) return;
    for (const el of [node, ...node.querySelectorAll("*")]) {
      if (!isBig(el) || el.closest("[data-own-wait]")) continue;
      const im = missing(el);
      if (im) wanted.add(im);
    }
  };
  // (called before the browser paints: what is held back was never seen)
  new MutationObserver((changes) => {
    if (document.getElementById("boot-splash")) return;
    for (const c of changes)
      for (const n of c.addedNodes) if (n instanceof HTMLElement && n.isConnected) look(n);
    if (wanted.size) hang();
  }).observe(document.body, { childList: true, subtree: true });
}
