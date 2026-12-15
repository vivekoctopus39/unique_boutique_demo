"use client";

import Link from "next/link";
import { Heart, ShoppingBag, Trash2 } from "lucide-react";
import Modal from "./Modal";
import SmartImage from "./SmartImage";
import { useShop } from "@/context/ShopContext";
import { cn, discountPercent, formatINR } from "@/lib/utils";

/** Opened from the heart in the navbar: every product the shopper has saved, or a prompt to add some. */
export default function WishlistDrawer() {
  const { overlay, closeOverlay, wishlistItems, toggleWishlist, addToCart, setQuickView } =
    useShop();

  const count = wishlistItems.length;

  const moveToBag = (index: number) => {
    const product = wishlistItems[index];
    // Several sizes: let the shopper choose one first (the quick view sits above this drawer).
    if (product.sizes.length > 1) setQuickView(product);
    else addToCart(product);
  };

  return (
    <Modal
      open={overlay === "wishlist"}
      onClose={closeOverlay}
      variant="drawer"
      title="Wishlist"
      subtitle={count > 0 ? `${count} saved ${count === 1 ? "piece" : "pieces"}` : undefined}
    >
      {count === 0 ? (
        <div className="flex h-full flex-col items-center justify-center gap-4 py-12 text-center">
          <div className="grid h-16 w-16 place-items-center rounded-full bg-cream">
            <Heart className="h-7 w-7 text-brand-pink" aria-hidden="true" />
          </div>
          <div>
            <p className="font-display text-lg font-semibold text-ink">
              Please add any product in your wishlist
            </p>
            <p className="mt-1 text-sm text-ink-muted">
              Tap the heart on a piece you love and it will be saved here.
            </p>
          </div>
          <Link
            href="/saree"
            onClick={closeOverlay}
            className="rounded-lg bg-brand-pink px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-pink-dark"
          >
            Start shopping
          </Link>
        </div>
      ) : (
        <ul className="space-y-4">
          {wishlistItems.map((product, index) => {
            const off = discountPercent(product.price, product.mrp);
            return (
              <li
                key={product.id}
                className="flex gap-3 border-b border-line pb-4 last:border-0"
              >
                <div className="relative h-28 w-22 shrink-0 overflow-hidden rounded-lg bg-cream">
                  <SmartImage src={product.image} alt={product.title} sizes="88px" />
                </div>

                <div className="flex min-w-0 flex-1 flex-col">
                  <p className="line-clamp-2 text-sm font-semibold text-ink">{product.title}</p>
                  <p className="mt-0.5 text-xs text-ink-subtle">
                    {product.fabric} · {product.color}
                  </p>

                  <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2">
                    <span className="text-sm font-bold text-ink">{formatINR(product.price)}</span>
                    {product.mrp ? (
                      <span className="text-xs text-ink-subtle line-through">
                        {formatINR(product.mrp)}
                      </span>
                    ) : null}
                    {off ? (
                      <span className="text-xs font-semibold text-brand-pink">{off}% off</span>
                    ) : null}
                  </div>

                  <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => moveToBag(index)}
                      className={cn(
                        "flex items-center gap-1.5 rounded-lg bg-brand-pink px-3 py-2 text-xs font-semibold text-white",
                        "transition-colors hover:bg-brand-pink-dark",
                      )}
                    >
                      <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                      Add to Bag
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleWishlist(product)}
                      aria-label={`Remove ${product.title} from wishlist`}
                      className="grid h-8 w-8 place-items-center rounded-lg text-ink-subtle transition-colors hover:bg-cream hover:text-brand-pink"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Modal>
  );
}
