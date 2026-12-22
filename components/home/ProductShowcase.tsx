"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Volume2, VolumeX } from "lucide-react";
import SectionHeading from "@/components/ui/SectionHeading";
import { cn } from "@/lib/utils";
import type { ShowcaseVideo } from "@/lib/showcase";

/** Signed distance of slide `i` from the active one, wrapping around (…, -2, -1, 0, 1, 2, …). */
function offsetOf(i: number, active: number, count: number) {
  let d = i - active;
  if (d > count / 2) d -= count;
  if (d < -count / 2) d += count;
  return d;
}

/* Where each slide sits, by distance from the middle. `x` is a share of the slide's own width. */
const LAYOUT: Record<number, { x: number; scale: number; z: number; dim: number }> = {
  0: { x: 0, scale: 1, z: 30, dim: 0 },
  1: { x: 72, scale: 0.84, z: 20, dim: 0.25 },
  2: { x: 128, scale: 0.7, z: 10, dim: 0.45 },
};

/**
 * Coverflow of vertical product videos: the middle one plays (muted until the shopper
 * turns sound on), its neighbours sit smaller behind it. Managed in admin → Showcase Videos.
 */
export default function ProductShowcase({ videos }: { videos: ShowcaseVideo[] }) {
  const count = videos.length;
  const [active, setActive] = useState(0);
  const [muted, setMuted] = useState(true);
  const [inView, setInView] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
  const touchStart = useRef<number | null>(null);

  const go = (next: number) => setActive(((next % count) + count) % count);

  // Only play while the videos are on screen. Watches the video stage, not the whole
  // section: the section can be taller than a laptop screen and never reach the threshold.
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // The middle video plays from the start; every other one stops.
  useEffect(() => {
    videoRefs.current.forEach((video, i) => {
      if (!video) return;
      if (i === active && inView) {
        video.muted = muted;
        video.play().catch(() => {});
      } else {
        video.pause();
        if (i !== active) video.currentTime = 0;
      }
    });
  }, [active, inView, muted]);

  if (count === 0) return null;
  const current = videos[active];

  return (
    <section
      id="product-showcase"
      className="scroll-mt-28 py-14 sm:py-16 lg:scroll-mt-32 lg:py-20"
      aria-label="Product showcase videos"
    >
      <div className="ub-container">
        <SectionHeading
          eyebrow="Watch & shop"
          title="Product Showcase"
          description="See the drape, the shine and the handwork up close before you choose."
          align="center"
        />

        <div
          ref={stageRef}
          className="relative mt-8 h-[440px] overflow-hidden sm:mt-10 sm:h-[500px] lg:h-[540px]"
          role="group"
          aria-roledescription="carousel"
          aria-label="Product videos"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") go(active + 1);
            if (e.key === "ArrowLeft") go(active - 1);
          }}
          onTouchStart={(e) => { touchStart.current = e.touches[0].clientX; }}
          onTouchEnd={(e) => {
            if (touchStart.current === null) return;
            const delta = e.changedTouches[0].clientX - touchStart.current;
            if (Math.abs(delta) > 40) go(active + (delta < 0 ? 1 : -1));
            touchStart.current = null;
          }}
        >
          {videos.map((video, i) => {
            const offset = count > 1 ? offsetOf(i, active, count) : 0;
            const distance = Math.abs(offset);
            const spot = LAYOUT[Math.min(distance, 2)];
            const shown = distance <= 2;
            const isActive = offset === 0;
            return (
              <div
                key={video.id}
                aria-hidden={!isActive}
                className={cn(
                  "absolute top-1/2 left-1/2 aspect-[9/16] h-[92%] overflow-hidden rounded-xl bg-brand-dark shadow-[0_24px_50px_-24px_rgba(26,26,26,0.6)]",
                  "transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                  shown ? "opacity-100" : "pointer-events-none opacity-0",
                  !isActive && "cursor-pointer",
                )}
                style={{
                  transform: `translate(calc(-50% + ${Math.sign(offset) * spot.x}%), -50%) scale(${spot.scale})`,
                  zIndex: spot.z - (shown ? 0 : 10),
                }}
                onClick={isActive ? undefined : () => go(i)}
              >
                <video
                  ref={(el) => { videoRefs.current[i] = el; }}
                  // Far-away slides don't download until they come close.
                  src={shown ? video.video : undefined}
                  poster={video.poster || undefined}
                  muted
                  playsInline
                  loop={count === 1}
                  preload={isActive ? "auto" : "metadata"}
                  onEnded={() => isActive && go(active + 1)}
                  className="h-full w-full object-cover"
                  aria-label={video.title}
                />
                {/* Side slides are dimmed so the middle one reads as the focus. */}
                <div
                  className="pointer-events-none absolute inset-0 bg-black transition-opacity duration-500"
                  style={{ opacity: spot.dim }}
                  aria-hidden="true"
                />
                {isActive ? (
                  <button
                    type="button"
                    onClick={() => setMuted((m) => !m)}
                    aria-label={muted ? "Turn sound on" : "Turn sound off"}
                    aria-pressed={!muted}
                    className="absolute top-3 right-3 grid h-9 w-9 place-items-center rounded-full bg-black/45 text-white backdrop-blur-sm transition-colors hover:bg-black/65"
                  >
                    {muted ? <VolumeX className="h-4 w-4" aria-hidden="true" /> : <Volume2 className="h-4 w-4" aria-hidden="true" />}
                  </button>
                ) : null}
              </div>
            );
          })}

          {count > 1 ? (
            <>
              <button
                type="button"
                onClick={() => go(active - 1)}
                aria-label="Previous video"
                className="absolute top-1/2 left-1 z-40 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-line bg-white text-ink shadow-sm transition-colors hover:border-brand-pink hover:text-brand-pink sm:left-3"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => go(active + 1)}
                aria-label="Next video"
                className="absolute top-1/2 right-1 z-40 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-line bg-white text-ink shadow-sm transition-colors hover:border-brand-pink hover:text-brand-pink sm:right-3"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </>
          ) : null}
        </div>

        {/* Caption for the middle video */}
        <div className="mt-5 flex flex-col items-center gap-2 text-center" aria-live="polite">
          <p className="font-display text-lg font-semibold text-ink sm:text-xl">{current.title}</p>
          {current.shopHref ? (
            <Link
              href={current.shopHref}
              className="rounded-full bg-brand-pink px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-pink-dark"
            >
              Shop now
            </Link>
          ) : null}
          {count > 1 ? (
            <div className="mt-2 flex items-center gap-1.5">
              {videos.map((video, i) => (
                <button
                  key={video.id}
                  type="button"
                  onClick={() => go(i)}
                  aria-label={`Play video ${i + 1}: ${video.title}`}
                  aria-current={i === active}
                  className={cn(
                    "h-1.5 rounded-full transition-all duration-300",
                    i === active ? "w-7 bg-brand-pink" : "w-3 bg-brand-brown/25 hover:bg-brand-brown/50",
                  )}
                />
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
