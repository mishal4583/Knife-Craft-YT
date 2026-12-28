import type { CSSProperties, ReactNode } from "react";
import type { GuideId } from "@/game/howto/gameGuides";
import { Cross, Hand, P, pub, Scene, Tick, Word } from "./GuideParts";

/**
 * THE PICTURES of every guide (GameGuide.tsx): three little boards a game, made of the game's own art, so the player sees the same thing when the game starts.
 * The words are in game/howto/gameGuides.ts. The festival's are in festival/FestivalGuideScenes.tsx (each festival shows its own food).
 */

const good = (name: string) => `business/stockroom/goods/${name}`;
const food = (name: string) => `business/ingredients/${name}`;
const van = (name: string) => `business/cratedispatch/${name}`;
const car = (name: string) => `business/carpark/${name}`;
const run = (name: string) => `business/dessertrun/${name}`;

const WARM = "radial-gradient(circle at 50% 30%, #c98440, #7b4319)";
const WOOD = `url(${pub("business/sauce/table")}) center / cover`;
const ROAD = "linear-gradient(#6a4a3b, #543629)";
const ICE = "linear-gradient(#a9c3d2, #6d8ea3)";
const FRIDGE = "linear-gradient(#f7e4b8, #dfb978)";
const VAN = "linear-gradient(#5b3015, #33190a)";

/* ---------- Stock the Shelves ---------- */

const Shelf = ({ y }: { y: number }) => <P src="business/stockroom/cubby" x={50} y={y} w={80} />;
const stockroom = [
  <Scene key="1" bg={WARM}>
    <Shelf y={34} />
    <P src={good("coffee-tea-set")} x={28} y={39} w={21} a="lift" />
    <P src={good("paper-towels")} x={50} y={38} w={20} />
    <P src={good("frying-pans")} x={72} y={38} w={20} />
    <Hand x={28} y={36} />
  </Scene>,
  <Scene key="2" bg={WARM}>
    <P src="business/stockroom/cubby" x={50} y={17.5} w={72} />
    <P src="business/stockroom/cubby" x={50} y={50.5} w={72} />
    <P src={good("coffee-tea-set")} x={30} y={22} w={18} />
    <P src={good("coffee-tea-set")} x={49} y={22} w={18} />
    <P x={69} y={21} w={17} h={17} a="glow">
      <span
        style={{
          display: "block",
          height: "100%",
          border: "1.1cqw dashed #ffe38a",
          borderRadius: "3cqw",
        }}
      />
    </P>
    <P src={good("paper-towels")} x={49} y={54} w={17} />
    <P src={good("coffee-tea-set")} x={30} y={55} w={18} a="go" dx={39} dy={-33} />
    <Hand x={69} y={20} />
  </Scene>,
  <Scene key="3" bg={WARM}>
    <P src="business/stockroom/burst" x={50} y={34} w={76} a="pop" />
    <Shelf y={36} />
    <P src={good("coffee-tea-set")} x={28} y={41} w={21} />
    <P src={good("coffee-tea-set")} x={50} y={41} w={21} />
    <P src={good("coffee-tea-set")} x={72} y={41} w={21} />
    <Tick x={82} y={18} w={22} />
  </Scene>,
];

/** The second page on a board with goods waiting behind a shelf (never a surprise, developer 2026-11-17): the shelf is empty, so the next row comes forward. */
export const NextRow = () => (
  <figure className="kc-gg-one">
    <Scene bg={WARM}>
      <Shelf y={36} />
      {[28, 50, 72].map((x) => (
        <P
          key={x}
          src={good("paper-towels")}
          x={x}
          y={33}
          w={16}
          style={{ filter: "brightness(.22)" }}
          a="gone"
        />
      ))}
      {[28, 50, 72].map((x) => (
        <P key={x} src={good("paper-towels")} x={x} y={40} w={20} a="soon" />
      ))}
    </Scene>
    <figcaption className="kc-gg-cap">Empty shelf? The next row slides out</figcaption>
  </figure>
);

/* ---------- Delivery Inspection ---------- */

const CrateBack = () => <P src="business/inspection/crate-back" x={50} y={36} w={92} />;
const CrateFront = () => <P src="business/inspection/crate-front" x={50} y={56} w={94} />;
const BadTomato = ({ x, y, w }: { x: number; y: number; w: number }) => (
  <>
    <P src={food("tomato")} x={x} y={y} w={w} />
    <P src="howto/mold" x={x + w * 0.05} y={y + w * 0.05} w={w * 0.56} />
  </>
);
const inspection = [
  <Scene key="1" bg="linear-gradient(#59613a, #343a21)">
    <CrateBack />
    <P src={food("lettuce")} x={25} y={34} w={31} />
    <P src={food("carrot")} x={77} y={33} w={30} />
    <BadTomato x={51} y={31} w={34} />
    <CrateFront />
    <P x={51} y={31} w={40} a="soon">
      <span
        style={{
          display: "block",
          aspectRatio: "1",
          border: "2.4cqw solid #ff3b2f",
          borderRadius: "50%",
          boxSizing: "border-box",
        }}
      />
    </P>
    <Hand x={51} y={31} />
  </Scene>,
  <Scene key="2" bg="linear-gradient(#59613a, #343a21)">
    <CrateBack />
    <P src={food("carrot")} x={22} y={34} w={28} />
    <BadTomato x={48} y={32} w={32} />
    <CrateFront />
    <P src={food("lettuce")} x={48} y={33} w={38} a="go" dx={31} dy={-7} />
    <Hand x={48} y={33} a="drag" dx={31} dy={-7} />
  </Scene>,
  <Scene key="3" bg="linear-gradient(#59613a, #343a21)">
    <CrateBack />
    <P src={food("lettuce")} x={22} y={35} w={30} />
    <P src={food("lemon")} x={79} y={35} w={27} />
    <BadTomato x={48} y={33} w={27} />
    <CrateFront />
    <P x={48} y={32} w={39} a="soon">
      <span
        style={{
          display: "block",
          position: "relative",
          aspectRatio: "1",
          overflow: "hidden",
          borderRadius: "50%",
          background: "#d9462f",
        }}
      >
        <img
          src={pub("howto/mold")}
          alt=""
          draggable={false}
          style={{ position: "absolute", left: "12%", top: "16%", width: "82%" }}
        />
      </span>
    </P>
    <P src="business/inspection/magnifier" x={59} y={42} w={68} a="soon" />
  </Scene>,
];

/* ---------- Fridge Sort ---------- */

const fridgeSort = [
  <Scene key="1" bg={WOOD}>
    <P src="business/fridge-sort/basket" x={50} y={41} w={88} />
    <P src={food("carrot")} x={29} y={29} w={23} />
    <P src={food("cheddar")} x={72} y={29} w={21} />
    <P src={food("tomato")} x={51} y={27} w={25} a="lift" />
    <Hand x={51} y={27} />
  </Scene>,
  <Scene key="2" bg={FRIDGE}>
    <P src="business/fridge-sort/bin-roots" x={26} y={26} w={44} />
    <P src={food("potato")} x={26} y={18} w={15} />
    <P src="business/fridge-sort/bin-salad" x={74} y={26} w={44} />
    <P src={food("cucumber")} x={65} y={18} w={15} />
    <P x={74} y={26} w={47} h={35} a="glow">
      <span
        style={{
          display: "block",
          height: "100%",
          border: "1.3cqw solid #ffcf2e",
          borderRadius: "4cqw",
        }}
      />
    </P>
    <P src={food("tomato")} x={26} y={56} w={19} a="go" dx={53} dy={-38} />
    <Hand x={78} y={28} />
  </Scene>,
  <Scene key="3" bg={FRIDGE}>
    <P src="business/fridge-sort/bin-salad" x={50} y={47} w={52} />
    <P src={food("tomato")} x={40} y={38} w={17} />
    <P src={food("cucumber")} x={59} y={38} w={17} />
    <P src="toon/timer" x={14} y={52} w={22} />
    <P src="business/fridge-sort/star-full" x={25} y={16} w={21} a="soon" />
    <P src="business/fridge-sort/star-full" x={50} y={13} w={24} a="soon" />
    <P src="business/fridge-sort/star-full" x={75} y={16} w={21} a="pop" />
  </Scene>,
];

/* ---------- Fridge Check ---------- */

const Card = ({ pic, dx, dy, tone }: { pic: string; dx: number; dy: number; tone?: string }) => (
  <P x={50} y={35} w={36} a="leave" dx={dx} dy={dy}>
    <img src={pub("business/fridge-check/card")} alt="" draggable={false} />
    <img
      src={pub(pic)}
      alt=""
      draggable={false}
      style={{ position: "absolute", left: "19%", top: "17%", width: "62%", filter: tone }}
    />
  </P>
);
const fridgeCheck = [
  <Scene key="1" bg={ICE}>
    <P src="business/fridge-check/bin-open" x={14} y={36} w={26} />
    <Word x={14} y={62} w={24} bg="#b4452f">
      BIN
    </Word>
    <Card pic="business/ingredients-spoiled/tomato" dx={-36} dy={0} />
    <Hand x={56} y={42} a="drag" dx={-36} dy={0} />
  </Scene>,
  <Scene key="2" bg={ICE}>
    <P src="business/fridge-check/flag" x={18} y={16} w={24} />
    <Word x={84} y={12} w={30} size={5.6} bg="#c98a1f">
      USE NEXT
    </Word>
    <Card
      pic="business/ingredients/lettuce"
      tone="saturate(.6) sepia(.5) brightness(.94)"
      dx={0}
      dy={-34}
    />
    <Hand x={56} y={42} a="drag" dx={0} dy={-30} />
  </Scene>,
  <Scene key="3" bg={ICE}>
    <P src="business/fridge-check/tray" x={83} y={38} w={32} />
    <Word x={83} y={62} w={26} bg="#3f8a52">
      KEEP
    </Word>
    <Card pic="business/ingredients/tomato" dx={34} dy={0} />
    <Hand x={50} y={42} a="drag" dx={34} dy={0} />
  </Scene>,
];

const Dated = ({ pic, x, days, bg }: { pic: string; x: number; days: string; bg: string }) => (
  <>
    <P src={food(pic)} x={x} y={27} w={24} />
    <Word x={x} y={53} w={23} size={6.6} bg={bg}>
      {days}
    </Word>
  </>
);
const Ledge = () => <P src="business/fridge-check/shelf" x={50} y={43} w={98} />;
const fridgeWrap = [
  <Scene key="1" bg={ICE}>
    <Ledge />
    <Dated pic="salmon" x={20} days="1 day" bg="#b4452f" />
    <Dated pic="cheddar" x={50} days="2 days" bg="#c98a1f" />
    <Dated pic="carrot" x={80} days="6 days" bg="#3f8a52" />
    <Hand x={20} y={29} />
  </Scene>,
  <Scene key="2" bg={ICE}>
    <P src={food("salmon")} x={50} y={32} w={42} />
    <P src="business/fridge-check/wrap-box" x={50} y={32} w={68} a="soon" />
    <P src="business/fridge-check/label-red" x={68} y={52} w={34} a="pop" />
    <Word x={68} y={52} w={30} size={7} color="#7c1f12" a="pop">
      FIRST
    </Word>
  </Scene>,
  <Scene key="3" bg={ICE}>
    <Ledge />
    <Dated pic="salmon" x={20} days="1 day" bg="#b4452f" />
    <P src="business/fridge-check/wrap-box" x={20} y={27} w={32} />
    <Dated pic="cheddar" x={50} days="2 days" bg="#c98a1f" />
    <Dated pic="carrot" x={80} days="6 days" bg="#3f8a52" />
    <Tick x={20} y={27} w={16} a="glow" />
    <Hand x={50} y={29} />
  </Scene>,
];

/* ---------- Sauce Station ---------- */

const sauce = [
  <Scene key="1" bg={WOOD}>
    <P src="business/sauce/bowl-back" x={62} y={48} w={62} />
    <P src="howto/oil" x={13} y={22} w={11} />
    <Word x={13} y={44} w={18} size={7} bg="#4a2712">
      ×3
    </Word>
    <P src={food("lemon")} x={35} y={22} w={20} a="go" dx={27} dy={16} />
    <Word x={35} y={40} w={18} size={7} bg="#4a2712">
      ×2
    </Word>
    <Hand x={35} y={22} />
  </Scene>,
  <Scene key="2" bg={WOOD}>
    <P src="business/sauce/bowl-back" x={50} y={42} w={84} />
    <P x={50} y={34} w={62} h={17}>
      <span
        style={{
          display: "block",
          height: "100%",
          borderRadius: "50%",
          background: "radial-gradient(#f2cf52, #d9a127)",
        }}
      />
    </P>
    <P src="business/sauce/whisk" x={57} y={21} w={25} r={205} a="circle" />
    <P x={50} y={35} w={48} h={13}>
      <span
        style={{
          display: "block",
          height: "100%",
          border: "1.2cqw dashed #fff6d8",
          borderRadius: "50%",
        }}
      />
    </P>
  </Scene>,
  <Scene key="3" bg={WOOD}>
    <P x={36} y={34} w={19.5}>
      <i
        data-a="fill"
        style={
          {
            position: "absolute",
            inset: 0,
            background: "linear-gradient(90deg, #f3c94a, #d39a20)",
            WebkitMask: `url(${pub("howto/bottle-mask")}) center / 100% 100%`,
            mask: `url(${pub("howto/bottle-mask")}) center / 100% 100%`,
            "--top": "42%",
          } as CSSProperties
        }
      />
      <img
        src={pub("howto/bottle-glass")}
        alt=""
        draggable={false}
        style={{ position: "relative" }}
      />
    </P>
    <P x={36} y={29.5} w={36} h={1.2}>
      <span style={{ display: "block", borderTop: "1.3cqw dashed #fff" }} />
    </P>
    <Tick x={62} y={28} w={17} />
    <P src="toon/hold" x={80} y={45} w={34} />
  </Scene>,
];

/* ---------- Car Park ---------- */

const Drive = ({ dir }: { dir: 1 | -1 }) => (
  <svg
    viewBox="0 0 40 24"
    style={{
      position: "absolute",
      left: "50%",
      top: "50%",
      width: "10cqw",
      transform: `translate(-50%, -50%) rotate(${dir > 0 ? -90 : 90}deg)`,
    }}
  >
    <path
      d="M4 12 H30 M22 4 L32 12 L22 20"
      fill="none"
      stroke="#fff"
      strokeWidth="6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
const Lines = () => (
  <>
    {[10, 34, 58].map((y) => (
      <P key={y} x={7} y={y} w={14} h={1.3}>
        <span style={{ display: "block", height: "100%", background: "#e5b765" }} />
      </P>
    ))}
  </>
);
const carPark = [
  <Scene key="1" bg={ROAD}>
    <Lines />
    <P x={74} y={34} w={36} a="glow">
      <svg viewBox="0 0 90 30" style={{ display: "block", width: "100%" }}>
        <path
          d="M8 5 L20 15 L8 25 M38 5 L50 15 L38 25 M68 5 L80 15 L68 25"
          fill="none"
          stroke="#8ff07a"
          strokeWidth="7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </P>
    <P x={31} y={34} w={24} r={90}>
      <i data-a="leave" style={{ "--dx": 0, "--dy": -74 } as CSSProperties} className="kc-gg-inner">
        <img src={pub(car("v-taxi"))} alt="" draggable={false} />
        <Drive dir={1} />
      </i>
    </P>
    <Hand x={31} y={34} />
  </Scene>,
  <Scene key="2" bg={ROAD}>
    <Lines />
    <P src={car("v-ice-cream")} x={82} y={34} w={21} />
    <P x={34} y={34} w={24} r={90}>
      <i data-a="shake" className="kc-gg-inner">
        <img src={pub(car("v-convertible"))} alt="" draggable={false} />
        <Drive dir={1} />
      </i>
    </P>
    <P src="toon/honk" x={62} y={15} w={26} a="soon" />
    <Hand x={32} y={36} />
  </Scene>,
  <Scene key="3" bg={ROAD}>
    <P src={car("neighbour-angry")} x={27} y={34} w={44} />
    {[56, 72, 88].map((x) => (
      <P key={x} src={car("heart-empty")} x={x} y={24} w={15} />
    ))}
    <P src={car("heart-full")} x={56} y={24} w={15} a="gone" />
    <P src="toon/honk" x={57} y={49} w={17} />
    <P src="toon/honk" x={73} y={49} w={17} a="soon" />
    <P src="toon/honk" x={89} y={49} w={17} a="pop" />
  </Scene>,
];

/* ---------- Unload the Van ---------- */

const Crate = ({
  pic,
  x,
  y,
  w = 25,
  a,
  dx,
  dy,
}: {
  pic: string;
  x: number;
  y: number;
  w?: number;
  a?: "leave" | "go" | "late";
  dx?: number;
  dy?: number;
}) => (
  <P x={x} y={y} w={w} {...(a ? { a } : {})} dx={dx ?? 0} dy={dy ?? 0}>
    <img src={pub(van("skin-pantry"))} alt="" draggable={false} />
    <img
      src={pub(van(`ingredient-${pic}`))}
      alt=""
      draggable={false}
      style={{ position: "absolute", left: "14%", top: "14%", width: "72%" }}
    />
  </P>
);
/** A door of the van: the picture it takes, and which way is out. */
const Door = ({ pic, y, h = 50, bg }: { pic: string; y: number; h?: number; bg: string }) => (
  <>
    <P x={88} y={y} w={17} h={h}>
      <span
        style={{
          display: "grid",
          height: "100%",
          alignContent: "space-between",
          justifyItems: "center",
          padding: "1.6cqw 0",
          border: "1.3cqw solid #f1c45a",
          borderRadius: "8cqw",
          background: bg,
          boxSizing: "border-box",
          color: "#fff3cf",
          fontSize: "10cqw",
          lineHeight: 0.8,
        }}
      >
        <span>»</span>
        <span>»</span>
      </span>
    </P>
    <P src={van("gate-medallion")} x={88} y={y} w={22} />
    <P src={van(`ingredient-${pic}`)} x={88} y={y} w={14} />
  </>
);
const Cells = () => (
  <>
    {[17, 45].map((x) =>
      [19, 49].map((y) => <P key={`${x}${y}`} src={van("cell-empty")} x={x} y={y} w={28} />),
    )}
  </>
);
const kitchenDispatch = [
  <Scene key="1" bg={VAN}>
    <Cells />
    <Door pic="tomato" y={34} h={56} bg="#c23325" />
    <Crate pic="tomato" x={17} y={34} w={29} a="leave" dx={62} />
    <Hand x={18} y={36} a="drag" dx={52} />
  </Scene>,
  <Scene key="2" bg={VAN}>
    <Door pic="tomato" y={18} h={31} bg="#c23325" />
    <Crate pic="tomato" x={20} y={18} w={26} />
    <Door pic="tomato" y={51} h={31} bg="#c23325" />
    <Crate pic="mushroom" x={20} y={51} w={26} />
    {[18, 51].map((y) => (
      <P key={y} x={41} y={y} w={12}>
        <span style={{ display: "block", fontSize: "13cqw", lineHeight: 0.8, color: "#ffd23f" }}>
          ›
        </span>
      </P>
    ))}
    <Tick x={59} y={18} w={21} a="soon" />
    <Cross x={59} y={51} w={21} a="soon" />
  </Scene>,
  <Scene key="3" bg={VAN}>
    <Cells />
    <Door pic="tomato" y={49} h={34} bg="#c23325" />
    <Crate pic="tomato" x={17} y={49} w={27} a="late" dx={64} />
    <Crate pic="mushroom" x={45} y={49} w={27} a="go" dy={-30} />
    <Hand x={46} y={50} a="drag" dy={-30} />
  </Scene>,
];

/* ---------- Dessert Run ---------- */

/** The first plate as the board shows it: the pie, and round it the plate's own tiles, which are blocks too. */
const Pie = ({ x, y, w, tiles }: { x: number; y: number; w: number; tiles?: "lit" | "gone" }) => (
  <>
    <P src={run("plate")} x={x} y={y} w={w} />
    {/* the well is 25.93 blocks of the picture's 28 across, and 0.77 of the plate's width */}
    <P
      src="howto/pie-tiles"
      x={x}
      y={y}
      w={w * 0.832}
      {...(tiles === "gone" ? { a: "gone" } : {})}
    />
    {tiles === "lit" ? <P src="howto/pie-lit" x={x} y={y} w={w * 0.832} a="glow" /> : null}
    <P src="howto/pie-blocks" x={x} y={y} w={w * 0.832} />
  </>
);
const TILE = { brown: "#c65502", sand: "#b98a56", yellow: "#ffd953" } as const;
/** A waiter's tile from the queue, with the number of blocks they take. */
const Tile = ({
  who,
  n,
  x,
  y = 56.5,
  w = 30,
}: {
  who: keyof typeof TILE;
  n: number;
  x: number;
  y?: number;
  w?: number;
}) => (
  <P x={x} y={y} w={w} h={w * 0.6}>
    <span
      style={{
        position: "relative",
        display: "block",
        height: "100%",
        overflow: "hidden",
        border: "0.9cqw solid #5a2a08",
        borderRadius: "4cqw",
        boxSizing: "border-box",
        background:
          who === "sand"
            ? `repeating-linear-gradient(90deg, transparent 0 2.4cqw, #d9b78c 2.4cqw 2.9cqw), repeating-linear-gradient(transparent 0 2.4cqw, #d9b78c 2.4cqw 2.9cqw), ${TILE.sand}`
            : TILE[who],
      }}
    >
      <img
        src={pub(`howto/waiter-${who}`)}
        alt=""
        draggable={false}
        style={{ position: "absolute", left: "-16%", top: "2%", width: "92%" }}
      />
      <b
        style={{
          position: "absolute",
          right: "8%",
          top: "22%",
          fontSize: `${w * 0.34}cqw`,
          fontWeight: 400,
          lineHeight: 1,
          color: "#fff",
          WebkitTextStroke: "0.16em #4a2008",
          paintOrder: "stroke fill",
        }}
      >
        {n}
      </b>
    </span>
  </P>
);
const dessertRun = [
  <Scene key="1" bg={WARM}>
    <Pie x={50} y={22} w={43} tiles="lit" />
    <Tile who="brown" n={4} x={17} />
    <Tile who="sand" n={13} x={50} />
    <Tile who="yellow" n={6} x={83} />
    <Hand x={44} y={57} />
  </Scene>,
  <Scene key="2" bg={WARM}>
    <Pie x={29} y={33} w={56} tiles="gone" />
    <P src="howto/waiter-run-sand" x={54} y={40} w={32} a="go" dx={13} />
    <P src="festival/people/elderly-woman-happy" x={86} y={43} w={33} />
  </Scene>,
  <Scene key="3" bg={WARM}>
    <P src={run("jam")} x={50} y={27} w={62} />
    {[14, 32, 50, 68, 86].map((x) => (
      <P key={x} x={x} y={60} w={16} h={8}>
        <span
          style={{
            display: "block",
            height: "100%",
            border: "1.1cqw solid #ffce55",
            borderRadius: "50%",
            boxSizing: "border-box",
            background: "#c0392b",
          }}
        />
      </P>
    ))}
    <Cross x={84} y={17} w={22} a="glow" />
  </Scene>,
];

/** One rule of the second page: a small picture of the board, a tick, a cross or a number, and a few words. */
const RunRule = ({
  look,
  title,
  words,
  children,
}: {
  look: "go" | "no" | "info";
  title: string;
  words: string;
  children: ReactNode;
}) => (
  <section
    className={`grid grid-cols-[42%_1fr] items-center gap-3 rounded-3xl border-[3px] p-[min(10px,1.4cqh)] text-left land:grid-cols-1 land:gap-1.5 land:text-center ${
      look === "go"
        ? "border-[#6fb04a] bg-[#f2f8e4]"
        : look === "no"
          ? "border-[#e8604a] bg-[#fdf3df]"
          : "border-[#f1c45a] bg-[#fdf3df]"
    }`}
  >
    <div>{children}</div>
    <div>
      <h3
        className={`text-[clamp(19px,2.9cqh,24px)] leading-tight ${look === "go" ? "text-[#2f6b1f]" : look === "no" ? "text-[#a3281b]" : "text-walnut-dark"}`}
      >
        {title}
      </h3>
      <p className="mt-0.5 text-[clamp(14px,2.1cqh,18px)] leading-tight text-walnut-dark">
        {words}
      </p>
    </div>
  </section>
);
/** Dessert Run's second page: which waiter to tap, which to leave, and what the number means. */
export const RunRules = () => (
  <div
    className="grid gap-[1.8cqh] land:grid-flow-col land:auto-cols-fr land:gap-[1.6cqw]"
    data-testid="dr-rules"
  >
    <RunRule look="go" title="Tap now" words="Their colour is on the edge">
      <Scene bg={WARM}>
        <Pie x={32} y={34} w={56} tiles="lit" />
        <Tile who="sand" n={13} x={79} y={34} w={36} />
        <P src="toon/tick" x={90} y={16} w={18} />
      </Scene>
    </RunRule>
    <RunRule look="no" title="Not yet" words="Their colour is still covered">
      <Scene bg={WARM}>
        <Pie x={32} y={34} w={56} />
        <Tile who="yellow" n={6} x={79} y={34} w={36} />
        <P src="toon/cross" x={90} y={16} w={18} />
      </Scene>
    </RunRule>
    <RunRule look="info" title="The number" words="How many blocks they take">
      <Scene bg={WARM}>
        <Tile who="brown" n={4} x={28} y={34} w={44} />
        {[0, 1, 2, 3].map((i) => (
          <P key={i} x={65 + (i % 2) * 18} y={25 + (i >> 1) * 18} w={15} h={15}>
            <span
              style={{
                display: "block",
                height: "100%",
                boxSizing: "border-box",
                border: "0.8cqw solid #5a2a08",
                borderRadius: "1.6cqw",
                background: "linear-gradient(#e27a2c, #c65502 45%, #9d4302)",
              }}
            />
          </P>
        ))}
      </Scene>
    </RunRule>
  </div>
);

/* ---------- Dishwashing ---------- */

const SINK = "radial-gradient(circle at 50% 45%, #b9c7cd, #63747d)";
const Dish = () => <P src="festival/burger/station-plate" x={50} y={36} w={62} />;
const dishwashing = [
  <Scene key="1" bg={SINK}>
    <Dish />
    <P x={42} y={32} w={26} h={14} r={-14} a="fade">
      <span
        style={{
          display: "block",
          height: "100%",
          borderRadius: "46% 54% 60% 40%",
          background: "#8c3f16cc",
        }}
      />
    </P>
    <P x={62} y={43} w={15} h={9} a="fade">
      <span
        style={{ display: "block", height: "100%", borderRadius: "50%", background: "#a4561dcc" }}
      />
    </P>
    <P src="howto/sponge" x={50} y={37} w={36} a="scrub" />
  </Scene>,
  <Scene key="2" bg={SINK}>
    <Dish />
    <P src="dishwashing/foam-1" x={50} y={36} w={44} a="fade" />
    <P x={50} y={13} w={21} h={42} style={{ overflow: "hidden" }}>
      <img
        src={pub("dishwashing/tap-stream")}
        alt=""
        draggable={false}
        style={{ position: "absolute", left: "-3%", top: 0, width: "600%" }}
      />
    </P>
  </Scene>,
  <Scene key="3" bg={SINK}>
    <P src="dishwashing/rack-back" x={50} y={44} w={92} />
    <P src="festival/burger/station-plate" x={32} y={34} w={35} />
    <P src="festival/burger/station-plate" x={56} y={34} w={35} a="soon" />
    <P src="dishwashing/rack-front" x={50} y={57} w={92} />
    <Tick x={82} y={18} w={23} />
  </Scene>,
];

export const GUIDE_SCENES: Readonly<Record<GuideId, readonly ReactNode[]>> = {
  stockroom,
  inspection,
  "fridge-sort": fridgeSort,
  "fridge-check": fridgeCheck,
  "fridge-wrap": fridgeWrap,
  sauce,
  "car-park": carPark,
  "kitchen-dispatch": kitchenDispatch,
  "dessert-run": dessertRun,
  festival: [],
  dishwashing,
};
