"use client";

import { useCallback, useEffect, useState } from "react";
import { PackageSearch } from "lucide-react";
import OrderTimeline from "./OrderTimeline";
import PrebookPaymentCard from "./PrebookPaymentCard";
import { useShop } from "@/context/ShopContext";
import { cn, formatINR } from "@/lib/utils";
import type { OrderSummary, TrackedOrder } from "@/types";

const inputClass =
  "w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-brand-pink focus:outline-none";

const STATUS_LABEL: Record<OrderSummary["status"], string> = {
  pending_payment: "Awaiting payment",
  confirmed: "Confirmed",
  packed: "Packed",
  shipped: "Shipped",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

/** Pre-bookings show where they stand until the balance is paid; then the usual statuses apply. */
function summaryLabel(summary: OrderSummary): string {
  const prebooking = summary.prebooking;
  if (!prebooking || summary.status !== "confirmed") return STATUS_LABEL[summary.status];
  if (prebooking.balancePayable) return "Balance due";
  if (prebooking.stage === "ready") return "Ready";
  return prebooking.stage === "in_production" ? "In production" : "Pre-booking confirmed";
}

type TrackResult = { order: TrackedOrder } | { error: string };

async function requestTracking(id: string, contact: string): Promise<TrackResult> {
  try {
    const query = new URLSearchParams({ orderId: id.trim() });
    if (contact.trim()) query.set("contact", contact.trim());
    const response = await fetch(`/api/orders/track?${query}`, { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) {
      return { error: typeof data.error === "string" ? data.error : "Unable to track order." };
    }
    return { order: data.order };
  } catch {
    return { error: "Unable to connect. Please try again." };
  }
}

/**
 * Order ID + contact lookup, plus a "your orders" list for logged-in customers.
 * `initialOrderId` (e.g. from ?orderId=) is tracked automatically when the
 * customer owns it.
 */
export default function OrderLookup({
  initialOrderId = "",
  className,
}: {
  initialOrderId?: string;
  className?: string;
}) {
  const { customer } = useShop();
  const [orderId, setOrderId] = useState(initialOrderId);
  const [contact, setContact] = useState("");
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [ordersFor, setOrdersFor] = useState<{ customerId: string; orders: OrderSummary[] } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const applyResult = useCallback((result: TrackResult) => {
    setLoading(false);
    if ("order" in result) {
      setOrder(result.order);
      setError("");
    } else {
      setOrder(null);
      setError(result.error);
    }
  }, []);

  const track = (id: string, contactValue = "") => {
    setLoading(true);
    setError("");
    void requestTracking(id, contactValue).then(applyResult);
  };

  /* Logged-in customers see their own orders and can track them in one click. */
  useEffect(() => {
    if (!customer) return;
    let cancelled = false;
    fetch("/api/orders", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { orders: [] }))
      .then((data) => {
        if (!cancelled) setOrdersFor({ customerId: customer.id, orders: data.orders ?? [] });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [customer]);

  const myOrders = customer && ordersFor?.customerId === customer.id ? ordersFor.orders : [];

  /* Auto-track the order passed in the URL once we know who is logged in. */
  useEffect(() => {
    if (!initialOrderId || !customer) return;
    let cancelled = false;
    void requestTracking(initialOrderId, "").then((result) => {
      if (!cancelled) applyResult(result);
    });
    return () => {
      cancelled = true;
    };
  }, [initialOrderId, customer, applyResult]);

  if (order) {
    return (
      <div className={cn("space-y-5", className)}>
        <PrebookPaymentCard order={order} onPaid={() => track(order.id, contact)} />
        <OrderTimeline order={order} />
        <button
          type="button"
          onClick={() => {
            setOrder(null);
            setError("");
          }}
          className="w-full rounded-lg border border-line px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-brand-pink hover:text-brand-pink"
        >
          Track another order
        </button>
      </div>
    );
  }

  return (
    <div className={cn("space-y-5", className)}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          track(orderId, contact);
        }}
        className="space-y-4"
      >
        <div className="grid h-14 w-14 place-items-center rounded-full bg-brand-pink-soft">
          <PackageSearch className="h-7 w-7 text-brand-pink" aria-hidden="true" />
        </div>

        <div>
          <label
            htmlFor="lookup-order-id"
            className="mb-1.5 block text-xs font-semibold tracking-wide text-ink uppercase"
          >
            Order ID
          </label>
          <input
            id="lookup-order-id"
            name="orderId"
            required
            value={orderId}
            onChange={(event) => setOrderId(event.target.value)}
            placeholder="UB-261212-K7Q2XM"
            autoCapitalize="characters"
            className={inputClass}
          />
        </div>

        <div>
          <label
            htmlFor="lookup-contact"
            className="mb-1.5 block text-xs font-semibold tracking-wide text-ink uppercase"
          >
            Email or mobile {customer ? <span className="font-normal normal-case text-ink-subtle">(not needed for your own orders)</span> : null}
          </label>
          <input
            id="lookup-contact"
            name="contact"
            required={!customer}
            value={contact}
            onChange={(event) => setContact(event.target.value)}
            placeholder="you@example.com"
            className={inputClass}
          />
        </div>

        {error ? (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-brand-pink px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-pink-dark disabled:opacity-60"
        >
          {loading ? "Looking up..." : "Track order"}
        </button>
      </form>

      {myOrders.length > 0 ? (
        <div>
          <h3 className="mb-2 text-xs font-semibold tracking-wide text-ink uppercase">
            Your orders
          </h3>
          <ul className="divide-y divide-line rounded-xl border border-line">
            {myOrders.map((summary) => (
              <li key={summary.id}>
                <button
                  type="button"
                  onClick={() => {
                    setOrderId(summary.id);
                    track(summary.id);
                  }}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-cream"
                >
                  <span>
                    <span className="block font-mono text-sm font-semibold text-ink">{summary.id}</span>
                    <span className="block text-xs text-ink-subtle">
                      {summary.placedOn} · {summary.itemCount} {summary.itemCount === 1 ? "item" : "items"} · {formatINR(summary.total)}
                    </span>
                  </span>
                  <span className="shrink-0 rounded-full bg-brand-pink-soft px-2.5 py-1 text-[11px] font-semibold text-brand-pink">
                    {summaryLabel(summary)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
