import { LandscapeBackdrop } from "@/components/kc/game/LandscapeBackdrop";
import { takeBadgesTab } from "./badges/badgesTab";
import { BadgesPanel } from "./badges/BadgesPanel";
import { InfoTip } from "./common/InfoTip";
import { useRef, useState } from "react";
import type { ScreenId } from "./data";
import { BottomNav } from "./Kitchen";
import { ToonMeter, ToonNum, ToonRibbon, ToonScene } from "./toon/Toon";
import { Coin, KButton, Panel, ScreenHeader } from "./common/primitives";
import { cn } from "@/lib/utils";
import type { SaveData } from "@/game/SaveManager";
import { formatUsd } from "@/game/money";
import {
  achievementsFor,
  collectableTotal,
  type Achievement,
  type AchievementGroup,
  type CollectResult,
} from "@/game/progression/achievements";

/**
 * Achievements (economy plan, developer 2026-10-16): every achievement comes
 * from real saved progress and pays its reward once — tap Collect. The
 * money rules live in game/progression/achievements.ts; this view only
 * shows them. The Family Legacy pays by itself at Level 150.
 */
const GROUPS: { name: AchievementGroup; icon: string }[] = [
  { name: "Restaurant", icon: "🏆" },
  { name: "Kitchen", icon: "👨‍🍳" },
  { name: "Service", icon: "🧽" },
  { name: "Business", icon: "📈" },
];

/** The list's filter (the ready ones always sit at the top, in their own section). */
type Filter = "all" | "progress" | "earned";
const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "progress", label: "In progress" },
  { id: "earned", label: "Earned" },
];

const isReady = (a: Achievement) => a.reached && !a.claimed && !a.automatic && a.reward > 0;
const isDone = (a: Achievement) => a.reached && !isReady(a);
/** Closest first: in progress by how far along, then not started, then the earned ones. */
const rank = (a: Achievement) => (isDone(a) ? 2 : a.value > 0 ? 0 : 1);
const byProgress = (a: Achievement, b: Achievement) =>
  rank(a) - rank(b) || b.value / b.target - a.value / a.target;

export function Achievements({
  go,
  save,
  onCollect,
  onTogglePin,
}: {
  go: (s: ScreenId) => void;
  save: SaveData;
  onCollect: (id: string) => CollectResult;
  /** Pins a skill badge on the Wall of Fame, or takes it down. Absent (the classic build): no badges tab. */
  onTogglePin?: ((id: string) => void) | undefined;
}) {
  const [tab, setTab] = useState<"achievements" | "badges">(() =>
    takeBadgesTab() ? "badges" : "achievements",
  );
  const badges = onTogglePin && tab === "badges";
  const [note, setNote] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const readyRef = useRef<HTMLElement | null>(null);
  const achievements = achievementsFor(save);
  const unlocked = achievements.filter((a) => a.reached).length;
  const waiting = collectableTotal(save);
  // the trophy shelf (hook 21): the latest earned ones, never anything not yet earned
  const shelf = achievements.filter((a) => a.reached).slice(-3);
  const ready = achievements.filter(isReady);
  const next = achievements
    .filter((a) => !a.reached && a.target > 1)
    .sort((a, b) => b.value / b.target - a.value / a.target)[0];

  const collect = (id: string, title: string) => {
    const r = onCollect(id);
    setNote(r.ok ? `${title}: collected ${formatUsd(r.amount)}` : null);
  };
  // Each one is its own collect (one ledger entry each); App builds on the latest save.
  const collectAll = () => {
    let total = 0;
    let n = 0;
    for (const a of ready) {
      const r = onCollect(a.id);
      if (r.ok) {
        total += r.amount;
        n += 1;
      }
    }
    setNote(n > 0 ? `✓ Collected ${n} · ${formatUsd(total)}` : null);
  };
  const shown = (a: Achievement) =>
    !isReady(a) && (filter === "all" || (filter === "earned" ? isDone(a) : !a.reached));

  return (
    <div className="relative h-full w-full overflow-hidden bg-cream">
      <div className="absolute inset-0 bg-[radial-gradient(90%_50%_at_50%_0%,rgba(216,168,78,0.28),transparent_60%)]" />
      <LandscapeBackdrop section="kitchen" wash="page" />
      <div className="relative h-full overflow-y-auto no-scrollbar pb-24">
        <ScreenHeader
          title="🏆 Achievements"
          subtitle="Earned by playing — each one pays once"
          wrapTitle
          onBack={() => go("rack")}
          right={<Coin n={save.credits} />}
        />
        <div className="space-y-4 px-4 pb-4">
          {onTogglePin ? (
            <div className="flex gap-2" role="tablist" aria-label="Achievements or skill badges">
              {(
                [
                  ["achievements", "Achievements"],
                  ["badges", "Skill Badges"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={tab === id}
                  data-testid={`tab-${id}`}
                  onClick={() => setTab(id)}
                  className="press toon-seg flex-1 px-2"
                >
                  {label}
                </button>
              ))}
            </div>
          ) : null}
          {badges ? (
            <BadgesPanel save={save} onTogglePin={onTogglePin} />
          ) : (
            <>
              <ToonScene name="trophy" />
              <section className="toon-card relative overflow-hidden rounded-[26px] px-4 pb-4 pt-4 text-center">
                <div className="flex justify-center">
                  <ToonRibbon tone="gold">Your collection</ToonRibbon>
                </div>
                <div className="mt-3 flex items-end justify-center gap-2">
                  <ToonNum size="xl">{unlocked}</ToonNum>
                  <span className="mb-2 font-display text-[16px] text-[var(--toon-ink)]">
                    of {achievements.length} achievements
                  </span>
                </div>
                <div className="mt-2">
                  <ToonMeter value={unlocked / achievements.length} tone="green" />
                </div>
                {shelf.length > 0 ? (
                  <div
                    className="mt-3"
                    data-testid="trophy-shelf"
                    aria-label="Your latest achievements"
                  >
                    <div className="flex items-end justify-center gap-3">
                      {shelf.map((a) => (
                        <span
                          key={a.id}
                          className="toon-pic"
                          data-tone="orange"
                          data-size="lg"
                          title={a.title}
                        >
                          {a.icon}
                        </span>
                      ))}
                    </div>
                    <div className="wood mx-auto mt-1 h-3 w-[86%] rounded-full border-[3px] border-[var(--toon-outline)]" />
                  </div>
                ) : null}
                {waiting > 0 ? (
                  <button
                    type="button"
                    data-testid="achievements-waiting"
                    onClick={() => readyRef.current?.scrollIntoView({ behavior: "smooth" })}
                    className="press toon-btn mt-3 flex min-h-12 w-full items-center justify-between gap-2 rounded-2xl px-3 font-display text-[16px] [--tb-top:#ffe17a] [--tb-bot:#f4b02a] [--tb-slab:#b9740f] [--tb-ink:#4a2610]"
                  >
                    <span>💰 {formatUsd(waiting)} waiting to collect</span>
                    <span aria-hidden>▾</span>
                  </button>
                ) : (
                  <p
                    className="mt-3 font-display text-[14px] text-[#8a5a24]"
                    data-testid="achievements-waiting"
                  >
                    Earn achievements to collect cash rewards.
                  </p>
                )}
              </section>

              {note ? (
                <p role="status" className="text-center font-display text-[16px] text-[#2f7a1d]">
                  {note}
                </p>
              ) : null}

              {ready.length > 0 ? (
                <section
                  ref={readyRef}
                  data-testid="achievements-ready"
                  className="toon-card scroll-mt-4 rounded-[22px] p-3 [background:linear-gradient(180deg,#fffaf0,#f7d56e)]"
                >
                  <div className="mb-2 flex items-center justify-center gap-2 px-1">
                    <ToonRibbon tone="orange">🎁 Ready to collect · {ready.length}</ToonRibbon>
                  </div>
                  {ready.length > 1 ? (
                    <KButton full variant="gold" className="mb-2 min-h-12" onClick={collectAll}>
                      {`Collect all · ${formatUsd(waiting)}`}
                    </KButton>
                  ) : null}
                  <div className="space-y-2">
                    {ready.map((a) => (
                      <AchievementCard key={a.id} a={a} onCollect={collect} />
                    ))}
                  </div>
                </section>
              ) : null}

              {next ? (
                <Panel className="p-4">
                  <p className="font-display text-[15px] text-[#8a5a24]">Closest reward</p>
                  <div className="mt-2 flex items-center gap-3">
                    <span className="toon-pic" data-tone="orange" data-size="lg" aria-hidden>
                      {next.icon}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex justify-between gap-2 font-display text-[16px] text-[var(--toon-ink)]">
                        <span className="truncate">{next.title}</span>
                        <span className="shrink-0">
                          {Math.min(next.value, next.target)} / {next.target}
                        </span>
                      </div>
                      <div className="mt-2">
                        <ToonMeter value={next.value / next.target} tone="gold" />
                      </div>
                      {next.reward > 0 ? (
                        <p className="mt-1 font-display text-[14px] text-[#8a5a24]">
                          Pays {formatUsd(next.reward)}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </Panel>
              ) : null}

              <div className="flex gap-2" role="tablist" aria-label="Show achievements">
                {FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    role="tab"
                    aria-selected={filter === f.id}
                    data-achievement-filter={f.id}
                    onClick={() => setFilter(f.id)}
                    className="press toon-seg flex-1 px-2 !text-[14px]"
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {GROUPS.map((group) => {
                const items = achievements
                  .filter((a) => a.group === group.name && shown(a))
                  .sort(byProgress);
                if (items.length === 0) return null;
                return (
                  <section key={group.name}>
                    <h2 className="mb-3 flex justify-center">
                      <ToonRibbon tone="walnut">
                        {group.icon} {group.name}
                      </ToonRibbon>
                    </h2>
                    <div className="space-y-2">
                      {items.map((a) => (
                        <AchievementCard key={a.id} a={a} onCollect={collect} />
                      ))}
                    </div>
                  </section>
                );
              })}
            </>
          )}
        </div>
      </div>
      <BottomNav active="rack" go={go} />
    </div>
  );
}

/** One achievement: ready ones glow gold with a red mark and their Collect button. */
function AchievementCard({
  a,
  onCollect,
}: {
  a: Achievement;
  onCollect: (id: string, title: string) => void;
}) {
  const ready = isReady(a);
  const done = a.claimed || (a.automatic && a.reached);
  return (
    <article
      data-achievement={a.id}
      data-ready={ready || undefined}
      className="toon-row relative items-start !p-2.5"
      data-tone={ready ? "warn" : a.reached ? "good" : undefined}
    >
      {ready ? (
        <span
          aria-hidden
          className="absolute -left-2 -top-2 grid h-6 w-6 place-items-center rounded-full border-[3px] border-[var(--toon-outline)] bg-[#e53c32] font-display text-[14px] leading-none text-white"
        >
          !
        </span>
      ) : null}
      <span
        className={cn("toon-pic", !a.reached && "grayscale-[0.45]")}
        data-tone={ready ? "orange" : a.reached ? "green" : undefined}
        data-size="lg"
        aria-hidden="true"
      >
        {a.icon}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2 max-[359px]:flex-col max-[359px]:gap-1">
          <h3 className="toon-row-title flex items-center gap-1 !text-[17px]">
            {a.title}
            <InfoTip label={`About ${a.title}`}>{a.description}</InfoTip>
          </h3>
          {a.reward > 0 ? (
            done ? (
              <span className="shrink-0 whitespace-nowrap rounded-full border-2 border-[var(--toon-outline)] bg-[#a5d46b] px-2 py-[1px] font-display text-[13px] text-[#23440f]">
                ✓ Collected
              </span>
            ) : (
              <ToonNum size="md" coin className="shrink-0">
                {formatUsd(a.reward)}
              </ToonNum>
            )
          ) : null}
        </div>
        {!a.reached && a.target > 1 ? (
          <div className="mt-2">
            <ToonMeter value={a.progress ?? a.value / a.target} tone="green" />
            <p className="toon-row-sub mt-1">
              {a.note ?? `${Math.min(a.value, a.target)} / ${a.target} ${a.unit}`}
            </p>
          </div>
        ) : null}
        {ready ? (
          <div className="mt-2">
            <KButton full variant="gold" onClick={() => onCollect(a.id, a.title)}>
              {`Collect ${formatUsd(a.reward)}`}
            </KButton>
          </div>
        ) : null}
      </div>
    </article>
  );
}
