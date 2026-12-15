"use client";

import { useSyncExternalStore } from "react";

const subscribe = (onChange: () => void) => {
  window.addEventListener("scroll", onChange, { passive: true });
  return () => window.removeEventListener("scroll", onChange);
};

/**
 * True once the page has scrolled past `threshold` px.
 *
 * Uses `useSyncExternalStore` rather than a `useEffect` + `setState` pair so
 * there is no cascading render on mount, and the server snapshot is always
 * `false` — meaning SSR and the hydration render agree.
 */
export function useScrolled(threshold = 8): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.scrollY > threshold,
    () => false,
  );
}
