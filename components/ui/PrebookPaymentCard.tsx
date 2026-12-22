"use client";

import { useState } from "react";
import { CalendarClock } from "lucide-react";
import { useShop } from "@/context/ShopContext";
import { useSiteSettings } from "@/context/SiteSettingsContext";
import { loadRazorpayScript, verifyRazorpayPayment } from "@/lib/razorpay-checkout";
import { formatINR } from "@/lib/utils";
import type { TrackedOrder } from "@/types";

/** Advance / balance summary of a pre-booking, with the balance payment once the piece is ready. */
export default function PrebookPaymentCard({ order, onPaid }: { order: TrackedOrder; onPaid: () => void }) {
  const { customer, openOverlay } = useShop();
  const site = useSiteSettings();
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState("");
  const prebooking = order.prebooking;
  if (!prebooking) return null;
  const { advance, balance, balancePaid, balancePayable } = prebooking;

  const fail = (message: string) => {
    setError(message);
    setPaying(false);
  };

  const pay = async () => {
    setPaying(true);
    setError("");
    try {
      const response = await fetch(`/api/orders/${encodeURIComponent(order.id)}/pay-balance`, { method: "POST" });
      const data = await response.json();
      if (!response.ok) return fail(typeof data.error === "string" ? data.error : "We couldn't start the payment.");
      if (!(await loadRazorpayScript()) || !window.Razorpay) {
        return fail("Couldn't load the payment window. Check your connection and try again.");
      }
      const rzp = new window.Razorpay({
        key: data.razorpay.keyId,
        order_id: data.razorpay.orderId,
        amount: data.razorpay.amount,
        currency: data.razorpay.currency,
        name: site.name,
        description: `Balance for pre-booking ${order.id}`,
        prefill: data.prefill,
        theme: { color: "#c21852" },
        handler: (result) => {
          void verifyRazorpayPayment(result).then((problem) => {
            if (problem) return fail(problem);
            setPaying(false);
            onPaid();
          });
        },
        modal: { ondismiss: () => fail("Payment not completed. Your booking is safe — you can pay the balance any time.") },
      });
      rzp.open();
    } catch {
      fail("Unable to connect. Please try again.");
    }
  };

  return (
    <div className="rounded-xl border border-brand-gold/60 p-4 text-sm">
      <h3 className="flex items-center gap-2 font-semibold text-ink">
        <CalendarClock className="h-4 w-4 text-brand-pink" aria-hidden="true" />
        Pre-booking payment
      </h3>
      <dl className="mt-3 space-y-1.5">
        <div className="flex justify-between gap-3">
          <dt className="text-ink-muted">Total, including shipping</dt>
          <dd className="font-semibold text-ink">{formatINR(order.total ?? advance + balance)}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-ink-muted">Advance paid</dt>
          <dd className="font-semibold text-ink">{formatINR(advance)}</dd>
        </div>
        {balance > 0 ? (
          <div className="flex justify-between gap-3 border-t border-line pt-1.5">
            <dt className="text-ink-muted">{balancePaid ? "Balance paid" : "Balance remaining"}</dt>
            <dd className="font-semibold text-brand-pink">{formatINR(balance)}</dd>
          </div>
        ) : null}
      </dl>

      {balancePayable ? (
        <div className="mt-4 space-y-2">
          <p className="text-ink-muted">Your piece is ready. Pay the balance and we will pack and ship it.</p>
          <button
            type="button"
            disabled={paying}
            onClick={() => (customer ? void pay() : openOverlay("auth"))}
            className="w-full rounded-lg bg-brand-pink px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-pink-dark disabled:opacity-60"
          >
            {!customer ? "Log in to pay the balance" : paying ? "Opening payment..." : `Pay balance ${formatINR(balance)}`}
          </button>
        </div>
      ) : !balancePaid && order.status !== "cancelled" ? (
        <p className="mt-3 text-xs text-ink-subtle">You can pay the balance here as soon as your piece is ready.</p>
      ) : null}

      {error ? (
        <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
