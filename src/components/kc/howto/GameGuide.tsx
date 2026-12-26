import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import "./howto.css";
import { sendAnalyticsEvent } from "@/game/PlayablesSDK";
import { AudioManager } from "@/game/AudioManager";
import { GAME_GUIDES, type GuideData, type GuideId } from "@/game/howto/gameGuides";
import { useEscapeClose } from "../common/useEscapeClose";
import { GUIDE_SCENES } from "./guideScenes";
import { pub } from "./GuideParts";

const FRESH_MS = 350;

/** The gold arrow between two pictures: down and round for the upright zig-zag, across for the wide row. */
function Arrow() {
  const stroke = (d: string, head: string) => (
    <>
      <path d={d} fill="none" stroke="#5a2a08" strokeWidth="21" strokeLinecap="round" />
      <polygon
        points={head}
        fill="#5a2a08"
        stroke="#5a2a08"
        strokeWidth="13"
        strokeLinejoin="round"
      />
      <path d={d} fill="none" stroke="#ffc52e" strokeWidth="12" strokeLinecap="round" />
      <polygon
        points={head}
        fill="#ffc52e"
        stroke="#ffc52e"
        strokeWidth="4"
        strokeLinejoin="round"
      />
    </>
  );
  return (
    <>
      <svg className="kc-gg-arrow kc-gg-down" viewBox="0 0 100 124" aria-hidden="true">
        {stroke("M8 14 C 48 6, 72 30, 66 78", "40,76 91,82 61,116")}
      </svg>
      <svg className="kc-gg-arrow kc-gg-side" viewBox="0 0 124 100" aria-hidden="true">
        {stroke("M10 68 C 24 30, 52 22, 80 38", "72,14 114,58 58,66")}
      </svg>
    </>
  );
}

/**
 * THE PICTURE GUIDE of a mini-game (developer 2026-12-26; words and rules: game/howto/gameGuides.ts). It opens by itself while the player is new to the game and
 * from the game's ? button any time; the whole window is one button. The game keeps its own clock stopped while it is open, as it did for its old card.
 */
export function GameGuide({
  id,
  testId,
  okTestId = `${testId}-ok`,
  title,
  emblem,
  scenes = GUIDE_SCENES[id],
  steps = GAME_GUIDES[id].steps,
  more,
  onDone,
}: {
  id: GuideId;
  testId: string;
  okTestId?: string;
  /** A festival says its own name and wears its own emblem. */
  title?: string;
  emblem?: string;
  scenes?: readonly ReactNode[];
  /** Other words for the same three pictures (a festival whose dish is baked whole). */
  steps?: GuideData["steps"];
  /** A second page of pictures to know (which marks are bad, how long food lasts). */
  more?: ReactNode;
  onDone: () => void;
}) {
  const guide = GAME_GUIDES[id];
  const [page, setPage] = useState(0);
  const [fresh, setFresh] = useState(true);
  const last = page === (more ? 1 : 0);
  const next = () => {
    AudioManager.playSfx("tap");
    if (last) onDone();
    else setPage(1);
  };
  useEscapeClose(onDone);
  useEffect(() => {
    const t = window.setTimeout(() => setFresh(false), FRESH_MS);
    return () => window.clearTimeout(t);
  }, []);
  const sent = useRef(false);
  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    sendAnalyticsEvent("guide_shown", { id });
  }, [id]);
  const mark = emblem ?? guide.emblem;
  // Drawn on the page itself: inside a game's own stage (which is moved and scaled) it would cover only that stage, a strip of a tablet's window.
  return createPortal(
    <div
      className="kc-gg"
      role="dialog"
      aria-modal="true"
      aria-label={`How to play ${title ?? guide.title}`}
      data-testid={testId}
      data-game-guide={id}
      data-page={page + 1}
      data-pages={more ? 2 : 1}
      data-fresh={fresh ? "" : undefined}
    >
      <div className="kc-gg-in">
        <header className="kc-gg-head">
          {mark ? (
            <img className="kc-gg-emblem" src={pub(`poster/${mark}`)} alt="" draggable={false} />
          ) : null}
          <div>
            <h2 className="kc-gg-title">{title ?? guide.title}</h2>
            <p className="kc-gg-goal">{guide.goal}</p>
          </div>
        </header>
        {page === 0 ? (
          <ol className="kc-gg-steps">
            {steps.map((words, i) => (
              <li key={words} className="kc-gg-step" data-testid="guide-step">
                <span className="kc-gg-num" aria-hidden="true">
                  {i + 1}
                </span>
                {scenes[i]}
                {i < 2 ? <Arrow /> : null}
                <p className="kc-gg-cap">{words}</p>
              </li>
            ))}
          </ol>
        ) : (
          <div className="kc-gg-more" data-testid="guide-more">
            {more}
          </div>
        )}
        <p className="kc-gg-continue">{last ? "Tap to play" : "Tap to continue"}</p>
      </div>
      <button
        type="button"
        className="kc-gg-tap"
        aria-label={last ? "Tap to play" : "Tap to continue"}
        data-testid={last ? okTestId : `${testId}-next`}
        onClick={next}
      />
    </div>,
    document.body,
  );
}
