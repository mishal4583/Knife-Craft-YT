/** Build-time variables this game reads (Vite inlines them). */
interface ImportMetaEnv {
  /** "1" only in a restaurant test build; see restaurantMode.ts. */
  readonly VITE_RESTAURANT_MODE?: string;
  /** "0" builds the longer opening (intro, Market first, hires in the service); see youtubeOpening.ts. */
  readonly VITE_YT_OPENING?: string;
  readonly VITE_YT_FRONTDOOR?: string;
  readonly VITE_YT_POT?: string;
}
