import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { stepArt } from "./stoveDraw";
import type { Box } from "./stoveLayout";

/** What to do now, always: its number, its picture, its words and how far the dish is; a tap opens the whole recipe. At the stove and at every other station alike. */
export function GuideStrip({
  at,
  text,
  picture,
  done,
  now,
  urgent,
  disabled,
  onOpen,
}: {
  at: Box;
  text: string;
  picture: ReactNode;
  /** Which of the steps are done. */
  done: readonly boolean[];
  now: number;
  urgent: boolean;
  disabled: boolean;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      className={cn("ck-guide", urgent && "ck-urgent")}
      style={{ left: at.x, top: at.y, width: at.w, height: at.h }}
      data-testid="cook-guide"
      data-step={now + 1}
      data-steps={done.length}
      aria-haspopup="dialog"
      disabled={disabled}
      onClick={onOpen}
    >
      <img src={stepArt("leaves")} alt="" className="ck-leaf" />
      <img src={stepArt("leaves")} alt="" className="ck-leaf ck-leaf-right" />
      <b className="ck-num" aria-hidden="true">
        {now + 1}
      </b>
      {picture}
      <span className="ck-guide-text" role="status">
        {text}
      </span>
      <span className="ck-progress">
        <span className="ck-steps" aria-hidden="true">
          {done.map((d, i) => (
            <i key={i} className={cn("ck-dot", i === now ? "ck-dot-now" : d && "ck-dot-done")} />
          ))}
        </span>
        <span className="ck-pill">
          Step {now + 1} of {done.length}
        </span>
      </span>
      <img src={stepArt("book")} alt="See the whole recipe" className="ck-book-icon" />
    </button>
  );
}
