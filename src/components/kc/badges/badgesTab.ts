/** The Wall of Fame opens Achievements on its Skill Badges tab: asked for once, read once by the screen that opens. Not saved. */
let asked = false;

export const openBadgesTab = (): void => {
  asked = true;
};

export function takeBadgesTab(): boolean {
  const was = asked;
  asked = false;
  return was;
}
