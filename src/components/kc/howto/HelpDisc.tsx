/** The one "How to play" mark: a cream disc with a bold ?, inside a game's own 48 px button. */
export function HelpDisc({ size = 36 }: { size?: number }) {
  return (
    <span
      aria-hidden="true"
      className="grid place-items-center rounded-full border-[2.5px] border-[#8a5a1c] bg-[linear-gradient(#fff6dc,#f3d18a)] font-display leading-none text-[#5a2a08] shadow-[0_2px_0_#5a2a08]"
      style={{ width: size, height: size, fontSize: size * 0.62 }}
    >
      ?
    </span>
  );
}
