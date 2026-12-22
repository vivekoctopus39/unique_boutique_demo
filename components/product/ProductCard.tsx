"use client";

import { useEffect, useRef } from "react";
import { Eye, Heart, ShoppingBag, Star, CalendarClock, Truck, Flame } from "lucide-react";
import SmartImage from "@/components/ui/SmartImage";
import { useShop } from "@/context/ShopContext";
import { prebookAdvance } from "@/lib/pricing";
import { cn, discountPercent, formatINR, hasRating } from "@/lib/utils";
import type { Product } from "@/types";
import { useScrollPreview } from "./useScrollPreview";

function playPreview(video: HTMLVideoElement | null) {
  if (!video) return;
  video.currentTime = 0;
  // play() rejects with AbortError when the preview stops (pause()) before playback
  // starts, or NotAllowedError if the browser blocks it. Both are harmless for a preview.
  video.play().catch((error: unknown) => {
    const name = error instanceof DOMException ? error.name : "";
    if (name !== "AbortError" && name !== "NotAllowedError") console.error(error);
  });
}

function stopPreview(video: HTMLVideoElement | null) {
  if (!video) return;
  video.pause();
  video.currentTime = 0;
}

type CardVariant = "default" | "sale" | "luxury";

interface ProductCardProps {
  product: Product;
  variant?: CardVariant;
  /** Set on the first row of above-the-fold grids. */
  priority?: boolean;
  className?: string;
  sizes?: string;
}

export default function ProductCard({
  product,
  variant = "default",
  priority = false,
  className,
  sizes,
}: ProductCardProps) {
  const { addToCart, toggleWishlist, isWishlisted, setQuickView } = useShop();
  const hoverVideoRef = useRef<HTMLVideoElement>(null);
  const off = discountPercent(product.price, product.mrp);
  const wishlisted = isWishlisted(product.id);
  // Wherever the card appears: a pre-booking piece is always sold with an advance.
  const isPrebook = Boolean(product.preBooking);
  const advance = product.preBooking ? prebookAdvance(product.price, product.preBooking.depositAmount) : 0;
  // Optional per product (set in admin). Without a clip, the hover image fades in instead.
  const hoverVideo = product.hoverVideo;
  const hoverImage = !hoverVideo ? product.hoverImage : undefined;

  // Phones can't hover: there the preview runs while the card is on screen instead.
  const mediaRef = useRef<HTMLDivElement>(null);
  const { isTouch, active: previewActive } = useScrollPreview(mediaRef, {
    hasVideo: Boolean(hoverVideo),
    hasImage: Boolean(hoverImage),
  });

  useEffect(() => {
    if (!isTouch || !hoverVideo) return;
    if (previewActive) playPreview(hoverVideoRef.current);
    else stopPreview(hoverVideoRef.current);
  }, [isTouch, hoverVideo, previewActive]);

  // Phones send mouse events on tap too; ignore them there so they don't fight the scroll preview.
  const startHoverVideo = () => {
    if (!isTouch) playPreview(hoverVideoRef.current);
  };
  const stopHoverVideo = () => {
    if (!isTouch) stopPreview(hoverVideoRef.current);
  };

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-xl border border-line bg-white transition-shadow duration-300 hover:shadow-[0_18px_45px_-24px_rgba(107,50,49,0.55)]",
        variant === "luxury" && "border-brand-brown/25 bg-cream",
        className,
      )}
      onMouseEnter={startHoverVideo}
      onMouseLeave={stopHoverVideo}
    >
      {/* ------------------------------ Media ------------------------------ */}
      <div ref={mediaRef} className="relative aspect-[3/4] w-full overflow-hidden bg-cream">
        <SmartImage
          src={product.image}
          alt={product.title}
          eager={priority}
          sizes={sizes ?? "(max-width: 640px) 60vw, (max-width: 1024px) 33vw, 22vw"}
          className="scale-100 group-hover:scale-[1.04]"
        />

        {hoverVideo ? (
          <video
            ref={hoverVideoRef}
            src={hoverVideo}
            muted
            loop
            playsInline
            preload="metadata"
            aria-label={`${product.title} — hover preview`}
            className={cn(
              "pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-500",
              previewActive ? "opacity-100" : "opacity-0 group-hover:opacity-100",
            )}
          />
        ) : hoverImage ? (
          <div
            className={cn(
              "pointer-events-none absolute inset-0 transition-opacity duration-500",
              previewActive ? "opacity-100" : "opacity-0 group-hover:opacity-100",
            )}
          >
            <SmartImage
              src={hoverImage}
              alt={`${product.title} — alternate view`}
              sizes={sizes ?? "(max-width: 640px) 60vw, (max-width: 1024px) 33vw, 22vw"}
            />
          </div>
        ) : null}

        {/* Badges — top left */}
        <div className="pointer-events-none absolute top-2.5 left-2.5 flex flex-col items-start gap-1.5 sm:top-3 sm:left-3">
          {isPrebook ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-brand-brown px-2.5 py-1 text-[10px] font-semibold tracking-wide text-white uppercase sm:text-[11px]">
              <CalendarClock className="h-3 w-3" aria-hidden="true" />
              Pre-Book Now
            </span>
          ) : null}

          {product.festival && !isPrebook ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-brand-brown px-2.5 py-1 text-[10px] font-semibold tracking-wide text-white uppercase sm:text-[11px]">
              <Flame className="h-3 w-3" aria-hidden="true" />
              {product.festival.name}
            </span>
          ) : null}

          {off && !isPrebook ? (
            <span className="rounded-full bg-brand-pink px-2.5 py-1 text-[10px] font-bold tracking-wide text-white uppercase sm:text-[11px]">
              {off}% OFF
            </span>
          ) : null}

          {product.badge && !off && !isPrebook ? (
            <span className="rounded-full bg-brand-dark/85 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-white uppercase sm:text-[11px]">
              {product.badge}
            </span>
          ) : null}

          {variant === "luxury" ? (
            <span className="rounded-full border border-brand-brown/40 bg-white/95 px-2.5 py-1 text-[10px] font-semibold tracking-[0.18em] text-brand-brown uppercase">
              Atelier
            </span>
          ) : null}
        </div>

        {/* Wishlist — top right. Always visible on touch, fades in on desktop. */}
        <button
          type="button"
          onClick={() => toggleWishlist(product)}
          aria-label={
            wishlisted
              ? `Remove ${product.title} from wishlist`
              : `Add ${product.title} to wishlist`
          }
          aria-pressed={wishlisted}
          className={cn(
            "absolute top-2.5 right-2.5 grid h-9 w-9 place-items-center rounded-full bg-white/95 text-ink shadow-sm transition-all duration-300 hover:text-brand-pink sm:top-3 sm:right-3 lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100",
            wishlisted && "text-brand-pink lg:opacity-100",
          )}
        >
          <Heart
            className={cn("h-4 w-4", wishlisted && "fill-brand-pink")}
            aria-hidden="true"
          />
        </button>

        {/* Quick view — slides up on hover, tappable band on mobile */}
        <div className="absolute inset-x-0 bottom-0 translate-y-0 p-2.5 transition-transform duration-300 sm:p-3 lg:translate-y-full lg:group-hover:translate-y-0 lg:group-focus-within:translate-y-0">
          <button
            type="button"
            onClick={() => setQuickView(product)}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-white/95 py-2.5 text-xs font-semibold text-ink backdrop-blur transition-colors hover:bg-brand-pink hover:text-white sm:text-sm"
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
            Quick View
          </button>
        </div>
      </div>

      {/* ------------------------------ Body ------------------------------- */}
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <p className="text-[10px] font-medium tracking-[0.16em] text-ink-subtle uppercase sm:text-[11px]">
          {product.fabric}
        </p>

        <h3 className="mt-1.5 line-clamp-2 font-sans text-sm leading-snug font-semibold text-ink sm:text-[15px]">
          {product.title}
        </h3>

        {hasRating(product) ? (
          <div className="mt-1.5 flex items-center gap-1 text-[11px] text-ink-muted sm:text-xs">
            <Star
              className="h-3.5 w-3.5 fill-brand-pink text-brand-pink"
              aria-hidden="true"
            />
            <span className="font-semibold text-ink">{product.rating.toFixed(1)}</span>
            <span>({product.reviewCount})</span>
          </div>
        ) : null}

        <div className="mt-2.5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="text-base font-bold text-ink sm:text-lg">
            {formatINR(product.price)}
          </span>
          {product.mrp ? (
            <span className="text-xs text-ink-subtle line-through sm:text-sm">
              {formatINR(product.mrp)}
            </span>
          ) : null}
          {off ? (
            <span className="text-xs font-semibold text-brand-pink">
              Save {formatINR((product.mrp ?? 0) - product.price)}
            </span>
          ) : null}
        </div>

        {/* Pre-booking details */}
        {isPrebook && product.preBooking ? (
          <dl className="mt-3 space-y-1.5 rounded-lg bg-brand-brown-soft/70 p-2.5 text-[11px] sm:text-xs">
            <div className="flex items-center justify-between gap-2">
              <dt className="flex items-center gap-1.5 text-ink-muted">
                <Truck className="h-3.5 w-3.5" aria-hidden="true" />
                Delivery
              </dt>
              <dd className="font-semibold text-brand-brown">
                {product.preBooking.expectedDelivery}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-ink-muted">Pay now</dt>
              <dd className="font-semibold text-brand-brown">{formatINR(advance)}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-ink-muted">Balance when ready</dt>
              <dd className="font-semibold text-brand-brown">{formatINR(product.price - advance)}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-ink-muted">Slots left</dt>
              <dd className="font-semibold text-brand-pink">
                Only {product.preBooking.slotsLeft}
              </dd>
            </div>
          </dl>
        ) : null}

        <div className="mt-auto pt-3">
          <button
            type="button"
            onClick={() => (product.sizes.length > 1 ? setQuickView(product) : addToCart(product))}
            className={cn(
              "flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-xs font-semibold transition-colors sm:text-sm",
              isPrebook
                ? "bg-brand-brown text-white hover:bg-brand-dark"
                : "bg-brand-pink text-white hover:bg-brand-pink-dark",
            )}
          >
            {isPrebook ? (
              <>
                <CalendarClock className="h-4 w-4" aria-hidden="true" />
                Pre-Book Now
              </>
            ) : (
              <>
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                Add to Bag
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
