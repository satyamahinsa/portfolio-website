import { useSyncExternalStore } from "react";

const query = "(prefers-reduced-motion: reduce)";

const subscribe = (changed: () => void) => {
  const media = window.matchMedia(query);
  media.addEventListener("change", changed);
  return () => media.removeEventListener("change", changed);
};

/**
 * Whether the visitor asked for less motion. The server can't know, so it says no, and the first render in the browser
 * says the same; otherwise React would find a difference and build the whole page again.
 */
export const useLessMotion = () => useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);
