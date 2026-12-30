import type { SaveData } from "@/game/SaveManager";
import {
  dailyGiftAmount,
  dailyGiftDue,
  dailyGiftTakenToday,
  AD_BONUSES_FROM_LEVEL,
} from "@/game/ads/adBonuses";
import { GIFT_STREAK, giftStreakState } from "@/game/daily/giftStreak";
import { toonArt } from "./toon/Toon";
import { hudUrl } from "./hudArt";
import { useToday } from "./useToday";
import { formatUsd } from "@/game/money";
import { cn } from "@/lib/utils";

/**
 * DAILY_GIFT_CARD — Phase 5 (B3/B4/B11, developer 2026-10-21): the daily
 * gift, always visible on the Kitchen screen. It shows whether today's gift
 * is ready (and how much) or already taken, and the gift streak's week —
 * seven days, the Day 3 ($100) and Day 7 ($300) rewards marked. Tapping a
 * ready gift opens the SAME gift sheet the game already had (App's
 * openDailyGift → AdBonusSheet), so there is still exactly one place a gift
 * is taken. The streak counts days in a row the gift was taken
 * (daily/giftStreak.ts); after a missed day it says a new streak starts —
 * nothing earned is lost. Hidden before the gift exists (Level 3).
 * The look (developer 2026-12-30, their mock-up): a cream card in a gold frame, the seven days as coins on a string, a stack of coins on Day 3 and a star on Day 7.
 */
export function DailyGiftCard({
  save,
  levelNumber,
  onOpen,
}: {
  save: SaveData;
  levelNumber: number;
  onOpen: () => void;
}) {
  const today = useToday();
  if (levelNumber < AD_BONUSES_FROM_LEVEL) return null;
  const now = new Date();
  // `today` re-renders the card when the day turns; the reads use the same moment.
  void today;
  const due = dailyGiftDue(save, levelNumber, now);
  const taken = dailyGiftTakenToday(save, now);
  const s = giftStreakState(save, now);
  const rewardToday = !taken ? GIFT_STREAK.REWARDS[s.todayDay] : undefined;
  const ready = due > 0;

  return (
    <button
      type="button"
      onClick={ready ? onOpen : undefined}
      aria-disabled={!ready}
      data-testid="kitchen-gift"
      data-state={ready ? "ready" : "taken"}
      data-day={s.todayDay}
      data-done={s.done}
      className={cn(
        "kc-gift relative w-[176px] max-w-full px-2.5 py-1 text-left landx:w-[300px] landx:px-4 landx:pb-3 landx:pt-2.5",
        ready ? "press kc-gift--ready" : "cursor-default",
      )}
    >
      <img
        src={hudUrl("twig")}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="pointer-events-none absolute right-3 top-4 hidden w-[36px] rotate-[8deg] landx:block"
      />
      <span className="flex items-center gap-1.5 landx:block landx:pl-[84px] landx:pr-[34px] landx:text-center">
        <img
          src={hudUrl("gift")}
          alt=""
          aria-hidden="true"
          draggable={false}
          className="h-[28px] w-[36px] shrink-0 object-contain landx:absolute landx:-left-1 landx:-top-4 landx:h-[82px] landx:w-[104px]"
        />
        <span className="min-w-0 flex-1">
          <span className="block font-display text-[14px] leading-none text-[#4a2008] landx:border-b-2 landx:border-[#d9a54a]/60 landx:pb-1 landx:text-[24px]">
            Daily Gift
          </span>
          <span
            className={cn(
              "block truncate font-display text-[13px] leading-tight landx:mt-1 landx:text-[16px]",
              ready || taken ? "text-[#1f6a1f]" : "text-[#6b4a22]",
            )}
            data-testid="kitchen-gift-status"
          >
            {ready
              ? `${formatUsd(due)} · Take ›`
              : taken
                ? "✓ Taken today"
                : formatUsd(dailyGiftAmount(levelNumber))}
          </span>
        </span>
      </span>
      {/* The streak's week as seven coins: days done, today, and the two rewards. */}
      {/* Hidden on a short screen (320 x 568): the line below still says which day it is. */}
      <span
        className="kc-gift-week mt-1 flex items-center justify-between gap-[3px] [@media(max-height:600px)]:hidden landx:mt-3"
        aria-hidden="true"
      >
        {Array.from({ length: GIFT_STREAK.CYCLE }, (_, i) => {
          const day = i + 1;
          const done = day <= s.done;
          const isToday = day === s.todayDay && !taken;
          const reward = GIFT_STREAK.REWARDS[day];
          return (
            <span
              key={day}
              data-gift-day={day}
              data-gift-done={done}
              className={cn(
                "kc-gift-day relative grid aspect-square w-full max-w-[20px] place-items-center rounded-full font-display text-[11px] leading-none landx:max-w-[32px] landx:text-[15px]",
                done ? "kc-gift-day--done" : isToday ? "kc-gift-day--today" : "",
                reward && "kc-gift-day--prize",
              )}
            >
              {reward ? (
                <>
                  <b className="absolute -top-[13px] hidden font-normal text-[#4a2008] landx:block">
                    {day}
                  </b>
                  <img
                    src={day === 7 ? toonArt("star-gold") : toonArt("coins-3")}
                    alt=""
                    draggable={false}
                    className="h-[13px] w-[13px] landx:h-[21px] landx:w-[21px]"
                  />
                </>
              ) : (
                day
              )}
              {done ? (
                <img
                  src={toonArt("tick")}
                  alt=""
                  draggable={false}
                  className="absolute -bottom-[5px] -right-[4px] hidden h-[16px] w-[16px] landx:block"
                />
              ) : null}
            </span>
          );
        })}
      </span>
      <span
        className="mt-0.5 block font-ui text-[11px] font-extrabold leading-tight text-[#6b3a14] landx:mt-2 landx:text-center landx:text-[13px]"
        data-testid="kitchen-gift-line"
      >
        {s.restarted
          ? "Welcome back! A new streak starts today."
          : !taken
            ? rewardToday
              ? `Day ${s.todayDay} today: +${formatUsd(rewardToday)}`
              : s.next
                ? `Day ${s.todayDay} today · Day ${s.next.day}: +${formatUsd(s.next.amount)}`
                : `Day ${s.todayDay} today`
            : s.next
              ? `Day ${s.done}/7 · Day ${s.next.day}: +${formatUsd(s.next.amount)}`
              : "Week complete! A new week starts tomorrow."}
      </span>
    </button>
  );
}
