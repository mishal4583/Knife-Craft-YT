import { useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";
import type { SaveData } from "@/game/SaveManager";
import {
  MAX_PINS,
  SAUCES,
  isMade,
  isMastered,
  isSauceStationOpen,
  madeCount,
  masteredCount,
  pinsOf,
  roundsLeft,
} from "@/game/business/sauceStation";
import { Art, Plaque } from "@/components/kc/inventory/sort/SortParts";
import { KButton } from "../common/primitives";
import { useLandscape } from "../game/layoutMode";
import { toonArt } from "../toon/Toon";
import { sauceUrl, useSauceArt } from "./sauceArt";
import { SauceIcon, Sprite } from "./SauceParts";

/**
 * The two painted cabinets (scripts/make-bugs2-art.py `shelf`): the picture's size, the middle of the first cubby, the step to the next column and row, the board a bottle stands on
 * (the top of the brass plate) and the size of a cubby. All in pixels of the picture.
 */
const CABINET = {
  wide: { w: 1091, h: 982, cols: 6, x: 197, dx: 139.6, y: 276, dy: 163.7, cw: 130, ch: 160 },
  tall: { w: 988, h: 1475, cols: 4, x: 222, dx: 181.5, y: 312, dy: 180.2, cw: 164, ch: 168 },
} as const;

/** The two rooms: the picture's shape and the share of its height where the wooden floor begins. */
const ROOM = {
  wide: { ratio: 16 / 9, floor: 0.864 },
  tall: { ratio: 9 / 16, floor: 0.72 },
} as const;

/**
 * THE SAUCE SHELF (developer 2026-11-08): the collection of the 24 sauces. A sauce stands in colour on the shelf once the player has made it; one that is unlocked but not made is a
 * grey bottle; one not unlocked yet is a jar with a padlock (no level number: the level system is hidden, scripts/service-loop-qa.mts U1). Also the Saucier pins. Read-only: it never
 * changes the save. RULE CHANGE (developer 2026-12-29, bug list 2, 5, their mock-up): a cabinet in a painted kitchen; "Done" leaves to where the player came from, and "Make a
 * sauce" is there only while a sauce can be made now. It stands ON THE FLOOR (developer 2026-12-30): the room is moved and sized so that its floor begins just behind the cabinet's feet.
 */
export function SauceShelf({
  save,
  playerLevel,
  onPlay,
  onExit,
}: {
  save: SaveData;
  playerLevel: number;
  onPlay: () => void;
  onExit: () => void;
}) {
  const wide = useLandscape();
  const form = wide ? "wide" : "tall";
  const c = CABINET[form];
  const room = ROOM[form];
  useSauceArt(`shelf-backdrop-${form}`); // (the curtain waits for the room and its cabinet)
  useSauceArt(`shelf-cabinet-${form}`);
  const [pick, setPick] = useState<number | null>(null);
  const station = isSauceStationOpen(playerLevel);
  const canMake = station && roundsLeft(save, playerLevel) > 0;
  const sel = pick !== null ? SAUCES[pick]! : null;
  const pc = (v: number, of: number) => `${(v / of) * 100}%`;
  return (
    <div
      className="absolute inset-0 z-[100] select-none overflow-hidden bg-[#3a2314]"
      style={{ containerType: "size" }}
      data-testid="sauce-shelf"
      data-mastered={madeCount(save)}
    >
      <div
        className="absolute inset-0"
        style={
          {
            // the feet stay clear of the buttons; on a very short screen they stand behind them, the cubbies (48 px to tap) never do
            "--cab-h": wide
              ? "min(calc((100cqh - 96px) / 0.755), 88cqh, 104cqw, max(370px, calc(100cqh - min(8cqh, 44px) - 88px)))"
              : `min(calc((100cqh - 186px) / 0.86), ${(96 * c.h) / c.w}cqw, max(432px, calc(100cqh - 226px)))`,
            "--cab-top": wide
              ? "min(8cqh, 44px)"
              : "max(58px, calc(58px + (100cqh - 226px - var(--cab-h)) * 0.5))",
            "--floor": "calc(var(--cab-top) + var(--cab-h) * 0.965)",
            "--room-h": `max(calc(var(--floor) / ${room.floor}), calc((100cqh - var(--floor)) / ${(1 - room.floor).toFixed(3)}), ${100 / room.ratio}cqw)`,
          } as CSSProperties
        }
      >
        <div
          className="absolute left-1/2 -translate-x-1/2 bg-[length:100%_100%]"
          style={{
            height: "var(--room-h)",
            aspectRatio: room.ratio,
            top: `calc(var(--floor) - var(--room-h) * ${room.floor})`,
            backgroundImage: `url(${sauceUrl(`shelf-backdrop-${form}`)})`,
          }}
          data-testid="sauce-shelf-room"
          data-floor={room.floor}
        />
        {/* its shadow on the floor, under the feet */}
        <div
          className="absolute left-1/2 -translate-x-1/2 rounded-[8px] bg-[linear-gradient(rgba(38,14,3,0.85)_45%,rgba(38,14,3,0.35))] blur-[4px]"
          style={{
            height: "calc(var(--cab-h) * 0.034)",
            width: `calc(var(--cab-h) * ${((c.w / c.h) * (wide ? 0.9 : 0.89)).toFixed(3)})`,
            top: "calc(var(--cab-top) + var(--cab-h) * 0.98)",
          }}
        />
        <div
          className="absolute left-1/2 -translate-x-1/2 bg-[length:100%_100%] drop-shadow-[0_4px_10px_rgba(60,30,8,0.45)]"
          style={{
            height: "var(--cab-h)",
            top: "var(--cab-top)",
            aspectRatio: `${c.w} / ${c.h}`,
            backgroundImage: `url(${sauceUrl(`shelf-cabinet-${form}`)})`,
          }}
          data-testid="sauce-shelf-board"
        >
          {SAUCES.map((s, i) => {
            const open = station && playerLevel >= s.unlock;
            const made = isMade(save, s.id);
            const got = isMastered(save, s.id);
            return (
              <button
                key={s.id}
                type="button"
                data-testid={`sauce-slot-${s.id}`}
                data-state={got ? "mastered" : made ? "made" : open ? "open" : "locked"}
                onClick={() => setPick(i)}
                aria-label={`${s.name}: ${got ? "mastered" : made ? "made, not mastered yet" : open ? "not made yet" : "locked, keep cooking to unlock it"}`}
                className={cn(
                  "press absolute flex -translate-x-1/2 justify-center rounded-t-[40%] rounded-b-lg",
                  pick === i && "bg-[#ffd25a]/30 ring-2 ring-[#ffd25a]",
                )}
                style={{
                  left: pc(c.x + (i % c.cols) * c.dx, c.w),
                  top: pc(c.y - c.ch * 0.8 + Math.floor(i / c.cols) * c.dy, c.h),
                  width: pc(c.cw, c.w),
                  height: pc(c.ch, c.h),
                }}
              >
                {/* it stands on the cubby's board, over the brass plate */}
                <span className="absolute inset-x-0 bottom-[20%] top-[8%] flex items-end justify-center">
                  {open ? (
                    <SauceIcon index={i} emoji={s.icon} grey={!made} stand />
                  ) : (
                    <img
                      src={sauceUrl("shelf-locked")}
                      alt=""
                      draggable={false}
                      className="h-[92%] w-auto"
                    />
                  )}
                </span>
                {got ? (
                  <Sprite
                    sheet="mastered"
                    index={0}
                    className="absolute right-0 top-0 h-[38%]"
                    style={{ aspectRatio: "0.78" }}
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      <div className="absolute inset-x-0 top-0 flex items-start justify-between px-3 pt-2">
        <button
          type="button"
          onClick={onExit}
          aria-label="Back"
          data-testid="sauce-shelf-back"
          className="relative grid h-12 w-12 shrink-0 place-items-center rounded-full bg-walnut text-[18px] text-gold"
        >
          <Art name="hud-round" className="absolute inset-0 h-full w-full object-fill" />
          <span className="relative">←</span>
        </button>
        <h2
          className="absolute left-1/2 top-1 aspect-[640/273] w-[clamp(134px,min(42cqw,40cqh),212px)] -translate-x-1/2 bg-[length:100%_100%] font-display text-[clamp(16px,min(5.2cqw,4.7cqh),25px)] leading-none text-[#fff3d6] [text-shadow:0_2px_2px_rgba(50,20,4,0.8)]"
          style={{ backgroundImage: `url(${sauceUrl("shelf-sign")})` }}
        >
          <span className="absolute inset-x-0 top-[62%] -translate-y-1/2 whitespace-nowrap text-center">
            Sauce Shelf
          </span>
        </h2>
        <Plaque
          testId="sauce-shelf-count"
          className="h-12 min-w-[84px] px-2 font-display text-[17px] tabular-nums text-ivory"
        >
          <SauceIcon index={0} emoji="" className="h-7" />
          {madeCount(save)}/{SAUCES.length}
        </Plaque>
      </div>

      <div
        className={cn(
          "absolute inset-x-0 bottom-0 mx-auto grid items-center gap-2 px-3 pb-3",
          wide
            ? "max-w-[1040px] grid-cols-[minmax(0,1fr)_minmax(0,auto)]"
            : "max-w-[560px] grid-cols-1",
        )}
      >
        <div
          className="toon-card flex min-h-12 rounded-2xl items-center justify-center gap-2 px-3 py-1 text-center font-ui"
          data-testid="sauce-shelf-info"
        >
          {sel ? (
            <>
              <SauceIcon
                index={pick!}
                emoji={sel.icon}
                grey={!isMade(save, sel.id)}
                className="h-9"
              />
              <p className="text-[14px] font-extrabold leading-tight text-walnut-dark">
                {sel.name}
                <span className="block text-[12.5px] font-bold text-walnut/90">
                  {isMastered(save, sel.id)
                    ? "Mastered with three stars"
                    : isMade(save, sel.id)
                      ? "Made. Three stars master it"
                      : station && playerLevel >= sel.unlock
                        ? "Make it once to put it on the shelf"
                        : "Locked. Keep cooking to unlock it"}
                </span>
              </p>
            </>
          ) : (
            <p className="flex flex-wrap items-center justify-center gap-x-2 text-[13.5px] font-bold text-walnut-dark">
              <span>
                {canMake || !station ? "Tap a bottle" : "A new sauce after your next level"}
              </span>
              <span className="inline-flex items-center gap-1">
                <img src={toonArt("medal")} alt="" className="h-6 w-6 object-contain" />
                {masteredCount(save)} mastered
              </span>
              <span className="inline-flex items-center gap-1">
                <Sprite sheet="pins" index={0} className="h-6" />
                {pinsOf(save)}/{MAX_PINS} pins
              </span>
            </p>
          )}
        </div>
        <div className="flex gap-2">
          {canMake ? (
            <>
              <KButton
                variant="cream"
                className="min-h-12 flex-1 px-5"
                onClick={onExit}
                data-testid="sauce-shelf-done"
              >
                Done
              </KButton>
              <KButton
                variant="green"
                className="min-h-12 flex-[2] whitespace-nowrap px-6"
                onClick={onPlay}
                data-testid="sauce-shelf-play"
              >
                Make a sauce
              </KButton>
            </>
          ) : (
            <KButton
              variant="green"
              className="min-h-12 min-w-[min(240px,100%)] flex-1 px-8"
              onClick={onExit}
              data-testid="sauce-shelf-done"
            >
              Done ✓
            </KButton>
          )}
        </div>
      </div>
    </div>
  );
}

export default SauceShelf;
