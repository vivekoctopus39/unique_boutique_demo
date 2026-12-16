"use client";

import { useState } from "react";
import { Heart, ShoppingBag, Star } from "lucide-react";
import Modal from "./Modal";
import SmartImage from "./SmartImage";
import { useShop } from "@/context/ShopContext";
import { unitPriceFor } from "@/lib/pricing";
import { cn, discountPercent, formatINR } from "@/lib/utils";

export default function QuickViewModal() {
  const { quickView, setQuickView, addToCart, toggleWishlist, isWishlisted, customer } =
    useShop();
  const [size, setSize] = useState<string>("");
  const [lastId, setLastId] = useState<string | null>(null);

  /* Opening a different product selects the shopper's preferred size when it is
     offered, otherwise the first size. Adjusted during render so the modal never
     paints a stale selection. */
  const currentId = quickView?.id ?? null;
  if (currentId !== lastId) {
    setLastId(currentId);
    const preferred = customer?.preferredSize;
    setSize(
      quickView && preferred && quickView.sizes.includes(preferred)
        ? preferred
        : (quickView?.sizes[0] ?? ""),
    );
  }

  if (!quickView) return null;

  const off = discountPercent(quickView.price, quickView.mrp);
  const shownPrice = unitPriceFor(quickView, size);
  const wishlisted = isWishlisted(quickView.id);

  return (
    <Modal
      open
      onClose={() => setQuickView(null)}
      title="Quick View"
      className="sm:max-w-3xl"
    >
      <div className="grid gap-5 sm:grid-cols-2 sm:gap-6">
        <div className="relative aspect-[3/4] overflow-hidden rounded-xl bg-cream">
          <SmartImage
            src={quickView.image}
            alt={quickView.title}
            sizes="(max-width: 640px) 90vw, 40vw"
          />
          {off ? (
            <span className="absolute top-3 left-3 rounded-full bg-brand-pink px-2.5 py-1 text-[11px] font-bold text-white uppercase">
              {off}% OFF
            </span>
          ) : null}
        </div>

        <div className="flex flex-col">
          <p className="text-[11px] font-medium tracking-[0.18em] text-ink-subtle uppercase">
            {quickView.fabric}
          </p>
          <h3 className="mt-1.5 font-display text-xl leading-snug font-semibold text-ink sm:text-2xl">
            {quickView.title}
          </h3>

          <div className="mt-2 flex items-center gap-1.5 text-xs text-ink-muted">
            <Star className="h-4 w-4 fill-brand-pink text-brand-pink" aria-hidden="true" />
            <span className="font-semibold text-ink">{quickView.rating.toFixed(1)}</span>
            <span>· {quickView.reviewCount} reviews</span>
          </div>

          <div className="mt-3 flex flex-wrap items-baseline gap-2">
            <span className="text-2xl font-bold text-ink">
              {formatINR(shownPrice)}
            </span>
            {quickView.mrp ? (
              <span className="text-sm text-ink-subtle line-through">
                {formatINR(quickView.mrp)}
              </span>
            ) : null}
          </div>

          <dl className="mt-4 space-y-2 border-y border-line py-4 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-ink-muted">Colour</dt>
              <dd className="font-medium text-ink">{quickView.color}</dd>
            </div>
            {quickView.work ? (
              <div className="flex justify-between gap-3">
                <dt className="text-ink-muted">Craft</dt>
                <dd className="text-right font-medium text-ink">{quickView.work}</dd>
              </div>
            ) : null}
            {quickView.preBooking ? (
              <div className="flex justify-between gap-3">
                <dt className="text-ink-muted">Delivery</dt>
                <dd className="font-medium text-brand-brown">
                  {quickView.preBooking.expectedDelivery}
                </dd>
              </div>
            ) : null}
          </dl>

          <fieldset className="mt-4">
            <legend className="text-xs font-semibold tracking-wide text-ink uppercase">
              Select size *
            </legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {quickView.sizes.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setSize(option)}
                  aria-pressed={size === option}
                  className={cn(
                    "rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm",
                    size === option
                      ? "border-brand-pink bg-brand-pink text-white"
                      : "border-line text-ink hover:border-brand-pink hover:text-brand-pink",
                  )}
                >
                  {option}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="mt-5 flex gap-2 sm:mt-auto sm:pt-5">
            <button
              type="button"
              onClick={() => {
                addToCart(quickView, size);
                setQuickView(null);
              }}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-brand-pink px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-pink-dark"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              {quickView.preBooking ? "Pre-Book Now" : "Add to Bag"}
            </button>
            <button
              type="button"
              onClick={() => toggleWishlist(quickView)}
              aria-label="Toggle wishlist"
              aria-pressed={wishlisted}
              className={cn(
                "grid h-12 w-12 shrink-0 place-items-center rounded-lg border border-line transition-colors hover:border-brand-pink hover:text-brand-pink",
                wishlisted && "border-brand-pink text-brand-pink",
              )}
            >
              <Heart
                className={cn("h-5 w-5", wishlisted && "fill-brand-pink")}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
