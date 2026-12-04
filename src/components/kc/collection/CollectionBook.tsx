import { CAST } from "@/game/collection/cast";
import {
  COLLECTION_ITEMS,
  collectionOf,
  type CollectionItem,
  type CollectionKind,
} from "@/game/collection/collection";
import type { SaveData } from "@/game/SaveManager";
import { IconButton } from "../common/Buttons";
import { KButton, Panel } from "../common/primitives";
import type { ScreenId } from "../data";

const SECTIONS: readonly { kind: CollectionKind; title: string; hint: string }[] = [
  { kind: "splash", title: "Juice splashes", hint: "Tap one to wear it in Quick Cut" },
  { kind: "belt", title: "Belt themes", hint: "Tap one to wear it in Quick Cut" },
  { kind: "card", title: "Guest cards", hint: "Silly guests and their orders" },
];

const swatch = (item: CollectionItem): string => {
  const hex = (n: number | undefined) => `#${(n ?? 0).toString(16).padStart(6, "0")}`;
  return item.kind === "splash" ? hex(item.look?.dot) : hex(item.look?.belt);
};

/**
 * COLLECTION BOOK (YouTube build, developer 2026-12-04). What Quick Cut's chests have given: juice splashes and belt themes (tap to wear or take off) and guest
 * cards (a silly character and their order). Cosmetic only: nothing here costs or pays money, and nothing needs it. The save is read through
 * collectionOf and changed by App's two handlers.
 */
export function CollectionBook({
  go,
  save,
  onEquip,
}: {
  go: (s: ScreenId) => void;
  save: SaveData;
  onEquip: (kind: "splash" | "belt", id: string | null) => void;
}) {
  const c = collectionOf(save);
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
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-[22px] font-black leading-tight text-walnut-dark">
              Collection
            </h1>
            <p className="font-hand text-[15px] text-walnut-dark" data-testid="collection-count">
              {c.owned.length} of {total} found
            </p>
          </div>
          <Panel tone="cream" className="px-2.5 py-1 text-[13px] font-extrabold text-walnut-dark">
            {`🎁 ${c.chests}`}
          </Panel>
        </div>
        <p className="mt-1 font-ui text-[12.5px] font-bold text-walnut-dark">
          A 3-star Quick Cut earns a chest, once a day.
        </p>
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
            <div className="mt-2 grid grid-cols-2 gap-2 landx:grid-cols-3">
              {COLLECTION_ITEMS.filter((i) => i.kind === section.kind).map((item) => {
                const owned = c.owned.includes(item.id);
                const on = c.equipped.splash === item.id || c.equipped.belt === item.id;
                const cast = item.cast ? CAST.find((m) => m.id === item.cast) : undefined;
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={!owned || item.kind === "card"}
                    onClick={() =>
                      item.kind === "card" ? undefined : onEquip(item.kind, on ? null : item.id)
                    }
                    data-testid={`collection-item-${item.id}`}
                    data-owned={owned ? "1" : "0"}
                    data-on={on ? "1" : "0"}
                    className={`min-h-[64px] rounded-2xl border-2 px-2.5 py-2 text-left font-ui ${
                      owned
                        ? on
                          ? "border-copper bg-ivory shadow-soft"
                          : "border-walnut/20 bg-ivory/80"
                        : "border-dashed border-walnut/40 bg-ivory/60"
                    }`}
                  >
                    {owned ? (
                      <>
                        <span className="flex items-center gap-2 text-[14px] font-extrabold text-walnut-dark">
                          {item.kind === "card" ? (
                            <span className="text-[22px]">{cast?.emoji}</span>
                          ) : (
                            <span
                              className="inline-block h-5 w-5 rounded-full border border-walnut/30"
                              style={{ background: swatch(item) }}
                            />
                          )}
                          {item.name}
                        </span>
                        {cast ? (
                          <span className="mt-0.5 block font-hand text-[14px] leading-snug text-walnut-dark">
                            {`“${cast.line}” Order: ${cast.order}.`}
                          </span>
                        ) : (
                          <span className="mt-0.5 block text-[11.5px] font-bold text-walnut-dark">
                            {on ? "Wearing it · tap to take off" : "Tap to wear"}
                          </span>
                        )}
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
