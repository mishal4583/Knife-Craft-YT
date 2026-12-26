import { DishPic } from "./common/DishPic";
import { LandscapeBackdrop } from "@/components/kc/game/LandscapeBackdrop";
import { useEscapeClose } from "./common/useEscapeClose";
import { useLandscape } from "./game/layoutMode";
import {
  SettingsOrnament,
  SettingsCard,
  SettingsChip,
  SettingsHead,
  SettingsPage,
  SettingsRow,
  SettingsSwitch,
} from "./settings/SettingsParts";
import { AudioManager, musicVolumeOf } from "@/game/AudioManager";
import { useState, type CSSProperties } from "react";
import { useUnlockText } from "./navLevel";
import { RestaurantNameField } from "./RestaurantNameCard";
import type { Measure } from "@/game/business/measure";
import type { ScreenId } from "./data";
import { paidLevelReward } from "@/game/levels/levelRewards";
import type { SaveData } from "@/game/SaveManager";
import { KButton, Panel, ScreenHeader, Steam } from "./common/primitives";
import { dollars, formatUsd, formatUsdChange } from "@/game/money";
import { BottomNav } from "./Kitchen";
import { ToonMeter, ToonNum, ToonRibbon, toonCssUrl } from "./toon/Toon";
import { cn } from "@/lib/utils";
import {
  pickDailyLevel,
  hasClaimedToday,
  DAILY_ORDER_BONUS_COINS,
} from "@/game/daily/DailyOrderManager";
import {
  endlessPool,
  coinsEarnedToday,
  capRemainingToday,
  ENDLESS_DAILY_COIN_CAP,
} from "@/game/daily/EndlessServiceManager";
import { LAST_CAMPAIGN_LEVEL } from "@/game/restaurant/restaurantProgression";

// JournalHome (the old "Chef's Journal" hub screen, plus its private
// Stat/JournalRow helpers) was removed in Phase 15 — its rows were
// redistributed to real homes rather than kept as one dashboard: My
// Knives/My Boards -> Restaurant Progress (+ the Market for equipping),
// My Kitchen -> Kitchen Upgrade, Market -> Shop, Chef Rank -> the Kitchen
// HUD + Restaurant Progress, Settings -> the small gear icon on Kitchen
// Home. Its "Best Preparations" list and the ACHIEVEMENTS mock array
// (never backed by SaveManager) had no other natural home and were
// dropped rather than carried into a screen with nowhere left to live —
// every real number they showed (recipeProgress, ownedKnifeIds/
// ownedBoardIds, campaign level) still lives in SaveData untouched.

/* ── Daily order ───────────────────────────────────────── */

/**
 * DAILY_ORDER — a real screen, corrective pass. Previously a fully
 * static mockup (hardcoded "Fresh Garden Salad"/"98%"/"Chef XP", never
 * wired into ScreensRouter — "Accept Order" just navigated to whatever
 * level happened to be active). Now: the level shown is genuinely
 * today's featured pick (DailyOrderManager.pickDailyLevel, deterministic
 * per calendar day, drawn only from levels already unlocked), the
 * reward line is the level's own real coin reward plus the real daily
 * bonus, and "Prepare Order" starts that exact level via `onStartDaily`
 * (App.tsx's `startDaily`, which also puts the session in `daily` mode
 * so completion pays the bonus instead of normal campaign progression).
 * No stars, no percentage — a plain "claimed today" state once the
 * bonus has already been collected.
 */
export function DailyOrder({
  go,
  save,
  onStartDaily,
}: {
  go: (s: ScreenId) => void;
  save: SaveData;
  onStartDaily: () => void;
}) {
  const today = new Date();
  const level = pickDailyLevel(save.levelProgress, today);
  const claimed = hasClaimedToday(save.dailyOrder, today);

  return (
    <div className="relative h-full w-full overflow-hidden bg-cream">
      <div className="absolute inset-0 bg-[radial-gradient(90%_50%_at_50%_10%,rgba(216,168,78,0.32),transparent_62%)]" />
      <LandscapeBackdrop section="kitchen" wash="page" />
      <div className="relative flex h-full flex-col overflow-y-auto no-scrollbar pb-24">
        <ScreenHeader
          title="Today's Special"
          subtitle="one order, no hurry"
          onBack={() => go("kitchen")}
        />

        <div className="flex flex-1 flex-col justify-center px-4">
          <div className="toon-card anim-up relative rounded-[24px] p-5">
            <Steam className="left-[46%] top-8" />
            <div className="flex justify-center">
              <ToonRibbon tone="orange">Today's Special</ToonRibbon>
            </div>
            {/* The chalkboard (kit sheet S3): today's dish is "written" on it. */}
            <div
              className="toon-chalk mt-3"
              style={{ ["--chalk" as string]: toonCssUrl("chalkboard-frame") }}
            >
              <div className="grid h-[76px] w-[76px] shrink-0 place-items-center rounded-full border-[3px] border-[var(--toon-outline)] bg-[radial-gradient(circle_at_50%_30%,#fff4dc,#fdf5df)] text-[46px] leading-none shadow-[0_3px_0_var(--toon-outline)]">
                <DishPic recipeId={level.recipeId} emoji={level.emoji} />
              </div>
              <p className="mt-2 text-center font-display text-[24px] leading-none text-[#fff4d6] [text-shadow:0_2px_0_rgb(0_0_0/0.45)]">
                {level.title}
              </p>
              <p className="mt-1 text-center font-display text-[14px] text-[#fbf4dd]">
                {level.subtitle}
              </p>
            </div>
            <div className="toon-well mt-4 space-y-2 px-3 py-2.5 font-display text-[16px] text-[var(--toon-ink)]">
              <div className="flex items-center justify-between">
                <span>Reward</span>
                <ToonNum size="md" coin>
                  {formatUsdChange(paidLevelReward(level))}
                </ToonNum>
              </div>
              <div className="flex items-center justify-between">
                <span>Today's bonus</span>
                {claimed ? (
                  <span className="text-[14px] text-[#2f7a1d]">already claimed today</span>
                ) : (
                  <ToonNum size="md" tone="green" coin>
                    {formatUsdChange(DAILY_ORDER_BONUS_COINS)}
                  </ToonNum>
                )}
              </div>
              <div className="flex items-center justify-between">
                <span>Streak</span>
                <span>
                  🔥 {save.dailyOrder.streak} day{save.dailyOrder.streak === 1 ? "" : "s"}
                </span>
              </div>
            </div>
            <div className="mt-4">
              <KButton full size="lg" variant="green" onClick={onStartDaily}>
                {claimed ? "Prepare Again" : "Prepare Order"}
              </KButton>
            </div>
          </div>
          <p className="pt-4 text-center font-display text-[15px] text-[#8a5a24]">
            ⏳ no rush · missing a day locks nothing
          </p>
        </div>
      </div>
      <BottomNav active="kitchen" go={go} />
    </div>
  );
}

/* ── Endless Service ───────────────────────────────────── */

/**
 * ENDLESS_SERVICE — corrective pass, new screen. Cycles through the
 * campaign's own SERVICE-type levels (EndlessServiceManager.endlessPool
 * — Levels 91-100 and 117-120, whichever are already unlocked), one
 * "Prepare" at a time, no timer (Law 5), no new recipes. Shows today's
 * running coin total against the daily cap plainly — once the cap is
 * reached, the button still works (the mode never stops), it just says
 * so instead of promising more coins it won't pay.
 */
export function EndlessService({
  go,
  save,
  onStartEndless,
}: {
  go: (s: ScreenId) => void;
  save: SaveData;
  onStartEndless: () => void;
}) {
  const u = useUnlockText();
  const today = new Date();
  const pool = endlessPool(save.levelProgress);
  const earnedToday = coinsEarnedToday(save.endless, today);
  const remaining = capRemainingToday(save.endless, today);
  const capReached = remaining <= 0;

  return (
    <div className="relative h-full w-full overflow-hidden bg-cream">
      <div className="absolute inset-0 bg-[radial-gradient(90%_50%_at_50%_10%,rgba(125,146,112,0.3),transparent_62%)]" />
      <LandscapeBackdrop section="kitchen" wash="page" />
      <div className="relative flex h-full flex-col overflow-y-auto no-scrollbar pb-24">
        <ScreenHeader
          title="Endless Service"
          subtitle="ongoing earnings after the campaign"
          onBack={() => go("kitchen")}
        />

        <div className="px-4 pt-2">
          <Panel className="p-4">
            <p className="font-display text-[13.5px] uppercase tracking-[0.05em] text-caramel">
              Today
            </p>
            <div className="mt-2 space-y-2 font-display text-[16px] text-[var(--toon-ink)]">
              <div className="flex justify-between">
                <span>Earned today</span>
                <span>
                  {formatUsd(earnedToday)} / {formatUsd(ENDLESS_DAILY_COIN_CAP)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Status</span>
                <span className={capReached ? "text-[#8a5a24]" : "text-[#2f7a1d]"}>
                  {capReached ? "Daily earnings limit reached" : "Earning normally"}
                </span>
              </div>
            </div>
            <div className="mt-2">
              <ToonMeter value={earnedToday / ENDLESS_DAILY_COIN_CAP} tone="gold" />
            </div>
          </Panel>
        </div>

        <div className="flex flex-1 flex-col justify-center px-4">
          {pool.length === 0 ? (
            <Panel className="p-5 text-center">
              <p className="text-[40px] leading-none">🔒</p>
              <p className="mt-2 font-display text-[20px] text-[var(--toon-ink)]">
                Unlocks {u.final}
              </p>
              <p className="mt-1 font-display text-[15px] leading-snug text-[#8a5a24]">
                ♾️ Serve orders back to back · 💵 up to {formatUsd(ENDLESS_DAILY_COIN_CAP)} a day
              </p>
            </Panel>
          ) : (
            <Panel className="p-5 text-center">
              <p className="text-[48px] leading-none">🍽️</p>
              <p className="mt-2 font-display text-[22px] text-[var(--toon-ink)]">
                {pool.length} service{pool.length === 1 ? "" : "s"} in rotation
              </p>
              <p className="mt-1 font-display text-[15px] text-[#8a5a24]">
                {capReached
                  ? "📖 still counts · 💵 earnings back tomorrow"
                  : `up to ${formatUsdChange(remaining)} left today`}
              </p>
              <div className="mt-4">
                <KButton full size="lg" variant="green" onClick={onStartEndless}>
                  Prepare
                </KButton>
              </div>
            </Panel>
          )}
          <p className="pt-4 text-center font-display text-[15px] text-[#8a5a24]">
            no lives · no timer · stop any time
          </p>
        </div>
      </div>
      <BottomNav active="kitchen" go={go} />
    </div>
  );
}

/* ── Settings ──────────────────────────────────────────── */

export function Settings({
  go,
  settings,
  onToggleSetting,
  onSetMusicVolume,
  onSetMeasure,
  restaurantName,
  onSetRestaurantName,
  onResetProgress,
}: {
  go: (s: ScreenId) => void;
  settings: {
    sound: boolean;
    music?: boolean;
    musicVolume?: number;
    reducedMotion: boolean;
    measure?: Measure;
    haptics?: boolean;
    calmCuts?: boolean;
  };
  onToggleSetting: (key: "sound" | "music" | "reducedMotion" | "haptics" | "calmCuts") => void;
  onSetMusicVolume: (percent: number) => void;
  /** Restaurant build: pick lb or kg for weighed ingredients (absent in the classic build). */
  onSetMeasure?: ((measure: Measure) => void) | undefined;
  /** Restaurant build: the restaurant's name and its change (restaurant/restaurantName.ts). */
  restaurantName?: string;
  onSetRestaurantName?: (name: string) => void;
  onResetProgress: () => void;
}) {
  const measure: Measure = settings.measure === "kg" ? "kg" : "lb";
  const [nameSaved, setNameSaved] = useState(false);
  const wide = useLandscape();
  useEscapeClose(() => go("kitchen"));
  // The page like the developer's Settings mock-up (2026-12-20): a ribbon title, a Sound card and a Gameplay card side by side (stacked on a phone), the restaurant name
  // below, then weights, credits and reset. Every label below is the one the QA suites read.
  return (
    <SettingsPage wide={wide}>
      <div className="stg-scroll">
        <div className="stg-inner">
          <SettingsHead
            title="Settings"
            subtitle="Customize your game experience"
            onBack={() => go("kitchen")}
          />
          <div className="stg-grid">
            <SettingsCard title="Sound" lead="sound" right={<SettingsOrnament kind="wave" />}>
              <SettingsRow
                as="button"
                art="sound"
                label="Sound"
                note="Game actions, cuts and interactions"
                pressed={settings.sound}
                onClick={() => onToggleSetting("sound")}
              >
                <SettingsSwitch on={settings.sound} />
              </SettingsRow>
              <SettingsRow
                as="button"
                art="music"
                label="Music"
                note="Background music in menus and gameplay"
                pressed={settings.music !== false}
                onClick={() => onToggleSetting("music")}
              >
                <SettingsSwitch on={settings.music !== false} />
              </SettingsRow>
              <MusicVolume
                value={musicVolumeOf(settings)}
                off={settings.music === false}
                onCommit={onSetMusicVolume}
              />
            </SettingsCard>
            <SettingsCard title="Gameplay" lead="gameplay" right={<SettingsOrnament kind="chef" />}>
              <SettingsRow
                as="button"
                art="vibration"
                label="Vibration"
                note="Haptic feedback on actions"
                pressed={settings.haptics !== false && !settings.reducedMotion}
                onClick={() => onToggleSetting("haptics")}
              >
                <SettingsSwitch on={settings.haptics !== false && !settings.reducedMotion} />
              </SettingsRow>
              <SettingsRow
                as="button"
                art="calm"
                label="Calm cuts"
                note="A more relaxed experience"
                pressed={settings.calmCuts === true}
                onClick={() => onToggleSetting("calmCuts")}
              >
                <SettingsSwitch on={settings.calmCuts === true} />
              </SettingsRow>
              <SettingsRow
                as="button"
                art="motion"
                label="Reduced motion"
                note="Simpler animations and effects"
                pressed={settings.reducedMotion}
                onClick={() => onToggleSetting("reducedMotion")}
              >
                <SettingsSwitch on={settings.reducedMotion} />
              </SettingsRow>
            </SettingsCard>
            {onSetRestaurantName && restaurantName !== undefined ? (
              <div className="stg-card-full" data-testid="restaurant-name-setting">
                <SettingsCard
                  title="Restaurant name"
                  lead="name"
                  tone="brown"
                  right={
                    nameSaved ? (
                      <span className="font-display text-[15px]" role="status">
                        ✓ Saved
                      </span>
                    ) : null
                  }
                >
                  <RestaurantNameField
                    key={restaurantName}
                    initial={restaurantName}
                    saveLabel="Save name"
                    testId="settings-restaurant-name"
                    instant
                    onSave={(name) => {
                      onSetRestaurantName(name);
                      setNameSaved(true);
                    }}
                  />
                </SettingsCard>
              </div>
            ) : null}
            {onSetMeasure ? (
              <div className="stg-card-full" data-testid="measure-setting">
                <SettingsCard title="Weights" lead="weights" tone="brown">
                  <div className="stg-pills" role="radiogroup" aria-label="Weights">
                    {(
                      [
                        ["lb", "Pounds (lb)"],
                        ["kg", "Kilograms (kg)"],
                      ] as const
                    ).map(([value, label]) => (
                      <button
                        key={value}
                        type="button"
                        role="radio"
                        aria-checked={measure === value}
                        onClick={() => onSetMeasure(value)}
                        className="stg-name press"
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <p className="stg-row-note px-3 pb-1">Market, fridge and orders</p>
                </SettingsCard>
              </div>
            ) : null}
          </div>
          <div className="stg-foot">
            <p className="stg-credit">KnifeCraft — a small kitchen made by a small team.</p>
            <button type="button" className="stg-reset press" onClick={onResetProgress}>
              Reset Progress
            </button>
          </div>
        </div>
      </div>
      <BottomNav active="kitchen" go={go} />
    </SettingsPage>
  );
}

/**
 * How loud the music is (developer 2026-11-29). The sound follows the finger; the save is written once, when it lifts. It is a music control only:
 * there is no overall mute here (YouTube asks games not to add one), and the platform's own mute always wins.
 */
function MusicVolume({
  value,
  off,
  onCommit,
}: {
  value: number;
  off: boolean;
  onCommit: (percent: number) => void;
}) {
  const [moving, setMoving] = useState<number | null>(null);
  const shown = moving ?? value;
  const commit = () => {
    if (moving === null) return;
    onCommit(moving);
    setMoving(null);
  };
  return (
    <label className="stg-row" data-testid="music-volume">
      <SettingsChip art="volume" />
      <span className="stg-row-text">
        <span className="stg-row-label" style={off ? { opacity: 0.5 } : undefined}>
          Music volume
        </span>
        <span className="stg-slider">
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={shown}
            disabled={off}
            aria-valuetext={`${shown} percent`}
            className="stg-range"
            style={{ "--stg-fill": `${shown}%` } as CSSProperties}
            onChange={(e) => {
              const next = Number(e.target.value);
              setMoving(next);
              AudioManager.setUserMusicVolume(next);
            }}
            onPointerUp={commit}
            onTouchEnd={commit}
            onKeyUp={commit}
            onBlur={commit}
          />
          <span className="stg-percent" aria-hidden="true">
            {shown}%
          </span>
        </span>
      </span>
    </label>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between px-3 py-3">
      <span className="font-ui text-[13.5px] font-bold text-walnut-dark">{label}</span>
      <span className="font-ui text-[12.5px] font-bold text-walnut/90">{value} ›</span>
    </div>
  );
}
