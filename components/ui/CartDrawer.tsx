"use client";

import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2, Truck } from "lucide-react";
import Modal from "./Modal";
import SmartImage from "./SmartImage";
import { useShop } from "@/context/ShopContext";
import { formatINR } from "@/lib/utils";

const FREE_SHIPPING_THRESHOLD = 4999;

export default function CartDrawer() {
  const {
    overlay,
    closeOverlay,
    cart,
    cartCount,
    subtotal,
    updateQuantity,
    removeFromCart,
    clearCart,
  } = useShop();

  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const progress = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);

  return (
    <Modal
      open={overlay === "cart"}
      onClose={closeOverlay}
      variant="drawer"
      title="Shopping Bag"
      subtitle={
        cartCount > 0
          ? `${cartCount} ${cartCount === 1 ? "item" : "items"} reserved for 30 minutes`
          : undefined
      }
      footer={
        cart.length > 0 ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-ink-muted">Subtotal</span>
              <span className="text-lg font-bold text-ink">{formatINR(subtotal)}</span>
            </div>
            <p className="text-xs text-ink-subtle">
              Taxes included. Shipping calculated at checkout.
            </p>
            <button
              type="button"
              className="w-full rounded-lg bg-brand-pink px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-pink-dark"
            >
              Proceed to Checkout
            </button>
            <button
              type="button"
              onClick={clearCart}
              className="w-full text-xs font-medium text-ink-muted underline-offset-4 transition-colors hover:text-brand-pink hover:underline"
            >
              Clear bag
            </button>
          </div>
        ) : null
      }
    >
      {cart.length === 0 ? (
        <div className="flex h-full flex-col items-center justify-center gap-4 py-12 text-center">
          <div className="grid h-16 w-16 place-items-center rounded-full bg-cream">
            <ShoppingBag className="h-7 w-7 text-brand-pink" aria-hidden="true" />
          </div>
          <div>
            <p className="font-display text-lg font-semibold text-ink">
              Your bag is empty
            </p>
            <p className="mt-1 text-sm text-ink-muted">
              Handpicked weaves and festive sets are waiting.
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
        <div className="space-y-5">
          {/* Free shipping nudge */}
          <div className="rounded-lg bg-cream p-3">
            <p className="flex items-center gap-2 text-xs text-ink-muted">
              <Truck className="h-4 w-4 text-brand-pink" aria-hidden="true" />
              {remaining > 0 ? (
                <span>
                  Add <strong className="text-ink">{formatINR(remaining)}</strong> more
                  for free shipping
                </span>
              ) : (
                <span className="font-medium text-brand-brown">
                  You have unlocked free shipping
                </span>
              )}
            </p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white">
              <div
                className="h-full rounded-full bg-brand-pink transition-[width] duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          <ul className="space-y-4">
            {cart.map((item) => (
              <li
                key={`${item.product.id}-${item.size}`}
                className="flex gap-3 border-b border-line pb-4 last:border-0"
              >
                <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-lg bg-cream">
                  <SmartImage
                    src={item.product.image}
                    alt={item.product.title}
                    sizes="80px"
                  />
                </div>

                <div className="flex min-w-0 flex-1 flex-col">
                  <p className="line-clamp-2 text-sm font-semibold text-ink">
                    {item.product.title}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-subtle">
                    Size: {item.size} · {item.product.color}
                  </p>

                  <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                    <div className="flex items-center rounded-lg border border-line">
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.product.id, item.size, item.quantity - 1)
                        }
                        aria-label="Decrease quantity"
                        className="grid h-8 w-8 place-items-center text-ink-muted transition-colors hover:text-brand-pink"
                      >
                        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <span className="w-7 text-center text-sm font-semibold text-ink">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.product.id, item.size, item.quantity + 1)
                        }
                        aria-label="Increase quantity"
                        className="grid h-8 w-8 place-items-center text-ink-muted transition-colors hover:text-brand-pink"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-ink">
                        {formatINR(item.product.price * item.quantity)}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.product.id, item.size)}
                        aria-label={`Remove ${item.product.title}`}
                        className="grid h-8 w-8 place-items-center rounded-lg text-ink-subtle transition-colors hover:bg-cream hover:text-brand-pink"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Modal>
  );
}
