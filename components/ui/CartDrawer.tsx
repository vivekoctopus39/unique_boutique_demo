"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Banknote, CircleCheck, CreditCard, Minus, Plus, ShoppingBag, Trash2, Truck } from "lucide-react";
import Modal from "./Modal";
import SmartImage from "./SmartImage";
import { useShop } from "@/context/ShopContext";
import { formatINR } from "@/lib/utils";
import { shippingFeeFor, unitPriceFor } from "@/lib/pricing";
import { useSiteSettings } from "@/context/SiteSettingsContext";

type Step = "bag" | "checkout" | "placed";
type PayMethod = "online" | "cod";

const fieldClass =
  "w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-brand-pink focus:outline-none";

type RazorpayResponse = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};
type RazorpayInstance = { open: () => void; on: (event: string, cb: (resp: unknown) => void) => void };
type RazorpayOptions = {
  key: string;
  order_id: string;
  amount: number;
  currency: string;
  name: string;
  description?: string;
  prefill?: { name?: string; email?: string; contact?: string };
  theme?: { color?: string };
  handler: (response: RazorpayResponse) => void;
  modal?: { ondismiss?: () => void };
};
declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

/** Loads Razorpay Checkout once, on demand. Resolves false if it can't load. */
function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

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
    customer,
    requireAuth,
    openOverlay,
  } = useShop();

  const [step, setStep] = useState<Step>("bag");
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState("");
  const [placedOrder, setPlacedOrder] = useState<{ id: string; total: number; method: PayMethod } | null>(null);
  const [onlineEnabled, setOnlineEnabled] = useState<boolean | null>(null);
  const [method, setMethod] = useState<PayMethod>("cod");

  const site = useSiteSettings();
  const shippingFee = shippingFeeFor(subtotal, site);
  const total = subtotal + shippingFee;

  // Ask once whether online payment is set up; prefer it when it is.
  useEffect(() => {
    let cancelled = false;
    fetch("/api/payment-config")
      .then((r) => r.json())
      .then((d) => {
        if (cancelled) return;
        const online = Boolean(d?.online);
        setOnlineEnabled(online);
        setMethod(online ? "online" : "cod");
      })
      .catch(() => !cancelled && setOnlineEnabled(false));
    return () => {
      cancelled = true;
    };
  }, []);
  // A fresh item after an order means the user is shopping again.
  const view: Step = step === "placed" && cart.length > 0 ? "bag" : step;

  const handleClose = () => {
    closeOverlay();
    // Keep the confirmation visible until the drawer is dismissed.
    if (step !== "checkout") setStep("bag");
    setError("");
  };

  const abandonOrder = (orderId: string) => {
    void fetch("/api/orders/abandon", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId }),
    }).catch(() => {});
  };

  type OnlineOrderData = {
    order: { id: string; total: number };
    razorpay: { orderId: string; amount: number; currency: string; keyId: string };
    prefill?: { name?: string; email?: string; contact?: string };
  };

  const openRazorpay = (data: OnlineOrderData) => {
    if (!window.Razorpay) {
      setError("Couldn't open the payment window. Please try again.");
      abandonOrder(data.order.id);
      setPlacing(false);
      return;
    }
    const rzp = new window.Razorpay({
      key: data.razorpay.keyId,
      order_id: data.razorpay.orderId,
      amount: data.razorpay.amount,
      currency: data.razorpay.currency,
      name: site.name,
      description: `Order ${data.order.id}`,
      prefill: data.prefill,
      theme: { color: "#c21852" },
      handler: (response: RazorpayResponse) => {
        void (async () => {
          try {
            const verify = await fetch("/api/orders/verify-payment", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(response),
            });
            const result = await verify.json();
            if (!verify.ok) {
              setError(typeof result.error === "string" ? result.error : "We couldn't confirm your payment.");
              return;
            }
            setPlacedOrder({ id: data.order.id, total: data.order.total, method: "online" });
            clearCart();
            setStep("placed");
          } catch {
            setError("Payment went through but we couldn't confirm it. Please contact support with your order ID.");
          } finally {
            setPlacing(false);
          }
        })();
      },
      modal: {
        ondismiss: () => {
          abandonOrder(data.order.id);
          setError("Payment cancelled. Your bag is saved — you can try again.");
          setPlacing(false);
        },
      },
    });
    rzp.on("payment.failed", () => {
      abandonOrder(data.order.id);
      setError("Payment failed. Please try again or choose Cash on Delivery.");
      setPlacing(false);
    });
    rzp.open();
  };

  const placeOrder = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPlacing(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const field = (key: string) => String(form.get(key) ?? "");

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paymentMethod: method,
          items: cart.map((item) => ({
            productId: item.product.id,
            size: item.size,
            quantity: item.quantity,
          })),
          shipping: {
            name: field("name"),
            phone: field("phone"),
            line1: field("line1"),
            line2: field("line2"),
            city: field("city"),
            state: field("state"),
            postalCode: field("postalCode"),
          },
        }),
      });
      const data = await response.json();

      if (response.status === 401) {
        requireAuth(() => openOverlay("cart"));
        setPlacing(false);
        return;
      }
      if (!response.ok) {
        setError(typeof data.error === "string" ? data.error : "Unable to place order.");
        setPlacing(false);
        return;
      }

      // Online: open the Razorpay popup; its handlers finish the order.
      if (data.razorpay) {
        const ready = await loadRazorpayScript();
        if (!ready) {
          setError("Couldn't load the payment window. Check your connection and try again.");
          abandonOrder(data.order.id);
          setPlacing(false);
          return;
        }
        openRazorpay(data as OnlineOrderData);
        return; // keep "placing" until a Razorpay handler resolves it
      }

      // Cash on Delivery: already confirmed.
      setPlacedOrder({ id: data.order.id, total: data.order.total, method: "cod" });
      clearCart();
      setStep("placed");
      setPlacing(false);
    } catch {
      setError("Unable to connect. Please try again.");
      setPlacing(false);
    }
  };

  const threshold = site.freeShippingThreshold;
  const remaining = Math.max(0, threshold - subtotal);
  const progress = threshold > 0 ? Math.min(100, (subtotal / threshold) * 100) : 100;

  return (
    <Modal
      open={overlay === "cart"}
      onClose={handleClose}
      variant="drawer"
      title={view === "checkout" ? "Checkout" : view === "placed" ? "Order placed" : "Shopping Bag"}
      subtitle={
        view === "bag" && cartCount > 0
          ? `${cartCount} ${cartCount === 1 ? "item" : "items"} reserved for 30 minutes`
          : view === "checkout" && customer
            ? `Ordering as ${customer.email}`
            : undefined
      }
      footer={
        view === "checkout" && cart.length > 0 ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-ink-muted">Subtotal</span>
              <span className="font-semibold text-ink">{formatINR(subtotal)}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-ink-muted">Shipping</span>
              <span className="font-semibold text-ink">
                {shippingFee === 0 ? "Free" : formatINR(shippingFee)}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-line pt-2 text-sm">
              <span className="font-semibold text-ink">Total</span>
              <span className="text-lg font-bold text-ink">{formatINR(subtotal + shippingFee)}</span>
            </div>
            <button
              type="submit"
              form="checkout-form"
              disabled={placing}
              className="w-full rounded-lg bg-brand-pink px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-pink-dark disabled:opacity-60"
            >
              {placing
                ? method === "online"
                  ? "Opening payment..."
                  : "Placing order..."
                : method === "online"
                  ? `Pay Now ${formatINR(total)}`
                  : "Place order (Cash on Delivery)"}
            </button>
          </div>
        ) : view === "bag" && cart.length > 0 ? (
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
              onClick={() =>
                requireAuth(() => {
                  setStep("checkout");
                  openOverlay("cart");
                })
              }
              className="w-full rounded-lg bg-brand-pink px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-pink-dark"
            >
              {customer ? "Proceed to Checkout" : "Log in to Checkout"}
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
      {view === "placed" && placedOrder ? (
        <div className="flex h-full flex-col items-center justify-center gap-4 py-12 text-center">
          <div className="grid h-16 w-16 place-items-center rounded-full bg-brand-pink-soft">
            <CircleCheck className="h-8 w-8 text-brand-pink" aria-hidden="true" />
          </div>
          <div>
            <p className="font-display text-lg font-semibold text-ink">Thank you for your order</p>
            <p className="mt-1 text-sm text-ink-muted">
              {placedOrder.method === "cod"
                ? `Pay ${formatINR(placedOrder.total)} on delivery. Keep your order ID to track it.`
                : `Paid ${formatINR(placedOrder.total)}. Keep your order ID to track it.`}
            </p>
          </div>
          <div className="w-full rounded-xl bg-cream p-4">
            <p className="text-xs text-ink-subtle">Your order ID</p>
            <p className="mt-1 font-mono text-xl font-bold tracking-wider text-ink select-all">
              {placedOrder.id}
            </p>
          </div>
          <Link
            href={`/track-order?orderId=${encodeURIComponent(placedOrder.id)}`}
            onClick={handleClose}
            className="rounded-lg bg-brand-pink px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-pink-dark"
          >
            Track this order
          </Link>
        </div>
      ) : view === "checkout" && cart.length > 0 ? (
        <form id="checkout-form" onSubmit={placeOrder} className="space-y-3">
          <button
            type="button"
            onClick={() => setStep("bag")}
            className="mb-1 flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-brand-pink"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to bag
          </button>
          <h3 className="text-sm font-semibold tracking-wide text-ink uppercase">
            Shipping address
          </h3>
          <input name="name" required defaultValue={customer?.name ?? ""} placeholder="Full name" aria-label="Full name" className={fieldClass} />
          <input name="phone" required type="tel" inputMode="tel" defaultValue={customer?.phone ?? ""} placeholder="Mobile number" aria-label="Mobile number" className={fieldClass} />
          <input name="line1" required placeholder="House / flat, street" aria-label="Address line 1" className={fieldClass} />
          <input name="line2" placeholder="Area, landmark (optional)" aria-label="Address line 2" className={fieldClass} />
          <div className="grid grid-cols-2 gap-3">
            <input name="city" required placeholder="City" aria-label="City" className={fieldClass} />
            <input name="state" required placeholder="State" aria-label="State" className={fieldClass} />
          </div>
          <input name="postalCode" required inputMode="numeric" pattern="[1-9][0-9]{5}" placeholder="PIN code" aria-label="PIN code" className={fieldClass} />

          <fieldset className="space-y-2 border-t border-line pt-3">
            <legend className="mb-1 text-sm font-semibold tracking-wide text-ink uppercase">
              Payment
            </legend>
            <label
              className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 text-sm transition-colors ${
                method === "cod" ? "border-brand-pink bg-brand-pink-soft/40" : "border-line"
              }`}
            >
              <input
                type="radio"
                name="payMethod"
                value="cod"
                checked={method === "cod"}
                onChange={() => setMethod("cod")}
                className="accent-brand-pink"
              />
              <Banknote className="h-4 w-4 text-brand-pink" aria-hidden="true" />
              <span>
                <span className="font-semibold text-ink">Cash on Delivery</span>
                <span className="block text-xs text-ink-subtle">Pay in cash when your order arrives</span>
              </span>
            </label>
            {/* Pay Now (Razorpay). Shown as "Coming soon" until RAZORPAY_KEY_ID and
                RAZORPAY_KEY_SECRET are set; /api/payment-config reports which. */}
            <label
              aria-disabled={!onlineEnabled}
              className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 text-sm transition-colors ${
                !onlineEnabled
                  ? "cursor-not-allowed border-line opacity-60"
                  : method === "online"
                    ? "cursor-pointer border-brand-pink bg-brand-pink-soft/40"
                    : "cursor-pointer border-line"
              }`}
            >
              <input
                type="radio"
                name="payMethod"
                value="online"
                checked={method === "online"}
                disabled={!onlineEnabled}
                onChange={() => setMethod("online")}
                className="accent-brand-pink"
              />
              <CreditCard className="h-4 w-4 text-brand-pink" aria-hidden="true" />
              <span className="flex-1">
                <span className="font-semibold text-ink">Pay Now</span>
                <span className="block text-xs text-ink-subtle">UPI, cards, netbanking & wallets via Razorpay</span>
              </span>
              {onlineEnabled === false ? (
                <span className="shrink-0 rounded-full bg-cream px-2 py-0.5 text-[11px] font-semibold text-ink-muted">
                  Coming soon
                </span>
              ) : null}
            </label>
          </fieldset>

          {error ? (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          ) : null}

          <ul className="space-y-2 border-t border-line pt-3">
            {cart.map((item) => (
              <li key={`${item.product.id}-${item.size}`} className="flex justify-between gap-3 text-xs text-ink-muted">
                <span className="line-clamp-1">
                  {item.product.title} · {item.size} × {item.quantity}
                </span>
                <span className="shrink-0 font-semibold text-ink">
                  {formatINR(unitPriceFor(item.product, item.size) * item.quantity)}
                </span>
              </li>
            ))}
          </ul>
        </form>
      ) : cart.length === 0 ? (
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
                        {formatINR(unitPriceFor(item.product, item.size) * item.quantity)}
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
