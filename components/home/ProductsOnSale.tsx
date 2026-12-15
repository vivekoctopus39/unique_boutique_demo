"use client";

import SectionHeading from "@/components/ui/SectionHeading";
import ProductCard from "@/components/product/ProductCard";
import SaleCountdownBanner from "@/components/sale/SaleCountdownBanner";
import type { FestivalSale, Product } from "@/types";

export default function ProductsOnSale({
  items,
  deadline,
  festival,
}: {
  items: Product[];
  deadline: string;
  festival?: FestivalSale;
}) {

  return (
    <section className="py-14 sm:py-16 lg:py-20" aria-label="Products on sale">
      <div className="ub-container">
        <SectionHeading
          eyebrow="Limited time"
          title={festival ? festival.name : "Products on Sale"}
          description={
            festival
              ? `${festival.discountPercent}% off these pieces until the timer runs out.`
              : "Handpicked pieces at their lowest price of the season — while stocks last."
          }
          align="center"
        />

        <div className="mt-8 sm:mt-10">
          <SaleCountdownBanner
            deadline={deadline}
            festival={festival}
            cta={{ href: "/sale", label: "Shop the sale" }}
          />
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-8 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {items.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              variant="sale"
              sizes="(max-width: 640px) 48vw, (max-width: 1024px) 31vw, 23vw"
            />
          ))}
        </div>
      </div>
    </section>
  );
}
