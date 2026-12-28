/**
 * SAVE_MANAGER — the only place that touches persistence.
 *
 * Nothing else in the codebase should call `localStorage` or the
 * `ytgame.game.*Data` methods directly. Running inside YouTube Playables
 * uses the platform's cloud save; everywhere else falls back to
 * localStorage. Both paths go through the same small, versioned JSON
 * shape so a save written on one can still be read after a platform
 * switch (e.g. testing locally, then re-testing inside YouTube).
 */
import { migrateBusinessSuppliesState } from "./business/businessSupplies";
import { migrateEconomy } from "./progression/economyMigration";
import { RESTAURANT_MODE } from "./config/restaurantMode";
import { STARTING_CASH } from "./config/startingTeam";
import { migrateToUnifiedRestaurant } from "./restaurant/restaurantMigration";
import {
  DEFAULT_ECONOMY_STATE,
  LEGACY_ECONOMY_STATE,
  type EconomyState,
} from "./economy/economyState";
import {
  loadCloudSave,
  onPlatformResume,
  onPlatformStorageChange,
  platformInitFailed,
  platformReady,
  saveCloudBackup,
  saveCloudSave,
  sendAnalyticsEvent,
} from "./PlayablesSDK";
import { DEFAULT_LEVEL_PROGRESS, type LevelProgress } from "./levels/LevelManager";
import { migrateCampaignProgress } from "./levels/campaignMigration";
import { DEFAULT_SUPPLIER_ID } from "./economy/supplierDefinitions";
import type { EconomyLedgerEntry } from "./economy/ledgerTypes";
import { DEFAULT_BUSINESS_STATE, type BusinessState } from "./business/businessTypes";
import { migrateBusinessFinanceState } from "./business/BusinessFinanceManager";
import { withLegacyReputation } from "./restaurant/cityRanking";
import { migrateMoneyToUsd } from "./economy/usdMigration";
import { walletInvariantViolation } from "./economy/wallet";
import {
  KITCHEN_DEVELOPMENT_SAVE_VERSION,
  migrateKitchenDevelopment,
} from "./kitchen/KitchenUpgradeManager";
import { dollars } from "./money";

const STORAGE_KEY = "knifecraft.save.v1";
/**
 * 2 — money is US dollars, stored as integer cents (economy/usdMigration.ts converts version-1 saves once).
 * 3 — Economy V2.5: kitchen tiers are bought, not granted by level
 *     (KitchenUpgradeManager.migrateKitchenDevelopment keeps what older saves had earned).
 */
const SAVE_VERSION = KITCHEN_DEVELOPMENT_SAVE_VERSION;

export type SaveData = {
  version: number;
  credits: number;
  equippedKnifeId: string;
  equippedBoardId: string;
  ownedKnifeIds: string[];
  ownedBoardIds: string[];
  /**
   * Phase 12B — kitchen upgrades (the six kitchen background images) are
   * a real owned/equipped collection, mirroring ownedBoardIds/
   * equippedBoardId in shape. Fresh save owns/equips "humble-kitchen"
   * only. Economy V2.5 — every later tier is bought (Restaurant
   * Development, KitchenUpgradeManager.purchaseKitchenUpgrade); saves
   * from before V2.5 keep the tiers their level had granted for free
   * (migrateKitchenDevelopment). See src/game/kitchen/.
   */
  ownedKitchenUpgradeIds: string[];
  equippedKitchenUpgradeId: string;
  /**
   * Economy V2.5 — migration version, milestone claims and exact lifetime
   * ledger totals (economy/economyState.ts). A save written before V2.5
   * has no `economy` and loads as LEGACY_ECONOMY_STATE (version 0), which
   * progression/economyMigration.ts migrates exactly once.
   */
  economy: EconomyState;
  /**
   * Economy V2 Phase 4 — Kitchen Investments (src/game/kitchen/
   * kitchenInvestmentDefinitions.ts): a SEPARATE, real shop-purchased
   * collection from ownedKitchenUpgradeIds above (which stays free/
   * automatic, untouched). No "equipped" counterpart — an investment is
   * either owned or not; ownership is its own end state. Added as a
   * field on the SAME save blob, following the exact `story`/
   * `levelProgress`/`dailyOrder`/`endless` precedent below — an old save
   * parsed before this field existed falls back to `DEFAULT_SAVE.ownedKitchenInvestmentIds`
   * (`[]`) via the `{...DEFAULT_SAVE, ...parsed}` merge in `load()`, so
   * no version bump or migration code is needed and no existing save
   * field is touched.
   *
   * LEGACY — Kitchen Investments were retired as purchases (their idea now
   * lives in the six kitchen backgrounds). Nothing in the game reads or
   * writes this any more; it stays on SaveData only so existing saves
   * load and round-trip unchanged.
   */
  ownedKitchenInvestmentIds: string[];
  /**
   * Economy V2 Phase 6 — Sharpness (src/game/economy/sharpness.ts):
   * each owned knife's current cutting condition, 0-100, keyed by knife
   * id. A knife missing from this map (a genuinely new knife, OR any
   * knife on an old save written before this field existed) is treated
   * as fully sharp (100) by `getKnifeSharpness` — never stored eagerly
   * for every catalog entry, only written once a knife's sharpness
   * actually changes (decay or sharpening). Same additive-field, zero-
   * migration precedent as `ownedKitchenInvestmentIds` above: an old
   * save falls back to `DEFAULT_SAVE.knifeSharpness` (`{}`) via the
   * `{...DEFAULT_SAVE, ...parsed}` merge in `load()`.
   */
  /**
   * Blacksmith upgrade levels per knife id (blacksmith.ts), e.g.
   * { chef: { sharpness: 2, speed: 1, handling: 3 } }. Missing knives and
   * missing stats read as level 1 (the knife as it always played), so an
   * old save without this field loads unchanged via DEFAULT_SAVE's `{}`.
   */
  knifeUpgrades: Record<string, Partial<Record<"sharpness" | "speed" | "handling", number>>>;
  knifeSharpness: Record<string, number>;
  /**
   * Economy V2 Phase 7 — Staff (src/game/economy/staffDefinitions.ts): a
   * SEPARATE, real shop-purchased collection, distinct from Kitchen
   * Investments (Phase 4) and from src/game/chefs/ (unrelated narrative
   * cuisine chefs). No "equipped" counterpart — every owned staff
   * member's effect applies simultaneously (staff.ts's getStaffModifier),
   * they are not mutually exclusive. Same additive-field, zero-migration
   * precedent as every prior phase's own field: an old save falls back
   * to `DEFAULT_SAVE.ownedStaffIds` (`[]`) via the `{...DEFAULT_SAVE,
   * ...parsed}` merge in `load()`.
   */
  ownedStaffIds: string[];
  /**
   * Economy V2 Phase 8 — Supplier (src/game/economy/supplierDefinitions.ts):
   * a SELECTION, not an owned/purchased item — free, always switchable,
   * no inventory. Same additive-field, zero-migration precedent as every
   * prior phase's own field: an old save falls back to
   * `DEFAULT_SAVE.selectedSupplierId` ("local-market") via the
   * `{...DEFAULT_SAVE, ...parsed}` merge in `load()`.
   */
  selectedSupplierId: string;
  /**
   * Economy V2 Phase 9 — the real, persisted wallet-transaction history
   * (src/game/economy/EconomyLedger.ts) — a SEPARATE concern from every
   * settlement/modifier calculation above; this array only ever grows via
   * EconomyLedger.appendLedgerEntry, atomically with the credits change
   * it records. Bounded to the most recent EconomyLedger.MAX_LEDGER_ENTRIES
   * (200) entries — see that module's own doc for why this bound is safe.
   * Same additive-field, zero-migration precedent as every prior phase's
   * own field: an old save falls back to `DEFAULT_SAVE.economyLedger`
   * (`[]`) via the `{...DEFAULT_SAVE, ...parsed}` merge in `load()`.
   */
  economyLedger: EconomyLedgerEntry[];
  recipeProgress: Record<string, { best: number | null; done: boolean }>;
  /** `sound` and `reducedMotion` (Settings → Reduced motion, audit 2026-10-08) are real settings; `music` turns the synthesized music on or off (Settings, AudioManager); a save without it reads as on. */
  /** `measure` (optional, developer 2026-10-08): the player's unit for weighed ingredients — absent = "lb" (business/measure.ts). */
  /** `restaurantName` (optional, developer 2026-10-17): the player's name for the restaurant — absent = not asked yet (restaurant/restaurantName.ts). */
  settings: {
    sound: boolean;
    music: boolean;
    reducedMotion: boolean;
    // The music's loudness, 0-100 (developer 2026-11-29); absent = 100.
    musicVolume?: number;
    measure?: "lb" | "kg";
    restaurantName?: string;
    /** `restaurantNameByGame` (optional, developer 2026-12-28): the game chose the name itself and the player has not been asked yet; gone once they answer. */
    restaurantNameByGame?: boolean;
    /** `autoService` (optional, developer 2026-10-30): the hired Prep Cook runs the service on its own — absent = off (restaurant/prepCookAuto.ts). */
    autoService?: boolean;
    /** `haptics` (optional, YouTube build 2026-12-04): vibration on or off — absent = on (haptics.ts). */
    haptics?: boolean;
    /** `calmCuts` (optional, YouTube build 2026-12-06): the quiet cutting (cut-feel level 0) on or off — absent = off (config/cutFeel.ts). */
    calmCuts?: boolean;
  };
  /**
   * Level Engine progression (Phase 4 — design doc §15). Added as a field
   * on the SAME save blob, not a second storage system. Old saves parsed
   * before this field existed simply fall back to DEFAULT_SAVE.levelProgress
   * via the `{...DEFAULT_SAVE, ...parsed}` merge in load() below — no
   * migration code needed.
   */
  levelProgress: LevelProgress;
  /**
   * THE LAST WISH (Claude Design final freeze) — presentation-layer-only
   * state, ported from knifecraft.html's `story.introDone`/`story.ms`/
   * `story.fin` (three flags, source `:10774`'s `KEY` map). Added as a
   * field on this SAME save blob, not a second storage system — mirrors
   * how `levelProgress` itself was added in an earlier phase. An old
   * save parsed before this field existed falls back to
   * `DEFAULT_SAVE.story` via the `{...DEFAULT_SAVE, ...parsed}` merge in
   * `load()` below, so no migration code is needed and no existing save
   * is invalidated.
   */
  story: StoryProgress;
  /**
   * Corrective pass — Daily Order's own tiny persisted state: which
   * calendar day the bonus was last claimed (a plain "YYYY-MM-DD" local
   * date string, not a timestamp — avoids timezone-rollover edge cases
   * mattering for anything beyond "is it still today"), and a streak
   * counter for the same reason a login streak usually exists (repeat
   * engagement) — never a gate on content, only ever flavor. A genuinely
   * new field: no existing save data could already express "today's
   * bonus was claimed", so this isn't a duplicate of anything. Added as
   * a field on the SAME save blob, following the exact precedent
   * `story`/`levelProgress` already set — an old save missing this key
   * entirely falls back to `DEFAULT_DAILY_ORDER_PROGRESS` via the
   * `{...DEFAULT_SAVE, ...parsed}` merge in `load()` below.
   */
  dailyOrder: DailyOrderProgress;
  /**
   * Corrective pass — Endless Service's own tiny persisted state: how
   * many coins it has already paid out TODAY, so the daily coin cap
   * (EndlessServiceManager.ENDLESS_DAILY_COIN_CAP) can't be reset by
   * simply reloading the page. `date` is compared against today's own
   * "YYYY-MM-DD" key; a mismatch means a new day started, and
   * `coinsEarnedToday` is treated as 0 without needing a write until the
   * player actually earns something. Same additive-field precedent as
   * `dailyOrder` above.
   */
  endless: EndlessProgress;
  /**
   * Economy V3 Phase 1 (Business Calendar) — the one new field for the
   * entire Business Simulation layer (src/game/business/). A SEPARATE,
   * additive concern from every Economy V2 field above: Campaign Mode
   * never reads this, and nothing in here ever feeds
   * EconomySettlement/the 250-level campaign simulation. Same
   * additive-field, zero-migration precedent as every prior phase's own
   * field: an old save falls back to `DEFAULT_SAVE.business` via the
   * `{...DEFAULT_SAVE, ...parsed}` merge in `load()`. Every later V3
   * phase (inventory, refrigerator, menu pricing, ...) adds its own
   * field to `BusinessState` itself, never a new top-level SaveData
   * field.
   */
  business: BusinessState;
};

/**
 * `milestoneMask` is a bit mask, one bit per story beat (storyDefinitions.ts
 * MILES: 1/2/4/8 at 10/20/45/70, 16/32 at 110/120, 128/256/512/1024 at
 * 140/165/190/220; 64 = the retired Level 250 banner; 2048 = LEGACY, "THE
 * LAST PAGE"); full value MILES_FULL_MASK. The first four are ported from
 * the source's `story.ms`. A fired bit can never fire again (duplicate
 * prevention IS the mask, not a timestamp) and the mask only ever
 * gains bits (forward-only, matching `n >= m.at`) — see
 * `game/story/StoryManager.ts`'s own doc.
 */
export type StoryProgress = {
  introDone: boolean;
  milestoneMask: number;
  finaleSeen: boolean;
};

export const DEFAULT_STORY_PROGRESS: StoryProgress = {
  introDone: false,
  milestoneMask: 0,
  finaleSeen: false,
};

export type DailyOrderProgress = { lastClaimedDate: string | null; streak: number };
export const DEFAULT_DAILY_ORDER_PROGRESS: DailyOrderProgress = {
  lastClaimedDate: null,
  streak: 0,
};

export type EndlessProgress = { date: string; coinsEarnedToday: number };
export const DEFAULT_ENDLESS_PROGRESS: EndlessProgress = { date: "", coinsEarnedToday: 0 };

export const DEFAULT_SAVE: SaveData = {
  version: SAVE_VERSION,
  /**
   * A new player starts with $10.00 for the first order's ingredients (developer 2026-10-30; it was $0.00
   * from 2026-10-26 and $1,240.00 before) plus the Server's and the Cashier's hiring fees, hired in the
   * first shop (developer 2026-11-01, config/startingTeam.ts). Wallet amounts are integer US cents.
   */
  credits: STARTING_CASH,
  equippedKnifeId: "chef",
  equippedBoardId: "walnut",
  ownedKnifeIds: ["chef"],
  ownedBoardIds: ["walnut"],
  ownedKitchenUpgradeIds: ["humble-kitchen"],
  equippedKitchenUpgradeId: "humble-kitchen",
  economy: {
    ...DEFAULT_ECONOMY_STATE,
    claimedMilestoneIds: [],
    waivedMilestoneIds: [],
    lifetime: {},
  },
  ownedKitchenInvestmentIds: [],
  knifeSharpness: {},
  knifeUpgrades: {},
  ownedStaffIds: [],
  selectedSupplierId: DEFAULT_SUPPLIER_ID,
  economyLedger: [],
  recipeProgress: {},
  settings: { sound: true, music: true, reducedMotion: false },
  levelProgress: { ...DEFAULT_LEVEL_PROGRESS },
  story: { ...DEFAULT_STORY_PROGRESS },
  dailyOrder: { ...DEFAULT_DAILY_ORDER_PROGRESS },
  endless: { ...DEFAULT_ENDLESS_PROGRESS },
  business: {
    ...DEFAULT_BUSINESS_STATE,
    calendar: { ...DEFAULT_BUSINESS_STATE.calendar },
    inventory: { ...DEFAULT_BUSINESS_STATE.inventory },
    refrigerator: { ...DEFAULT_BUSINESS_STATE.refrigerator },
    spoilage: { ...DEFAULT_BUSINESS_STATE.spoilage },
    menu: { ...DEFAULT_BUSINESS_STATE.menu },
    popularity: { ...DEFAULT_BUSINESS_STATE.popularity },
    supplierContract: DEFAULT_BUSINESS_STATE.supplierContract,
    staff: { hiredRoles: [...DEFAULT_BUSINESS_STATE.staff.hiredRoles] },
    equipmentCondition: { ...DEFAULT_BUSINESS_STATE.equipmentCondition },
    inspectionFines: { ...DEFAULT_BUSINESS_STATE.inspectionFines },
    finance: {
      dailyAccumulator: { ...DEFAULT_BUSINESS_STATE.finance.dailyAccumulator },
      lifetimeCogs: DEFAULT_BUSINESS_STATE.finance.lifetimeCogs,
      lastDailyPnL: DEFAULT_BUSINESS_STATE.finance.lastDailyPnL,
      lifetime: { ...DEFAULT_BUSINESS_STATE.finance.lifetime },
    },
    menuActivation: {
      inactiveDishIds: [...DEFAULT_BUSINESS_STATE.menuActivation.inactiveDishIds],
    },
  },
};

/**
 * Unified Restaurant phase M: in the restaurant build every save moves into
 * the unified restaurant once (restaurant/restaurantMigration.ts — a fresh
 * save is only stamped; an existing one may get a starter crate of goods, no
 * money). The release build never runs it.
 */
function intoRestaurant(save: SaveData): SaveData {
  return RESTAURANT_MODE ? migrateToUnifiedRestaurant(save) : save;
}

function isSaveData(value: unknown): value is SaveData {
  return typeof value === "object" && value !== null && "version" in value && "credits" in value;
}

/** Reads the cloud save, trying again after a failure; a read that keeps failing yields null (the caller then starts a new game in memory only). */
async function readCloudWithRetry(): Promise<{ raw: string | null; failed: boolean }> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return { raw: await loadCloudSave(), failed: false };
    } catch (error) {
      console.error("Reading the save failed.", error);
      if (attempt < 2) await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
    }
  }
  return { raw: null, failed: true };
}

/** A copy of a save that could not be read (Bridge storage, or localStorage without a Bridge). Never throws. */
async function keepBackup(raw: string | null): Promise<void> {
  if (!raw) return;
  try {
    if (await platformReady()) await saveCloudBackup(raw);
    else if (typeof localStorage !== "undefined")
      localStorage.setItem(`${STORAGE_KEY}.backup`, raw);
  } catch {
    /* a backup that cannot be written changes nothing else */
  }
}

/**
 * DURABILITY (bug report 2026-12-02, "Hire Paige came again", "Server and Cashier needed on Day 11", "I bought three days of food twice"): progress came back as
 * an OLDER state on the phone. Bridge 2.5 (1 December) throttles cloud writes and lets the cloud win after a login, a failed `set` used to be ignored, and one
 * failed `initialize()` used to send a whole session to a different store. So now: a failed write is tried again (and again in the background), every write is
 * READ BACK a moment later and rewritten when the store holds something older, and the game checks again when it returns to the foreground or the platform
 * says its storage changed. The numbers are exported only so the QA can shorten them.
 */
export const SAVE_TIMING = {
  writeRetryMs: [400, 1200, 3000] as number[],
  verifyAfterMs: 1500,
  backgroundRetryMs: 5000,
  maxBackgroundTries: 12,
  maxRepairs: 2,
};

/** A bounded word for a storage failure (analytics values stay few; no message or text leaves the game). */
function reasonOf(error: unknown): string {
  const text = `${(error as { code?: unknown } | null)?.code ?? ""} ${(error as Error | null)?.message ?? ""}`;
  if (/quota/i.test(text)) return "quota";
  if (/time ?out|timed out/i.test(text)) return "timeout";
  if (/network|offline|fetch|connection/i.test(text)) return "network";
  return "other";
}

function sameJsonValue(x: unknown, y: unknown): boolean {
  if (x === y) return true;
  if (typeof x !== "object" || typeof y !== "object" || x === null || y === null) return false;
  if (Array.isArray(x) !== Array.isArray(y)) return false;
  const kx = Object.keys(x as object);
  if (kx.length !== Object.keys(y as object).length) return false;
  return kx.every((k) =>
    sameJsonValue((x as Record<string, unknown>)[k], (y as Record<string, unknown>)[k]),
  );
}

/** Do two save strings hold the same data (key order and Bridge's own re-formatting never matter)? */
function sameSave(stored: string | null, wanted: string): boolean {
  if (stored === null) return false;
  if (stored === wanted) return true;
  try {
    return sameJsonValue(JSON.parse(stored), JSON.parse(wanted));
  } catch {
    return false;
  }
}

/** How far a stored save has got: levels finished, then restaurant days. A stored save AHEAD of this session's is never overwritten by a repair. */
function progressOf(raw: string): [number, number] {
  try {
    const s = JSON.parse(raw) as Partial<SaveData> | null;
    const done = s?.levelProgress?.completedLevelIds;
    const day = (s?.business as { restaurantDay?: { day?: unknown } } | undefined)?.restaurantDay
      ?.day;
    return [Array.isArray(done) ? done.length : 0, Math.floor(Number(day)) || 0];
  } catch {
    return [0, 0];
  }
}

class SaveManagerImpl {
  private cache: SaveData | null = null;
  /** The newest state the game handed over, and the newest one that really reached storage. */
  private latest: string | null = null;
  private lastWritten: string | null = null;
  private verifyTimer: ReturnType<typeof setTimeout> | null = null;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private repairs = 0;
  private backgroundTries = 0;
  private failureReported = false;
  private newerReported = false;
  /**
   * This session loaded from plain localStorage because Bridge could not start (after its retries). Such a copy is never pushed into the cloud later
   * (it would replace the player's real save with an older fork), and the cloud is never read mid-session.
   */
  private forkedLocal = false;
  /** The cloud save could not be read at all (not "empty"): writing now would replace a real save with a new game. */
  private readFailed = false;

  /** Loads the save, migrating/repairing anything malformed back to defaults. */
  async load(): Promise<SaveData> {
    if (this.cache) return this.cache;

    // Playgama: saves go through Bridge storage (never localStorage directly).
    // Plain localStorage is only the fallback when no Bridge exists at all.
    let raw: string | null = null;
    if (await platformReady()) {
      // A failed read is NOT an empty save (audit 2026-11-18: one transient storage error at boot became "no save", and the first write then
      // replaced the real one with a new game). It is tried three times; only a read that works and finds nothing means a new player.
      const read = await readCloudWithRetry();
      raw = read.raw;
      // Still unreadable after three tries: this session plays on defaults in memory, but NOTHING is written over the real save (see save()).
      this.readFailed = read.failed;
    } else if (typeof localStorage !== "undefined") {
      // Bridge exists but never started (even after its retries): this session is a local fork, kept apart from the cloud save.
      this.forkedLocal = platformInitFailed();
      if (this.forkedLocal)
        console.warn("The platform could not start: playing from a local copy.");
      raw = localStorage.getItem(STORAGE_KEY);
    }

    if (!raw) {
      this.cache = intoRestaurant({ ...DEFAULT_SAVE });
      return this.cache;
    }

    try {
      const parsed: unknown = JSON.parse(raw);
      if (!isSaveData(parsed)) throw new Error("malformed save");
      // Economy V3 — `business` is the one NESTED save object (everything
      // else on SaveData is a flat scalar/array/record, which the plain
      // shallow spread below already defaults correctly). A save written
      // by an earlier V3 phase has a real `business` object that's simply
      // missing whichever field a LATER phase added to `BusinessState` —
      // the outer shallow spread alone would keep that whole object
      // as-is and silently leave the new field `undefined`. This one
      // extra shallow-merge, specifically for `business`, gives every
      // field of `BusinessState` the exact same zero-migration default
      // behavior the rest of SaveData already gets for free.
      const partial = parsed as Partial<SaveData>;
      const merged: SaveData = {
        ...DEFAULT_SAVE,
        ...partial,
        // The wallet is whole, non-negative cents: a stored string, a fraction or a negative would make every later write refuse (wallet.ts).
        credits: Math.max(0, Math.round(Number(partial.credits) || 0)),
        levelProgress: migrateCampaignProgress(partial.levelProgress ?? DEFAULT_SAVE.levelProgress),
        // Economy V2.5 — a save without `economy` predates V2.5: version 0,
        // migrated exactly once below (never the fresh-save default).
        economy: partial.economy
          ? { ...DEFAULT_ECONOMY_STATE, ...partial.economy }
          : { ...LEGACY_ECONOMY_STATE, lifetime: {} },
        business: {
          ...DEFAULT_SAVE.business,
          ...partial.business,
          // Economy V3 Phase 16 — `finance` gained a nested field
          // (`lifetime`), so it gets its own nested merge + documented
          // seeding (BusinessFinanceManager.migrateBusinessFinanceState).
          finance: migrateBusinessFinanceState(
            partial.business?.finance,
            Array.isArray(partial.economyLedger) ? partial.economyLedger : [],
          ),
          // Business Supplies — a save from before supplies existed opens
          // with empty stock; a stored one keeps every known item.
          supplies: migrateBusinessSuppliesState(partial.business?.supplies),
        },
      };
      // Version-1 saves stored Campaign money in whole units that now mean
      // dollars; convert them to the wallet's cent unit exactly once.
      // Economy V2.5 — order matters: USD cents, then the kitchen tiers an
      // old save had earned, then the one-time economy migration (which
      // needs to know whether the save predates V2.5 — its stored version).
      const savedBeforeV25 = merged.version < KITCHEN_DEVELOPMENT_SAVE_VERSION;
      this.cache = migrateEconomy(
        migrateKitchenDevelopment(migrateMoneyToUsd(merged)),
        savedBeforeV25,
      );
      // The economy migration is written back at once, so it runs once —
      // not again on every load until the player's next save. (It is also
      // idempotent on its own: re-migrating the same old save pays nothing.)
      // Unified Restaurant (restaurant build only): the one-time move into the
      // unified restaurant and its starter crate, written back at once too.
      const migrated = intoRestaurant(this.cache);
      const movedIn = migrated !== this.cache;
      // City Reputation (2026-11-29): a save from before it gets, once, what keeps its place in the city under the new rival totals.
      this.cache = partial.business?.reputation ? migrated : withLegacyReputation(migrated);
      if (this.cache.economy.version !== merged.economy.version || movedIn)
        void this.save(this.cache).catch(() => {});
    } catch (error) {
      // The save could not be understood. Keep a copy of the raw string before the defaults take its place, so the player's progress is never
      // only overwritten (and say so in the console).
      console.error("The saved game could not be read; a copy was kept.", error);
      await keepBackup(raw);
      this.cache = { ...DEFAULT_SAVE };
    }
    return this.cache;
  }

  /** The write in flight (null when idle) and the newest state waiting behind it. */
  private writing: Promise<void> | null = null;
  private queued: {
    serialized: string;
    waiters: { resolve: () => void; reject: (e: unknown) => void }[];
  } | null = null;

  /**
   * Saves `data`. Writes never overlap and never land out of order: while one is in flight only the
   * NEWEST state waits behind it (a burst of saves — one per swept bill — becomes one write plus
   * the last one), and every caller's promise resolves once its state, or a newer one, is stored.
   */
  async save(data: SaveData): Promise<void> {
    // Economy V2.5 — never persist money the game can't have (economy/wallet.ts).
    const violation = walletInvariantViolation(data);
    if (violation) throw new Error(`Refusing to save: ${violation}`);
    this.cache = data;
    if (this.readFailed) {
      console.warn(
        "Not saving: the saved game could not be read this session, so it is left untouched.",
      );
      return;
    }
    // a genuinely new state of the game: the repair budget starts again
    this.repairs = 0;
    return this.enqueue(JSON.stringify(data));
  }

  private enqueue(serialized: string): Promise<void> {
    this.latest = serialized;
    return new Promise<void>((resolve, reject) => {
      const waiter = { resolve, reject };
      if (!this.writing) this.startWrite(serialized, [waiter]);
      else if (this.queued) {
        this.queued.serialized = serialized;
        this.queued.waiters.push(waiter);
      } else this.queued = { serialized, waiters: [waiter] };
    });
  }

  private startWrite(
    serialized: string,
    waiters: { resolve: () => void; reject: (e: unknown) => void }[],
  ) {
    this.writing = this.writeNow(serialized)
      .then(
        () => waiters.forEach((w) => w.resolve()),
        (e: unknown) => waiters.forEach((w) => w.reject(e)),
      )
      .then(() => {
        this.writing = null;
        const next = this.queued;
        this.queued = null;
        if (next) this.startWrite(next.serialized, next.waiters);
      });
  }

  private async writeNow(serialized: string): Promise<void> {
    const bridge = this.forkedLocal ? null : await platformReady();
    if (bridge) {
      let failure: unknown = null;
      for (let i = 0; i <= SAVE_TIMING.writeRetryMs.length; i++) {
        try {
          await saveCloudSave(serialized);
          this.onWritten(serialized);
          return;
        } catch (error) {
          failure = error;
          if (i < SAVE_TIMING.writeRetryMs.length)
            await new Promise((r) => setTimeout(r, SAVE_TIMING.writeRetryMs[i]));
        }
      }
      this.onWriteFailed(serialized, failure);
      throw failure;
    }
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(STORAGE_KEY, serialized);
    }
  }

  /** A write reached storage: it is read back a moment later, and a failure episode (if any) is over. */
  private onWritten(serialized: string): void {
    this.lastWritten = serialized;
    this.failureReported = false;
    this.backgroundTries = 0;
    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
    this.scheduleVerify();
  }

  /** Every try failed: said once (no message, no save content), and tried again in the background while the page stays open. */
  private onWriteFailed(serialized: string, error: unknown): void {
    if (!this.failureReported) {
      this.failureReported = true;
      sendAnalyticsEvent("save_write_failed", {
        reason: reasonOf(error),
        bytes: serialized.length,
      });
    }
    console.warn("The save could not be written yet; it will be tried again.", error);
    this.scheduleBackgroundRetry();
  }

  private scheduleBackgroundRetry(): void {
    if (this.retryTimer || this.backgroundTries >= SAVE_TIMING.maxBackgroundTries) return;
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null;
      this.backgroundTries++;
      const newest = this.latest;
      if (newest && !this.writing) void this.enqueue(newest).catch(() => {});
      else this.scheduleBackgroundRetry();
    }, SAVE_TIMING.backgroundRetryMs);
  }

  private scheduleVerify(): void {
    if (this.verifyTimer) clearTimeout(this.verifyTimer);
    this.verifyTimer = setTimeout(() => {
      this.verifyTimer = null;
      void this.verifyNow().catch(() => undefined);
    }, SAVE_TIMING.verifyAfterMs);
  }

  /**
   * Reads the stored save back and compares it with the newest one written. Older (or missing) in storage: it is written again, at most `maxRepairs` times
   * for one state. Further along in storage (another device, or a login): never overwritten here, only reported. Called a moment after every write, when
   * the game returns to the foreground and when the platform's storage changes.
   */
  async verifyNow(): Promise<"ok" | "repaired" | "failed" | "ahead" | "skipped"> {
    const want = this.lastWritten;
    if (!want || this.forkedLocal || this.readFailed) return "skipped";
    if (this.writing || this.queued) {
      this.scheduleVerify();
      return "skipped";
    }
    if (!(await platformReady())) return "skipped";
    let stored: string | null;
    try {
      stored = await loadCloudSave();
    } catch {
      return "skipped";
    }
    // a newer save began while reading: its own check follows
    if (this.lastWritten !== want || this.writing || this.queued) return "skipped";
    if (sameSave(stored, want)) {
      this.repairs = 0;
      return "ok";
    }
    if (stored !== null) {
      const there = progressOf(stored);
      const here = progressOf(want);
      if (there[0] > here[0] || (there[0] === here[0] && there[1] > here[1])) {
        if (!this.newerReported) {
          this.newerReported = true;
          sendAnalyticsEvent("save_storage_ahead", {
            levels_stored: there[0],
            levels_here: here[0],
          });
        }
        return "ahead";
      }
    }
    if (this.repairs >= SAVE_TIMING.maxRepairs) {
      if (!this.failureReported) {
        this.failureReported = true;
        sendAnalyticsEvent("save_repair_failed", { bytes: want.length });
      }
      return "failed";
    }
    this.repairs++;
    sendAnalyticsEvent("save_repaired", {
      found: stored === null ? "empty" : "older",
      attempt: this.repairs,
      bytes: want.length,
    });
    await this.enqueue(want).catch(() => {});
    return "repaired";
  }

  /**
   * Reads back what is ACTUALLY persisted (Bridge storage, or
   * localStorage when no Bridge exists), bypassing the in-memory cache — used to
   * confirm a write really landed before the game tells the player so
   * (the Replay Bonus). Null if nothing readable is stored.
   */
  async readPersisted(): Promise<Pick<SaveData, "credits" | "economyLedger"> | null> {
    let raw: string | null = null;
    if (await platformReady()) raw = await loadCloudSave();
    else if (typeof localStorage !== "undefined") raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    try {
      const parsed: unknown = JSON.parse(raw);
      if (!isSaveData(parsed)) return null;
      const p = parsed as Partial<SaveData>;
      return {
        credits: typeof p.credits === "number" ? p.credits : 0,
        economyLedger: Array.isArray(p.economyLedger) ? p.economyLedger : [],
      };
    } catch {
      return null;
    }
  }

  async reset(): Promise<SaveData> {
    const fresh = intoRestaurant({ ...DEFAULT_SAVE });
    await this.save(fresh);
    return fresh;
  }
}

/** Single shared instance — import this, never instantiate the class yourself. */
export const SaveManager = new SaveManagerImpl();

// Back in the foreground, or the platform's storage changed (a login): the stored save is checked against the one just written.
onPlatformResume(() => void SaveManager.verifyNow().catch(() => undefined));
onPlatformStorageChange(() => void SaveManager.verifyNow().catch(() => undefined));
