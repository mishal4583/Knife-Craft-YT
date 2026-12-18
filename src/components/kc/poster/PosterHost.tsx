import { Component, Suspense, useEffect, useRef, type ReactNode } from "react";
import type { PosterData } from "@/game/poster/posterData";
import { Poster } from "./lazyPoster";
import {
  offerPoster,
  resolvePoster,
  setPosterCalm,
  usePosterOffer,
  warmPoster,
  type PosterOffer,
} from "./posterBus";

/**
 * The one place a poster is drawn (mounted once in App, last, so it sits over the screen). A poster must never block the player: if its chunk cannot load or
 * it throws, it steps aside at once and the screen's own action carries on (a "tap" poster goes on to what was tapped).
 */
class PosterGuard extends Component<
  { offer: PosterOffer; children: ReactNode },
  { failed: boolean }
> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override componentDidCatch() {
    resolvePoster(this.props.offer.kind === "tap" ? "go" : "close");
  }
  override render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * `calm`: nothing else is on screen (App computes it from the overlays it owns), which a pushed poster needs. `unlock`: the unlock poster the Kitchen would
 * show now, if any (posterData.ts `unlockPoster`); it is offered a moment after the calm Kitchen appears and dropped if the moment passes. These two effects
 * live here, not in App, because App returns early while it loads (hooks must come before that).
 */
export function PosterHost({
  calm,
  unlock,
  onUnlockGo,
}: {
  calm: boolean;
  unlock: PosterData | null;
  /** The button of the unlock / next-up poster: `target` is the screen it names (posterData.ts `target`), undefined for the Festival's own. */
  onUnlockGo: (target: string | undefined) => void;
}) {
  const offer = usePosterOffer();
  const goRef = useRef(onUnlockGo);
  goRef.current = onUnlockGo;
  useEffect(() => {
    setPosterCalm(calm);
  }, [calm]);
  useEffect(() => {
    if (!unlock) return;
    warmPoster(unlock.hero.file);
    const t = window.setTimeout(() => {
      offerPoster({ data: unlock, kind: "push", onGo: () => goRef.current(unlock.target) });
    }, 1500);
    return () => window.clearTimeout(t);
    // the poster is identified by its id; the latest button callback is read through the ref
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unlock?.id]);
  if (!offer) return null;
  return (
    <PosterGuard key={offer.data.id} offer={offer}>
      <Suspense fallback={null}>
        <Poster
          data={offer.data}
          onGo={() => resolvePoster("go")}
          onClose={() => resolvePoster("close")}
        />
      </Suspense>
    </PosterGuard>
  );
}
