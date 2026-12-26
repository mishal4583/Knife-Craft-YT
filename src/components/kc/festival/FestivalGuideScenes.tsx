import type { ReactNode } from "react";
import type { FestivalMenu } from "@/game/festival/menus";
import { Hand, P, Scene } from "../howto/GuideParts";
import { OVEN_ART, STATION_ART, cookwareArt } from "./festivalArt";
import { DishStack, FoodPicture, Meat, TrayPicture } from "./FestivalFood";

/** The festival's three guide pictures (GameGuide.tsx), with the food of the festival being played: cook, build, serve. */
const STALL = "linear-gradient(#e7a45c, #a65a26 62%, #7d3f18 62%, #5e2c0f)";
const Art = ({ children, size = "100%" }: { children: ReactNode; size?: string }) => (
  <span style={{ position: "relative", display: "block", width: size, aspectRatio: "1" }}>
    {children}
  </span>
);

export function festivalGuideScenes(
  menu: FestivalMenu,
  /** The pan its hot station cooks in, when it is not the plain grill. */
  pan?: Parameters<typeof cookwareArt>[0],
): ReactNode[] {
  const main = menu.mains[0].id;
  // what every plate of this menu needs (a pizza its sauce and its cheese), its first main and its first topping, in the order the plate is built
  const top = [...new Set([...(menu.always ?? []).map((g) => g[0]!), main, menu.toppings[0].id])];
  top.sort((a, b) => menu.layers.indexOf(a) - menu.layers.indexOf(b));
  const parts = [menu.base.id, ...top];
  const pot = menu.bake || menu.hot === "Oven" ? OVEN_ART : pan ? cookwareArt(pan) : undefined;
  const cook = (
    <Scene key="1" bg={STALL}>
      <P x={24} y={40} w={42}>
        <TrayPicture item={main} className="kc-gg-fill" />
      </P>
      <P src={`festival/${pot ?? STATION_ART.grill}`} x={74} y={40} w={48} />
      <P x={74} y={33} w={22} a="soon">
        <Art>
          <Meat item={main} phase="cooking" progress={0.7} className="kc-gg-fill" />
        </Art>
      </P>
      <Hand x={24} y={38} />
    </Scene>
  );
  const build = (
    <Scene key="2" bg={STALL}>
      <P src="festival/people/family-dad-happy" x={21} y={42} w={44} />
      <P x={50} y={17} w={30} h={30}>
        <span
          style={{
            display: "grid",
            height: "100%",
            placeItems: "center",
            borderRadius: "6cqw",
            background: "#fffaf0",
          }}
        >
          <span style={{ width: "24cqw" }}>
            <DishStack parts={parts} lid className="kc-gg-fill" />
          </span>
        </span>
      </P>
      <P src="festival/burger/station-plate" x={76} y={49} w={42} />
      <P x={76} y={40} w={28} a="soon">
        <DishStack parts={parts} className="kc-gg-fill" />
      </P>
      <P x={81} y={13} w={18} a="go" dx={-4} dy={22}>
        <FoodPicture item={menu.toppings[0].id} className="kc-gg-fill" />
      </P>
    </Scene>
  );
  const serve = (
    <Scene key="3" bg={STALL}>
      <P src="festival/people/family-dad-excited" x={77} y={40} w={48} />
      <P x={26} y={47} w={42} a="leave" dx={38} dy={-10}>
        <img src={`${import.meta.env.BASE_URL}festival/burger/station-plate.webp`} alt="" />
        <span style={{ position: "absolute", left: "16%", top: "4%", width: "68%" }}>
          <DishStack parts={parts} lid className="kc-gg-fill" />
        </span>
      </P>
      <P src="toon/coin" x={55} y={14} w={20} a="pop" />
      <Hand x={26} y={42} />
    </Scene>
  );
  const bake = (
    <Scene key="1" bg={STALL}>
      <P src={`festival/${OVEN_ART}`} x={74} y={36} w={46} />
      <P x={24} y={42} w={36} a="go" dx={48} dy={-6}>
        <DishStack parts={parts} className="kc-gg-fill" />
      </P>
      <Hand x={24} y={42} />
    </Scene>
  );
  return menu.bake ? [build, bake, serve] : [cook, build, serve];
}
