import { openableChests } from "@/game/collection/collection";
import { collectableTotal } from "@/game/progression/achievements";
import { REPUTATION } from "@/game/restaurant/reputation";
import { useUnlockText } from "./navLevel";
import { dayClockFor, dayStripText, type DayLight } from "@/game/restaurant/dayClock";
import { RESTAURANT_MODE } from "@/game/config/restaurantMode";
import { YOUTUBE_OPENING } from "@/game/config/youtubeOpening";
import { collectionArt } from "@/game/collection/art";
import { CLEANING_FROM_LEVEL } from "@/game/config/cleaningStart";
import { cleanlinessOf } from "@/game/restaurant/cleanliness";
import { PaintedPic } from "./ChoreTiles";
import { ENDLESS_RESTAURANT_NAME } from "@/game/restaurant/endlessRestaurant";
import { useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { DishPic } from "./common/DishPic";
import {
  SECTION_POINTER,
  grandmaTipFor,
  isTabNew,
  isTabOpen,
  isShortcutOpen,
  tabOpensAt,
} from "@/game/restaurant/firstLevels";
import { restaurantLevelOf } from "@/game/restaurant/restaurantMenu";
import { DINNER_RUSH, dinnerRushFor } from "@/game/restaurant/dinnerRush";
import { InfoTip } from "./common/InfoTip";
import { nextServiceLevel } from "@/game/restaurant/nextService";
import { comebackPreview } from "@/game/restaurant/comebackPreview";
import { openMarketIngredients } from "./marketFocus";
import { NavAttentionContext, NavGuideContext, NavHandContext, NavLevelContext } from "./navLevel";
import {
  INGREDIENT_LIST_FROM,
  STAR_GRADES,
  dishIngredientsFor,
  hasLevelGoals,
  levelStars,
  starText,
} from "@/game/restaurant/levelGoals";
import { formatStockAmount, measureOf } from "@/game/business/measure";
import { INGREDIENTS } from "@/game/definitions";
import { INGREDIENT_EMOJI } from "@/game/knives/knifeDefinitions";
import { ENDLESS_DAILY_COIN_CAP, isEndlessUnlocked } from "@/game/daily/EndlessServiceManager";
import { paidLevelReward } from "@/game/levels/levelRewards";
import { levelPayPreview } from "@/game/restaurant/levelPayPreview";
import type { LevelDefinition } from "@/game/levels/levelTypes";
import { KButton, Coin, DustMotes } from "./common/primitives";
import { PointerHand } from "./common/PointerHand";
import { firstRunHand } from "@/game/restaurant/firstRunGuide";
import { gameReady, sendAnalyticsEvent } from "@/game/PlayablesSDK";
import { dollars, formatUsd, formatUsdChange } from "@/game/money";
import { pendingCashTotal } from "@/game/economy/pendingCash";
import { DailyGiftCard } from "./DailyGiftCard";
import { useToday } from "./useToday";
import { KitchenBackground } from "./KitchenBackground";
import { waitingFestival } from "@/game/festival/schedule";
import type { ScreenId } from "./data";
import { getLevels, isUnlocked, isCompleted, type LevelProgress } from "@/game/levels/LevelManager";
import { CHAPTER_TITLES } from "@/game/levels/levelDefinitions";
import { LAST_CAMPAIGN_LEVEL } from "@/game/restaurant/restaurantProgression";
import {
  describeDifficulty,
  getNextKitchenStagePreview,
  getNextRewardPreview,
  liveUnlockReward,
  opensInMarket,
  levelNumber,
} from "@/game/levels/levelMastery";
import { getCafeProgress } from "@/game/cafe/CafeProgressionManager";
import { CAFE_MILESTONES } from "@/game/cafe/cafeDefinitions";
import { cityRanking } from "@/game/restaurant/cityRanking";
import { reputationBar } from "@/game/restaurant/reputationBar";
import {
  PlateHeading,
  RankUpChip,
  ReputationBar,
  ReputationWaysTip,
  RivalPill,
} from "./common/ReputationBar";
import { Art } from "./progress/ProgressKit";
import { RANKING_NEWS_FROM_LEVEL } from "@/game/config/earlyLevels";
import { chefCallName, rivalChefOf } from "@/game/restaurant/rivalChefs";
import { CHEF_TITLES_FROM_LEVEL, leadingTitle } from "@/game/progression/chefTitles";
import { chefRecordOf } from "@/game/restaurant/chefRecord";
import { dareProgressText, dareToday, type DareView } from "@/game/restaurant/skillChallenges";
import { DarePopup } from "./DarePopup";
import { kitchenUpgradeOrDefault } from "@/game/kitchen/kitchenUpgradeDefinitions";
import { nextKitchenUpgrade } from "@/game/kitchen/nextKitchenUpgrade";
import {
  REQUIRED_NOTICE_SERVICES,
  neededText,
  requiredIn,
} from "@/game/restaurant/requiredUpgrades";
import type { SaveData } from "@/game/SaveManager";
import { ScrollCue } from "./common/ScrollCue";
import { IngredientIcon } from "@/components/kc/common/IngredientIcon";
import { AskPaigeButton } from "./assistant/AskPaigeButton";
import { useLandscape } from "./game/layoutMode";
import { Users, CalendarDays, ConciergeBell } from "lucide-react";
import { levelDishArts } from "@/game/dishArt";
import { navArtUrl } from "@/game/navArt";
import { Corner } from "./game/OrderArrivalCard";
import { HUD_VARS, HudFrames, hudUrl } from "./hudArt";
import { toonArt } from "./toon/Toon";
import { mgUrl, useMiniGameArt, warmMiniGameArt } from "./minigamesArt";
import { useAssistant } from "./assistant/AssistantContext";
import { PaigeStage } from "./assistant/PaigeStage";
import { MiniGamesSheet } from "./MiniGamesSheet";

/** Icon for a level's own `unlockReward.type` (levelTypes.ts) — display-only. */
const REWARD_TYPE_ICON: Record<"knife" | "board" | "cafe_milestone" | "story", string> = {
  knife: "🔪",
  board: "🪵",
  cafe_milestone: "🏆",
  story: "📖",
};

function Hotspot({
  label,
  sub,
  style,
  position,
  onClick,
  opensAt,
}: {
  label: string;
  sub: string;
  style: React.CSSProperties;
  /** Vertical placement classes — short phones (< 700px tall) move a hotspot so the HUD / Today's Order card never covers it. */
  position: string;
  onClick: () => void;
  /** The level this place opens at, while it's still closed (first levels, firstLevels.ts). */
  opensAt?: number | null;
}) {
  const u = useUnlockText();
  const locked = typeof opensAt === "number";
  return (
    <button
      type="button"
      onClick={locked ? undefined : onClick}
      aria-disabled={locked || undefined}
      data-locked={locked || undefined}
      style={style}
      className={`press absolute ${position} -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-ivory/25 bg-walnut-dark/40 px-3 py-1.5 text-left backdrop-blur-[3px] shadow-soft${locked ? " opacity-75" : ""}`}
    >
      <span className="block font-display text-[13.5px] font-black leading-none text-ivory">
        {locked ? `🔒 ${label}` : label}
      </span>
      <span className="block font-hand text-[12.5px] leading-tight text-gold/90">
        {locked ? `opens ${u.when(opensAt)}` : sub}
      </span>
    </button>
  );
}

/**
 * What a level pays, for its "ready to prepare" line (audit 2026-10-08): the
 * restaurant shows its orders + completion reward ("about +$363"); the classic
 * game keeps the completion reward it always showed.
 */
/** The pay on the Next Customer card as a picture: a coin and the amount in a green outlined number; the words ("ready · about") stay for the screen reader and the tests. */
function readyLine(prefix: string, pay: string) {
  const about = pay.startsWith("about ");
  return (
    <>
      <span className="sr-only">
        {prefix} · {about ? "about " : ""}
      </span>
      <span className="inline-flex items-center gap-0.5 whitespace-nowrap font-display text-[16px] leading-none text-[#1f6a1f] [&_img]:h-[18px] [&_img]:w-[18px] landx:text-[24px]">
        💰
        <span>{about ? pay.slice(6) : pay}</span>
      </span>
    </>
  );
}

function payText(save: SaveData, level: LevelDefinition): string {
  const pay = RESTAURANT_MODE ? levelPayPreview(save, level) : null;
  // "about": the quality bonus comes on top — except on a level that pays nothing (Level 2).
  if (pay) return pay.total > 0 ? `about ${formatUsdChange(pay.total)}` : formatUsdChange(0);
  return formatUsdChange(paidLevelReward(level));
}

/** The single "what should I prepare next" level — the first unlocked-but-not-completed level in campaign order, falling back to the furthest reached one once everything's done. Shared by the compact Kitchen Home card and OrderBoard's own header context. */
function pickTodayLevel(levelProgress: LevelProgress) {
  const levels = getLevels();
  const next = levels.find(
    (l) => isUnlocked(l, levelProgress) && !isCompleted(l.id, levelProgress),
  );
  if (next) return next;
  const lastUnlocked = [...levels].reverse().find((l) => isUnlocked(l, levelProgress));
  return lastUnlocked ?? levels[0]!;
}

/** The kitchen's light by time of day (dayClock.ts): a soft gradient over the art. */
const DAY_LIGHT_TINT: Record<DayLight, string> = {
  dawn: "linear-gradient(180deg,rgba(255,176,128,0.28) 0%,rgba(255,214,170,0.10) 55%,transparent 100%)",
  morning: "linear-gradient(180deg,rgba(255,236,190,0.18) 0%,transparent 60%)",
  midday: "transparent",
  afternoon:
    "linear-gradient(180deg,rgba(255,196,96,0.20) 0%,rgba(255,170,70,0.08) 70%,transparent 100%)",
  // Keep the kitchen art's original color and contrast readable; evening
  // should suggest warm light, not wash a heavy orange veil over the room.
  evening: "linear-gradient(180deg,rgba(255,128,64,0.10) 0%,rgba(120,50,40,0.07) 100%)",
  late: "linear-gradient(180deg,rgba(70,60,140,0.34) 0%,rgba(40,30,70,0.30) 100%)",
  night: "linear-gradient(180deg,rgba(16,26,72,0.55) 0%,rgba(10,14,40,0.45) 100%)",
};

/** A short screen (the CSS `max-height: 660px` rule): the Kitchen keeps its earlier top arrangement there. */
function useShortScreen(): boolean {
  const q = "(max-height: 660px)";
  const [short, setShort] = useState(() =>
    typeof window !== "undefined" && window.matchMedia ? window.matchMedia(q).matches : false,
  );
  useEffect(() => {
    if (!window.matchMedia) return;
    const m = window.matchMedia(q);
    const f = () => setShort(m.matches);
    f();
    m.addEventListener?.("change", f);
    return () => m.removeEventListener?.("change", f);
  }, []);
  return short;
}

export function Kitchen({
  go,
  save,
  onSelectLevel,
  onOpenDailyGift,
  onCollectTableCash,
  onDare,
  darePopupReady = false,
}: {
  go: (s: ScreenId) => void;
  save: SaveData;
  onSelectLevel: (levelId: string) => void;
  /** Chef Pride (Phase 3b): the player takes today's dare, says "Not today", or closes the dare popup. */
  onDare?: (action: "take" | "decline" | "close") => void;
  /** The app says now is a calm moment to show today's new dare as a popup. */
  darePopupReady?: boolean | undefined;
  /** Collects the cash a served order left on the table (optional; it must be in before closing). */
  onCollectTableCash?: () => void;
  /** Phase 5 (B3): opens today's gift sheet (App's openDailyGift) — the one place a gift is taken. */
  onOpenDailyGift?: () => void;
}) {
  const u = useUnlockText();
  const levelProgress = save.levelProgress;
  const attention = useContext(NavAttentionContext);
  const [expandedShortcut, setExpandedShortcut] = useState<string | null>(null);
  const [miniGamesOpen, setMiniGamesOpen] = useState(false);

  // Café progression (Phase 10A) — the restaurant rank card at the top left.
  const cafeProgress = getCafeProgress(levelProgress);
  const cafeMilestoneTitle =
    CAFE_MILESTONES.find((m) => m.id === cafeProgress.current)?.title ?? "Humble Kitchen";
  const rankNumber = Math.max(
    1,
    CAFE_MILESTONES.findIndex((m) => m.id === cafeProgress.current) + 1,
  );
  const nextRank = CAFE_MILESTONES.find((m) => m.id === cafeProgress.next) ?? null;

  // Kitchen upgrades (Phase 12B) — the background is the player's current
  // kitchen: always the highest tier reached, kept in step by
  // KitchenUpgradeManager.syncKitchenUpgradeOwnership (see src/game/kitchen/).
  const equippedUpgrade = kitchenUpgradeOrDefault(save.equippedKitchenUpgradeId);

  // Today's Order — a single compact card, not the full 50-level board
  // (§Part 1 "the level list must not permanently cover the Kitchen").
  const todayLevel = pickTodayLevel(levelProgress);
  const todayUnlocked = isUnlocked(todayLevel, levelProgress);
  const todayCompleted = isCompleted(todayLevel.id, levelProgress);
  // The next customer's dish, painted (a wide window's card; no picture yet: the icon circle only).
  const todayDishArts = todayUnlocked ? levelDishArts(todayLevel) : [];
  const [orderCardExpanded, setOrderCardExpanded] = useState(false);

  // Every level cleared: say so plainly — there is no hidden content left.
  const campaignComplete = getLevels().every((l) => isCompleted(l.id, levelProgress));
  // Phase 1 (developer 2026-10-30): the restaurant build's one button opens the next service;
  // replays are on the Order Board only, and after the last service it opens the restaurant.
  const openService = RESTAURANT_MODE ? nextServiceLevel(levelProgress) : null;
  // Retention Batch 1: one true next goal under the order card (comebackPreview.ts; nothing is written).
  const comeback = RESTAURANT_MODE && openService ? comebackPreview(save) : null;
  // First levels (restaurant build): a place that hasn't opened yet shows its level.
  const reached = restaurantLevelOf(levelProgress);
  // Chef Pride (Phase 3b): today's optional dare, in the Next Customer details (a marker on "View Details" while it is still offered).
  const today = useToday();
  const dare: DareView | null =
    RESTAURANT_MODE && onDare ? dareToday(chefRecordOf(save), today, reached) : null;
  const dareOffered = dare?.status === "offered";
  // The popup comes a moment after the Kitchen is calm (after the daily gift, which asks first), and never over the Mini-games sheet.
  const [darePopupShown, setDarePopupShown] = useState(false);
  const popupWanted = darePopupReady && dareOffered && !miniGamesOpen;
  useEffect(() => {
    if (!popupWanted) {
      setDarePopupShown(false);
      return;
    }
    const t = window.setTimeout(() => setDarePopupShown(true), DARE_POPUP_DELAY_MS);
    return () => window.clearTimeout(t);
  }, [popupWanted]);
  const nextRival = dare ? cityRanking(save).next : undefined;
  // (the daring chef is the next rival from the dare's first level on: the popup always has their painted portrait)
  const dareRivalId = nextRival?.id;
  // The first Dinner Rush (restaurant/dinnerRush.ts): when tonight's service is one, the details say so (a marker on "View Details" while they are closed).
  const rush =
    RESTAURANT_MODE && !todayCompleted && !campaignComplete
      ? dinnerRushFor(save, levelNumber(todayLevel.id), true)
      : null;
  // Measured (Chef Pride, Phase 7): an offered dare counts once per day and visit of the app, so the share who take it can be read (dare_taken / dare_offered).
  const offeredKey = dareOffered ? `${today}:${dare?.dare.id}` : null;
  useEffect(() => {
    if (!offeredKey || OFFERED_DARES_SENT.has(offeredKey)) return;
    OFFERED_DARES_SENT.add(offeredKey);
    const id = offeredKey.slice(offeredKey.indexOf(":") + 1);
    sendAnalyticsEvent("dare_offered", { id });
  }, [offeredKey]);
  const todayNumber = levelNumber(todayLevel.id);
  const tip =
    RESTAURANT_MODE && todayUnlocked && !todayCompleted ? grandmaTipFor(todayNumber) : null;
  const showDishIngredients =
    RESTAURANT_MODE &&
    todayUnlocked &&
    !todayCompleted &&
    todayNumber >= INGREDIENT_LIST_FROM &&
    hasLevelGoals(todayNumber);
  // The day clock (restaurant build): which phase of the day it is, and its light.
  const clock = RESTAURANT_MODE ? dayClockFor(save, reached) : null;
  const closedUntil = (id: ScreenId) =>
    RESTAURANT_MODE && !isTabOpen(id, reached) ? tabOpensAt(id) : null;

  // A returning player's first screen: once the Kitchen has actually mounted
  // (its lazily-loaded chunk is in), the game is interactive — tell the platform.
  // Idempotent; Preparation signals it instead for a brand-new player.
  useEffect(() => {
    gameReady();
  }, []);

  // The ranking-on-top layout needs room for six round buttons in the right column; a short screen (or a phone on its side) keeps the earlier arrangement
  // (wallet row on top with Paige and Settings, the cards under it).
  const landscape = useLandscape();
  // The Mini-games button's painted controller, and every picture of the sheet it opens, fetched a moment after the Kitchen is up (never in its first
  // load) so the sheet shows its art on the first tap (minigamesArt.ts).
  const miniGameArt = useMiniGameArt(["shortcut-icon"]);
  const cleaningWaiting = reached < CLEANING_FROM_LEVEL ? 0 : cleanlinessOf(save).tasks.length;
  useEffect(() => {
    if (!RESTAURANT_MODE) return;
    const t = window.setTimeout(warmMiniGameArt, 1500);
    return () => window.clearTimeout(t);
  }, []);
  const short = useShortScreen();
  const stacked = landscape || short;
  // Audit F3 (developer 2026-11-23): the open Next Customer details grow upward from the bottom, and with a dare on offer they covered the rank and Daily Gift
  // cards and pushed the day strip and the header off a short screen. The details scroll inside the room that is really there: the space between the lowest of the
  // rank and Daily Gift cards and the card's own bottom edge. Wide windows have plenty of room, so the limit never applies there.
  const orderWrapRef = useRef<HTMLDivElement>(null);
  const detailsRef = useRef<HTMLDivElement>(null);
  const [detailsMax, setDetailsMax] = useState<number | null>(null);
  /** The open details (with the day strip on top) reach over the next-kitchen card: it steps aside until they close (2026-12-25: its price was half covered). */
  const [stripCovered, setStripCovered] = useState(false);
  const detailsKey = `${dare?.status ?? "-"}:${dare?.dare.id ?? "-"}`;
  useLayoutEffect(() => {
    if (!orderCardExpanded) {
      setDetailsMax(null);
      setStripCovered(false);
      return;
    }
    const measure = () => {
      const wrap = orderWrapRef.current;
      const det = detailsRef.current;
      // (the Kitchen's own root, found from the card: its HUD cards sit in the same box)
      const root = wrap?.closest("[data-kc-wide]");
      if (!root || !wrap || !det) return;
      const hud = ['[data-testid="kitchen-rank"]', '[data-testid="kitchen-gift"]'].map(
        (s) => root.querySelector(s)?.getBoundingClientRect().bottom ?? 0,
      );
      const hudBottom = Math.max(0, ...hud);
      const wrapBottom = wrap.getBoundingClientRect().bottom;
      const chrome = wrap.getBoundingClientRect().height - det.offsetHeight;
      const room = Math.floor(wrapBottom - hudBottom - 4 - chrome);
      // Never smaller than a usable strip (the dare's two buttons), never needed when the details already fit.
      // …but never squeezed below the dare row itself (its ask and its two buttons), or a usable strip when there is none.
      const dareH = det
        .querySelector('[data-testid="kitchen-dare"]')
        ?.getBoundingClientRect().height;
      const least = dareH ? Math.ceil(dareH) + 2 : DETAILS_MIN;
      const next = room >= det.scrollHeight ? null : Math.max(least, room);
      setDetailsMax((cur) => (cur === next ? cur : next));
      const strip = root.querySelector('[data-testid="next-kitchen-strip"]');
      const wrapTop = wrapBottom - chrome - (next ?? det.scrollHeight);
      const s = strip?.getBoundingClientRect();
      const w = wrap.getBoundingClientRect();
      setStripCovered(!!s && s.bottom > wrapTop && s.right > w.left && s.left < w.right);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [orderCardExpanded, detailsKey, landscape, stacked]);
  // The (i) with the ways to earn reputation sits BESIDE the card's button, in a 48 px column of its own (a button inside a button is not allowed, and two
  // buttons must not overlap: kitchenhud H2); developer 2026-12-16, reputation bar. Under 700 px of height, or 380 px of width (fullscreen F2: the card must stay 150 px wide), the column goes (the card keeps the width it had, so the
  // Daily Gift still sits beside it; kitchenfit) and the (i) is on the Progress card.
  const rankButton = (
    <div className="flex min-w-0 max-w-full shrink items-start landx:min-w-[250px]">
      <button
        type="button"
        onClick={() => {
          // Money waiting: straight to Achievements, where it's collected (developer 2026-10-18).
          if (closedUntil("rack") === null)
            go(collectableTotal(save) > 0 ? "achievements" : "rack");
        }}
        data-testid="kitchen-rank"
        // One line each, never wider than the room the wallet and Settings leave
        // (audit 2026-10-08: at 320 px it wrapped into the Kitchen Upgrade sign).
        className="press kc-rank-plate relative block min-w-0 flex-1 px-3 py-2 text-left [@media(max-height:699px)]:py-1.5 landx:px-5 landx:py-3 landx:[@media(min-height:700px)]:mt-2.5 landx:[@media(min-height:700px)]:min-w-[372px] landx:[@media(min-height:700px)]:pb-2.5 landx:[@media(min-height:700px)]:pt-1"
      >
        {RESTAURANT_MODE ? (
          <CityRankBadge save={save} />
        ) : (
          <>
            {/* The restaurant's rank (developer 2026-10-08): which of the ranks it
                  holds, its name, the bar to the next one and when that comes. */}
            <p className="truncate whitespace-nowrap font-display text-[11px] uppercase tracking-[0.05em] text-gold">
              <span className="hidden min-[380px]:inline">Restaurant </span>rank · {rankNumber}/
              {CAFE_MILESTONES.length}
            </p>
            <p className="truncate whitespace-nowrap font-display text-[15.5px] font-black leading-tight text-ivory">
              🏆 {cafeMilestoneTitle}
            </p>
            <span className="mt-1.5 block h-[4px] w-24 overflow-hidden rounded-full bg-ivory/25">
              <span
                className="block h-full rounded-full"
                style={{
                  width: `${Math.round(cafeProgress.progressFraction * 100)}%`,
                  background: "linear-gradient(90deg,var(--color-gold),var(--color-copper))",
                }}
              />
            </span>
            <p className="mt-1 truncate whitespace-nowrap font-ui text-[10px] font-bold leading-none text-ivory/70">
              {nextRank
                ? `Next: ${nextRank.title} · ${u.lv(nextRank.levelRequired)}`
                : "Highest rank reached"}
            </p>
          </>
        )}
        {collectableTotal(save) > 0 ? (
          <span
            data-testid="kitchen-achievements-waiting"
            className="kc-collect mt-1 flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 font-display text-[11px] landx:mt-1 landx:px-3 landx:py-1 landx:text-[15px] landx:[@media(min-height:700px)]:min-h-8 landx:[@media(min-height:700px)]:px-4 landx:[@media(min-height:700px)]:text-[18px]"
          >
            <span className="min-w-0 flex-1 truncate">
              💰 {formatUsd(collectableTotal(save))}
              <span className="sr-only landx:not-sr-only"> to collect</span>
            </span>
            <span aria-hidden>›</span>
          </span>
        ) : null}
      </button>
      {RESTAURANT_MODE ? (
        <span
          data-testid="kitchen-rank-info"
          className="grid h-12 w-12 shrink-0 place-items-center [@media(max-height:699px)]:hidden [@media(max-width:379px)]:hidden"
        >
          <ReputationWaysTip needsCampaign={cityRanking(save).needsCampaign} className="m-0" />
        </span>
      ) : null}
    </div>
  );
  const settingsButton = (
    <button
      type="button"
      onClick={() => go("settings")}
      aria-label="Settings"
      // 48x48dp Playables touch-target minimum (§2.17/§2.8) — was
      // 36x36. Same fix as ScreenHeader's Back button: grow the real
      // button box, glyph stays visually the same size, centered.
      className="press grid h-12 w-12 shrink-0 place-items-center rounded-full border-2 border-[#e0a63a] bg-walnut-dark/45 text-ivory backdrop-blur-sm"
    >
      <span aria-hidden className="text-[15.5px]">
        ⚙️
      </span>
    </button>
  );

  return (
    <div data-kc-wide className="relative h-full w-full overflow-hidden bg-cream">
      <KitchenBackground skin={equippedUpgrade.asset} ambient />
      {/* The day clock (restaurant build): the light of the next service's time of day,
          night at closing — an opacity-only tint over the same art (dayClock.ts). */}
      {clock ? (
        <div
          aria-hidden
          data-day-light={clock.light}
          data-under-rail
          className="pointer-events-none absolute inset-0 transition-[background] duration-700 motion-reduce:transition-none"
          style={{ background: DAY_LIGHT_TINT[clock.light] }}
        />
      ) : null}
      <div
        data-under-rail
        className="absolute inset-0 bg-[linear-gradient(180deg,rgba(62,40,25,0.42)_0%,transparent_22%,transparent_44%,rgba(62,40,25,0.55)_100%)]"
      />
      <DustMotes count={18} />
      <HudFrames />

      {/* Top HUD */}
      {/* Portrait (developer 2026-11-16, "optimize for all screen sizes"): the wallet row is on top and the rank, gift and kitchen cards sit under it, as wide as
          the shortcut column on the right allows; beside the wallet they were squeezed to ~40 px at 320 wide. Landscape keeps its one row. */}
      <div
        className={cn(
          "absolute inset-x-0 top-0 z-20 flex items-start gap-2 p-3 [@media(max-height:600px)]:gap-1 [@media(max-height:600px)]:p-2 land:flex-row land:justify-between",
          stacked ? "flex-col-reverse" : "flex-col",
        )}
        style={HUD_VARS}
      >
        {/* Portrait (developer 2026-11-17: "move the ranking container to top and move the assistant and settings icons down"): the city ranking is the
            first thing at the top, the wallet beside it; Settings and Paige sit in the shortcut column on the right. Landscape keeps its one row. */}
        {stacked ? null : (
          <div
            className="flex w-full items-start gap-2"
            data-testid="kitchen-top-row"
            data-keep-clear
          >
            <div className="flex min-w-0 flex-1">{rankButton}</div>
            <Coin n={save.credits} gold />
          </div>
        )}
        {/* Phase 5 (B3): the daily gift sits under the rank, on the Kitchen's free wall. */}
        <div className="mr-2 flex min-w-0 max-w-[calc(100%-84px)] shrink flex-col items-start gap-2 [@media(max-height:600px)]:gap-1 land:max-w-[calc(100%-300px)] land:flex-row land:flex-wrap land:content-start land:pb-1">
          {stacked ? rankButton : null}
          {onOpenDailyGift ? (
            <DailyGiftCard save={save} levelNumber={reached} onOpen={onOpenDailyGift} />
          ) : null}
          {stacked ? null : <AskPaigeButton />}
          {RESTAURANT_MODE ? <NextKitchenStrip save={save} go={go} covered={stripCovered} /> : null}
          {pendingCashTotal(save) > 0 && onCollectTableCash ? (
            <button
              type="button"
              data-testid="kitchen-table-cash"
              onClick={onCollectTableCash}
              className="press mt-1.5 min-h-12 w-full rounded-[14px] border border-gold/60 bg-gold/85 px-3 py-2 text-left font-display text-[15px] text-walnut-dark shadow-soft landx:mt-0 landx:w-auto landx:self-start landx:rounded-full landx:border-2 landx:border-[#e0a63a] landx:bg-[linear-gradient(#fff2c4,#f6d98a)] landx:px-5 landx:text-[17px] landx:shadow-[0_4px_10px_rgba(40,20,5,0.4)]"
            >
              💵 {formatUsd(pendingCashTotal(save))} on the table · Collect
            </button>
          ) : null}
        </div>
        {stacked ? (
          <div className="flex shrink-0 items-center gap-2 self-end land:self-auto" data-keep-clear>
            <AskPaigeButton />
            <Coin n={save.credits} gold />
            {settingsButton}
          </div>
        ) : null}
      </div>

      <div
        className={cn(
          "absolute right-3 top-[16%] z-20 flex flex-col items-end gap-2 [--pill:56px] [@media(max-height:620px)]:[--pill:48px] [@media(max-height:700px)]:top-[13%] [@media(max-height:700px)]:gap-1.5 land:!top-[68px]",
          // Settings and Paige join the column, which then starts right under the wallet
          !stacked && "!top-[58px] [@media(max-height:760px)]:[--pill:48px]",
          // A tall upright phone (developer 2026-11-27, the steam: "not coming from side of the lid or on top"): the painted pots stand under this column, so its buttons are 52 px,
          // 4 px apart, and it ends above their lids (kitchenambient.mjs K7)
          !stacked &&
            "[@media(min-height:761px)_and_(max-height:960px)_and_(max-width:500px)]:!gap-1 [@media(min-height:761px)_and_(max-height:960px)_and_(max-width:500px)]:[--pill:52px]",
          // Five round buttons now (Cleaning sits under Mini-games, developer 2026-11-22): on a short upright phone they must end above the day strip,
          // so the column uses 48 px buttons from 700 px of height (it was 56) and, under 620 px, starts higher with a 2 px gap (the strip gives way below).
          stacked &&
            "[@media(max-height:700px)]:[--pill:48px] [@media(max-height:620px)]:!top-[70px] [@media(max-height:620px)]:!gap-0.5",
        )}
      >
        {stacked ? null : settingsButton}
        <button
          type="button"
          data-testid="daily-check-shortcut"
          aria-expanded={expandedShortcut === "daily-maintenance"}
          aria-label={
            attention.nav["restaurant-map"]
              ? `Daily Check, ${attention.nav["restaurant-map"]} ${attention.nav["restaurant-map"] === 1 ? "item needs" : "items need"} attention${expandedShortcut === "daily-maintenance" ? ". Tap again to open" : ". Tap to expand"}`
              : `Daily Check${expandedShortcut === "daily-maintenance" ? ". Tap again to open" : ". Tap to expand"}`
          }
          onPointerEnter={(event) => {
            if (event.pointerType === "mouse") setExpandedShortcut("daily-maintenance");
          }}
          onPointerLeave={(event) => {
            if (event.pointerType === "mouse") setExpandedShortcut(null);
          }}
          onFocus={(event) => {
            if (event.currentTarget.matches(":focus-visible"))
              setExpandedShortcut("daily-maintenance");
          }}
          onBlur={() => setExpandedShortcut(null)}
          onClick={() => {
            if (expandedShortcut !== "daily-maintenance") {
              setExpandedShortcut("daily-maintenance");
              return;
            }
            go("daily-maintenance");
          }}
          className={cn(
            "press group relative inline-flex h-[var(--pill)] w-[var(--pill)] shrink-0 items-center justify-start overflow-visible rounded-full border-[3px] border-[#e0a63a] bg-[linear-gradient(145deg,#fff7dc_0%,#f5d998_100%)] px-[calc((var(--pill)-40px)/2-3px)] font-ui text-walnut-dark shadow-[0_4px_0_rgba(111,66,28,0.48),0_7px_14px_rgba(35,18,8,0.35),inset_0_1px_0_rgba(255,255,255,0.95)] transition-[width,border-radius,transform,box-shadow] duration-300 ease-out motion-reduce:transition-none hover:w-[166px] hover:rounded-full focus-visible:w-[166px] focus-visible:rounded-full active:translate-y-0.5 active:shadow-[0_2px_0_rgba(111,66,28,0.48),0_4px_8px_rgba(35,18,8,0.3)]",
            expandedShortcut === "daily-maintenance" && "w-[166px] rounded-full",
          )}
        >
          <span aria-hidden className="relative grid h-10 w-10 shrink-0 place-items-center">
            <span className="absolute inset-x-[5px] bottom-[2px] top-[5px] rounded-[6px] border-2 border-[#c88b30] bg-[linear-gradient(145deg,#ffe9a1,#e5ae49)] shadow-[0_2px_3px_rgba(91,48,12,0.28)]" />
            <span className="absolute left-[12px] top-[2px] z-[1] h-[6px] w-[12px] rounded-t-[4px] rounded-b-[2px] border border-[#ae7628] bg-[linear-gradient(180deg,#fffaf0,#d39a3a)]" />
            <span className="absolute bottom-[7px] left-[9px] right-[8px] top-[11px] rounded-[3px] bg-[#fff8e9] shadow-inner">
              <span className="absolute left-[3px] right-[2px] top-[4px] h-[2px] rounded-full bg-[#d9c49a]" />
              <span className="absolute left-[3px] right-[4px] top-[8px] h-[2px] rounded-full bg-[#e5d5b6]" />
            </span>
            <span className="absolute bottom-0 left-0 z-[2] grid h-[19px] w-[19px] place-items-center rounded-full border-2 border-[#fff2d0] bg-[linear-gradient(145deg,#45b5ff,#0876d5)] font-display text-[13px] leading-none text-white shadow-[0_2px_5px_rgba(0,54,115,0.45)]">
              ✓
            </span>
            <span className="absolute -right-0.5 top-0 text-[10px] leading-none text-[#e4ab37]">
              ✦
            </span>
          </span>
          <span
            aria-hidden="true"
            className={cn(
              "ml-0 max-w-0 overflow-hidden whitespace-nowrap text-left font-display text-[13px] font-black tracking-[0.01em] opacity-0 transition-[max-width,opacity,margin] duration-200 group-hover:ml-1 group-hover:max-w-[94px] group-hover:opacity-100 group-focus-visible:ml-1 group-focus-visible:max-w-[94px] group-focus-visible:opacity-100",
              expandedShortcut === "daily-maintenance" && "ml-1 max-w-[94px] opacity-100",
            )}
          >
            Daily Check
          </span>
          <span
            aria-hidden
            className={cn(
              "ml-0 w-0 shrink-0 overflow-hidden text-center font-display text-[18px] leading-none text-[#82501f] opacity-0 transition-[width,opacity,margin] duration-200 group-hover:ml-1 group-hover:w-3 group-hover:opacity-100 group-focus-visible:ml-1 group-focus-visible:w-3 group-focus-visible:opacity-100",
              expandedShortcut === "daily-maintenance" && "ml-1 w-3 opacity-100",
            )}
          >
            ›
          </span>
          {attention.nav["restaurant-map"] ? (
            <span
              aria-hidden
              className="absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full border border-[#fff0d2] bg-[#e53c32] font-display text-[12px] text-white shadow-md"
            >
              !
            </span>
          ) : null}
        </button>

        {(
          [
            { id: "inventory", label: "Inventory", glyph: "📦" },
            { id: "business", label: "Business", glyph: "📊" },
          ] as const
        ).map((item) => {
          const unlocked = isShortcutOpen(item.id, reached);
          const opensAt = unlocked ? null : tabOpensAt(item.id);
          const count = unlocked ? attention.nav[item.id] : undefined;
          return (
            <button
              key={item.id}
              type="button"
              data-testid={`${item.id}-shortcut`}
              aria-expanded={expandedShortcut === item.id}
              aria-label={
                !unlocked
                  ? `${item.label}, opens ${u.when(opensAt!)}${expandedShortcut === item.id ? ". Locked" : ". Tap to expand"}`
                  : count
                    ? `${item.label}, ${count} ${count === 1 ? "item needs" : "items need"} attention${expandedShortcut === item.id ? ". Tap again to open" : ". Tap to expand"}`
                    : `${item.label}${expandedShortcut === item.id ? ". Tap again to open" : ". Tap to expand"}`
              }
              aria-disabled={!unlocked || undefined}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") setExpandedShortcut(item.id);
              }}
              onPointerLeave={(event) => {
                if (event.pointerType === "mouse") setExpandedShortcut(null);
              }}
              onFocus={(event) => {
                if (event.currentTarget.matches(":focus-visible")) setExpandedShortcut(item.id);
              }}
              onBlur={() => setExpandedShortcut(null)}
              onClick={() => {
                if (expandedShortcut !== item.id) {
                  setExpandedShortcut(item.id);
                  return;
                }
                if (unlocked) go(item.id);
              }}
              className={cn(
                "press group relative inline-flex h-[var(--pill)] w-[var(--pill)] shrink-0 items-center justify-start overflow-visible rounded-full border-[3px] border-[#e0a63a] bg-[linear-gradient(145deg,#fff7dc_0%,#f5d998_100%)] px-[calc((var(--pill)-40px)/2-3px)] font-display text-[15px] text-walnut-dark shadow-[0_4px_0_rgba(111,66,28,0.48),0_7px_14px_rgba(35,18,8,0.35),inset_0_1px_0_rgba(255,255,255,0.95)] transition-[width,border-radius,transform,box-shadow] duration-300 ease-out motion-reduce:transition-none hover:w-[166px] hover:rounded-full focus-visible:w-[166px] focus-visible:rounded-full active:translate-y-0.5 active:shadow-[0_2px_0_rgba(111,66,28,0.48),0_4px_8px_rgba(35,18,8,0.3)]",
                expandedShortcut === item.id && "w-[166px] rounded-full",
                !unlocked && "opacity-75",
              )}
            >
              <span
                aria-hidden
                className="grid h-10 w-10 shrink-0 place-items-center text-[22px] leading-none"
              >
                {unlocked ? item.glyph : "🔒"}
              </span>
              <span
                aria-hidden="true"
                className={cn(
                  "ml-0 max-w-0 overflow-hidden whitespace-nowrap text-left opacity-0 transition-[max-width,opacity,margin] duration-200 group-hover:ml-1 group-hover:max-w-[94px] group-hover:opacity-100 group-focus-visible:ml-1 group-focus-visible:max-w-[94px] group-focus-visible:opacity-100",
                  expandedShortcut === item.id && "ml-1 max-w-[94px] opacity-100",
                )}
              >
                {unlocked ? item.label : u.lv(opensAt!)}
              </span>
              <span
                aria-hidden
                className={cn(
                  "ml-0 w-0 shrink-0 overflow-hidden text-center text-[19px] font-black leading-none text-[#82501f] opacity-0 transition-[width,opacity,margin] duration-200 group-hover:ml-1 group-hover:w-3 group-hover:opacity-100 group-focus-visible:ml-1 group-focus-visible:w-3 group-focus-visible:opacity-100",
                  expandedShortcut === item.id && "ml-1 w-3 opacity-100",
                )}
              >
                ›
              </span>
              {count ? (
                <span
                  aria-hidden
                  className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full border-2 border-[#fff3db] bg-[#e53c32] font-display text-[14px] leading-none text-white shadow-md"
                >
                  !
                </span>
              ) : null}
            </button>
          );
        })}

        {/* Every mini-game in one place (developer 2026-11-17): a game logo that opens the sheet of games, each from its own level. */}
        {RESTAURANT_MODE ? (
          <button
            type="button"
            data-testid="minigames-shortcut"
            aria-label={waitingFestival(save) ? "Mini-games, a festival is waiting" : "Mini-games"}
            aria-haspopup="dialog"
            onClick={() => setMiniGamesOpen(true)}
            className="press group relative inline-flex h-[var(--pill)] w-[var(--pill)] shrink-0 items-center justify-start overflow-visible rounded-full border-[3px] border-[#e0a63a] bg-[linear-gradient(145deg,#fff7dc_0%,#f5d998_100%)] px-[calc((var(--pill)-40px)/2-3px)] font-display text-[15px] text-walnut-dark shadow-[0_4px_0_rgba(111,66,28,0.48),0_7px_14px_rgba(35,18,8,0.35),inset_0_1px_0_rgba(255,255,255,0.95)] transition-[width,transform,box-shadow] duration-300 ease-out motion-reduce:transition-none hover:w-[166px] focus-visible:w-[166px] active:translate-y-0.5 active:shadow-[0_2px_0_rgba(111,66,28,0.48),0_4px_8px_rgba(35,18,8,0.3)]"
          >
            <span
              aria-hidden
              className="grid h-10 w-10 shrink-0 place-items-center text-[24px] leading-none"
            >
              {miniGameArt("shortcut-icon") ? (
                <img
                  src={mgUrl("shortcut-icon")}
                  alt=""
                  draggable={false}
                  data-testid="minigames-shortcut-icon"
                  className="h-10 w-10 object-contain drop-shadow-[0_2px_2px_rgba(60,30,10,0.35)]"
                />
              ) : (
                "🎮"
              )}
            </span>
            <span
              aria-hidden="true"
              className="ml-0 max-w-0 overflow-hidden whitespace-nowrap text-left opacity-0 transition-[max-width,opacity,margin] duration-200 group-hover:ml-1 group-hover:max-w-[104px] group-hover:opacity-100 group-focus-visible:ml-1 group-focus-visible:max-w-[104px] group-focus-visible:opacity-100"
            >
              Mini-games
            </span>
            {waitingFestival(save) ? (
              <span
                aria-hidden
                data-testid="minigames-shortcut-star"
                className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full border-2 border-[#fff3db] bg-[#e5821a] text-[11px] leading-none shadow-md"
              >
                ⭐
              </span>
            ) : null}
          </button>
        ) : null}

        {/* Cleaning (developer 2026-11-22, third ask: "under the Mini-games button, a separate section from Mini-games and Business"): its own button
            right under Mini-games. The same tap-to-expand, tap-again-to-open pattern as the others; the badge counts the jobs waiting. */}
        {RESTAURANT_MODE ? (
          <button
            type="button"
            data-testid="cleaning-shortcut"
            aria-expanded={expandedShortcut === "cleaning"}
            aria-disabled={reached < CLEANING_FROM_LEVEL || undefined}
            aria-label={
              reached < CLEANING_FROM_LEVEL
                ? `Cleaning, opens ${u.when(CLEANING_FROM_LEVEL)}${expandedShortcut === "cleaning" ? ". Locked" : ". Tap to expand"}`
                : `Cleaning${cleaningWaiting ? `, ${cleaningWaiting} ${cleaningWaiting === 1 ? "job" : "jobs"} waiting` : ""}${expandedShortcut === "cleaning" ? ". Tap again to open" : ". Tap to expand"}`
            }
            onPointerEnter={(event) => {
              if (event.pointerType === "mouse") setExpandedShortcut("cleaning");
            }}
            onPointerLeave={(event) => {
              if (event.pointerType === "mouse") setExpandedShortcut(null);
            }}
            onFocus={(event) => {
              if (event.currentTarget.matches(":focus-visible")) setExpandedShortcut("cleaning");
            }}
            onBlur={() => setExpandedShortcut(null)}
            onClick={() => {
              if (expandedShortcut !== "cleaning") {
                setExpandedShortcut("cleaning");
                return;
              }
              if (reached >= CLEANING_FROM_LEVEL) go("business-cleanliness");
            }}
            className={cn(
              "press group relative inline-flex h-[var(--pill)] w-[var(--pill)] shrink-0 items-center justify-start overflow-visible rounded-full border-[3px] border-[#e0a63a] bg-[linear-gradient(145deg,#fff7dc_0%,#f5d998_100%)] px-[calc((var(--pill)-40px)/2-3px)] font-display text-[15px] text-walnut-dark shadow-[0_4px_0_rgba(111,66,28,0.48),0_7px_14px_rgba(35,18,8,0.35),inset_0_1px_0_rgba(255,255,255,0.95)] transition-[width,transform,box-shadow] duration-300 ease-out motion-reduce:transition-none hover:w-[166px] focus-visible:w-[166px] active:translate-y-0.5 active:shadow-[0_2px_0_rgba(111,66,28,0.48),0_4px_8px_rgba(35,18,8,0.3)]",
              expandedShortcut === "cleaning" && "w-[166px]",
              reached < CLEANING_FROM_LEVEL && "opacity-75",
            )}
          >
            <span
              aria-hidden
              className="grid h-10 w-10 shrink-0 place-items-center p-1 text-[22px] leading-none"
            >
              {reached < CLEANING_FROM_LEVEL ? "🔒" : <PaintedPic name="broom" fallback="🧹" />}
            </span>
            <span
              aria-hidden="true"
              className={cn(
                "ml-0 max-w-0 overflow-hidden whitespace-nowrap text-left opacity-0 transition-[max-width,opacity,margin] duration-200 group-hover:ml-1 group-hover:max-w-[104px] group-hover:opacity-100 group-focus-visible:ml-1 group-focus-visible:max-w-[104px] group-focus-visible:opacity-100",
                expandedShortcut === "cleaning" && "ml-1 max-w-[104px] opacity-100",
              )}
            >
              {reached < CLEANING_FROM_LEVEL ? u.lv(CLEANING_FROM_LEVEL) : "Cleaning"}
            </span>
            {cleaningWaiting > 0 ? (
              <span
                aria-hidden
                data-testid="cleaning-shortcut-badge"
                className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full border-2 border-[#fff3db] bg-[#e53c32] font-display text-[14px] leading-none text-white shadow-md"
              >
                !
              </span>
            ) : null}
          </button>
        ) : null}
      </div>

      {darePopupShown && dare && onDare ? (
        <DarePopup
          dare={dare.dare}
          rivalId={dareRivalId}
          onTake={() => onDare("take")}
          onDecline={() => onDare("decline")}
          onClose={() => onDare("close")}
        />
      ) : null}

      {RESTAURANT_MODE && miniGamesOpen ? (
        <MiniGamesSheet
          save={save}
          level={reached}
          go={go}
          onClose={() => setMiniGamesOpen(false)}
        />
      ) : null}

      {/* The city-ranking badge above is the Kitchen screen's entry point
          for Restaurant Progress; Market remains in BottomNav. */}

      {/* Today's Order — collapsed by default so it keeps the kitchen visible;
          details and the order board expand on demand. */}
      <div
        ref={orderWrapRef}
        data-keep-clear
        className="absolute inset-x-0 bottom-[104px] z-20 px-6 land:bottom-3 land:left-[92px] land:right-[92px] land:!mx-auto land:!max-w-[760px] land:px-0 landx:left-[132px] landx:!max-w-[1040px]"
      >
        {clock ? (
          <p
            data-testid="day-strip"
            data-day-phase={clock.phase}
            className="mx-auto mb-2 w-fit max-w-full truncate rounded-full border-2 border-[#e0a63a] bg-walnut-dark/70 px-[10px] py-[5px] font-display text-[14.5px] max-[479px]:text-[12.5px] text-ivory shadow-soft backdrop-blur-sm [@media(max-height:700px)]:mb-1 [@media(max-height:700px)]:px-[8px] [@media(max-height:700px)]:py-[2px] [@media(max-height:700px)]:text-[11px] [@media(max-height:620px)]:max-w-[calc(100%-72px)] land:!max-w-full"
          >
            <CalendarDays
              className="mr-1.5 hidden h-[18px] w-[18px] align-[-3px] text-gold landx:inline"
              aria-hidden="true"
            />
            {/* the smallest phones leave the weekday and the count of services out rather than cut the line */}
            {dayStripText(clock)
              .split(/( · (?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)(?= ·)| \(\d+ services\))/)
              .map((part, i) =>
                i % 2 === 1 ? (
                  <span key={i} className="max-[359px]:hidden">
                    {part}
                  </span>
                ) : (
                  part
                ),
              )}
          </p>
        ) : null}
        <div
          className={cn(
            "anim-up kc-order relative mx-auto rounded-[20px] p-[9px] sm:p-[11px] landx:rounded-[26px] landx:p-[14px] landx:pr-[40px]",
            // three plates need more room on the left than one or two
            todayDishArts.length === 3 ? "landx:pl-[256px]" : "landx:pl-[196px]",
          )}
        >
          {todayDishArts.length > 0 ? (
            <div
              data-testid="kitchen-next-dish"
              data-count={todayDishArts.length}
              className="pointer-events-none absolute -left-3 -top-7 hidden h-[168px] landx:block"
              style={{ width: todayDishArts.length === 3 ? 250 : 202 }}
            >
              {todayDishArts.map((src, i) => {
                const g = PLATE_CLUSTER[todayDishArts.length - 1]!;
                return (
                  <img
                    key={src}
                    src={src}
                    alt=""
                    draggable={false}
                    className="absolute object-contain drop-shadow-[0_8px_8px_rgba(50,25,5,0.45)]"
                    style={{
                      width: g.size,
                      height: g.size,
                      left: g.x[i]!,
                      top: g.y[i]!,
                      zIndex: todayDishArts.length - i,
                    }}
                  />
                );
              })}
            </div>
          ) : null}
          <Corner className="oc-corner--bl pointer-events-none hidden landx:block" />
          <Corner className="oc-corner--br pointer-events-none hidden landx:block" />
          <div className="flex items-center justify-between gap-2">
            <p className="kc-order-tag whitespace-nowrap rounded-full px-3 py-1 font-display text-[14px] max-[359px]:px-2.5 max-[359px]:text-[12.5px] leading-none landx:px-4 landx:py-1.5 landx:text-[18px]">
              <Users
                className="mr-1.5 hidden h-[18px] w-[18px] align-[-3px] text-caramel landx:inline"
                aria-hidden="true"
              />
              {campaignComplete
                ? RESTAURANT_MODE
                  ? "🏆 Every recipe learned"
                  : `Campaign Complete · ${LAST_CAMPAIGN_LEVEL} Levels Mastered`
                : RESTAURANT_MODE
                  ? "Next customer"
                  : "Today's Order"}
            </p>
            <button
              type="button"
              aria-expanded={orderCardExpanded}
              aria-controls="kitchen-order-details"
              onClick={() => setOrderCardExpanded((expanded) => !expanded)}
              className="toon-btn [--tb-top:#6e4120] [--tb-bot:#40230a] [--tb-slab:#341a08] [--tb-ink:#fff3d0] inline-flex min-h-12 shrink-0 items-center gap-1 rounded-full px-2.5 text-[13px] max-[359px]:px-2 max-[359px]:text-[12px] landx:px-4 landx:text-[16px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper"
            >
              {dareOffered && !orderCardExpanded ? "⚔ " : ""}
              {rush && !orderCardExpanded ? "🔥 " : ""}
              {orderCardExpanded ? "Hide Details" : "View Details"}
              <span aria-hidden className="text-[14px] leading-none">
                {orderCardExpanded ? "⌃" : "›"}
              </span>
            </button>
          </div>
          <div className="mt-1.5 flex items-center justify-between gap-2 [@media(max-height:620px)]:mt-0.5">
            <div className={`min-w-0 flex-1 ${todayUnlocked ? "" : "opacity-50"}`}>
              <p className="line-clamp-2 max-[359px]:line-clamp-4 font-display text-[18px] max-[359px]:text-[16px] font-black leading-[1.06] text-[#392013] sm:text-[20px] landx:text-[30px] landx:[@media(max-height:620px)]:text-[22px]">
                {todayLevel.title}
              </p>
              <p
                className={cn(
                  "mt-0.5 font-display text-[13px] leading-snug text-[#6b4a22] landx:text-[20px]",
                  // Audit F3: with the details open on a short window the pay line gives its row back (it is on the closed card).
                  orderCardExpanded && "[@media(max-height:700px)]:hidden",
                )}
              >
                {campaignComplete
                  ? RESTAURANT_MODE
                    ? "📖 every recipe is yours · 🍽️ the restaurant runs on"
                    : "📖 every recipe is yours · 🔁 replay or 🍽️ run the restaurant"
                  : openService
                    ? readyLine("ready", payText(save, todayLevel))
                    : !todayUnlocked
                      ? "locked · finish the level before it"
                      : todayCompleted
                        ? "prepared already · replay pays nothing"
                        : readyLine("ready to prepare", payText(save, todayLevel))}
              </p>
              {comeback && !orderCardExpanded ? (
                <p
                  data-testid="comeback-preview"
                  data-kind={comeback.kind}
                  className="mt-0.5 line-clamp-3 font-ui text-[12px] font-bold leading-snug text-[#8f4d1e] landx:text-[14px] [@media(max-height:700px)]:hidden"
                >
                  {comeback.icon} {comeback.text}
                </p>
              ) : null}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span
                role="img"
                aria-label={`${todayLevel.title} dish`}
                className="hidden h-11 w-11 shrink-0 place-items-center rounded-full border border-[#edd8b4] min-[480px]:grid bg-[radial-gradient(circle_at_35%_28%,#fffdf5,#ecdcbf)] text-[26px] shadow-[0_3px_6px_rgba(92,56,25,0.18),inset_0_2px_3px_rgba(255,255,255,0.9)] sm:h-12 sm:w-12 landx:mr-2 landx:h-[68px] landx:w-[68px] landx:text-[36px]"
              >
                {todayUnlocked ? todayLevel.emoji : "🔒"}
              </span>
              {RESTAURANT_MODE ? (
                <div className="relative">
                  {openService && firstRunHand(save, "kitchen")?.step === "open" ? (
                    <span
                      data-testid="first-run-hand"
                      data-hand-for="open-service"
                      className="pointer-events-none absolute left-1/2 top-full z-10 -translate-x-1/2"
                    >
                      <PointerHand size={40} />
                    </span>
                  ) : null}
                  <KButton
                    variant="green"
                    className="min-h-[52px] px-4 text-[17px] max-[359px]:px-2.5 max-[359px]:text-[14.5px] landx:min-h-[60px] landx:px-7 landx:text-[21px]"
                    onClick={() => {
                      if (!openService) return go("business");
                      onSelectLevel(openService.id);
                      go("gameplay");
                    }}
                  >
                    {openService ? (
                      <ConciergeBell
                        className="mr-2 hidden h-6 w-6 align-[-4px] landx:inline"
                        aria-hidden="true"
                      />
                    ) : null}
                    {openService ? "Open for service" : "🍽️ Run the restaurant"}
                  </KButton>
                </div>
              ) : (
                <KButton
                  // Prepare (a new order) is the green "go" button; Replay is a quiet
                  // outlined one, so the two never look alike (developer 2026-10-08).
                  variant={todayCompleted ? "ghost" : "sage"}
                  className="min-h-[42px] rounded-[14px] px-3 font-display text-[12px] shadow-[0_3px_7px_rgba(36,62,37,0.24)] sm:px-4 sm:text-[13px]"
                  disabled={!todayUnlocked}
                  onClick={() => {
                    if (!todayUnlocked) return;
                    onSelectLevel(todayLevel.id);
                    go("gameplay");
                  }}
                >
                  {todayCompleted ? "Replay" : "Prepare"}
                </KButton>
              )}
            </div>
          </div>
          <div
            id="kitchen-order-details"
            ref={detailsRef}
            hidden={!orderCardExpanded}
            data-scrolls={detailsMax !== null ? "true" : undefined}
            className={cn(
              // (a flex column only while open: the `hidden` attribute must still hide it when it is closed)
              orderCardExpanded && "anim-up flex flex-col",
              detailsMax !== null && "overflow-y-auto overscroll-contain no-scrollbar",
            )}
            style={detailsMax !== null ? { maxHeight: detailsMax } : undefined}
          >
            {/* First levels (Levels 1–15): Grandma says what's new; her action
                  stays beside the order-board link when the details are open. */}
            {tip ? (
              <p
                className="mt-2 rounded-xl bg-gold/15 px-2.5 py-1 font-script text-[14px] leading-snug text-walnut-dark [@media(max-height:700px)]:mt-1 [@media(max-height:700px)]:py-0.5 [@media(max-height:700px)]:text-[12px]"
                data-testid="kitchen-tip"
              >
                👵 {tip.text}
              </p>
            ) : null}
            {rush ? (
              <p
                className="mt-2 flex items-center gap-1.5 rounded-xl bg-[#f3c9a8]/70 px-2.5 py-1 font-display text-[13px] leading-snug text-walnut-dark"
                data-testid="kitchen-rush"
                data-guests={rush.guests}
              >
                <span aria-hidden>🔥</span>
                <span className="min-w-0">
                  Dinner Rush: serve all {rush.guests} guests · +{DINNER_RUSH.hype} Hype and a badge
                </span>
                <InfoTip label="How the Dinner Rush works">
                  The evening brings extra guests. Serve every one of them and let nobody walk out
                  to clear it: Hype and the Rush Hour Hero badge, once. It pays no money, and you
                  can finish the level without it.
                </InfoTip>
              </p>
            ) : null}
            {dare && dare.status !== "declined" && onDare ? (
              <DareRow save={save} view={dare} reached={reached} onDare={onDare} />
            ) : null}
            {showDishIngredients ? <DishIngredientsToggle save={save} level={todayLevel} /> : null}
            <div className="mt-2.5 flex gap-2">
              <KButton variant="cream" size="sm" full className="h-12" onClick={() => go("board")}>
                See all orders →
              </KButton>
              {tip?.to && tip.button ? (
                <KButton
                  size="sm"
                  variant="green"
                  full
                  className="h-12"
                  onClick={() =>
                    tip.focus === "ingredients" ? openMarketIngredients(go) : go(tip.to!)
                  }
                >
                  {tip.button}
                </KButton>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      <BottomNav active="kitchen" go={go} />
    </div>
  );
}

export function OrderBoard({
  go,
  save,
  onSelectLevel,
}: {
  go: (s: ScreenId) => void;
  save: SaveData;
  onSelectLevel: (levelId: string) => void;
}) {
  const u = useUnlockText();
  const levelProgress = save.levelProgress;
  const levels = getLevels();
  // The most recently-reached milestone, not just the highest chapter's —
  // finding the LAST (highest campaign-order) completed level that set one
  // means this naturally picks up Level 10/20/30's milestones as each is
  // reached, with no per-milestone UI code.
  const latestMilestone = [...levels]
    .reverse()
    .find((l) => l.milestone && isCompleted(l.id, levelProgress));
  // After the final level there is nothing left to unlock, so the per-row
  // "Next/Reward" previews (which describe early-game unlocks) give way to
  // one completion card. Before that, the hints are unchanged.
  const campaignComplete = levels.every((l) => isCompleted(l.id, levelProgress));
  // Everything unlocked, then the first locked level as a mystery; the rest are only counted.
  const firstLocked = levels.findIndex((l) => !isUnlocked(l, levelProgress));
  const visibleLevels = firstLocked === -1 ? levels : levels.slice(0, firstLocked + 1);
  const hiddenCount = levels.length - visibleLevels.length;
  // The level to play next: the first unlocked one not yet completed.
  const nextLevelId = visibleLevels.find(
    (l) => isUnlocked(l, levelProgress) && !isCompleted(l.id, levelProgress),
  )?.id;
  // Open the board on that level — as levels are completed it would
  // otherwise sit below the fold under the finished ones.
  useEffect(() => {
    if (!nextLevelId) return;
    document
      .querySelector(`[data-level-row="${nextLevelId}"]`)
      ?.scrollIntoView({ block: "center" });
  }, [nextLevelId]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-cream">
      <div className="absolute inset-0 wood opacity-90" />
      <div className="absolute inset-2 rounded-[26px] paper shadow-lift" />
      <div className="relative flex h-full flex-col pb-24">
        <ScreenHeaderBoard
          go={go}
          credits={save.credits}
          latestMilestone={latestMilestone?.milestone}
        />
        <div className="flex-1 overflow-y-auto no-scrollbar px-5 pb-4">
          {/* Corrective pass — the only entry points to Daily Order/
              Endless Service. Placed here (a scrollable screen with real
              room) rather than the Kitchen home card, which is already
              tightly bottom-anchored against BottomNav (see its own
              comment on a previous clipping bug). */}
          {campaignComplete ? (
            <div className="mb-3 rounded-[16px] border border-gold/50 bg-gold/20 p-3 text-center">
              <p className="font-display text-[17.5px] font-black leading-tight text-walnut-dark">
                🏆 Campaign Complete
              </p>
              <p className="mt-0.5 font-hand text-[13.5px] leading-snug text-walnut/90">
                All {levels.length} levels mastered · 🔁 replay or 🍽️ run the restaurant
              </p>
            </div>
          ) : null}
          <div className="mb-3 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => go("daily")}
              className="press rounded-[16px] border border-copper/30 bg-gold/15 p-3 text-left"
            >
              <span className="block text-[20px]">📅</span>
              <span className="mt-1 block font-display text-[13.5px] font-black text-walnut-dark">
                Today's Special
              </span>
              <span className="block font-hand text-[11.5px] text-walnut/90">
                one featured order
              </span>
            </button>
            <button
              type="button"
              // Once the campaign is complete, the restaurant carries on as Endless
              // Restaurant (the Business engine, opened from the Business tab).
              onClick={() => go(RESTAURANT_MODE ? "business" : "endless")}
              data-testid="endless-tile"
              className="press rounded-[16px] border border-sage/40 bg-sage/15 p-3 text-left"
            >
              <span className="block text-[20px]">🍽️</span>
              <span className="mt-1 block font-display text-[13.5px] font-black text-walnut-dark">
                {RESTAURANT_MODE ? ENDLESS_RESTAURANT_NAME : "Endless Service"}
              </span>
              <span className="block font-hand text-[11.5px] text-walnut/90">
                {!isEndlessUnlocked(levelProgress)
                  ? `🔒 unlocks ${u.final}`
                  : RESTAURANT_MODE
                    ? "your restaurant, open every day"
                    : `ongoing earnings · up to ${formatUsd(ENDLESS_DAILY_COIN_CAP).replace(/\.00$/, "")}/day`}
              </span>
            </button>
            {YOUTUBE_OPENING ? (
              <button
                type="button"
                onClick={() => go("collection")}
                data-testid="collection-tile"
                className="press col-span-2 flex items-center gap-3 rounded-[16px] border border-gold/40 bg-gold/10 px-3 py-2.5 text-left"
              >
                <img
                  src={collectionArt("tile-collection")}
                  alt=""
                  width={96}
                  height={96}
                  className="h-10 w-10 shrink-0"
                />
                <span className="min-w-0">
                  <span className="block font-display text-[13.5px] font-black text-walnut-dark">
                    Collection
                  </span>
                  <span className="block font-hand text-[11.5px] text-walnut-dark">
                    {openableChests(save) > 0
                      ? `${openableChests(save)} chest${openableChests(save) === 1 ? "" : "s"} waiting!`
                      : "silly guest cards and your mementos"}
                  </span>
                </span>
              </button>
            ) : null}
            {/* Phase 3 (B): Endless Prep Rush — an optional arcade challenge on
                its own screen, open from the start; it pays nothing and saves nothing. */}
            <button
              type="button"
              onClick={() => go("prep-rush")}
              data-testid="prep-rush-tile"
              className="press col-span-2 flex items-center gap-3 rounded-[16px] border border-copper/30 bg-copper/10 px-3 py-2.5 text-left"
            >
              <span className="text-[20px]">🏃</span>
              <span className="min-w-0">
                <span className="block font-display text-[13.5px] font-black text-walnut-dark">
                  Prep Rush
                </span>
                <span className="block font-hand text-[11.5px] text-walnut/90">
                  cut the conveyor clean · just for fun
                </span>
              </span>
            </button>
          </div>
          <div className="space-y-2.5">
            {visibleLevels.map((level, i) => {
              const unlocked = isUnlocked(level, levelProgress);
              // Upcoming levels stay a surprise: only finished levels, the
              // current one and ONE locked "Upcoming Order" are listed — no
              // name, dish, ingredient or chapter theme until it unlocks.
              if (!unlocked) {
                const newChapter = i === 0 || level.chapter !== visibleLevels[i - 1]!.chapter;
                return (
                  <div key={level.id}>
                    {newChapter ? (
                      <p className="pb-1 pt-1.5 font-display text-[13.5px] uppercase tracking-[0.05em] text-walnut/90">
                        Chapter {level.chapter} · ???
                      </p>
                    ) : null}
                    <div className="flex items-center justify-between gap-3 rounded-[16px] border border-dashed border-walnut/20 bg-ivory/30 p-2.5">
                      <div className="opacity-90">
                        <p className="font-display text-[16.5px] font-black leading-none text-walnut-dark">
                          Upcoming Order
                        </p>
                        <p className="font-hand text-[12.5px] leading-tight text-walnut/90">
                          🔒 finish the level above
                        </p>
                      </div>
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-walnut/10 text-[18px]">
                        🔒
                      </span>
                    </div>
                  </div>
                );
              }
              const canOpen = unlocked;
              const completed = isCompleted(level.id, levelProgress);
              const prevChapter = i > 0 ? visibleLevels[i - 1]!.chapter : null;
              const showChapterDivider = level.chapter !== prevChapter;
              // Difficulty is a pre-play word estimate
              // (levelMastery.describeDifficulty), never a performance
              // score — no stars, no percentage mastery anywhere on this
              // screen. "prepared already" above already covers
              // completion in plain words; this row is just the pre-play
              // difficulty word and the reward preview.
              const difficulty = describeDifficulty(level);
              // This level's OWN reward (level.unlockReward, ~a dozen
              // levels — see levelTypes.ts) takes priority when present;
              // every other level falls back to the derived "what's next"
              // timeline so the player always sees something truthful,
              // never a fabricated per-level reward.
              // Only while it is still true (liveUnlockReward: since every knife and board
              // is for sale by Level 5, a later level's knife no longer "unlocks" there).
              const ownUnlock = liveUnlockReward(level);
              const ownReward = ownUnlock
                ? {
                    atLevel: levelNumber(level.id),
                    name: ownUnlock.name,
                    icon: REWARD_TYPE_ICON[ownUnlock.type],
                  }
                : null;
              const nextReward = ownReward ?? getNextRewardPreview(levelNumber(level.id));
              // A knife or board a level "unlocks" becomes BUYABLE in the Market —
              // it is never handed over, so the row says so rather than "Reward".
              const marketUnlock = ownUnlock?.type === "knife" || ownUnlock?.type === "board";
              const rewardLabel = ownReward ? "Unlocks" : "Next";
              // A row showing its OWN reward would otherwise hide a kitchen
              // background unlocking right behind it (Lv 40 Cleaver → Lv 41
              // Established Kitchen), so that one case gets a second hint.
              const stageAfter = ownReward
                ? getNextKitchenStagePreview(levelNumber(level.id))
                : null;
              return (
                <div key={level.id} data-level-row={level.id}>
                  {showChapterDivider ? (
                    <p className="pb-1 pt-1.5 font-display text-[13.5px] uppercase tracking-[0.05em] text-walnut/90">
                      Chapter {level.chapter} · {CHAPTER_TITLES[level.chapter] ?? level.chapterId}
                    </p>
                  ) : null}
                  <div className="flex items-end justify-between gap-3 rounded-[16px] border border-walnut/10 bg-ivory/40 p-2.5">
                    <div className={canOpen ? undefined : "opacity-50"}>
                      <p className="font-display text-[16.5px] font-black leading-none text-walnut-dark">
                        {level.title}
                      </p>
                      <p className="font-hand text-[12.5px] leading-tight text-walnut/90">
                        {!unlocked
                          ? "locked · finish the level before it"
                          : completed
                            ? "prepared already · replay pays nothing"
                            : `ready to prepare · ${payText(save, level)}`}
                      </p>
                      {/* Pass 3 (Levels 1–15): the best stars — the engine's own grade
                          on the dish, never money (levelGoals.ts). */}
                      {RESTAURANT_MODE && completed && hasLevelGoals(levelNumber(level.id))
                        ? (() => {
                            const stars = levelStars(save, level);
                            return stars === null ? null : (
                              <p
                                className="font-display text-[14px] text-caramel"
                                data-level-stars={stars}
                              >
                                {starText(stars)}{" "}
                                <span className="font-bold text-walnut/90">
                                  best ·{" "}
                                  {stars === 0 ? "keep practising" : STAR_GRADES[stars - 1]!.grade}
                                </span>
                              </p>
                            );
                          })()
                        : null}
                      {RESTAURANT_MODE &&
                      canOpen &&
                      !completed &&
                      levelNumber(level.id) >= INGREDIENT_LIST_FROM &&
                      hasLevelGoals(levelNumber(level.id)) ? (
                        <DishIngredientsToggle save={save} level={level} />
                      ) : null}
                      {canOpen && !completed ? (
                        <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                          <span className="font-ui text-[11px] font-bold text-walnut/90">
                            {difficulty}
                          </span>
                          {nextReward && !campaignComplete ? (
                            <span className="font-ui text-[11px] font-bold text-caramel">
                              {nextReward.icon} {rewardLabel}: {nextReward.name}
                              {ownReward
                                ? marketUnlock
                                  ? " in the Market"
                                  : ""
                                : `${opensInMarket(nextReward) ? " in the Market" : ""} · ${u.lv(nextReward.atLevel)}`}
                            </span>
                          ) : null}
                          {stageAfter && !campaignComplete ? (
                            <span className="font-ui text-[11px] font-bold text-caramel">
                              {stageAfter.icon} Next: {stageAfter.name} · {u.lv(stageAfter.atLevel)}
                            </span>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="grid h-11 w-11 place-items-center text-[20px]">
                        {canOpen ? <DishPic recipeId={level.recipeId} emoji={level.emoji} /> : "🔒"}
                      </span>
                      <KButton
                        size="sm"
                        variant={completed ? "ghost" : "sage"}
                        disabled={!canOpen}
                        onClick={() => {
                          if (!canOpen) return;
                          onSelectLevel(level.id);
                          go("gameplay");
                        }}
                      >
                        {completed ? "Replay" : "Prepare"}
                      </KButton>
                    </div>
                  </div>
                </div>
              );
            })}
            {hiddenCount > 0 ? (
              <p className="pt-1 text-center font-hand text-[16px] text-walnut/90">
                + {hiddenCount} more {hiddenCount === 1 ? "order" : "orders"} to discover
              </p>
            ) : null}
          </div>
        </div>
      </div>
      <BottomNav active={null} go={go} />
    </div>
  );
}

/** A thin local header (matching ScreenHeader's own look) so OrderBoard can show the QA/milestone pills the old inline panel had, without ScreenHeader needing a new prop just for this one screen. Phase 15 — also the Recipe Book's one remaining entry point (Step 8): the Recipe Book is real and still fully routed, it's just no longer a primary bottom-nav tab, and "order details" (this full order list) is its natural, uncluttered home. */
function ScreenHeaderBoard({
  go,
  credits,
  latestMilestone,
}: {
  go: (s: ScreenId) => void;
  credits: number;
  latestMilestone?: string | undefined;
}) {
  return (
    // Buttons + wallet on the top row; the title and its pills get the full
    // width below, so neither truncates nor collides with the icons on a
    // 320px phone. Buttons are 48px (the Playables touch-target minimum).
    <header className="px-4 pb-2 pt-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => go("kitchen")}
          aria-label="Back"
          className="press grid h-12 w-12 shrink-0 place-items-center rounded-full border border-walnut/20 bg-ivory/85 text-walnut shadow-soft"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path
              d="M15 5l-7 7 7 7"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        <span className="flex-1" />
        <button
          type="button"
          onClick={() => go("recipes")}
          aria-label="Recipe Book"
          className="press grid h-12 w-12 shrink-0 place-items-center rounded-full border border-walnut/20 bg-ivory/85 text-[18px] text-walnut shadow-soft"
        >
          📖
        </button>
        <Coin n={credits} />
      </div>
      <h1 className="mt-2 font-display text-[24px] font-black leading-none tracking-tight text-walnut-dark">
        Today's Board
      </h1>
      {latestMilestone ? (
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          <span className="rounded-full bg-sage/25 px-2 py-[2px] font-display text-[12.5px] uppercase tracking-[0.05em] text-olive">
            ✦ {latestMilestone} unlocked
          </span>
        </div>
      ) : null}
    </header>
  );
}

/**
 * Pass 3 (Levels 9–15): the dish's own ingredients before cooking — its
 * planned use next to what the fridge holds (levelGoals.dishIngredientsFor).
 * Read-only: opening it buys, uses or changes nothing.
 */
function DishIngredientsToggle({ save, level }: { save: SaveData; level: LevelDefinition }) {
  const [open, setOpen] = useState(false);
  const measure = measureOf(save);
  return (
    <div className="mt-1" data-testid="dish-ingredients">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="press flex min-h-12 items-center gap-1 rounded-full border border-walnut/15 px-3 font-display text-[14.5px] text-walnut-dark card-warm"
      >
        🧾 {open ? "Hide ingredients" : "What's in this dish?"}
      </button>
      {open ? (
        <div className="mt-1 space-y-1" data-testid="dish-ingredients-list">
          {dishIngredientsFor(save, level).map((d) => (
            <div key={d.dish}>
              <p className="font-display text-[14px] text-walnut/90">{d.dish}</p>
              <ul>
                {d.rows.map((r) => (
                  <li
                    key={r.ingredientId}
                    data-dish-ingredient={r.ingredientId}
                    className="font-ui text-[12.5px] text-walnut-dark"
                  >
                    <IngredientIcon
                      id={r.ingredientId}
                      fallback={INGREDIENT_EMOJI[r.ingredientId]}
                    />{" "}
                    {INGREDIENTS[r.ingredientId].name} ·{" "}
                    {formatStockAmount(r.ingredientId, r.need, measure)}
                    <span className={r.have >= r.need ? "text-olive" : "text-brick"}>
                      {" "}
                      (fridge: {formatStockAmount(r.ingredientId, r.have, measure)})
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** Where the plates of a level's dishes sit on the Next Customer card (one, two or three; the first in front). Sizes and offsets in px inside a 202 x 168 box (250 wide for three) that bleeds over the card's left edge. */
const PLATE_CLUSTER = [
  { size: 168, x: [0], y: [0] },
  { size: 132, x: [0, 66], y: [4, 32] },
  { size: 112, x: [0, 68, 136], y: [6, 40, 6] },
] as const;

/* ── Bottom navigation ─────────────────────────────────── */

const NAV: { id: ScreenId; label: string; glyph: string }[] = [
  { id: "kitchen", label: "Kitchen", glyph: "🏠" },
  { id: "shop", label: "Market", glyph: "🛒" },
  { id: "restaurant-map", label: "Restaurant", glyph: "🍽️" },
];

/**
 * `active` = the bottom-bar section the screen belongs to, or null for a
 * screen that is none of the three (the Order Board: Level 1–10 UX pass — it
 * used to light up Kitchen, as if the player were on the Kitchen home).
 */
export function BottomNav({ active, go }: { active: ScreenId | null; go: (s: ScreenId) => void }) {
  const u = useUnlockText();
  const paige = useAssistant();
  // First levels (restaurant build): a section that hasn't opened shows a lock
  // and its level; a tap says when it opens (game/restaurant/firstLevels.ts).
  const reached = useContext(NavLevelContext);
  const attention = useContext(NavAttentionContext);
  // Grandma points at a section that just opened (firstLevels.ts SECTION_POINTER).
  const guide = useContext(NavGuideContext);
  const pointer = guide && active === "kitchen" ? guide : null;
  // The first-run hand (restaurant/firstRunGuide.ts): the glove on one tab and a one-line caption.
  const firstHand = useContext(NavHandContext);
  const handed = pointer ? null : firstHand;
  const [hint, setHint] = useState<string | null>(null);
  useEffect(() => {
    if (!hint) return;
    const t = window.setTimeout(() => setHint(null), 2200);
    return () => window.clearTimeout(t);
  }, [hint]);
  return (
    // Phone landscape: the bar becomes a rail down the left edge (styles.css pads the screen).
    <nav
      data-bottom-nav
      style={HUD_VARS}
      className="kc-nav absolute inset-x-0 bottom-0 z-30 flex items-center justify-around px-2 pb-3 pt-2 land:inset-x-auto land:inset-y-0 land:left-0 land:w-[var(--kc-rail)] land:flex-col land:justify-center land:p-1"
    >
      {/* Every screen with the bottom bar: "▾ More" / "▴ Top" for a list longer than the screen. */}
      <ScrollCue hidden={!!hint || !!pointer} />
      {hint ? (
        <p
          role="status"
          data-testid="nav-lock-hint"
          className="anim-up pointer-events-none absolute inset-x-4 bottom-full mb-2 land:inset-x-auto land:bottom-4 land:left-full land:mb-0 land:ml-2 land:w-max land:max-w-[300px] rounded-full border border-walnut-dark/40 bg-walnut-dark/90 px-4 py-2 text-center font-display text-[15.5px] text-ivory shadow-lift"
        >
          {hint}
        </p>
      ) : null}
      {handed ? (
        <p
          role="status"
          data-testid="first-run-caption"
          className="anim-up pointer-events-none absolute inset-x-4 bottom-full mb-2 land:inset-x-auto land:bottom-4 land:left-full land:mb-0 land:ml-2 land:w-max land:max-w-[300px] rounded-full border border-gold/60 bg-walnut-dark/90 px-4 py-2 text-center font-display text-[15.5px] text-ivory shadow-lift"
        >
          {handed.caption}
        </p>
      ) : null}
      {pointer ? (
        <div
          data-testid="section-pointer"
          data-pointer-tab={pointer.tab}
          className="anim-up absolute inset-x-0 bottom-full h-[1200px] bg-[rgba(30,20,12,0.55)] land:inset-x-auto land:bottom-0 land:left-full land:top-0 land:h-auto land:w-[2000px]"
        >
          {paige?.hired ? (
            // Paige is the voice once she is hired (developer 2026-11-07), as her cutout and speech bubble (2026-11-12); Grandma's paper card until then.
            <div className="absolute inset-x-0 bottom-[56px] flex justify-center land:inset-x-auto land:bottom-0 land:left-4 land:w-[min(440px,calc(100vw-var(--kc-rail)-32px))]">
              <PaigeStage pose="point">
                <p className="paige-title font-display text-walnut-dark">
                  {SECTION_POINTER[pointer.tab].title}
                </p>
                <p className="paige-hand">{SECTION_POINTER[pointer.tab].line}</p>
                <div className="paige-actions">
                  <KButton variant="ghost" className="paige-btn" onClick={pointer.dismiss}>
                    Later
                  </KButton>
                  <KButton
                    variant="copper"
                    className="paige-btn paige-main"
                    onClick={() =>
                      pointer.tab === "shop" ? openMarketIngredients(go) : go(pointer.tab)
                    }
                  >
                    Show me ›
                  </KButton>
                </div>
              </PaigeStage>
            </div>
          ) : (
            <div className="paper absolute inset-x-4 bottom-[64px] rounded-3xl p-4 shadow-lift land:inset-x-auto land:bottom-4 land:left-4 land:w-[340px]">
              <p className="font-display text-[19px] font-black leading-tight text-walnut-dark">
                {SECTION_POINTER[pointer.tab].title}
              </p>
              <p className="mt-1 font-hand text-[16px] leading-snug text-walnut">
                👵 “{SECTION_POINTER[pointer.tab].line}”
              </p>
              <div className="mt-3 flex gap-2">
                <KButton variant="ghost" className="min-h-12 flex-1" onClick={pointer.dismiss}>
                  Later
                </KButton>
                <KButton
                  variant="copper"
                  className="min-h-12 flex-[2]"
                  onClick={() =>
                    pointer.tab === "shop" ? openMarketIngredients(go) : go(pointer.tab)
                  }
                >
                  Show me →
                </KButton>
              </div>
            </div>
          )}
        </div>
      ) : null}
      {/* A wide window: the three places on one wooden panel that floats over the room (developer 2026-12-30, their mock-up); upright: the bar itself. */}
      <div className="kc-rail-panel contents land:relative land:flex land:w-full land:flex-col land:gap-2 land:px-1 land:py-[9px] landx:gap-3 landx:px-[9px] landx:py-[15px]">
        <img
          src={hudUrl("twig")}
          alt=""
          aria-hidden
          draggable={false}
          className="pointer-events-none absolute -top-[19px] left-0 z-10 hidden w-[46px] -rotate-[14deg] landx:block"
        />
        {NAV.map((n) => {
          const on = n.id === active;
          const pointed = pointer?.tab === n.id;
          const opensAt =
            RESTAURANT_MODE && reached !== null && !isTabOpen(n.id, reached)
              ? tabOpensAt(n.id)
              : null;
          const locked = opensAt !== null;
          return (
            <button
              key={n.id}
              type="button"
              onClick={() =>
                locked ? setHint(`🔒 ${n.label} opens ${u.when(opensAt!)}`) : go(n.id)
              }
              aria-label={
                locked
                  ? `${n.label}, opens ${u.when(opensAt!)}`
                  : attention.nav[n.id]
                    ? `${n.label}, ${attention.nav[n.id]} ${attention.nav[n.id] === 1 ? "item needs" : "items need"} attention`
                    : undefined
              }
              data-nav={n.id}
              data-locked={locked || undefined}
              className={cn(
                "press relative flex min-h-12 min-w-[56px] flex-col items-center justify-center gap-0.5 rounded-2xl px-2 py-1.5 land:px-0.5 kc-rail-tile land:min-h-[88px] land:w-full land:rounded-[18px] landx:min-h-[100px] landx:pb-2.5",
                on && "kc-rail-tile--on",
                pointer && !pointed && "opacity-40",
                pointed && "ring-2 ring-gold",
              )}
              style={
                on || pointed
                  ? { background: pointed ? "rgba(246,232,204,0.22)" : "rgba(246,232,204,0.14)" }
                  : undefined
              }
            >
              {pointed ? (
                // The glove's fingertip rests on the tab's icon (PointerHand: x 30/64, y 6/80),
                // tilted around it so the hand leans off the tab's name.
                <span
                  data-testid="pointer-hand"
                  className="pointer-events-none absolute left-1/2 top-2 z-10 -ml-[20px]"
                  style={{ transformOrigin: "20px 4px", transform: "rotate(-24deg)" }}
                >
                  <PointerHand size={42} />
                </span>
              ) : null}
              {handed?.tab === n.id && !pointed ? (
                <span
                  data-testid="first-run-hand"
                  data-hand-tab={n.id}
                  className="pointer-events-none absolute left-1/2 top-2 z-10 -ml-[20px]"
                  style={{ transformOrigin: "20px 4px", transform: "rotate(-24deg)" }}
                >
                  <PointerHand size={42} />
                </span>
              ) : null}
              {/* First levels: a section that just opened says so for two levels. */}
              {RESTAURANT_MODE && !locked && reached !== null && isTabNew(n.id, reached) ? (
                <span
                  data-nav-new
                  className="absolute -top-1 right-0 rounded-full bg-caramel px-1.5 font-display text-[13px] leading-[15px] text-ivory shadow-soft"
                >
                  NEW
                </span>
              ) : null}
              {!locked && attention.nav[n.id] ? (
                <span
                  aria-hidden="true"
                  title={`${attention.nav[n.id]} ${attention.nav[n.id] === 1 ? "item needs" : "items need"} attention`}
                  className="absolute -right-0.5 -top-1 grid h-[18px] w-[18px] place-items-center rounded-full border border-[#fff0d0] bg-[#d83b2e] font-display text-[14px] leading-none text-white shadow-[0_2px_5px_rgba(0,0,0,0.55)] landx:-right-1.5 landx:-top-1.5 landx:h-[22px] landx:w-[22px] landx:border-2 landx:text-[15px]"
                >
                  !
                </span>
              ) : null}
              <span
                className={cn(
                  "text-[17.5px] land:text-[34px] land:leading-none",
                  !locked && "land:!opacity-100 land:!filter-none",
                )}
                style={{
                  filter: on ? "none" : "grayscale(0.5)",
                  opacity: locked ? 0.6 : on ? 1 : 0.72,
                }}
              >
                {locked ? (
                  <span className="whitespace-nowrap font-display text-[13px] text-ivory">
                    {u.badge(opensAt!)}
                  </span>
                ) : navArtUrl(n.id) ? (
                  <>
                    <img
                      src={navArtUrl(n.id)!}
                      alt=""
                      draggable={false}
                      className="hidden h-[60px] w-[60px] object-contain drop-shadow-[0_2px_2px_rgba(30,12,2,0.45)] land:block"
                    />
                    <span className="land:hidden">{n.glyph}</span>
                  </>
                ) : (
                  n.glyph
                )}
              </span>
              <span
                className={cn(
                  "font-display text-[13px] leading-[14px] tracking-wide land:tracking-normal land:font-display land:text-[10.5px] land:font-black land:[@media(min-height:600px)]:text-[13px]",
                  on ? "land:!text-[#3a1d0c]" : "land:!text-[#f8e6b4]",
                )}
                style={{
                  color: on
                    ? "#ffd86a"
                    : locked
                      ? "rgba(246,232,204,0.68)"
                      : "rgba(246,232,204,0.88)",
                }}
              >
                {n.label}
              </span>
              {/* "you are here", in a tall enough wide window */}
              {on ? (
                <img
                  src={toonArt("tick")}
                  alt=""
                  aria-hidden
                  draggable={false}
                  className="pointer-events-none absolute -bottom-[15px] left-1/2 hidden h-[23px] w-[23px] -translate-x-1/2 landx:block"
                />
              ) : null}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

/**
 * The Kitchen's top-left card in the restaurant build (developer 2026-10-09):
 * the restaurant's place in the city guide, a bar to the next rival and who
 * that is (restaurant/cityRanking.ts). Opens Restaurant Progress.
 */
/**
 * The next kitchen upgrade (Transformation Phase C): its existing name, price and
 * level, and the wallet's progress towards it. Read-only — building happens on
 * the Kitchen Upgrades screen it opens. Hidden once every tier is built.
 */
function NextKitchenStrip({
  save,
  go,
  covered,
}: {
  save: SaveData;
  go: (s: ScreenId) => void;
  covered: boolean;
}) {
  const u = useUnlockText();
  const next = nextKitchenUpgrade(save);
  if (!next) return null;
  const pct = Math.round(next.progress * 100);
  // A tier the game will require says when (requiredUpgrades.ts).
  const due = requiredIn(save, "kitchen", next.id, restaurantLevelOf(save.levelProgress));
  return (
    <button
      type="button"
      onClick={() => go("kitchen-upgrades")}
      data-testid="next-kitchen-strip"
      data-state={next.ready ? "ready" : next.state}
      aria-label={`Next kitchen: ${next.name}, ${formatUsd(next.price)}${next.state === "locked" ? `, opens ${u.when(next.unlockLevel)}` : ""}. You have ${formatUsd(save.credits)}.`}
      className={cn(
        "press kc-next-kitchen min-h-12 w-[188px] max-w-full rounded-2xl px-3 py-1.5 text-left landx:flex landx:min-h-[134px] landx:w-[250px] landx:flex-col landx:justify-center landx:gap-1 landx:rounded-[18px] landx:px-3.5 landx:py-2",
        covered && "invisible",
      )}
    >
      <p className="flex items-center gap-1.5 whitespace-nowrap font-display text-[13px] text-[#fff4dc] landx:text-[17px]">
        <Art
          name="icons-a/storefront"
          fallback={<span aria-hidden>🏠</span>}
          className="h-[20px] w-[20px] shrink-0 landx:h-[34px] landx:w-[34px]"
        />
        <span className="min-w-0 truncate">{next.name}</span>
      </p>
      <span className="mt-1 block h-[7px] overflow-hidden rounded-full bg-black/40 ring-1 ring-[#e9b54a]/40 landx:h-[9px]">
        <span
          className="block h-full rounded-full"
          style={{
            width: `${pct}%`,
            background: "linear-gradient(180deg,#ffe27a,#f0a81c)",
          }}
        />
      </span>
      {/* The price always shows in full; the status sits beside it (320 px: the name may truncate, never the price). */}
      <p className="mt-1 flex items-center justify-between gap-1.5 whitespace-nowrap font-display text-[12px] leading-none text-[#fff4dc] landx:mt-1.5 landx:text-[15px]">
        <span>{formatUsd(next.price)}</span>
        {due !== null && due <= REQUIRED_NOTICE_SERVICES ? (
          <span className="text-[#ffd86a]" data-testid="next-kitchen-due">
            {due === 0 ? "Needed now" : `In ${due} service${due === 1 ? "" : "s"}`}
          </span>
        ) : (
          <span className={next.ready ? "text-[#a9e66a]" : undefined}>
            {next.ready
              ? "✓ Ready"
              : next.state === "locked"
                ? u.badge(next.unlockLevel)
                : `${pct}%`}
          </span>
        )}
      </p>
    </button>
  );
}

/** After the home goes calm: longer than the daily gift's own wait, so the gift always asks first. */
const DARE_POPUP_DELAY_MS = 1700;

/** The offered dares already counted in this run of the app ("<day>:<dare id>"). */
const OFFERED_DARES_SENT = new Set<string>();

/** The least height the open Next Customer details are squeezed to when no dare is shown (with a dare, its own height is the least; audit F3). */
const DETAILS_MIN = 64;

/**
 * TODAY'S DARE (Chef Pride plan, Phase 3b, developer 2026-11-23): one optional challenge a day (restaurant/skillChallenges.ts). Offered with a playful line (the next
 * rival's chef "dares" the player from the ranking news), taken with one tap, never forced: "Not today" hides it, a won dare says so. Nothing is lost by ignoring it.
 */
function DareRow({
  save,
  view,
  reached,
  onDare,
}: {
  save: SaveData;
  view: DareView;
  reached: number;
  onDare: (action: "take" | "decline") => void;
}) {
  const next = cityRanking(save).next;
  const chef = next ? rivalChefOf(next.id) : undefined; // the same chef as the popup, from the first dare
  const { dare, status } = view;
  const progress = dareProgressText(view);
  return (
    <div
      // Short windows (audit F3): the dare comes first in the details, drops its flavour line and its rival prefix, and keeps the ask and two 48 px buttons; a short and
      // WIDE window (a phone on its side) lays the ask and the buttons in one row.
      className="mt-2 rounded-xl border border-copper/35 bg-[#fff3d6]/80 px-2.5 py-2 [@media(max-height:700px)]:order-first [@media(max-height:700px)]:mt-0 [@media(max-height:700px)]:py-1.5 [@media(max-height:620px)]:py-1 [@media(max-height:700px)_and_(min-width:480px)]:flex [@media(max-height:700px)_and_(min-width:480px)]:items-center [@media(max-height:700px)_and_(min-width:480px)]:gap-3"
      data-testid="kitchen-dare"
      data-dare={dare.id}
      data-status={status}
    >
      <div className="min-w-0 flex-1">
        <p className="font-display text-[11.5px] uppercase tracking-[0.05em] text-caramel">
          {dare.icon}{" "}
          <span className="[@media(max-height:700px)]:hidden">
            {chef ? `${chefCallName(chef)} dares you` : "Today's dare"} ·{" "}
          </span>
          {dare.title}
        </p>
        {status === "won" ? (
          <p
            className="font-hand text-[13.5px] leading-snug text-olive"
            data-testid="kitchen-dare-won"
          >
            ★ Dare won! +{REPUTATION.DARE} Reputation. A new one tomorrow.
          </p>
        ) : (
          <>
            <p
              className={cn(
                "font-script text-[15px] leading-snug text-walnut-dark",
                status === "offered" && "[@media(max-height:700px)]:hidden",
              )}
            >
              {status === "offered" ? `“${dare.say}”` : dare.ask}
            </p>
            {status === "offered" ? (
              <p
                className="line-clamp-2 hidden font-ui text-[11.5px] font-bold leading-[1.15] text-walnut/90 [@media(max-height:700px)]:block"
                data-testid="kitchen-dare-ask"
              >
                {dare.ask}
              </p>
            ) : null}
            {status === "accepted" && dare.goal > 1 ? (
              <div className="mt-1" data-testid="kitchen-dare-progress">
                <span className="block h-[5px] overflow-hidden rounded-full bg-walnut/15">
                  <span
                    className="block h-full rounded-full bg-copper"
                    style={{ width: `${Math.round((view.progress / dare.goal) * 100)}%` }}
                  />
                </span>
                <p className="mt-0.5 font-ui text-[11.5px] font-bold text-walnut/90">{progress}</p>
              </div>
            ) : null}
          </>
        )}
      </div>
      {status === "offered" ? (
        <div className="mt-1.5 flex gap-2 [@media(max-height:620px)]:mt-1 [@media(max-height:700px)_and_(min-width:480px)]:mt-0 [@media(max-height:700px)_and_(min-width:480px)]:w-[330px] [@media(max-height:700px)_and_(min-width:480px)]:shrink-0">
          <KButton
            variant="green"
            size="sm"
            full
            className="h-12"
            data-testid="kitchen-dare-take"
            onClick={() => onDare("take")}
          >
            Take the dare
          </KButton>
          <KButton
            variant="cream"
            size="sm"
            full
            className="h-12"
            data-testid="kitchen-dare-decline"
            onClick={() => onDare("decline")}
          >
            Not today
          </KButton>
        </div>
      ) : null}
    </div>
  );
}

function CityRankBadge({ save }: { save: SaveData }) {
  const u = useUnlockText();
  const c = cityRanking(save);
  const bar = reputationBar(c);
  // Chef Pride (Phase 3a): the title the player wears, next to the rank, on a tall window only.
  const lead =
    restaurantLevelOf(save.levelProgress) >= CHEF_TITLES_FROM_LEVEL ? leadingTitle(save) : null;
  // Chef Pride (Phase 2): on a tall window, from the ranking news, the next rival's chef (the card stays two lines on a short one).
  const chef =
    c.next && restaurantLevelOf(save.levelProgress) >= RANKING_NEWS_FROM_LEVEL
      ? rivalChefOf(c.next.id)
      : undefined;
  return (
    <>
      {/* On a short screen (under 700 px high) the small heading goes and the chip shrinks to "+44" beside the place; the rival's name line goes too: the
          card must stay as short as it was (kitchenfit). */}
      {/* The plate (developer 2026-12-16, "make it more aesthetic"): a chef's toque on the top edge and the heading between two gold rules, on a tall window only. */}
      <Art
        name="icons-a/toque"
        className="kc-plate-hat pointer-events-none absolute -top-[13px] left-1/2 z-10 h-[22px] w-[30px] -translate-x-1/2 [@media(max-height:699px)]:hidden landx:-top-[25px] landx:h-[30px] landx:w-[42px]"
      />
      <img src={hudUrl("twig")} alt="" aria-hidden draggable={false} className="kc-plate-twig" />
      <img
        src={hudUrl("twig")}
        alt=""
        aria-hidden
        draggable={false}
        className="kc-plate-twig kc-plate-twig--left"
      />
      <PlateHeading className="[@media(max-height:699px)]:hidden" />
      <div className="flex items-center justify-between gap-1.5">
        <p className="flex min-w-0 items-center whitespace-nowrap font-display text-[19px] leading-tight text-ivory [text-shadow:0_2px_0_rgb(52_26_8/0.7)] [@media(max-height:699px)]:text-[15px] landx:[@media(min-height:700px)]:text-[29px]">
          <img
            src={hudUrl("cup")}
            alt=""
            aria-hidden
            draggable={false}
            className="mr-2 hidden h-[46px] w-[58px] shrink-0 landx:[@media(min-height:700px)]:block"
          />
          <Art
            name="pieces/trophy"
            fallback={<span aria-hidden>🏆</span>}
            className="mr-1 h-[22px] w-[22px] max-[479px]:h-[18px] max-[479px]:w-[18px] shrink-0 [@media(max-height:699px)]:h-[18px] [@media(max-height:699px)]:w-[18px] landx:[@media(min-height:700px)]:hidden"
          />
          <span className="min-w-0 truncate">
            #{c.rank}{" "}
            {/* a phone's plate has room for the place and the title, not for "of 50" too */}
            <span className={cn("text-ivory/80 landx:text-ivory", lead && "max-[479px]:sr-only")}>
              of {c.total}
            </span>
          </span>
          {lead ? (
            <>
              <span
                aria-hidden
                className="mx-2 max-[479px]:mx-1.5 hidden h-4 w-px shrink-0 bg-[#e9b54a]/50 [@media(min-height:600px)]:inline-block"
              />
              <span
                data-testid="kitchen-chef-title"
                className="hidden min-w-0 truncate pr-1 font-script text-[15px] landx:[@media(min-height:700px)]:text-[20px] max-[479px]:text-[14px] font-normal text-[#f3c65a] [@media(min-height:600px)]:inline"
              >
                {lead.title}
              </span>
            </>
          ) : null}
        </p>
        <RankUpChip bar={bar} short className="hidden [@media(max-height:699px)]:inline-flex" />
      </div>
      {/* The reputation bar (developer 2026-12-16): the points that beat the next rival, the number in the bar; never hidden, even on a short screen. */}
      <div className="mt-1.5 min-w-[140px] [@media(max-height:699px)]:mt-1">
        <ReputationBar bar={bar} size="sm" />
      </div>
      <div className="mt-1.5 flex items-center gap-x-1.5 gap-y-1 [@media(min-width:480px)]:flex-wrap [@media(max-height:699px)]:hidden">
        <RankUpChip
          bar={bar}
          trim
          className="kc-rank-up landx:px-3 landx:py-[5px] landx:text-[13px]"
        />
        <RivalPill
          crown={bar.state === "top"}
          testid="kitchen-rank-line"
          className={cn(
            "max-w-full landx:py-1 landx:pr-3 landx:text-[13px]",
            // (a long name on a phone's narrow plate: the whole name, without its little picture)
            (bar.nextName ?? "").length > 10 &&
              "max-[479px]:px-2 max-[479px]:tracking-tight max-[479px]:[&>:first-child]:hidden",
          )}
        >
          {bar.state === "chase" || bar.state === "close" ? bar.nextName : bar.line}
        </RivalPill>
      </div>
      {chef ? (
        <p
          data-testid="kitchen-rival-chef"
          className="mt-1 hidden items-center gap-1.5 font-display text-[13px] leading-none text-[#ffd86a] [@media(min-height:700px)]:flex landx:mt-2 landx:justify-center landx:text-[#ffe9b8]"
        >
          <span
            aria-hidden
            className="h-px w-3 shrink-0 bg-gradient-to-r from-transparent to-[#e9b54a]/60 landx:hidden"
          />
          <span className="min-w-0 truncate whitespace-nowrap">
            {chefCallName(chef)}
            {/* the dare has no room on a phone's plate: the name alone, never half a sentence */}
            <span className="max-[479px]:hidden">: “{chef.dare}”</span>
          </span>
          <span
            aria-hidden
            className="h-px min-w-0 flex-1 bg-gradient-to-l from-transparent to-[#e9b54a]/60 landx:hidden"
          />
        </p>
      ) : null}
    </>
  );
}
