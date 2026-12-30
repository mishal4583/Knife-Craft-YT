/**
 * ONE FINGER HOLDS ONE THING, from the touch to the lift. The listeners are on the window, so the thing may leave its button, be drawn elsewhere or be taken away while it is
 * held. `end`: `lost` when the browser took the finger away (a call, a system gesture): then nothing is dropped.
 */
export function holdPointer(
  e: { pointerId: number },
  on: { move: (e: PointerEvent) => void; end: (e: PointerEvent, lost: boolean) => void },
): () => void {
  const mine = (ev: PointerEvent) => ev.pointerId === e.pointerId;
  const move = (ev: PointerEvent) => {
    if (mine(ev)) on.move(ev);
  };
  const stop = () => {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", cancel);
  };
  const up = (ev: PointerEvent) => {
    if (!mine(ev)) return;
    stop();
    on.end(ev, false);
  };
  const cancel = (ev: PointerEvent) => {
    if (!mine(ev)) return;
    stop();
    on.end(ev, true);
  };
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", cancel);
  return stop;
}
