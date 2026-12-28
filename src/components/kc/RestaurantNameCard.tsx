import { useState } from "react";
import { ArrowRight, Check, Store } from "lucide-react";
import { fitCard } from "./common/useFitScale";
import { toonArt, toonCssUrl } from "./toon/Toon";
import "./nameCard.css";
import { AudioManager } from "@/game/AudioManager";
import {
  DEFAULT_RESTAURANT_NAME,
  RESTAURANT_NAME_CHOICES,
  cleanRestaurantName,
} from "@/game/restaurant/restaurantName";

/**
 * Settings' list of names: PICKED, never typed (YouTube Playables build, developer 2026-12-04: certification Privacy 4.2 forbids asking the
 * player for a name of their own). A tap on a name saves it at once and turns it green (developer 2026-12-20, the mock-up).
 */
export function RestaurantNameField({
  initial,
  onSave,
  testId,
}: {
  initial: string;
  onSave: (name: string) => void;
  testId: string;
}) {
  const [picked, setPicked] = useState(cleanRestaurantName(initial) || DEFAULT_RESTAURANT_NAME);
  return (
    <div data-testid={testId}>
      <p className="stg-current" data-testid={`${testId}-picked`} role="status">
        <Store aria-hidden="true" strokeWidth={2.2} />
        <span>{picked}</span>
      </p>
      <div className="stg-names" role="radiogroup" aria-label="Restaurant names">
        {RESTAURANT_NAME_CHOICES.map((choice) => (
          <button
            key={choice}
            type="button"
            role="radio"
            aria-checked={picked === choice}
            onClick={() => {
              if (picked === choice) return;
              AudioManager.playSfx("tap");
              setPicked(choice);
              onSave(choice);
            }}
            className="stg-name press"
          >
            {picked === choice ? <Check aria-hidden="true" strokeWidth={3} /> : null}
            {choice}
          </button>
        ))}
      </div>
    </div>
  );
}

/** The name as the sign writes it: the last of three words goes under the others, between the two painted sprigs (the mock-up's "Sunny Side / Cafe"). */
const signLines = (name: string) => {
  const words = name.split(" ");
  return words.length === 3
    ? [`${words[0]} ${words[1]}`, words[2]!]
    : words.length === 2 && name.length > 9
      ? words
      : [name];
};

/** The painted letters shrink for a longer name, so every one stays inside the sign's two lines (an old save may hold 24 typed characters). */
const signSize = (name: string) => {
  const longest = Math.max(...signLines(name).map((line) => line.length));
  return Math.min(1, 10 / longest);
};

/**
 * THE NAME CARD (developer 2026-12-28, their mock-up `art-source/name-card/mock-up.png`): offered once on the Kitchen after the second service, because a new game names the
 * restaurant by itself (restaurantName.ts). The name being tried hangs on the painted sign, written by the game. "Open the doors" takes it, the link keeps the present one.
 * Looks: nameCard.css, every class `rnc-`; pictures `public/toon/name-*.webp` (scripts/make-name-card-art.py).
 */
export function RestaurantNameCard({
  current,
  onSave,
}: {
  current: string;
  onSave: (name: string) => void;
}) {
  const [picked, setPicked] = useState(current);
  const art = (name: string) => (
    <img src={toonArt(name)} alt="" aria-hidden="true" draggable={false} />
  );
  return (
    <div
      className="rnc-room"
      data-testid="restaurant-name-card"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rnc-title"
      style={{
        ["--rnc-tall" as string]: toonCssUrl("name-room-tall"),
        ["--rnc-wide" as string]: toonCssUrl("name-room-wide"),
      }}
    >
      <div className="rnc-card kc-fit" ref={fitCard} data-testid="restaurant-name-form">
        <div className="rnc-scene">
          <span className="rnc-house">{art("name-house")}</span>
          <span className="rnc-sign" key={picked}>
            {art("name-sign")}
            <span
              className="rnc-sign-name"
              role="status"
              data-testid="restaurant-name-form-picked"
              style={{ ["--rnc-k" as string]: signSize(picked) }}
            >
              {signLines(picked).map((line, i) => (
                <span key={line}>
                  {i ? " " : ""}
                  {line}
                </span>
              ))}
            </span>
          </span>
        </div>
        <div className="rnc-head">
          <h2 className="rnc-title" id="rnc-title">
            {art("dress-sprig")}
            <span>Name your restaurant</span>
            {art("dress-sprig")}
          </h2>
          <p className="rnc-sub">Do you want to change the name?</p>
        </div>
        <div className="rnc-names" role="radiogroup" aria-label="Restaurant names">
          {RESTAURANT_NAME_CHOICES.map((choice) => (
            <button
              key={choice}
              type="button"
              role="radio"
              aria-checked={picked === choice}
              onClick={() => {
                if (picked === choice) return;
                AudioManager.playSfx("tap");
                setPicked(choice);
              }}
              className="rnc-name press"
            >
              {choice}
              {picked === choice ? <Check aria-hidden="true" strokeWidth={3.4} /> : null}
            </button>
          ))}
        </div>
        <div className="rnc-foot">
          <button type="button" className="rnc-go press" onClick={() => onSave(picked)}>
            {art("dress-sprig")}
            <span>Open the doors</span>
            <ArrowRight aria-hidden="true" strokeWidth={3} />
            {art("dress-sprig")}
          </button>
          <button type="button" className="rnc-keep press" onClick={() => onSave(current)}>
            Keep "{current}"
          </button>
        </div>
      </div>
    </div>
  );
}
