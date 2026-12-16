import { useLayoutEffect, type RefObject } from "react";

/**
 * A wide-window card that must fit the room it stands in, whole, in one frame (developer 2026-12-16, the Served card on a 890 x 500 test-suite frame: its cash line was
 * cut off and it scrolled). The element is measured at its natural size (an `offsetHeight` ignores transforms, so the scale never feeds back) and its parent's height
 * minus `reserve` px (the hat and the close button that stand outside the card) decides the scale, written as the CSS variable `--fit` (1 when it already fits). The CSS
 * of the card turns it into `scale(var(--fit, 1))`; the card's own `max-height` and `overflow` must be off while it is active. `active` false removes it.
 * The shrink stops at `floor` (a buttons-still-tappable size: 48 px x 0.85 = 41 px, over the 40 px the aspect test (A3) holds every button to): a window too short for that keeps the card at the floor and lets it scroll inside the room
 * (`data-fit-scroll`, `--fit-max` = the card's height in its own, unscaled px), which no scrollbar shows.
 */
export function useFitScale(
  ref: RefObject<HTMLElement | null>,
  active: boolean,
  reserve = 56,
  floor = 0.85,
) {
  useLayoutEffect(() => {
    const el = ref.current;
    const host = el?.parentElement;
    if (!el || !host) return;
    if (!active) {
      el.style.removeProperty("--fit");
      el.style.removeProperty("--fit-max");
      el.removeAttribute("data-fit-scroll");
      return;
    }
    const measure = () => {
      el.style.setProperty("--fit-max", "none"); // measure the card at its natural height, whatever the last pass decided
      const natural = el.offsetHeight;
      if (!natural || !host.clientHeight) {
        el.style.removeProperty("--fit-max");
        return;
      }
      const room = host.clientHeight - reserve;
      const raw = Math.floor((room / natural) * 100) / 100;
      if (raw >= floor) {
        el.style.setProperty("--fit", String(Math.min(1, raw)));
        el.style.removeProperty("--fit-max");
        el.removeAttribute("data-fit-scroll");
      } else {
        // too short to shrink further: the floor, and the card scrolls inside the room (kept at its unscaled px)
        el.setAttribute("data-fit-scroll", "");
        el.style.setProperty("--fit", String(floor));
        el.style.setProperty("--fit-max", `${Math.floor(room / floor)}px`);
      }
    };
    // measured on an animation frame, never inside the observer callback: changing the card's max-height there would raise the browser's "ResizeObserver loop" warning
    let frame = 0;
    const later = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    const ro = new ResizeObserver(later);
    ro.observe(el);
    ro.observe(host);
    measure();
    void document.fonts?.ready.then(later);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
    };
  }, [ref, active, reserve, floor]);
}
