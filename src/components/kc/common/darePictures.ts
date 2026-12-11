/** What each dare is about, as a painted picture (public/, relative to the base URL, without the extension): the dare popup and the dare-won card both use it. */
export const DARE_PROP: Record<string, string> = {
  // (a knife: the old stack of clean plates read as plates to be washed, bug report 2026-11-29)
  "no-mercy": "icons/knife",
  "perfect-chef": "dare/prop-perfect-chef",
  "speed-demon": "dare/prop-speed-demon",
  "zero-waste": "dare/prop-zero-waste",
  "clean-freak": "icons/sponge",
  "kitchen-chaos": "icons/swirl",
  "clean-cut": "icons/knife",
  "masterful-touch": "dare/prop-perfect-chef",
  "two-in-a-row": "dare/prop-perfect-chef",
};
export const darePicture = (id: string): string =>
  `${import.meta.env.BASE_URL}${DARE_PROP[id] ?? "dare/spoons"}.webp`;
