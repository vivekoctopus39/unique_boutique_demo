"use client";

import { useEffect, useState, type ReactNode } from "react";
import type { LiveState } from "@/lib/facebook-live";

const POLL_MS = 60_000;

/**
 * Plays the Facebook stream in place. Re-checks every minute while the tab is visible, so a
 * visitor who already has the page open sees the broadcast appear as soon as the page goes live
 * (and the picture come back when it ends). `fallback` is shown when there is nothing to play.
 */
export default function FacebookLivePlayer({
  initial,
  fallback,
  title,
}: {
  initial: LiveState;
  fallback: ReactNode;
  title: string;
}) {
  const [state, setState] = useState(initial);

  useEffect(() => {
    let cancelled = false;
    const check = () => {
      if (document.visibilityState !== "visible") return;
      fetch("/api/facebook-live", { cache: "no-store" })
        .then((r) => (r.ok ? (r.json() as Promise<LiveState>) : null))
        .then((next) => {
          if (!cancelled && next) {
            // Only swap the player when what should play actually changed, so a video that
            // is already playing is never reloaded.
            setState((prev) => (prev.embedUrl === next.embedUrl && prev.live === next.live ? prev : next));
          }
        })
        .catch(() => {});
    };
    const timer = window.setInterval(check, POLL_MS);
    document.addEventListener("visibilitychange", check);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);

  if (!state.embedUrl) return <>{fallback}</>;

  return (
    <div className="relative flex aspect-video w-full flex-col overflow-hidden bg-black lg:aspect-auto lg:min-h-[420px]">
      {state.live ? (
        <p className="flex shrink-0 items-center gap-2 bg-brand-pink px-4 py-2 text-xs font-bold tracking-[0.16em] text-white uppercase">
          <span className="relative flex h-2 w-2" aria-hidden="true">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-white" />
          </span>
          Live now
          {state.title ? <span className="truncate font-medium tracking-normal normal-case">· {state.title}</span> : null}
        </p>
      ) : null}
      <iframe
        key={state.embedUrl}
        src={state.embedUrl}
        title={`${state.title ?? title} — Facebook Live`}
        className="w-full flex-1 border-0"
        loading={state.live ? "eager" : "lazy"}
        allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
      />
    </div>
  );
}
