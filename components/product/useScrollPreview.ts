"use client";

import { useEffect, useState, useSyncExternalStore, type RefObject } from "react";

/**
 * Hover previews for touch screens. Phones can't hover, so on devices without
 * hover a product card's preview runs while the card is on screen instead:
 * a hover video plays, and a hover image cross-fades with the main image.
 * Desktop hover is untouched: `active` stays false there.
 */

const NO_HOVER = "(hover: none)";
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
/** Share of the card that must be visible before its preview runs. */
const VISIBLE_RATIO = 0.6;
/** How long each picture shows when a hover image cross-fades. */
const IMAGE_SWAP_MS = 2500;

const subscribeTo = (query: string) => (onChange: () => void) => {
  const list = window.matchMedia(query);
  list.addEventListener("change", onChange);
  return () => list.removeEventListener("change", onChange);
};
const subscribeNoHover = subscribeTo(NO_HOVER);
const subscribeReducedMotion = subscribeTo(REDUCED_MOTION);
const getNoHover = () => window.matchMedia(NO_HOVER).matches;
const getReducedMotion = () => window.matchMedia(REDUCED_MOTION).matches;
const getServerSnapshot = () => false;

/** True when the visitor has asked the browser to save mobile data. */
function wantsDataSaving(): boolean {
  const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
  return nav.connection?.saveData === true;
}

export function useScrollPreview(
  ref: RefObject<Element | null>,
  { hasVideo, hasImage }: { hasVideo: boolean; hasImage: boolean },
): { isTouch: boolean; active: boolean } {
  const isTouch = useSyncExternalStore(subscribeNoHover, getNoHover, getServerSnapshot);
  const reducedMotion = useSyncExternalStore(subscribeReducedMotion, getReducedMotion, getServerSnapshot);
  const [inView, setInView] = useState(false);
  const [showAlternate, setShowAlternate] = useState(false);

  const enabled = isTouch && !reducedMotion && (hasVideo || hasImage);

  // Track whether the card is (mostly) on screen.
  useEffect(() => {
    const element = ref.current;
    if (!enabled || !element) return;
    if (hasVideo && wantsDataSaving()) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        const visible = entry.isIntersecting && entry.intersectionRatio >= VISIBLE_RATIO;
        setInView(visible);
        if (!visible) setShowAlternate(false);
      },
      { threshold: [0, VISIBLE_RATIO] },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, enabled, hasVideo]);

  // Hover image: swap between the two pictures while the card is on screen.
  useEffect(() => {
    if (!enabled || hasVideo || !inView) return;
    const timer = window.setInterval(() => setShowAlternate((shown) => !shown), IMAGE_SWAP_MS);
    return () => window.clearInterval(timer);
  }, [enabled, hasVideo, inView]);

  return { isTouch, active: enabled && inView && (hasVideo || showAlternate) };
}
