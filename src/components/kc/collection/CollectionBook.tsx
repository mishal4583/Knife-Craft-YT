import { useState } from "react";
import { AudioManager } from "@/game/AudioManager";
import { collectionArt, itemArt } from "@/game/collection/art";
import { CAST } from "@/game/collection/cast";
import {
  COLLECTION_ITEMS,
  castReachOf,
  collectionOf,
  openableChests,
  type CollectionItem,
  type CollectionKind,
} from "@/game/collection/collection";
import type { SaveData } from "@/game/SaveManager";
import { IconButton } from "../common/Buttons";
import { KButton, Panel } from "../common/primitives";
import type { ScreenId } from "../data";
import { CardPicture } from "./CardPicture";

const SECTIONS: readonly { kind: CollectionKind; title: string; hint: string }[] = [
  { kind: "splash", title: "Juice splashes", hint: "Tap one to wear it in Quick Cut" },
  { kind: "belt", title: "Belt themes", hint: "Tap one to wear it in Quick Cut" },
  { kind: "trail", title: "Blade trails", hint: "Tap one to wear it when you cut" },
  { kind: "sound", title: "Cut sounds", hint: "Tap one to hear it and wear it" },
  { kind: "card", title: "Guest cards", hint: "Silly guests and their orders" },
];

/**
 * COLLECTION BOOK (YouTube build, developer 2026-12-04). What Quick Cut's chests have given: juice splashes and belt themes (tap to wear or take off) and guest
 * cards (a silly character and their order). Cosmetic only: nothing here costs or pays money, and nothing needs it. The save is read through
 * collectionOf and changed by App's two handlers.
 */
export function CollectionBook({
  go,
  save,
  onEquip,
  onOpenChest,
}: {
  go: (s: ScreenId) => void;
  save: SaveData;
  onEquip: (kind: "splash" | "belt" | "trail" | "sound", id: string | null) => void;
  /** Opens one waiting chest (App: collection.ts withChestOpened); the item found, or null. */
  onOpenChest?: () => CollectionItem | null;
}) {
  const [found, setFound] = useState<CollectionItem | null>(null);
  const c = collectionOf(save);
  const waiting = openableChests(save);
  const total = COLLECTION_ITEMS.length;
  return (
    <div
      className="relative flex h-full w-full flex-col overflow-y-auto bg-[linear-gradient(180deg,#f3e3c4,#e6cc9f)] px-3 pb-6 pt-3"
      data-testid="collection-book"
    >
      <div className="mx-auto w-full max-w-[760px]">
        <div className="flex items-center gap-2">
          <IconButton label="Back" onClick={() => go("kitchen")}>
            ‹
          </IconButton>
          <div className="flex-1" />
          <Panel
            tone="cream"
            className="flex items-center gap-1.5 px-2.5 py-1 text-[13px] font-extrabold text-walnut-dark"
          >
            <img
              src={collectionArt("chest-badge")}
              alt=""
              width={96}
              height={96}
              className="h-6 w-6"
            />
            <span aria-label="Chests waiting">{waiting}</span>
          </Panel>
        </div>
        <div className="relative mt-1" data-testid="collection-header">
          <img
            src={collectionArt("book-header-portrait")}
            alt=""
            width={800}
            height={311}
            className="block h-auto w-full landx:hidden"
          />
          <img
            src={collectionArt("book-header")}
            alt=""
            loading="lazy"
            width={1200}
            height={270}
            className="hidden h-auto w-full landx:block"
          />
          <div className="absolute inset-x-[16%] inset-y-[24%] flex flex-col items-center justify-center text-center">
            <h1 className="font-display text-[24px] font-black leading-tight text-walnut-dark">
              Collection
            </h1>
            <p className="font-hand text-[16px] text-walnut-dark" data-testid="collection-count">
              {c.owned.length} of {total} found
            </p>
          </div>
        </div>
        <p className="mt-1 text-center font-ui text-[12.5px] font-bold text-walnut-dark">
          A 3-star Quick Cut or a Masterful dish earns a daily chest.
        </p>
        {waiting > 0 && onOpenChest ? (
          <KButton
            className="mt-2"
            full
            variant="copper"
            onClick={() => setFound(onOpenChest())}
            data-testid="collection-open-chest"
          >
            <span className="inline-flex items-center justify-center gap-1.5">
              <img
                src={collectionArt("chest-badge")}
                alt=""
                width={96}
                height={96}
                className="h-6 w-6"
              />
              Open a chest ({waiting})
            </span>
          </KButton>
        ) : null}
        {found ? (
          <Panel
            tone="cream"
            className="mt-2 px-3 py-2 text-center font-ui text-[14px] font-extrabold text-walnut-dark"
            data-testid="collection-found"
          >
            You found: {found.name}!
          </Panel>
        ) : null}
        <KButton
          className="mt-2"
          full
          onClick={() => go("quick-cut")}
          data-testid="collection-play"
        >
          ✂️ Play Quick Cut
        </KButton>

        {SECTIONS.map((section) => (
          <section key={section.kind} className="mt-4">
            <h2 className="font-display text-[17px] font-black text-walnut-dark">
              {section.title}
            </h2>
            <p className="font-ui text-[12px] font-bold text-walnut-dark">{section.hint}</p>
            <div className="mt-2 grid grid-cols-2 gap-2 landx:grid-cols-3" data-kind={section.kind}>
              {COLLECTION_ITEMS.filter((i) => i.kind === section.kind).map((item) => {
                const owned = c.owned.includes(item.id);
                const on =
                  c.equipped.splash === item.id ||
                  c.equipped.belt === item.id ||
                  c.equipped.trail === item.id ||
                  c.equipped.sound === item.id;
                const cast = item.cast ? CAST.find((m) => m.id === item.cast) : undefined;
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={!owned || item.kind === "card"}
                    onClick={() => {
                      if (item.kind === "card") return;
                      // A cut-sound pack is heard as it is put on (a recording of the pack, the platform's mute still decides)
                      if (item.kind === "sound" && !on && item.look?.pack)
                        AudioManager.playCutPack(item.look.pack, 0, 6);
                      onEquip(item.kind, on ? null : item.id);
                    }}
                    data-testid={`collection-item-${item.id}`}
                    data-owned={owned ? "1" : "0"}
                    data-on={on ? "1" : "0"}
                    className={`min-h-[64px] rounded-2xl border-2 px-2 py-2 text-left font-ui ${
                      owned
                        ? on
                          ? "border-copper bg-ivory shadow-soft"
                          : "border-walnut/20 bg-ivory/80"
                        : "border-dashed border-walnut/40 bg-ivory/60"
                    }`}
                  >
                    {item.kind === "card" ? (
                      <>
                        <CardPicture
                          castId={owned && cast ? cast.id : null}
                          {...(owned && cast ? { name: cast.name } : {})}
                        />
                        <span className="mt-1 block font-hand text-[14px] leading-snug text-walnut-dark">
                          {owned && cast
                            ? `“${cast.line}” Order: ${cast.order}.`
                            : cast && cast.arrives > castReachOf(save)
                              ? "❔ Arrives as you cook on"
                              : "❔ Not found yet"}
                        </span>
                      </>
                    ) : owned ? (
                      <>
                        <span className="flex items-center gap-2 text-[14px] font-extrabold text-walnut-dark">
                          {item.kind === "splash" ||
                          item.kind === "sound" ||
                          item.kind === "trail" ? (
                            <img
                              src={itemArt(item.id)}
                              alt=""
                              loading="lazy"
                              width={128}
                              height={128}
                              className="h-9 w-9 shrink-0"
                            />
                          ) : null}
                          {item.name}
                        </span>
                        {item.kind === "trail" && item.look?.trail !== undefined ? (
                          <span
                            aria-hidden="true"
                            className="mt-1 block h-2 w-full rounded-full"
                            style={{
                              background: `linear-gradient(90deg, transparent, #${item.look.trail
                                .toString(16)
                                .padStart(6, "0")})`,
                            }}
                          />
                        ) : null}
                        {item.kind === "belt" ? (
                          <img
                            src={itemArt(item.id)}
                            alt=""
                            loading="lazy"
                            width={600}
                            height={150}
                            className="mt-1 block h-auto w-full"
                          />
                        ) : null}
                        <span className="mt-0.5 block text-[11.5px] font-bold text-walnut-dark">
                          {on ? "Wearing it · tap to take off" : "Tap to wear"}
                        </span>
                      </>
                    ) : (
                      <span className="text-[14px] font-extrabold text-walnut-dark">
                        ❔ Not found yet
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
