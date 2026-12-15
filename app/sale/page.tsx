import type { Metadata } from "next";
import Link from "next/link";
import CategoryGrid from "@/components/category/CategoryGrid";
import SaleCountdownBanner from "@/components/sale/SaleCountdownBanner";
import JsonLd from "@/components/ui/JsonLd";
import { getProducts, selectFestival, selectOnSale } from "@/lib/catalog";
import { breadcrumbJsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Festival Sale",
  description:
    "Every piece in the running festival sale, at its sale price until the timer runs out.",
  alternates: { canonical: "/sale" },
};

/**
 * The "Shop the sale" destination: only the products the admin put in the running
 * festival sale (admin → Festival Sales), and nothing else.
 */
export default async function SalePage() {
  const products = await getProducts();
  const festival = selectFestival(products);
  const items = selectOnSale(products, products.length);

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: festival?.name ?? "Sale", path: "/sale" },
        ])}
      />

      <section className="ub-container pt-8 sm:pt-10">
        <h1 className="font-serif text-2xl leading-tight text-ink sm:text-3xl lg:text-4xl">
          {festival?.name ?? "Products on Sale"}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-ink-muted sm:text-base">
          {festival
            ? `${festival.discountPercent}% off these ${items.length} ${items.length === 1 ? "piece" : "pieces"} until the sale ends.`
            : "Handpicked pieces at their lowest price of the season — while stocks last."}
        </p>

        {festival ? (
          <div className="mt-6 sm:mt-8">
            <SaleCountdownBanner deadline={festival.endsAt} festival={festival} />
          </div>
        ) : null}
      </section>

      {items.length ? (
        <CategoryGrid products={items} />
      ) : (
        <div className="ub-container py-16 text-center sm:py-20">
          <p className="text-base font-semibold text-ink">No sale is running right now.</p>
          <p className="mt-2 text-sm text-ink-muted">
            Our next festival sale is never far away — browse the collection meanwhile.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center justify-center rounded-full bg-brand-pink px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-pink-dark"
          >
            Back to home
          </Link>
        </div>
      )}
    </>
  );
}
