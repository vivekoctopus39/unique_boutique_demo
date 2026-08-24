"use client";

import CartDrawer from "./CartDrawer";
import AuthModal from "./AuthModal";
import TrackOrderModal from "./TrackOrderModal";
import QuickViewModal from "./QuickViewModal";

/** Single mount point for every drawer/dialog, rendered once in the root layout. */
export default function Overlays() {
  return (
    <>
      <CartDrawer />
      <AuthModal />
      <TrackOrderModal />
      <QuickViewModal />
    </>
  );
}
