"use client";

import { useState } from "react";
import Link from "next/link";
import { PackageSearch } from "lucide-react";
import Modal from "./Modal";
import OrderTimeline from "./OrderTimeline";
import { useShop } from "@/context/ShopContext";
import { DEMO_ORDER } from "@/data/site";

export default function TrackOrderModal() {
  const { overlay, closeOverlay } = useShop();
  const [tracked, setTracked] = useState(false);

  const close = () => {
    setTracked(false);
    closeOverlay();
  };

  return (
    <Modal
      open={overlay === "track"}
      onClose={close}
      title="Track your order"
      subtitle={
        tracked ? undefined : `Try the demo ID ${DEMO_ORDER.id} to see a live shipment.`
      }
      className="sm:max-w-lg"
    >
      {tracked ? (
        <div className="space-y-5">
          <OrderTimeline order={DEMO_ORDER} />
          <button
            type="button"
            onClick={() => setTracked(false)}
            className="w-full rounded-lg border border-line px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-brand-pink hover:text-brand-pink"
          >
            Track another order
          </button>
        </div>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setTracked(true);
          }}
          className="space-y-4"
        >
          <div className="grid h-14 w-14 place-items-center rounded-full bg-brand-pink-soft">
            <PackageSearch className="h-7 w-7 text-brand-pink" aria-hidden="true" />
          </div>

          <div>
            <label
              htmlFor="track-order-id"
              className="mb-1.5 block text-xs font-semibold tracking-wide text-ink uppercase"
            >
              Order ID
            </label>
            <input
              id="track-order-id"
              name="orderId"
              required
              defaultValue={DEMO_ORDER.id}
              placeholder="UB-2026-00000"
              className="w-full rounded-lg border border-line px-3 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-brand-pink focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="track-email"
              className="mb-1.5 block text-xs font-semibold tracking-wide text-ink uppercase"
            >
              Email or mobile
            </label>
            <input
              id="track-email"
              name="contact"
              required
              placeholder="you@example.com"
              className="w-full rounded-lg border border-line px-3 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-brand-pink focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-lg bg-brand-pink px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-pink-dark"
          >
            Track order
          </button>

          <p className="text-center text-xs text-ink-subtle">
            Prefer a full page?{" "}
            <Link
              href="/track-order"
              onClick={close}
              className="font-medium text-brand-brown underline-offset-4 hover:text-brand-pink hover:underline"
            >
              Open the tracking page
            </Link>
          </p>
        </form>
      )}
    </Modal>
  );
}
