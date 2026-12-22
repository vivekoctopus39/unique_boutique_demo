"use client";

import { useState } from "react";
import { Pause, Play, Quote, Star } from "lucide-react";
import SectionHeading from "@/components/ui/SectionHeading";
import SmartImage from "@/components/ui/SmartImage";
import { cn } from "@/lib/utils";
import type { Review } from "@/lib/reviews";

function Stars({ rating, className }: { rating: number; className?: string }) {
  return (
    <span
      className={cn("flex items-center gap-0.5 text-brand-gold", className)}
      role="img"
      aria-label={`Rated ${rating} out of 5`}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className="h-4 w-4"
          fill={n <= rating ? "currentColor" : "none"}
          strokeWidth={1.5}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}

function ReviewCard({ review }: { review: Review }) {
  return (
    <figure className="flex h-full flex-col rounded-xl border border-brand-brown/15 bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <Stars rating={review.rating} />
        <Quote className="h-5 w-5 shrink-0 text-brand-pink/25" aria-hidden="true" />
      </div>

      <blockquote className="mt-2 flex-1 text-sm leading-relaxed whitespace-pre-line text-ink">
        {review.body}
      </blockquote>

      <figcaption className="mt-3 flex items-center gap-2.5 border-t border-line pt-3">
        {review.image ? (
          <span className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full bg-cream">
            <SmartImage src={review.image} alt={review.customerName} sizes="36px" />
          </span>
        ) : (
          <span
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-pink text-sm font-semibold text-white"
            aria-hidden="true"
          >
            {review.customerName.charAt(0).toUpperCase()}
          </span>
        )}
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-ink">{review.customerName}</p>
          <p className="truncate text-xs text-ink-subtle">
            {[review.location, review.date].filter(Boolean).join(" · ")}
          </p>
        </div>
      </figcaption>
    </figure>
  );
}

/** How long each card takes to scroll past, so the pace is the same however many there are. */
const MS_PER_CARD = 6000;
/** Cards needed in one half of the loop to fill the widest row without a gap. */
const MIN_CARDS_PER_HALF = 8;

/**
 * Reviews gliding right-to-left without stopping (like AnnouncementTicker). Pauses while
 * hovered, pressed, or with the button; visitors who ask for reduced motion get a still
 * row they can swipe. A single review is just centred.
 * Reviews are written by admins only (admin app → Reviews). Hidden when there are none.
 */
export default function CustomerReviews({ reviews }: { reviews: Review[] }) {
  const [paused, setPaused] = useState(false);

  if (reviews.length === 0) return null;

  const average = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;

  // Two identical halves: the animation moves by exactly one half, so the loop is seamless.
  const repeats = Math.ceil(MIN_CARDS_PER_HALF / reviews.length);
  const loop = Array.from({ length: repeats * 2 }, () => reviews).flat();

  return (
    <section
      id="reviews"
      className="scroll-mt-28 bg-brand-brown-soft/60 py-14 sm:py-16 lg:scroll-mt-32 lg:py-20"
      aria-label="Customer reviews"
    >
      <div className="ub-container">
        <SectionHeading
          eyebrow="Loved by our brides"
          title="Customer Reviews"
          description="Words from the women who wore Unique Boutique on their big days."
          align="center"
        />

        <div className="mt-6 flex items-center justify-center gap-2 text-sm text-ink-muted">
          <Stars rating={Math.round(average)} />
          <span>
            <strong className="font-semibold text-ink tabular-nums">{average.toFixed(1)}</strong> out of 5
            · {reviews.length} {reviews.length === 1 ? "review" : "reviews"}
          </span>
        </div>

        {reviews.length === 1 ? (
          <div className="mx-auto mt-8 max-w-[280px]">
            <ReviewCard review={reviews[0]} />
          </div>
        ) : (
          <>
            <div className="group mt-8 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_24px,black_calc(100%-24px),transparent)] motion-reduce:overflow-x-auto">
              <ul
                className="flex w-max motion-safe:animate-[ub-marquee_var(--marquee-duration)_linear_infinite] group-hover:[animation-play-state:paused] group-active:[animation-play-state:paused]"
                style={{
                  "--marquee-duration": `${(loop.length / 2) * MS_PER_CARD}ms`,
                  animationPlayState: paused ? "paused" : undefined,
                } as React.CSSProperties}
              >
                {loop.map((review, i) => {
                  // Repeats only exist to fill the loop; readers and keyboards skip them.
                  const copy = i >= reviews.length;
                  return (
                    <li
                      key={i}
                      aria-hidden={copy || undefined}
                      inert={copy || undefined}
                      // Spacing is padding, not gap, so both halves are exactly the same width.
                      className={cn("w-[246px] shrink-0 pr-4 sm:w-[296px]", copy && "motion-reduce:hidden")}
                    >
                      <ReviewCard review={review} />
                    </li>
                  );
                })}
              </ul>
            </div>

           
          </>
        )}
      </div>
    </section>
  );
}
