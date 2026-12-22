import type { Metadata } from "next";
import BrandBookCarousel from "@/components/home/BrandBookCarousel";
import NewArrivals from "@/components/home/NewArrivals";
import ExclusiveCollection from "@/components/home/ExclusiveCollection";
import ProductsOnSale from "@/components/home/ProductsOnSale";
import PreBooking from "@/components/home/PreBooking";
import ProductShowcase from "@/components/home/ProductShowcase";
import SocialLive from "@/components/home/SocialLive";
import InstaFeed from "@/components/home/InstaFeed";
import Exhibitions from "@/components/home/Exhibitions";
import CustomerReviews from "@/components/home/CustomerReviews";
import JsonLd from "@/components/ui/JsonLd";
import { breadcrumbJsonLd } from "@/lib/seo";
import {
  getProducts,
  selectExclusive,
  selectFestival,
  selectNewArrivals,
  selectOnSale,
  selectPreBooking,
  selectSaleDeadline,
} from "@/lib/catalog";
import { getExhibitions } from "@/lib/exhibitions";
import { getReviews } from "@/lib/reviews";
import { getShowcaseVideos } from "@/lib/showcase";
import { getHeroSlides } from "@/lib/hero";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default async function Home() {
  const [products, exhibitions, reviews, showcaseVideos, heroSlides] = await Promise.all([
    getProducts(),
    getExhibitions(),
    getReviews(),
    getShowcaseVideos(),
    getHeroSlides(),
  ]);

  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }])} />

      {/* The carousel headings rotate, so the page keeps one stable h1. */}
      <h1 className="sr-only">
        Unique Boutique — handcrafted zardozi lehengas, sarees, suits and
        occasion wear from Kolkata
      </h1>

      {/* The carousel fills the first screen below the header. */}
      <div className="flex min-h-[calc(100svh-9.75rem)] flex-col lg:min-h-[calc(100svh-10.5rem)]">
        <BrandBookCarousel slides={heroSlides} />
      </div>
      <NewArrivals items={selectNewArrivals(products, 8)} />
      <ExclusiveCollection items={selectExclusive(products, 4)} />
      <ProductsOnSale
        items={selectOnSale(products, 4)}
        deadline={selectSaleDeadline(products)}
        festival={selectFestival(products)}
      />
      <PreBooking items={selectPreBooking(products, 4)} />
      <ProductShowcase videos={showcaseVideos} />
      <SocialLive />
      <InstaFeed />
      <Exhibitions upcoming={exhibitions.upcoming} past={exhibitions.past} />
      <CustomerReviews reviews={reviews} />
    </>
  );
}
