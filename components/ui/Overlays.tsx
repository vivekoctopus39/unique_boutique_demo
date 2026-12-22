"use client";

import CartDrawer from "./CartDrawer";
import AuthModal from "./AuthModal";
import TrackOrderModal from "./TrackOrderModal";
import WishlistDrawer from "./WishlistDrawer";
import QuickViewModal from "./QuickViewModal";
import TailorFitModal from "./TailorFitModal";

/** Single mount point for every drawer/dialog, rendered once in the root layout. */
export default function Overlays() {
  return (
    <>
      <CartDrawer />
      <WishlistDrawer />
      <AuthModal />
      <TrackOrderModal />
      <QuickViewModal />
      <TailorFitModal />
    </>
  );
}
