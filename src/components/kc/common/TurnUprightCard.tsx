import { ToonDialog, ToonDlgButton } from "../toon/ToonDialog";
/** The "turn your phone upright" card (see `useTurnUpright`). Covers the whole game it sits in. */
export function TurnUprightCard({
  game,
  onPlayAnyway,
  onLeave,
  testId,
}: {
  game: string;
  onPlayAnyway: () => void;
  onLeave: () => void;
  testId: string;
}) {
  return (
    <div
      className="absolute inset-0 z-40 flex overflow-y-auto overscroll-contain bg-[#2b1a10]/90 p-3"
      data-testid={testId}
      role="dialog"
      aria-label={`${game}: turn your phone upright`}
    >
      <ToonDialog
        inline
        title="Turn your phone upright"
        emblem="t-tickets"
        maxWidth={460}
        className="m-auto"
      >
        <p className="td-note !text-[15px]">
          {game} is drawn for a tall screen and is easiest to play held upright.
        </p>
        <div className="td-buttons">
          <ToonDlgButton look="green" onClick={onLeave} testId={`${testId}-leave`}>
            Leave
          </ToonDlgButton>
          <ToonDlgButton look="cream" onClick={onPlayAnyway} testId={`${testId}-anyway`}>
            Play anyway
          </ToonDlgButton>
        </div>
      </ToonDialog>
    </div>
  );
}
