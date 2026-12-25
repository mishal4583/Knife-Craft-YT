import type { SaveData } from "@/game/SaveManager";
import {
  dailyGiftAmount,
  dailyGiftDue,
  dailyGiftTakenToday,
  AD_BONUSES_FROM_LEVEL,
} from "@/game/ads/adBonuses";
import { GIFT_STREAK, giftStreakState } from "@/game/daily/giftStreak";
import { toonArt } from "./toon/Toon";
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
        "kc-gift relative w-[176px] max-w-full rounded-[18px] px-2.5 py-1 text-left landx:w-[272px] landx:rounded-[22px] landx:px-3.5 landx:pb-3 landx:pt-2.5",
        ready ? "press kc-gift--ready" : "cursor-default",
      )}
    >
      <span className="flex items-center gap-1.5 landx:gap-2.5">
        <img
          src={toonArt("gift")}
          alt=""
          aria-hidden="true"
          draggable={false}
          className="h-[28px] w-[28px] shrink-0 object-contain drop-shadow-[0_3px_3px_rgba(80,35,5,0.4)] landx:-ml-1.5 landx:-mt-5 landx:h-[62px] landx:w-[62px]"
        />
        <span className="min-w-0 flex-1">
          <span className="block font-display text-[14px] leading-none text-[#4a2008] landx:text-[23px]">
            Daily gift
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
        className="mt-1 flex items-center justify-between gap-[3px] [@media(max-height:600px)]:hidden landx:mt-2"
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
                "kc-gift-day grid aspect-square w-full max-w-[20px] place-items-center rounded-full font-display text-[11px] leading-none landx:max-w-[31px] landx:text-[15px]",
                done ? "kc-gift-day--done" : isToday ? "kc-gift-day--today" : "",
              )}
            >
              {reward ? (day === 7 ? "★" : "$") : day}
            </span>
          );
        })}
      </span>
      <span
        className="mt-0.5 block font-ui text-[11px] font-extrabold leading-tight text-[#6b3a14] landx:mt-1.5 landx:text-[13px]"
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
