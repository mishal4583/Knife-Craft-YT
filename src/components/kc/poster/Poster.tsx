import { useEffect, useRef, type CSSProperties } from "react";
import { AudioManager } from "@/game/AudioManager";
import { sendAnalyticsEvent } from "@/game/PlayablesSDK";
import type { PosterData } from "@/game/poster/posterData";
import { useEscapeClose } from "../common/useEscapeClose";
import { buzz } from "@/game/haptics";
import { assetUrl, iconUrl, plateOf, posterArt } from "./posterArt";
import "./poster.css";

/**
 * THE POSTER (developer 2026-12-13; plan docs/planning/POSTERS-PLAN-2026-12-13.md): a tinted burst of light, a name plate, ONE hero in a round medal, up to three
 * real facts, ONE big button and a way out. It reads a `PosterData` and nothing else: no save, no money, no rule. The button goes on, the X (and Esc, through
 * `useEscapeClose`, never preventDefault) steps back; both always work. Painted pieces are used where they exist and a plain CSS look is drawn where they do
 * not (posterArt.ts), so the poster is complete with none. Motion is CSS transform/opacity only and stops under prefers-reduced-motion.
 * Its own chunk (lazyPoster.ts): it is never part of the first load.
 */
export function Poster({
  data,
  onGo,
  onClose,
}: {
  data: PosterData;
  /** The big button: go on to the thing the poster announces. */
  onGo: () => void;
  /** The X or Esc: step back, nothing started. */
  onClose: () => void;
}) {
  useEscapeClose(onClose);
  const shown = useRef(false);
  useEffect(() => {
    if (shown.current) return;
    shown.current = true;
    sendAnalyticsEvent("poster_shown", { id: data.id, placement: data.placement });
    buzz(12);
  }, [data.id, data.placement]);

  const art = (name: string): CSSProperties | undefined => {
    const url = posterArt(name);
    return url ? { backgroundImage: `url(${url})` } : undefined;
  };
  const hero = posterArt(data.hero.file);
  const heading = `${data.kicker}: ${data.title}`;

  return (
    <div
      className="kc-poster"
      data-testid="poster"
      data-poster={data.id}
      data-tint={data.tint}
      role="dialog"
      aria-modal="true"
      aria-label={heading}
    >
      <section className="kc-poster-card">
        <div
          className="kc-poster-surface"
          aria-hidden="true"
          style={art(`panel-${data.tint}`)}
          data-painted={posterArt(`panel-${data.tint}`) ? "" : undefined}
        >
          <div className="kc-poster-glow" style={art("rays")} />
          <div className="kc-poster-bokeh" />
          <div className="kc-poster-dust" />
          <div className="kc-poster-grain" />
          <div className="kc-poster-sheen" />
        </div>
        <span className="kc-poster-badge" data-testid="poster-badge">
          {data.badge}
        </span>
        <button
          type="button"
          className="kc-poster-close"
          aria-label="Close"
          data-testid="poster-close"
          style={art("close")}
          data-painted={posterArt("close") ? "" : undefined}
          onClick={() => {
            AudioManager.playSfx("tap");
            sendAnalyticsEvent("poster_closed", { id: data.id, placement: data.placement });
            onClose();
          }}
        >
          {posterArt("close") ? null : "×"}
        </button>

        <header className="kc-poster-head">
          <p className="kc-poster-kicker" style={art(plateOf(data.tint))}>
            <span>{data.kicker}</span>
          </p>
          <h2 className="kc-poster-title" data-testid="poster-title">
            {data.title}
          </h2>
          <i className="kc-poster-rule" aria-hidden="true" />
        </header>

        <div className="kc-poster-stage">
          <div className="kc-poster-hero">
            {hero ? <img src={hero} alt="" draggable={false} data-testid="poster-hero" /> : null}
          </div>
        </div>

        <div className="kc-poster-text">
          <ul className="kc-poster-facts" data-testid="poster-facts">
            {data.facts.map((f, i) => (
              <li key={f.id} data-fact={f.id} style={{ "--i": i } as CSSProperties}>
                <span className="kc-poster-factline">
                  {f.portrait ? (
                    <img
                      className="kc-poster-face"
                      src={assetUrl(f.portrait)}
                      alt=""
                      draggable={false}
                      data-testid="poster-face"
                    />
                  ) : f.icon ? (
                    <img
                      className="kc-poster-icon"
                      src={iconUrl(f.icon)}
                      alt=""
                      draggable={false}
                    />
                  ) : null}
                  <span>{f.text}</span>
                </span>
                {f.bar ? (
                  <span
                    className="kc-poster-bar"
                    role="img"
                    aria-label={`${f.bar.on} of ${f.bar.of}`}
                    data-lit={f.bar.on}
                  >
                    {Array.from({ length: f.bar.of }, (_, k) => (
                      <i
                        key={k}
                        data-on={k < f.bar!.on ? "" : undefined}
                        style={{ "--k": k } as CSSProperties}
                      />
                    ))}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
          <p className="kc-poster-line" data-testid="poster-line">
            {data.line}
          </p>
          <button
            type="button"
            className="kc-poster-go"
            data-testid="poster-go"
            style={art("button-green")}
            onClick={() => {
              AudioManager.playSfx("tap");
              buzz(18);
              sendAnalyticsEvent("poster_cta", { id: data.id, placement: data.placement });
              onGo();
            }}
          >
            <span>{data.cta}</span>
          </button>
        </div>
      </section>
    </div>
  );
}
