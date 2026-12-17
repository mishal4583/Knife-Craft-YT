/**
 * The Restaurant screens (the map, the office, the stockroom and every mini-game board) are their own chunk, fetched the first time one opens, or sooner: App asks
 * for it while the app is idle (`preloadRestaurantScreens`), so the first of them does not wait for its code (developer 2026-12-17, load audit).
 */
export const loadRestaurantScreens = () => import("@/components/kc/restaurantScreens");
export const preloadRestaurantScreens = (): void => {
  // browser tests switch warming off (preloadArt.ts) to watch a screen wait for what is really not there yet
  if ((window as Window & { __kcNoWarm?: boolean }).__kcNoWarm) return;
  void loadRestaurantScreens();
};
