import type { SaveData } from "@/game/SaveManager";
import {
  dailyGiftAmount,
  dailyGiftDue,
  dailyGiftTakenToday,
  AD_BONUSES_FROM_LEVEL,
} from "@/game/ads/adBonuses";
import { GIFT_STREAK, giftStreakState } from "@/game/daily/giftStreak";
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
        "toon-card w-[176px] max-w-full rounded-[18px] px-2.5 py-1.5 text-left landx:w-[240px] landx:px-3 landx:py-2.5",
        ready
          ? "press [--toon-outline:#8a5a10] ring-2 ring-[#ffd45a]"
          : "cursor-default saturate-[.85]",
      )}
    >
      <span className="block font-display text-[14px] leading-none text-[#6b3a14] landx:text-[20px]">
        🎁 Daily gift
      </span>
      <span
        className={cn(
          "block truncate font-display text-[14px] leading-tight",
          ready ? "text-[#1f6a1f]" : "text-[#6b4a22]",
        )}
        data-testid="kitchen-gift-status"
      >
        {ready
          ? `${formatUsd(due)} · Take ›`
          : taken
            ? "✓ Taken today"
            : formatUsd(dailyGiftAmount(levelNumber))}
      </span>
      {/* The streak's week: days done, today, and the two rewards. */}
      {/* Hidden on a short screen (320 x 568): the line below still says which day it is. */}
      <span
        className="mt-1 flex items-center gap-[3px] [@media(max-height:600px)]:hidden"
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
                "grid h-[18px] flex-1 place-items-center rounded-full border-2 font-display text-[11px] leading-none landx:h-[26px] landx:max-w-[26px] landx:text-[13px]",
                done
                  ? "border-[#8a5a10] bg-[linear-gradient(180deg,#ffe27a,#f0a81c)] text-[#4a2610]"
                  : isToday
                    ? "border-[#2b7d20] bg-[linear-gradient(180deg,#9be86a,#52bb3d)] text-[#1d3a0c] shadow-[0_0_0_3px_rgb(155_232_106/0.45)]"
                    : "border-[#b58a4a]/70 bg-[var(--toon-well)] text-[#8a6a3a]",
              )}
            >
              {reward ? (day === 7 ? "★" : "$") : day}
            </span>
          );
        })}
      </span>
      <span
        className="mt-0.5 block font-ui text-[11px] font-bold leading-tight text-[#6b4a22]"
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
