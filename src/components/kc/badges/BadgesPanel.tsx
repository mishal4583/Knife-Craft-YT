import { useEscapeClose } from "../common/useEscapeClose";
import { useState } from "react";
import { createPortal } from "react-dom";
import type { SaveData } from "@/game/SaveManager";
import { restaurantLevelOf } from "@/game/restaurant/restaurantMenu";
import {
  BADGES,
  BADGE_GROUPS,
  TIER_NAMES,
  WALL_SIZE,
  badgeViews,
  badgesOf,
  wallIsChosen,
  wallOf,
  tierReputation,
  type BadgeView,
} from "@/game/progression/skillBadges";
import { useUnlockText } from "../navLevel";
import { ToonMeter } from "../toon/Toon";
import { KButton } from "../common/primitives";
import { BadgeArt, BadgeRibbon } from "./BadgeArt";
import { badgeUrl } from "./badgeUrl";

const shownName = (v: BadgeView): string => (v.secret ? "???" : v.badge.name);

/** How far along the next tier is, in words. */
const progressText = (v: BadgeView, target: number): string =>
  v.badge.progress ? v.badge.progress(v.value, target) : `${Math.min(v.value, target)} / ${target}`;

/**
 * The Skill Badges (developer 2026-11-29, with a reference picture): the nineteen badges in their six groups, three across on a phone. A tap opens
 * one badge: what to do for its next tier, how far along it is, and the Wall of Fame pin. A badge whose feature is not open yet says only what
 * opens it; a hidden one says nothing until it is earned. It only reads: the rules are progression/skillBadges.ts.
 */
export function BadgesPanel({
  save,
  onTogglePin,
}: {
  save: SaveData;
  onTogglePin: (id: string) => void;
}) {
  const u = useUnlockText();
  const views = badgeViews(save, restaurantLevelOf(save.levelProgress));
  const state = badgesOf(save);
  const pins = wallOf(state);
  const [openId, setOpenId] = useState<string | null>(null);
  const open = views.find((v) => v.badge.id === openId) ?? null;
  const held = views.filter((v) => v.tier > 0).length;

  return (
    <div data-testid="badges-panel">
      <div className="relative mx-auto aspect-[760/160] w-full max-w-[480px]">
        <img src={badgeUrl("header")} alt="" draggable={false} className="h-full w-full" />
        <h2 className="absolute inset-0 flex items-center justify-center font-display text-[20px] font-black text-[#ffe3a1] drop-shadow-[0_2px_2px_rgba(30,10,0,0.6)]">
          Skill Badges
        </h2>
      </div>
      <p className="text-center font-display text-[16px] text-[#8a5a24]">
        {held} of {BADGES.length} earned
      </p>

      {BADGE_GROUPS.map((group) => (
        <section key={group.id} className="mt-3" data-badge-group={group.id}>
          <h3 className="mb-2 flex items-center gap-2 rounded-full border-[3px] border-[var(--toon-outline)] bg-[linear-gradient(180deg,#fff8e4,#f0d7a0)] py-1 pl-1 pr-3 shadow-[0_3px_0_var(--toon-outline)]">
            <img src={badgeUrl(`group-${group.id}`)} alt="" className="h-9 w-9" loading="lazy" />
            <span className="font-display text-[16px] text-[var(--toon-ink)]">{group.name}</span>
          </h3>
          <ul className="grid grid-cols-3 gap-2 [@media(min-width:600px)]:grid-cols-4 land:grid-cols-6">
            {views
              .filter((v) => v.badge.group === group.id)
              .map((v) => (
                <li key={v.badge.id}>
                  <button
                    type="button"
                    onClick={() => setOpenId(v.badge.id)}
                    data-badge={v.badge.id}
                    data-state={v.tier > 0 ? "earned" : v.locked ? "locked" : "open"}
                    className="press flex min-h-12 w-full flex-col items-center rounded-2xl px-0.5 pb-1"
                  >
                    <BadgeArt
                      badge={v.badge}
                      tier={v.tier}
                      secret={v.secret}
                      className="w-full max-w-[118px]"
                    />
                    <span className="mt-0.5 line-clamp-3 text-center font-display text-[13px] leading-tight text-[var(--toon-ink)]">
                      {shownName(v)}
                    </span>
                    <span className="mt-0.5 text-center font-display text-[13px] leading-tight text-[#8a5a24]">
                      {v.tier > 0
                        ? v.badge.hidden
                          ? "Earned"
                          : TIER_NAMES[v.tier - 1]
                        : v.locked
                          ? u.lv(v.badge.opensAt)
                          : v.secret
                            ? "Hidden"
                            : progressText(v, v.next!)}
                    </span>
                  </button>
                </li>
              ))}
          </ul>
        </section>
      ))}

      {open
        ? createPortal(
            <BadgeDetail
              view={open}
              pinned={pins.includes(open.badge.id)}
              // while the game still fills the wall, a pin takes the least fine badge's place
              wallFull={wallIsChosen(state) && pins.length >= WALL_SIZE}
              opens={u.when(open.badge.opensAt)}
              onPin={() => onTogglePin(open.badge.id)}
              onClose={() => setOpenId(null)}
            />,
            document.querySelector("[data-game-content]") ?? document.body,
          )
        : null}
    </div>
  );
}

function BadgeDetail({
  view,
  pinned,
  wallFull,
  opens,
  onPin,
  onClose,
}: {
  view: BadgeView;
  pinned: boolean;
  wallFull: boolean;
  opens: string;
  onPin: () => void;
  onClose: () => void;
}) {
  useEscapeClose(onClose);
  const { badge, tier, next, locked, secret } = view;
  const reward = next === null ? 0 : tierReputation(badge, tier + 1);
  return (
    <div
      className="absolute inset-0 z-[60] flex items-center justify-center bg-walnut-dark/70 p-4"
      onClick={onClose}
      data-testid="badge-detail"
      data-badge={badge.id}
    >
      <div
        role="dialog"
        aria-label={shownName(view)}
        onClick={(e) => e.stopPropagation()}
        className="toon-card relative max-h-full w-full max-w-[340px] overflow-y-auto rounded-[26px] p-4 text-center no-scrollbar"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          data-testid="badge-detail-close"
          className="press toon-btn absolute right-2 top-2 grid h-12 w-12 place-items-center rounded-full p-0 font-display text-[18px] [--tb-top:#fffaf0] [--tb-bot:#fbe3b6] [--tb-slab:#b88f52] [--tb-ink:#4a2610]"
        >
          ✕
        </button>
        <BadgeArt
          badge={badge}
          tier={tier}
          secret={secret}
          className="mx-auto w-[min(180px,52vw)]"
        />
        <div className="-mt-3">
          <BadgeRibbon name={shownName(view)} />
        </div>
        {tier > 0 ? (
          <p className="mt-1 font-display text-[15px] text-[#2f7a1d]">
            {badge.hidden ? "Earned" : `${TIER_NAMES[tier - 1]} earned`}
          </p>
        ) : null}
        {secret ? (
          <p className="mt-2 font-hand text-[16px] text-walnut-dark">
            A hidden badge. Keep playing.
          </p>
        ) : locked ? (
          <p className="mt-2 font-hand text-[16px] text-walnut-dark" data-testid="badge-locked">
            Opens {opens}.
          </p>
        ) : next !== null ? (
          <>
            <p className="mt-2 font-display text-[16px] leading-snug text-[var(--toon-ink)]">
              {badge.hidden ? badge.ask(next) : `${TIER_NAMES[tier]}: ${badge.ask(next)}`}
            </p>
            <div className="mt-2">
              <ToonMeter value={Math.min(1, view.value / next)} tone="green" />
            </div>
            <p className="mt-1 font-display text-[14px] text-[#8a5a24]">
              {progressText(view, next)}
              {reward > 0 ? ` · +${reward} reputation` : ""}
            </p>
          </>
        ) : (
          <p className="mt-2 font-hand text-[16px] text-walnut-dark">
            {badge.ask(badge.tiers[badge.tiers.length - 1]!)} Done!
          </p>
        )}
        {tier > 0 ? (
          <div className="mt-3">
            <KButton
              full
              variant={pinned ? "cream" : "gold"}
              disabled={!pinned && wallFull}
              onClick={onPin}
              data-testid="badge-pin"
            >
              {pinned
                ? "Take it off the wall"
                : wallFull
                  ? "The wall is full"
                  : "Pin to the Wall of Fame"}
            </KButton>
          </div>
        ) : null}
      </div>
    </div>
  );
}
