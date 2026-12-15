"use client";

import { useSyncExternalStore } from "react";

const subscribe = (onChange: () => void) => {
  const timer = setInterval(onChange, 1000);
  return () => clearInterval(timer);
};

/**
 * Whole seconds left until `deadline`, or `null` during SSR and the hydration
 * render so server and client markup always agree.
 *
 * The snapshot is quantised to whole seconds — returning raw milliseconds would
 * produce a new value on every render and spin React in a re-render loop.
 */
export function useSecondsRemaining(deadline: string): number | null {
  const target = new Date(deadline).getTime();

  return useSyncExternalStore(
    subscribe,
    () => Math.max(0, Math.floor((target - Date.now()) / 1000)),
    () => null,
  );
}

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

export function splitSeconds(total: number): CountdownParts {
  return {
    days: Math.floor(total / 86_400),
    hours: Math.floor((total / 3_600) % 24),
    minutes: Math.floor((total / 60) % 60),
    seconds: Math.floor(total % 60),
  };
}
