"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import SmartImage from "@/components/ui/SmartImage";
import { LOOKBOOK_SLIDES } from "@/data/site";
import { cn } from "@/lib/utils";

const INTERVAL = 6000;

export default function BrandBookCarousel() {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const count = LOOKBOOK_SLIDES.length;

  const goTo = useCallback((next: number) => {
    setIndex((next + LOOKBOOK_SLIDES.length) % LOOKBOOK_SLIDES.length);
  }, []);

  const next = useCallback(() => goTo(index + 1), [goTo, index]);
  const prev = useCallback(() => goTo(index - 1), [goTo, index]);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      setIndex((current) => (current + 1) % LOOKBOOK_SLIDES.length);
    }, INTERVAL);
    return () => clearInterval(timer);
  }, [playing]);

  /* Arrow-key navigation for keyboard users. */
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowRight") next();
    if (event.key === "ArrowLeft") prev();
  };

  return (
    <section
      aria-label="Brand book"
      aria-roledescription="carousel"
      tabIndex={0}
      onKeyDown={onKeyDown}
      className="relative h-[78svh] min-h-[460px] w-full overflow-hidden bg-brand-dark sm:h-[80svh] lg:h-[86svh] lg:min-h-[560px]"
    >
      {LOOKBOOK_SLIDES.map((slide, slideIndex) => {
        const isCurrent = slideIndex === index;
        return (
          <div
            key={slide.id}
            aria-hidden={!isCurrent}
            className={cn(
              "absolute inset-0 transition-opacity duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
              isCurrent ? "opacity-100" : "pointer-events-none opacity-0",
            )}
          >
            <div
              className={cn(
                "absolute inset-0 transition-transform duration-[7000ms] ease-linear",
                isCurrent ? "scale-105" : "scale-100",
              )}
            >
              <SmartImage
                src={slide.image}
                alt={slide.title}
                priority={slideIndex === 0}
                sizes="100vw"
              />
            </div>

            {/* Readability scrim — heavier at the bottom on mobile */}
            <div
              className="absolute inset-0 bg-gradient-to-t from-brand-dark/92 via-brand-dark/55 to-brand-dark/25 sm:bg-gradient-to-r sm:from-brand-dark/90 sm:via-brand-dark/50 sm:to-transparent"
              aria-hidden="true"
            />

            <div className="ub-container relative flex h-full items-end pb-24 sm:items-center sm:pb-0">
              <div
                className={cn(
                  "max-w-xl transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]",
                  isCurrent
                    ? "translate-y-0 opacity-100"
                    : "translate-y-4 opacity-0",
                )}
              >
                <p className="text-[11px] font-semibold tracking-[0.28em] text-brand-pink uppercase sm:text-xs">
                  {slide.eyebrow}
                </p>
                <h2 className="mt-3 text-3xl leading-[1.1] font-semibold text-white text-balance sm:text-4xl lg:text-5xl xl:text-6xl">
                  {slide.title}
                </h2>
                <p className="mt-4 max-w-md text-sm leading-relaxed text-white/75 sm:text-base">
                  {slide.description}
                </p>

                <div className="mt-7 flex flex-wrap gap-3">
                  <Link
                    href={slide.ctaHref}
                    className="group inline-flex items-center gap-2 rounded-full bg-brand-pink px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-pink-dark"
                  >
                    {slide.ctaLabel}
                    <ArrowRight
                      className="h-4 w-4 transition-transform group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </Link>
                  <Link
                    href="/premium-design-collection"
                    className="inline-flex items-center rounded-full border border-white/35 px-6 py-3 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:border-white hover:bg-white hover:text-brand-dark"
                  >
                    Book a styling session
                  </Link>
                </div>
              </div>
            </div>
          </div>
        );
      })}

      {/* --------------------------- Controls ---------------------------- */}
      <div className="ub-container pointer-events-none absolute inset-x-0 bottom-5 sm:bottom-8">
        <div className="pointer-events-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            {LOOKBOOK_SLIDES.map((slide, slideIndex) => (
              <button
                key={slide.id}
                type="button"
                onClick={() => goTo(slideIndex)}
                aria-label={`Go to slide ${slideIndex + 1}: ${slide.title}`}
                aria-current={slideIndex === index}
                className={cn(
                  "h-1.5 rounded-full transition-all duration-300",
                  slideIndex === index
                    ? "w-9 bg-brand-pink"
                    : "w-4 bg-white/45 hover:bg-white/75",
                )}
              />
            ))}
            <span className="ml-2 text-xs font-medium text-white/60 tabular-nums">
              {String(index + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPlaying((value) => !value)}
              aria-label={playing ? "Pause auto-scroll" : "Resume auto-scroll"}
              aria-pressed={playing}
              className="grid h-10 w-10 place-items-center rounded-full border border-white/30 text-white transition-colors hover:border-white hover:bg-white hover:text-brand-dark"
            >
              {playing ? (
                <Pause className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Play className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={prev}
              aria-label="Previous slide"
              className="grid h-10 w-10 place-items-center rounded-full border border-white/30 text-white transition-colors hover:border-white hover:bg-white hover:text-brand-dark"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next slide"
              className="grid h-10 w-10 place-items-center rounded-full border border-white/30 text-white transition-colors hover:border-white hover:bg-white hover:text-brand-dark"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
