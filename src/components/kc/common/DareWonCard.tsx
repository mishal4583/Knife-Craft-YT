import type { Celebration } from "@/game/restaurant/celebrations";
import { rivalChefOf } from "@/game/restaurant/rivalChefs";
import { rivalPortraitPath } from "@/game/chefArt";
import { PaintedPortrait } from "./PaintedPortrait";
import { PaigeAvatar } from "../assistant/PaigeArt";
import { KButton } from "./primitives";
import { darePicture } from "./darePictures";

const art = (path: string) => `${import.meta.env.BASE_URL}${path}.webp`;
/** The words of a line without its leading emoji ("⭐ +25 Reputation" -> "+25 Reputation"). */
const bare = (line: string) => line.replace(/^\S+\s+/, "");

/**
 * THE DARE-WON CARD (developer 2026-12-07: "the dare completion should be properly appreciated", with his mock-up: a red ribbon "Dare Completed!", the chef who gave the dare
 * beside what was won, a gold-framed card). The chef is the daring rival's own painted portrait and speaks in their own voice (`RivalChef.beaten`); the rows are the dare, its
 * Reputation and the badge ladder. Paige's appreciation and the "Keep going" button are part of the SAME card (developer 2026-12-15: her big cutout and bubble used to
 * share the screen with the card and cut its lower rows off on a phone), so it is one card that always fits. Looks only: it moves no money.
 */
export function DareWonCard({
  celebration,
  onClose,
}: {
  celebration: Celebration;
  onClose: () => void;
}) {
  const dare = celebration.dare!;
  const rivalId = celebration.portrait?.kind === "rival" ? celebration.portrait.id : "";
  const chef = rivalChefOf(rivalId);
  const portrait = rivalPortraitPath(rivalId);
  const [dareLine, repLine, ladderLine] = celebration.lines;
  const rows: { icon: string; text: string; testId: string }[] = [
    {
      icon: darePicture(dare.id),
      text: bare(dareLine ?? celebration.title),
      testId: "dare-won-dare",
    },
    { icon: art("icons/star-solid"), text: bare(repLine ?? ""), testId: "dare-won-reputation" },
    { icon: art("icons/medal-gold"), text: bare(ladderLine ?? ""), testId: "dare-won-ladder" },
  ].filter((r) => r.text);
  return (
    <div
      className="relative pt-[46px] [@media(max-height:640px)]:pt-[24px]"
      data-testid="dare-won-card"
    >
      {/* the gold frame, glowing */}
      <div className="relative rounded-[28px] border-[4px] border-[#e8a93c] bg-[linear-gradient(180deg,#fff9e6,#fde6b4)] px-3.5 pb-3 pt-0 [@media(max-height:640px)]:pb-2 shadow-[0_0_0_3px_rgba(255,236,170,0.55),0_0_34px_8px_rgba(255,196,64,0.55),0_14px_26px_rgba(60,30,8,0.45)] ">
        {/* the painted ribbon (the chef's hat and the leaves are part of it), its words sit on its flat middle */}
        <div className="pointer-events-none relative mx-auto -mt-[56px] mb-0.5 w-[calc(100%+26px)] max-w-[460px] [@media(max-height:640px)]:-mt-[30px] [@media(max-height:640px)]:max-w-[220px] [container-type:inline-size] ">
          <img
            src={art("dare/ribbon")}
            alt=""
            aria-hidden
            draggable={false}
            className="block aspect-[760/273] w-full select-none object-contain"
          />
          <h2
            className="absolute inset-x-[19%] bottom-[30%] top-[35%] flex items-center justify-center whitespace-nowrap font-display font-black leading-[1.05] text-[#fff3d6] [font-size:clamp(15px,6.4cqw,26px)] [text-shadow:0_2px_3px_rgba(70,10,6,0.85)]"
            data-testid="dare-won-heading"
          >
            Dare Completed!
          </h2>
        </div>
        <div className="flex items-end gap-2.5">
          {portrait ? (
            <div
              className="shrink-0 [@media(max-height:640px)]:[&_img]:!h-[64px] [@media(max-height:640px)]:[&_img]:!w-[51px]"
              data-testid="dare-won-chef"
              data-chef={rivalId}
            >
              <PaintedPortrait
                path={portrait}
                width={96}
                ratio={1.25}
                className="drop-shadow-[0_5px_8px_rgba(80,40,10,0.45)]"
                fallback={<span className="text-[56px]">👨‍🍳</span>}
              />
            </div>
          ) : null}
          <div className="min-w-0 flex-1 pb-1">
            <p className="font-ui text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#8a5a1c] [@media(max-height:640px)]:hidden">
              — Well done! —
            </p>
            <p className="font-display text-[22px] font-black leading-tight text-walnut-dark [@media(max-height:460px)]:text-[20px]">
              You did it!
            </p>
            {chef ? (
              <p
                className="mt-0.5 font-hand text-[16px] leading-snug text-copper [@media(max-height:640px)]:hidden"
                data-testid="dare-won-chef-says"
              >
                {dare.chef}: “{chef.beaten}”
              </p>
            ) : null}
          </div>
        </div>
        <ul
          className="mt-2 space-y-0.5 rounded-2xl [@media(max-height:640px)]:mt-1 border border-[#f0cf88] bg-[#fffdf4]/90 px-2.5 py-1.5"
          data-testid="celebration-lines"
        >
          {rows.map((r) => (
            <li key={r.testId} className="flex items-center gap-2.5" data-testid={r.testId}>
              <img
                src={r.icon}
                alt=""
                aria-hidden
                draggable={false}
                className="h-8 w-8 shrink-0 select-none [@media(max-height:640px)]:h-6 [@media(max-height:640px)]:w-6 object-contain"
              />
              <span className="min-w-0 font-ui text-[14px] font-extrabold leading-tight text-walnut-dark [@media(max-height:640px)]:text-[12px]">
                {r.text}
              </span>
            </li>
          ))}
        </ul>
        {/* Paige's appreciation INSIDE the card (developer 2026-12-15: the card was cut off by her big bubble; "as a single card"): her cameo, her line, the one button */}
        <div
          className="mt-2 flex items-center gap-2.5 rounded-2xl border border-[#c9dca6] bg-[linear-gradient(180deg,#f6faea,#e6efce)] px-2.5 py-2 [@media(max-height:640px)]:mt-1 [@media(max-height:640px)]:py-1.5"
          data-testid="celebration-paige"
          data-tone="success"
        >
          <PaigeAvatar
            face="laugh"
            className="h-[48px] w-[63px] shrink-0 drop-shadow-[0_3px_5px_rgba(60,40,10,0.35)] [@media(max-height:640px)]:h-[38px] [@media(max-height:640px)]:w-[50px]"
          />
          <div className="min-w-0 flex-1">
            <p className="font-ui text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#4f6b2a]">
              Paige
            </p>
            <p
              className="font-display text-[15px] font-extrabold leading-snug text-walnut-dark [@media(max-height:640px)]:text-[13px]"
              data-testid="dare-won-paige-says"
            >
              {celebration.paige}
            </p>
          </div>
        </div>
        <KButton
          variant="sage"
          className="mt-2 w-full [@media(max-height:640px)]:mt-1"
          data-testid="dare-won-continue"
          onClick={onClose}
        >
          Keep going ›
        </KButton>
      </div>
    </div>
  );
}
