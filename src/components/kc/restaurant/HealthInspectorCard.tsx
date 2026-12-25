import { KButton } from "../common/primitives";
import { PaintedPortrait } from "../common/PaintedPortrait";
import { inspectorPath, inspectorPoseFor, type InspectorPose } from "@/game/chefArt";
import { InfoTip } from "@/components/kc/common/InfoTip";
import { formatUsd } from "@/game/money";
import { cn } from "@/lib/utils";
import {
  VISIT_GAP,
  type InspectorCheckId,
  type InspectorGrade,
  type InspectorRow,
  type InspectorView,
} from "@/game/restaurant/healthInspector";

const ICON: Record<InspectorCheckId, string> = {
  cleaning: "🧹",
  expired: "🗑️",
  "fridge-room": "❄️",
  "dish-soap": "🧼",
  "cleaning-liquid": "🧴",
};
const FIX: Record<InspectorCheckId, string> = {
  cleaning: "Clean",
  expired: "Throw out",
  "fridge-room": "Fridge",
  "dish-soap": "Buy",
  "cleaning-liquid": "Buy",
};
const MARK = { PASS: "✓", WARNING: "⚠", FAIL: "✕" } as const;

/** The painted inspector (Codex, 2026-11-25): the door arrival before the visit, his reaction to the grade after. The old 🕵️ stands in if the picture cannot load. */
function InspectorFace({ pose, width }: { pose: InspectorPose; width: number }) {
  return (
    <PaintedPortrait
      path={inspectorPath(pose)}
      width={width}
      ratio={1.5}
      data-portrait={`inspector-${pose}`}
      fallback={
        <span className="text-[22px]" aria-hidden>
          🕵️
        </span>
      }
    />
  );
}
const GRADE_TONE: Record<InspectorGrade, string> = {
  A: "border-[#1d5214] bg-[radial-gradient(circle_at_35%_28%,#8fe05e,#3fae3a)] text-white [text-shadow:0_2px_0_#1d5214]",
  B: "border-[#8a5a10] bg-[radial-gradient(circle_at_35%_28%,#ffe27a,#e8a21c)] text-[#4a2610] [text-shadow:0_1px_0_rgb(255_255_255/0.5)]",
  C: "border-[#7a1a0c] bg-[radial-gradient(circle_at_35%_28%,#f07a5a,#c0341e)] text-white [text-shadow:0_2px_0_#7a1a0c]",
};

function Rows({
  rows,
  onFix,
  cleanerShort = false,
}: {
  rows: readonly InspectorRow[];
  onFix?: (id: InspectorCheckId) => void;
  /** A Cleaner is on duty but out of something: the cleaning row's fix is the Market. */
  cleanerShort?: boolean;
}) {
  return (
    <ul className="mt-2 grid gap-1.5" data-testid="psc-inspector-rows">
      {rows.map((r) => (
        <li
          key={r.id}
          data-check={r.id}
          data-verdict={r.verdict}
          className={cn(
            "flex min-h-12 items-center gap-2 rounded-xl border-2 px-2.5 py-1",
            r.verdict === "PASS"
              ? "border-[#4a8a3a]/70 bg-[#e3f4bd]"
              : r.verdict === "FAIL"
                ? "border-[#a8321c]/70 bg-[#fbd2c4]"
                : "border-[#b8701a]/70 bg-[#fff8e1]",
          )}
        >
          <span
            className={cn(
              "grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 font-display text-[14px] leading-none text-white [text-shadow:0_1px_0_rgb(0_0_0/0.35)]",
              r.verdict === "PASS"
                ? "border-[#1d5214] bg-[#3fae3a]"
                : r.verdict === "FAIL"
                  ? "border-[#7a1a0c] bg-[#d94a32]"
                  : "border-[#8a3a0c] bg-[#b8480f]",
            )}
          >
            {MARK[r.verdict]}
          </span>
          <span className="flex-1 font-display text-[15.5px] leading-tight text-[var(--toon-ink)]">
            {ICON[r.id]} {r.glance}
          </span>
          {onFix && r.verdict !== "PASS" ? (
            <KButton
              size="sm"
              variant="orange"
              className="min-h-12 shrink-0 px-3"
              data-testid={`psc-inspector-fix-${r.id}`}
              onClick={() => onFix(r.id)}
            >
              {r.id === "cleaning" && cleanerShort ? "Buy" : FIX[r.id]} →
            </KButton>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

/**
 * The health inspector on the Pre-Service Check (restaurant/healthInspector.ts, developer 2026-11-13). Display only; App runs the visit.
 * "due": what he will look at, live, each with a way to fix it first, and "Let him in". "done": the grade and what it did.
 */
export function HealthInspectorCard({
  view,
  onLetIn,
  onFix,
  cleanerShort = false,
}: {
  view: InspectorView;
  onLetIn: () => void;
  onFix: (id: InspectorCheckId) => void;
  cleanerShort?: boolean;
}) {
  if (view.status === "done") {
    const v = view.visit;
    return (
      <div
        className="toon-card mb-3 rounded-2xl p-3"
        data-testid="psc-inspector"
        data-status="done"
        data-grade={v.grade}
      >
        <div className="flex items-center gap-3">
          <span
            className={cn(
              "grid h-16 w-16 shrink-0 place-items-center rounded-full border-[3px] font-display text-[36px] leading-none shadow-[0_3px_0_var(--toon-outline),inset_0_0_0_3px_rgb(255_255_255/0.28)]",
              GRADE_TONE[v.grade],
            )}
          >
            {v.grade}
          </span>
          <InspectorFace pose={inspectorPoseFor(v.grade)} width={44} />
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 font-display text-[16px] leading-tight text-[var(--toon-ink)]">
              Health inspection · Grade {v.grade}
              <InfoTip label="About the health inspector">
                He grades the restaurant as it is: cleaning, expired food, fridge room, soap and
                cleaning liquid. Grade A earns Hype and he stays away longest; a failed check costs
                a fine and he is back soon.
              </InfoTip>
            </p>
            <p
              className="font-ui text-[12.5px] font-bold text-walnut/90"
              data-testid="psc-inspector-effect"
            >
              {v.grade === "A"
                ? v.hype > 0
                  ? `✨ +${v.hype} Hype`
                  : "✨ Spotless"
                : v.grade === "B"
                  ? "⚠ A warning · no fine"
                  : v.fine > 0
                    ? `💸 Fine ${formatUsd(v.fine)}`
                    : "✕ Failed · no fine this time"}{" "}
              · back in {view.backIn} services
            </p>
          </div>
        </div>
        {v.grade !== "A" ? <Rows rows={v.rows.filter((r) => r.verdict !== "PASS")} /> : null}
      </div>
    );
  }
  return (
    <div
      className="toon-card mb-3 rounded-2xl p-3"
      id="psc-inspector"
      data-testid="psc-inspector"
      data-status="due"
      data-grade={view.grade}
    >
      <div className="flex items-center gap-2.5">
        <InspectorFace pose="arrival" width={52} />
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 font-display text-[16px] leading-tight text-[var(--toon-ink)]">
            Health inspector at the door
            <InfoTip label="About the health inspector">
              He grades the restaurant as it is right now. Fix what you can first, then let him in.
              Grade A: Hype, and he stays away {VISIT_GAP.A} services. Grade B: a warning. Grade C:
              a fine, and he is back in {VISIT_GAP.C}.
            </InfoTip>
          </p>
          <p className="font-ui text-[12.5px] text-walnut/90" data-testid="psc-inspector-preview">
            Now: Grade {view.grade}
            {view.grade === "A"
              ? ` · ✨ +${view.hype} Hype`
              : view.grade === "C" && view.fine > 0
                ? ` · 💸 fine ${formatUsd(view.fine)}`
                : ""}
          </p>
        </div>
      </div>
      <Rows rows={view.rows} onFix={onFix} cleanerShort={cleanerShort} />
      <KButton
        full
        variant="green"
        className="mt-3 h-auto min-h-12 py-2 leading-tight"
        data-testid="psc-inspector-let-in"
        onClick={onLetIn}
      >
        🚪 Let him in
      </KButton>
    </div>
  );
}
