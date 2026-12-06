import type React from "react";
import { PEOPLE_LOOKS } from "@/game/restaurant/peopleLooks";
import { PoseCell } from "./CharacterSprite";
import { usePeopleSheets } from "./peopleSheets";

/**
 * The small walking / sitting people drawn in the dining-room views (ServiceFloor, DiningCashView). Shared by those and the old map
 * puppets. A `look` (peopleLooks.ts) draws the painted character: a front walk cycle (or, with `face`, the four directions switched
 * by the walk's own keyframes) and a seated pose, with the same `guest-walking-pose` / `guest-sitting-pose` classes as the old SVG puppet
 * so the caller's CSS shows and hides them as before. No look, or a sheet that fails to load or is still loading: the SVG puppet (outfit and hair), as
 * before. The poses are shown or hidden by the caller's CSS.
 */
export function GuestPoses({
  outfit,
  hair,
  look,
  face,
  chair,
}: {
  outfit: string;
  hair: string;
  look?: string | undefined;
  /** For a walker: the name of the walk's keyframes and its timing (`2000ms linear 0ms both`): the figure turns to face its way. */
  face?: { name: string; timing: string } | undefined;
  /** The wide dining room's chair this guest sits in: the figure is drawn in the real seated pose for that chair (front: from behind, far: facing us, sides: in profile). */
  chair?: "front" | "back" | "left" | "right" | undefined;
}) {
  const info = look ? PEOPLE_LOOKS[look] : undefined;
  const status = usePeopleSheets(info ? [info.id] : [], "a");
  // A figure is ALWAYS on the floor (developer 2026-12-05, "the NPC is not visible"): while the painted sheet is still loading (or never loads on a slow link) the old
  // SVG puppet stands in, and the painted person replaces it when the sheet arrives. It used to draw nothing while loading, leaving an empty chair.
  // While the painted sheet is still loading the stand-in puppet stays hidden for a moment (developer 2026-12-06: the flat puppet flashed at the door); it shows only if the sheet is slow or fails.
  if (!info || status(info.id) !== "ok")
    return (
      <div className={info && status(info.id) === "loading" ? "guest-puppet-late" : "contents"}>
        <SvgPoses outfit={outfit} hair={hair} />
      </div>
    );
  const dirs = [
    { d: "down", row: 0, flip: false },
    { d: "up", row: 1, flip: false },
    { d: "r", row: 2, flip: false },
    { d: "l", row: 2, flip: true },
  ] as const;
  const seconds = 0.72 / info.speed;
  return (
    <div
      className="guest-sprite"
      style={{ "--cs-scale": info.scale } as React.CSSProperties}
      data-look={info.id}
      data-gender={info.gender}
    >
      <div className="guest-pose guest-walking-pose">
        {face ? (
          dirs.map(({ d, row, flip }) => (
            <div
              key={d}
              className="cs-layer"
              style={{
                opacity: d === "down" ? 1 : 0,
                animation: `${face.name}-${d} ${face.timing}`,
              }}
            >
              <PoseCell id={info.id} row={row} walk flip={flip} seconds={seconds} />
            </div>
          ))
        ) : (
          <PoseCell id={info.id} walk seconds={seconds} />
        )}
      </div>
      {/* Developer 2026-11-08: a guest sits in the FRONT chair, so they face the table, away from the camera: the back view (the walk-up
          row), cut off at the waist so the chair hides the legs. (The sheets only draw the seated poses facing the viewer.) */}
      <div className="guest-pose guest-sitting-pose">
        {chair ? (
          <div className={`guest-seated guest-seated--${chair}`}>
            <PoseCell
              id={info.id}
              col={5}
              row={chair === "front" ? 1 : chair === "back" ? 0 : 2}
              flip={chair === "right"}
            />
          </div>
        ) : (
          <div className="guest-back-view">
            <PoseCell id={info.id} col={1} row={1} />
          </div>
        )}
      </div>
    </div>
  );
}

function SvgPoses({ outfit, hair }: { outfit: string; hair: string }) {
  return (
    <>
      <svg className="guest-pose guest-walking-pose" viewBox="0 0 24 32" focusable="false">
        <ellipse cx="12" cy="28.5" rx="5" ry="1.4" fill="#1c140e" opacity=".35" />
        <g
          className="guest-leg-swing guest-limb--left"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path
            d="M10 19 9.4 23.3 9.1 24.7 10.1 25.2 11.1 24.5 10.7 23.5 11.5 19.4Z"
            fill="#765337"
            stroke="#3d2a1d"
            strokeWidth=".55"
          />
          <path
            d="M9.3 24.5q-1 .4-1.1 1.3 0 .7.8.8h2.2q.7-.1.3-.8l-.7-1Z"
            fill="#3c2b21"
            stroke="#2a1d15"
            strokeWidth=".45"
          />
        </g>
        <g
          className="guest-leg-swing guest-limb--right"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path
            d="M14 19 14.6 23.3 14.9 24.7 13.9 25.2 12.9 24.5 13.3 23.5 12.5 19.4Z"
            fill="#765337"
            stroke="#3d2a1d"
            strokeWidth=".55"
          />
          <path
            d="M14.7 24.5q1 .4 1.1 1.3 0 .7-.8.8h-2.2q-.7-.1-.3-.8l.7-1Z"
            fill="#3c2b21"
            stroke="#2a1d15"
            strokeWidth=".45"
          />
        </g>
        <path
          d="M8.1 10.8q3.9-2.5 7.8 0l.5 8.5q-4.4 2-8.8 0z"
          fill={outfit}
          stroke="#382319"
          strokeWidth=".8"
        />
        <g
          className="guest-arm-swing guest-limb--left"
          fill="none"
          stroke="#d8aa87"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m8.3 12-.6 2 1.3 1.4" />
        </g>
        <g
          className="guest-arm-swing guest-limb--right"
          fill="none"
          stroke="#d8aa87"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m15.7 12 .6 2-1.3 1.4" />
        </g>
        <circle cx="12" cy="5.7" r="3.6" fill="#d9aa89" stroke="#5b3d2b" strokeWidth=".8" />
        <path d="M8.4 5.7a3.6 3.6 0 0 1 7.2 0v.8q-2.2-1.3-4.1-.5-1.4.5-3.1.3z" fill={hair} />
      </svg>
      <svg className="guest-pose guest-sitting-pose" viewBox="0 0 24 32" focusable="false">
        <ellipse cx="12" cy="27.5" rx="4.4" ry="1.3" fill="#1c140e" opacity=".3" />
        <path
          d="M10 18.8v2.4q0 1.3 1.2 1.3h.5m2.3-3.7v2.4q0 1.3-1.2 1.3h-.5"
          fill="none"
          stroke="#42352b"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M8.1 10.8q3.9-2.5 7.8 0l.5 8.2q-4.4 2-8.8 0z"
          fill={outfit}
          stroke="#382319"
          strokeWidth=".8"
        />
        <path
          d="m8.3 12-1.2 2.1 2.3 3.5m5.2-5.6 1.2 2.1-2.3 3.5"
          fill="none"
          stroke="#d8aa87"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="12" cy="5.7" r="3.6" fill="#d9aa89" stroke="#5b3d2b" strokeWidth=".8" />
        <path d="M8.4 5.7a3.6 3.6 0 0 1 7.2 0v.8q-2.2-1.3-4.1-.5-1.4.5-3.1.3z" fill={hair} />
      </svg>
    </>
  );
}
