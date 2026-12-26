import { IngredientIcon } from "@/components/kc/common/IngredientIcon";
import { shelfLifeForIngredient } from "@/game/business/perishability";
import type { IngredientId } from "@/game/definitions";

const KINDS: readonly { label: string; id: IngredientId }[] = [
  { label: "Meat", id: "steak" },
  { label: "Fish", id: "salmon" },
  { label: "Herbs", id: "basil" },
  { label: "Dairy", id: "cheddar" },
  { label: "Bread", id: "bread" },
  { label: "Fruit", id: "apple" },
  { label: "Vegetables", id: "carrot" },
  { label: "Garlic", id: "garlic" },
];

/**
 * The second page of Fridge Check's picture guide: how long each kind of food lasts, one picture and one number each (it used to be a sentence behind an ⓘ).
 * Later nights hide the days on the card, so this is what a player needs to know by heart.
 */
export function ShelfLife({ sort }: { sort: boolean }) {
  return (
    <section
      className="rounded-3xl border-[3px] border-[#f1c45a] bg-[#fdf3df] p-3 text-walnut-dark"
      data-testid="fc-shelf-life"
    >
      <h3 className="text-[22px]">How long food lasts</h3>
      <ul className="mt-2 grid grid-cols-4 gap-x-1.5 gap-y-2.5 land:grid-cols-8">
        {KINDS.map(({ label, id }) => (
          <li key={label} className="grid justify-items-center gap-0.5">
            <span className="h-14 w-14">
              <IngredientIcon id={id} fallback={null} className="!h-full !w-full object-contain" />
            </span>
            <span className="text-[14px] leading-tight">{label}</span>
            <span className="rounded-full bg-[#12606f] px-2 py-0.5 text-[14px] leading-tight text-white">
              {shelfLifeForIngredient(id)} days
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[16px] leading-tight">
        {sort ? "Last day today? Then it goes in the bin." : "The fewest days left goes first."}
      </p>
    </section>
  );
}
