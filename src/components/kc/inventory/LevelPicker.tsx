import { useEscapeClose } from "../common/useEscapeClose";
import { useEffect, useRef } from "react";
import { toonArt } from "../toon/Toon";
import { ToonDialog } from "../toon/ToonDialog";

export type PickerTile = {
  /** The level the tile plays. */
  id: number;
  open: boolean;
  /** The round being played now. */
  current: boolean;
  title: string;
  /** A short second line under the title. */
  sub?: string | undefined;
  /** The picture of an open tile (a locked one shows a lock). */
  picture?: string | undefined;
  /** A small chip across the tile's top ("Playing", "Newest"): says where the player is without reading every number (developer 2026-12-15). */
  tag?: string | undefined;
};

/**
 * The level picker of the free-play mini-games (developer 2026-11-26): a sheet over the game with every level as a tile. An open one plays; a locked one says what opens it. The grid fills
 * whatever width it has (three columns on a small phone, many on a wide window) and starts at the round being played. The round waits behind it.
 */
export function LevelPicker({
  title,
  line,
  tiles,
  testId,
  now,
  onPick,
  onClose,
}: {
  /** Where the player is, in one line ("You are on Level 22"); shown above the tiles with the key to the colours. */
  now?: string | undefined;
  title: string;
  /** One short line under the title, such as how many are open. */
  line: string;
  tiles: readonly PickerTile[];
  testId: string;
  onPick: (id: number) => void;
  onClose: () => void;
}) {
  useEscapeClose(onClose);
  const currentRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: "center" });
    currentRef.current?.focus({ preventScroll: true });
  }, []);
  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center bg-[#321d13]/70 p-2 min-[400px]:p-4"
      data-testid={testId}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-full w-full max-w-[860px]"
      >
        <ToonDialog
          inline
          title={title}
          maxWidth={860}
          className="td-sheet"
          onClose={onClose}
          closeTestId={`${testId}-close`}
        >
          <p className="td-note !mt-0" data-testid={`${testId}-line`}>
            {line}
          </p>
          {now ? (
            <div data-testid={`${testId}-now`}>
              <p className="td-pill !mt-1.5 !px-3 !text-[14px]">
                <span className="td-pill-text">{now}</span>
              </p>
              <p className="td-legend">
                <span>
                  <i aria-hidden="true" /> playing
                </span>
                <span>
                  <img src={toonArt("unlock")} alt="" aria-hidden="true" draggable={false} /> open
                </span>
                <span>
                  <img src={toonArt("lock")} alt="" aria-hidden="true" draggable={false} /> locked
                </span>
              </p>
            </div>
          ) : null}
          <ul className="td-scroll grid grid-cols-[repeat(auto-fill,minmax(88px,1fr))] gap-2 [-webkit-overflow-scrolling:touch]">
            {tiles.map((t) => (
              <li key={t.id} className="flex">
                <button
                  ref={t.current ? currentRef : undefined}
                  type="button"
                  disabled={!t.open}
                  onClick={() => onPick(t.id)}
                  data-testid={`${testId}-tile-${t.id}`}
                  data-open={t.open || undefined}
                  aria-current={t.current || undefined}
                  aria-label={`${t.title}${t.sub ? `, ${t.sub}` : ""}${t.open ? "" : ", locked"}`}
                  className={`flex min-h-[72px] w-full flex-col items-center justify-center gap-0.5 rounded-2xl border-[3px] px-1 py-1.5 text-center ${
                    t.current
                      ? "border-[#3f9a2e] bg-[#eaf6dc] shadow-[0_0_0_2px_rgba(63,122,46,.35),0_3px_0_#2f6a1f]"
                      : t.open
                        ? "border-[#e0b660] bg-[linear-gradient(#fbf0d2,#fbeecb)] shadow-[0_3px_0_#c99a40] active:translate-y-[2px] active:shadow-none"
                        : "cursor-default border-[#dccdb0] bg-[#efe3cb] text-[#8a7357]"
                  }`}
                >
                  {t.tag ? (
                    <span
                      data-testid={`${testId}-tag-${t.id}`}
                      className={`block rounded-full px-1.5 font-display text-[10px] uppercase leading-[14px] tracking-wide ${t.current ? "bg-[#3f9a2e] text-white" : "bg-[#e6b34a] text-[#4a2a10]"}`}
                    >
                      {t.tag}
                    </span>
                  ) : null}
                  {t.picture ? (
                    t.open ? (
                      <img
                        src={t.picture}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        draggable={false}
                        className="h-[62px] w-[62px] object-contain"
                      />
                    ) : (
                      <span aria-hidden="true" className="grid h-[62px] place-items-center">
                        <img
                          src={toonArt("lock")}
                          alt=""
                          draggable={false}
                          className="h-9 w-9 object-contain"
                        />
                      </span>
                    )
                  ) : null}
                  <span
                    className={`flex max-w-full items-center justify-center gap-1 font-display leading-tight ${t.picture ? "text-[13px]" : "text-[20px]"}`}
                  >
                    {t.picture || t.open ? null : (
                      <img
                        src={toonArt("lock")}
                        alt=""
                        aria-hidden="true"
                        draggable={false}
                        className="h-5 w-5 object-contain"
                      />
                    )}
                    {t.title}
                  </span>
                  {t.sub ? (
                    <span className="block text-[11px] font-bold leading-tight opacity-80">
                      {t.sub}
                    </span>
                  ) : null}
                </button>
              </li>
            ))}
          </ul>
        </ToonDialog>
      </div>
    </div>
  );
}
