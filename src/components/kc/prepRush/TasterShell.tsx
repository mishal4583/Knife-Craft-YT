/**
 * The Quick Cut taster's SHELL (developer 2026-12-12, "Quick Cut first"; retention/first-minute plan): what a brand-new player sees while the belt's code (Phaser, about 1.2 MB) is still arriving.
 * Plain React and CSS, no Phaser, so it paints with the first screen's code at once, in the same colours and with the same coach hand as the real screen; the belt then appears under it.
 * It is not interactive (nothing to press), so the platform's "game ready" waits for the belt (PrepRush sends it when the scene is ready).
 */
export function TasterShell() {
  return (
    <div
      className="relative h-full w-full overflow-hidden bg-[linear-gradient(180deg,#f3e3c4,#e6cc9f)]"
      data-testid="taster-shell"
    >
      <div className="pointer-events-none absolute inset-x-0 top-[38%] z-20 flex flex-col items-center">
        <span className="kc-coach-swipe text-[56px] leading-none" aria-hidden>
          👆
        </span>
        <p className="mt-2 rounded-full bg-ivory/90 px-3 py-1 font-ui text-[14px] font-extrabold text-walnut-dark shadow-soft">
          Swipe through the food!
        </p>
      </div>
    </div>
  );
}
