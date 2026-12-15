"use client";

import Link from "next/link";
import Modal from "./Modal";
import OrderLookup from "./OrderLookup";
import { useShop } from "@/context/ShopContext";

export default function TrackOrderModal() {
  const { overlay, closeOverlay } = useShop();
  const open = overlay === "track";

  return (
    <Modal
      open={open}
      onClose={closeOverlay}
      title="Track your order"
      subtitle="Enter the order ID from your order confirmation."
      className="sm:max-w-lg"
    >
      {/* Remount on open so the form starts fresh each time. */}
      {open ? <OrderLookup /> : null}
      <p className="mt-4 text-center text-xs text-ink-subtle">
        Prefer a full page?{" "}
        <Link
          href="/track-order"
          onClick={closeOverlay}
          className="font-medium text-brand-brown underline-offset-4 hover:text-brand-pink hover:underline"
        >
          Open the tracking page
        </Link>
      </p>
    </Modal>
  );
}
