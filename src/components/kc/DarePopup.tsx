import { useEscapeClose } from "./common/useEscapeClose";
import { RIVAL_CHEFS, chefCallName, rivalChefOf } from "@/game/restaurant/rivalChefs";
import { rivalPortraitPath } from "@/game/chefArt";
import type { Dare, DareId } from "@/game/restaurant/skillChallenges";
import { KButton } from "./common/primitives";
import { PaintedPortrait } from "./common/PaintedPortrait";

/** The popup's painted pictures (public/dare, scripts/make-dare-assets.py). */
const art = (path: string) => `${import.meta.env.BASE_URL}${path}.webp`;

/** What the dare is about, as a picture beside the chef's words ("Clean Freak" is the game's own sponge icon). */
const PROP: Record<DareId, string> = {
  // (a knife: the old stack of clean plates read as plates to be washed, bug report 2026-11-29)
  "no-mercy": "icons/knife",
  "perfect-chef": "dare/prop-perfect-chef",
  "speed-demon": "dare/prop-speed-demon",
  "zero-waste": "dare/prop-zero-waste",
  "clean-freak": "icons/sponge",
  "kitchen-chaos": "icons/swirl",
};

/** A picture that is only decoration: the words say everything it shows. */
function Painted({ src, className, testId }: { src: string; className: string; testId?: string }) {
  return (
    <img
      src={art(src)}
      alt=""
      aria-hidden
      draggable={false}
      className={`pointer-events-none select-none object-contain ${className}`}
      data-testid={testId}
    />
  );
}

/**
 * THE DARE POPUP (bug report 2026-11-29: the dare was a row hidden under "View Details"; the developer's mock-up: a red ribbon "A Dare from Chef Marin!",
 * the chef beside a speech bubble with the dare, "Take the dare" / "Not today" and a red close). It shows once a day on the Kitchen, at a calm
 * moment. The chef is the daring rival's own painted portrait. The close only puts it away: the dare stays under View Details. Nothing is forced.
 */
export function DarePopup({
  dare,
  rivalId,
  onTake,
  onDecline,
  onClose,
}: {
  dare: Dare;
  /** The rival whose chef dares (from the city ranking, once its news has started); absent = no name yet. */
  rivalId?: string | undefined;
  onTake: () => void;
  onDecline: () => void;
  onClose: () => void;
}) {
  useEscapeClose(onClose);
  // ALWAYS a painted chef (bug report 2026-11-29: "the dare screen uses cartoonish chef photo": before the city ranking's news there was no rival
  // yet, and a large chef emoji stood in)
  const chef = (rivalId ? rivalChefOf(rivalId) : undefined) ?? RIVAL_CHEFS[0]!;
  const portrait = rivalPortraitPath(chef.id);
  const heading = `A Dare from ${chefCallName(chef)}!`;
  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-black/65 px-4 py-9 [@media(max-height:460px)]:items-start [@media(max-height:460px)]:py-7"
      data-testid="dare-popup"
      data-dare={dare.id}
      data-rival={chef.id}
      role="dialog"
      aria-modal="true"
      aria-label={heading}
    >
      <div className="anim-pop relative my-auto w-full max-w-[360px] rounded-[26px] border-[3px] border-[#e8a93c] bg-[linear-gradient(180deg,#fff7e0,#fde6b4)] px-3.5 pb-4 shadow-lift land:max-w-[660px] [@media(max-height:460px)]:pb-3">
        {/* The painted ribbon (the chef's hat and the leaves are part of it); the words sit on its flat middle and grow with its width. */}
        <div className="pointer-events-none relative mx-auto -mt-[52px] mb-1 w-[calc(100%+20px)] max-w-[440px] [container-type:inline-size] [@media(max-height:460px)]:-mt-[28px] [@media(max-height:460px)]:max-w-[260px]">
          <Painted src="dare/ribbon" className="block aspect-[760/273] w-full" />
          <h2
            className="absolute inset-x-[19%] bottom-[30%] top-[35%] flex flex-col items-center justify-center whitespace-nowrap font-display font-black leading-[1.05] text-[#fff3d6] [font-size:clamp(14px,5.2cqw,22px)] [text-shadow:0_2px_3px_rgba(70,10,6,0.85)]"
            data-testid="dare-popup-heading"
          >
            A Dare from <span className="block">{chefCallName(chef)}!</span>
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          data-testid="dare-popup-close"
          className="press absolute -right-2.5 -top-4 grid h-12 w-12 place-items-center rounded-full border-[3px] border-[#f2bd4e] bg-[linear-gradient(180deg,#e0503c,#a8211b)] font-ui text-[20px] font-black text-ivory shadow-lift"
        >
          ✕
        </button>

        <div className="flex flex-col items-center gap-1.5 land:flex-row land:items-end land:gap-3">
          <div className="flex shrink-0 justify-center">
            {portrait ? (
              <span className="block [&_img]:!h-[165px] [&_img]:!w-[132px] land:[&_img]:!h-[225px] land:[&_img]:!w-[180px] [@media(max-height:700px)_and_(max-aspect-ratio:13/10)]:[&_img]:!h-[105px] [@media(max-height:700px)_and_(max-aspect-ratio:13/10)]:[&_img]:!w-[84px] [@media(max-height:460px)]:[&_img]:!h-[160px] [@media(max-height:460px)]:[&_img]:!w-[128px]">
                <PaintedPortrait
                  path={portrait}
                  width={180}
                  ratio={1.25}
                  data-portrait={chef.id}
                  fallback={null}
                />
              </span>
            ) : null}
          </div>
          {/* The speech bubble, its tail toward the chef. */}
          <div className="relative w-full min-w-0 flex-1 self-stretch rounded-[26px] border-2 border-[#f0cf88] bg-[#fffdf4] px-3.5 py-3 text-center shadow-soft land:self-center">
            <span
              aria-hidden
              className="absolute -top-[9px] left-1/2 h-4 w-4 -translate-x-1/2 rotate-45 border-l-2 border-t-2 border-[#f0cf88] bg-[#fffdf4] land:-left-[9px] land:top-1/2 land:-translate-y-1/2 land:translate-x-0 land:-rotate-45"
            />
            <p className="flex items-center justify-center gap-2 font-hand text-[23px] font-bold leading-tight text-walnut-dark">
              <Painted src="dare/spoons" className="h-7 w-7 shrink-0" />
              <span data-testid="dare-popup-title">{dare.title}!</span>
              <Painted src="dare/spoons" className="h-7 w-7 shrink-0 -scale-x-100" />
            </p>
            <span aria-hidden className="mx-auto mt-0.5 block h-[3px] w-28 rounded-full bg-gold" />
            <p
              className="mt-1.5 font-hand text-[17px] leading-snug text-walnut-dark"
              data-testid="dare-popup-say"
            >
              “{dare.say}”
            </p>
            <p
              className="mt-2 flex items-center justify-center gap-2 rounded-2xl bg-[#fdeac0] px-2.5 py-1.5 font-ui text-[13px] font-extrabold leading-tight text-walnut-dark"
              data-testid="dare-popup-ask"
            >
              <Painted
                src={PROP[dare.id]}
                className="h-12 w-12 shrink-0 land:hidden"
                testId="dare-popup-prop"
              />
              {dare.ask}
            </p>
          </div>
          <Painted
            src={PROP[dare.id]}
            className="hidden h-[112px] w-[104px] shrink-0 self-center land:block"
          />
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2.5 [@media(max-height:460px)]:mt-2">
          <KButton
            variant="green"
            full
            className="h-14 px-2 [@media(max-height:460px)]:h-12"
            data-testid="dare-popup-take"
            onClick={onTake}
          >
            Take the dare
          </KButton>
          <KButton
            variant="cream"
            full
            className="h-14 px-2 [@media(max-height:460px)]:h-12"
            data-testid="dare-popup-decline"
            onClick={onDecline}
          >
            Not today
          </KButton>
        </div>
      </div>
    </div>
  );
}
