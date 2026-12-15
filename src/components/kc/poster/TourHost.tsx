import { Component, Suspense, type ReactNode } from "react";
import { CoachMarks } from "./lazyPoster";
import { closeTour, useTour } from "./tourBus";

/**
 * The one place a first-play tour is drawn (mounted once in App, over the game). Like the poster, a tour must never block the player: if its chunk cannot
 * load or it throws, it steps aside at once and the game carries on (and the pause the tour took is lifted).
 */
class TourGuard extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override componentDidCatch() {
    closeTour();
  }
  override render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function TourHost() {
  const tour = useTour();
  if (!tour) return null;
  return (
    <TourGuard key={tour.id}>
      <Suspense fallback={null}>
        <CoachMarks id={`tour-${tour.id}`} marks={tour.marks} onDone={closeTour} />
      </Suspense>
    </TourGuard>
  );
}
