import { useEffect, useState } from "react";
import type { CrewMember } from "@/game/cooking/crew";
import { staffFallbackEmoji, staffPortraitFile } from "../business/staffPortraits";
import { StaffPortrait } from "../business/StaffCard";

/** How long the crew says what it does when a dish starts. */
const SAYS_MS = 3200;
/** Who has said it since the game was opened: once each is enough, the words stand over the cookware (2027-01-02: they came back at every dish). */
const said = new Set<string>();

/** The team members beside the player at the stove (game/cooking/crew.ts): their faces, and in a few words what each does, once each; a tap says it again. */
export function StoveCrew({ crew, top }: { crew: readonly CrewMember[]; top: number }) {
  const [open, setOpen] = useState(() => crew.some((m) => !said.has(m.id)));
  useEffect(() => {
    if (!open) return;
    crew.forEach((m) => said.add(m.id));
    const t = window.setTimeout(() => setOpen(false), SAYS_MS);
    return () => window.clearTimeout(t);
  }, [open, crew]);
  if (crew.length === 0) return null;
  return (
    <div className="ck-crew" style={{ top }} data-testid="cook-crew">
      <button
        type="button"
        className="ck-crew-faces"
        aria-expanded={open}
        aria-label={crew.map((m) => `${m.name}: ${m.does}`).join(". ")}
        onClick={() => setOpen((o) => !o)}
      >
        {crew.map((m) => (
          <span key={m.id} data-crew={m.id}>
            <StaffPortrait
              file={staffPortraitFile(m.id)}
              name={m.name}
              emoji={staffFallbackEmoji(m.id)}
              className="h-full w-full"
            />
          </span>
        ))}
      </button>
      {open ? (
        <span className="ck-crew-says" aria-hidden="true">
          {crew.map((m) => (
            <span key={m.id}>
              <b>{m.name}</b> {m.does}
            </span>
          ))}
        </span>
      ) : null}
    </div>
  );
}
