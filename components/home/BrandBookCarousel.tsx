"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import SmartImage from "@/components/ui/SmartImage";
import { cn } from "@/lib/utils";
import type { LookbookSlide } from "@/types";

const INTERVAL = 6500;

/*
 * Brand book slides: a text panel on one of the brand surfaces (Warm White,
 * Blush, Heritage Brown, Unique Rose) beside a photograph that carries both
 * the garment and the woman, per the brand book's photography direction.
 * Champagne Gold is kept to rules and accents, never small text.
 */
const TONES: Record<
  LookbookSlide["tone"],
  {
    panel: string;
    muted: string;
    eyebrow: string;
    signature: string;
    cta: string;
    link: string;
    control: string;
    dot: string;
    dotActive: string;
  }
> = {
  cream: {
    panel: "bg-cream text-brand-brown",
    muted: "text-ink-muted",
    eyebrow: "text-brand-pink",
    signature: "text-brand-pink",
    cta: "bg-brand-pink text-white hover:bg-brand-pink-dark",
    link: "text-brand-brown hover:text-brand-pink",
    control: "border-brand-brown/25 text-brand-brown hover:bg-brand-brown hover:text-cream",
    dot: "bg-brand-brown/25 hover:bg-brand-brown/50",
    dotActive: "bg-brand-pink",
  },
  blush: {
    panel: "bg-brand-blush text-brand-brown",
    muted: "text-brand-brown/85",
    eyebrow: "text-brand-brown",
    signature: "text-brand-pink",
    cta: "bg-brand-brown text-cream hover:bg-brand-pink",
    link: "text-brand-brown hover:text-brand-pink",
    control: "border-brand-brown/30 text-brand-brown hover:bg-brand-brown hover:text-cream",
    dot: "bg-brand-brown/25 hover:bg-brand-brown/50",
    dotActive: "bg-brand-brown",
  },
  brown: {
    panel: "bg-brand-brown text-cream",
    muted: "text-cream/80",
    eyebrow: "text-brand-blush",
    signature: "text-brand-gold",
    cta: "bg-brand-gold text-brand-brown hover:bg-cream",
    link: "text-cream hover:text-brand-blush",
    control: "border-cream/35 text-cream hover:bg-cream hover:text-brand-brown",
    dot: "bg-cream/30 hover:bg-cream/60",
    dotActive: "bg-brand-gold",
  },
  rose: {
    panel: "bg-brand-pink text-cream",
    muted: "text-cream/90",
    eyebrow: "text-cream",
    signature: "text-cream",
    cta: "bg-cream text-brand-pink hover:bg-brand-brown hover:text-cream",
    link: "text-cream hover:text-brand-blush",
    control: "border-cream/40 text-cream hover:bg-cream hover:text-brand-pink",
    dot: "bg-cream/35 hover:bg-cream/65",
    dotActive: "bg-cream",
  },
};

/* Left edge of the text panel lines up with the page container on wide screens. */
const PANEL_GUTTER = "px-4 sm:px-6 lg:pr-14 lg:pl-[max(2.5rem,calc((100vw-84rem)/2+2.5rem))]";

export default function BrandBookCarousel({ slides }: { slides: LookbookSlide[] }) {
  if (slides.length === 0) return null;
  return <Carousel slides={slides} />;
}

function Carousel({ slides }: { slides: LookbookSlide[] }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [hovered, setHovered] = useState(false);
  const touchStart = useRef<number | null>(null);
  const count = slides.length;

  const goTo = useCallback((next: number) => {
    setIndex((next + slides.length) % slides.length);
  }, []);

  const next = useCallback(() => goTo(index + 1), [goTo, index]);
  const prev = useCallback(() => goTo(index - 1), [goTo, index]);

  useEffect(() => {
    if (!playing || hovered) return;
    const timer = setInterval(() => {
      /* Never auto-advance for visitors who ask for reduced motion. */
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      setIndex((current) => (current + 1) % slides.length);
    }, INTERVAL);
    return () => clearInterval(timer);
  }, [playing, hovered]);

  /* Arrow-key navigation for keyboard users. */
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowRight") next();
    if (event.key === "ArrowLeft") prev();
  };

  /* Swipe on touch screens. */
  const onTouchStart = (event: React.TouchEvent) => {
    touchStart.current = event.touches[0].clientX;
  };
  const onTouchEnd = (event: React.TouchEvent) => {
    if (touchStart.current === null) return;
    const delta = event.changedTouches[0].clientX - touchStart.current;
    if (Math.abs(delta) > 50) (delta < 0 ? next : prev)();
    touchStart.current = null;
  };

  const tone = TONES[slides[index].tone];
  const controlButton = cn(
    "grid h-10 w-10 place-items-center rounded-full border transition-colors",
    tone.control,
  );

  return (
    <section
      aria-label="Brand book"
      aria-roledescription="carousel"
      tabIndex={0}
      onKeyDown={onKeyDown}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      /* Fills the home page's first-screen wrapper (app/page.tsx): the whole screen
         under the header. The floor keeps slides from being squashed on short screens. */
      className="relative min-h-[460px] w-full flex-1 overflow-hidden bg-cream lg:min-h-[380px]"
    >
      {slides.map((slide, slideIndex) => {
        const isCurrent = slideIndex === index;
        const t = TONES[slide.tone];
        return (
          <div
            key={slide.id}
            role="group"
            aria-roledescription="slide"
            aria-label={`${slideIndex + 1} of ${count}: ${slide.title}`}
            aria-hidden={!isCurrent}
            inert={!isCurrent}
            className={cn(
              "absolute inset-0 grid grid-rows-[24%_minmax(0,1fr)] transition-opacity duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] lg:grid-cols-[1.05fr_1fr] lg:grid-rows-1",
              isCurrent ? "opacity-100" : "pointer-events-none opacity-0",
            )}
          >
            {/* ------------------------------ Text ------------------------------ */}
            <div
              className={cn(
                "order-2 flex flex-col justify-center pt-4 pb-16 sm:pb-20 lg:order-1 lg:pb-24",
                PANEL_GUTTER,
                t.panel,
              )}
            >
              <div
                className={cn(
                  "max-w-xl transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]",
                  isCurrent ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0",
                )}
              >
                {slide.eyebrow ? (
                  <div className="flex items-center gap-3">
                    <span className="h-px w-8 bg-brand-gold sm:w-12" aria-hidden="true" />
                    <p
                      className={cn(
                        "text-[10px] font-semibold tracking-[0.28em] uppercase sm:text-xs",
                        t.eyebrow,
                      )}
                    >
                      {slide.eyebrow}
                    </p>
                  </div>
                ) : null}

                <h2 className="mt-[clamp(0.5rem,2svh,1.25rem)] text-[clamp(1.625rem,4.4svh,2.25rem)] lg:text-[clamp(1.875rem,6.5svh,4.5rem)] leading-[1.03] font-medium text-balance">
                  {slide.title}
                </h2>

                {slide.description ? (
                  <p
                    className={cn(
                      "mt-[clamp(0.5rem,2svh,1.25rem)] text-sm leading-relaxed sm:text-base lg:text-[clamp(0.95rem,2.3svh,1.125rem)]",
                      t.muted,
                    )}
                  >
                    {slide.description}
                  </p>
                ) : null}

                {slide.signature ? (
                  <p
                    className={cn(
                      "mt-[clamp(0.5rem,2svh,1.25rem)] font-display text-xl leading-snug italic sm:text-2xl lg:text-[clamp(1.25rem,3.6svh,1.875rem)]",
                      t.signature,
                    )}
                  >
                    {slide.signature}
                  </p>
                ) : null}

                <div className="mt-[clamp(0.875rem,3svh,2rem)] flex flex-wrap items-center gap-x-6 gap-y-3">
                  <Link
                    href={slide.ctaHref}
                    className={cn(
                      "group inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-colors sm:px-6 sm:py-3",
                      t.cta,
                    )}
                  >
                    {slide.ctaLabel}
                    <ArrowRight
                      className="h-4 w-4 transition-transform group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </Link>
                  <Link
                    href="/premium-design-collection"
                    className={cn(
                      "hidden text-sm font-semibold underline decoration-brand-gold decoration-2 underline-offset-8 transition-colors sm:inline",
                      t.link,
                    )}
                  >
                    Book a styling session
                  </Link>
                </div>
              </div>
            </div>

            {/* ------------------------------ Photo ----------------------------- */}
            <div className="relative order-1 overflow-hidden bg-brand-brown-soft lg:order-2">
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
                  sizes="(max-width: 1024px) 100vw, 50vw"
                />
              </div>
              {/* Champagne Gold hairline frame — the brand book's restrained accent */}
              <div
                className="pointer-events-none absolute inset-3 border border-brand-gold/70 sm:inset-5"
                aria-hidden="true"
              />
            </div>
          </div>
        );
      })}

      {/* --------------------------- Controls ---------------------------- */}
      <div
        className={cn(
          "pointer-events-none absolute inset-x-0 bottom-4 sm:bottom-6 lg:right-auto lg:w-[51.2%]",
          PANEL_GUTTER,
        )}
      >
        <div className="pointer-events-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            {slides.map((slide, slideIndex) => (
              <button
                key={slide.id}
                type="button"
                onClick={() => goTo(slideIndex)}
                aria-label={`Go to slide ${slideIndex + 1}: ${slide.title}`}
                aria-current={slideIndex === index}
                className={cn(
                  "h-1.5 rounded-full transition-all duration-300",
                  slideIndex === index ? cn("w-9", tone.dotActive) : cn("w-4", tone.dot),
                )}
              />
            ))}
            <span
              className={cn(
                "ml-2 hidden text-xs font-medium tabular-nums sm:inline",
                tone.muted,
              )}
            >
              {String(index + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPlaying((value) => !value)}
              aria-label={playing ? "Pause auto-scroll" : "Resume auto-scroll"}
              aria-pressed={playing}
              className={controlButton}
            >
              {playing ? (
                <Pause className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Play className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            <button type="button" onClick={prev} aria-label="Previous slide" className={controlButton}>
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button type="button" onClick={next} aria-label="Next slide" className={controlButton}>
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
