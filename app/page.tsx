import type { Metadata } from "next";
import BrandBookCarousel from "@/components/home/BrandBookCarousel";
import NewArrivals from "@/components/home/NewArrivals";
import ExclusiveCollection from "@/components/home/ExclusiveCollection";
import ProductsOnSale from "@/components/home/ProductsOnSale";
import PreBooking from "@/components/home/PreBooking";
import FacebookLive from "@/components/home/FacebookLive";
import InstaFeed from "@/components/home/InstaFeed";
import Exhibitions from "@/components/home/Exhibitions";
import JsonLd from "@/components/ui/JsonLd";
import { breadcrumbJsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function Home() {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }])} />

      {/* The carousel headings rotate, so the page keeps one stable h1. */}
      <h1 className="sr-only">
        Unique Boutique — handcrafted zardozi lehengas, sarees, suits and
        occasion wear from Kolkata
      </h1>

      <BrandBookCarousel />
      <NewArrivals />
      <ExclusiveCollection />
      <ProductsOnSale />
      <PreBooking />
      <FacebookLive />
      <InstaFeed />
      <Exhibitions />
    </>
  );
}
