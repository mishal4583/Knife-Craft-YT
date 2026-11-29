/** A skill badge picture's address (public/badges, scripts/make-badge-assets.py). */
export const badgeUrl = (name: string): string => `${import.meta.env.BASE_URL}badges/${name}.webp`;
