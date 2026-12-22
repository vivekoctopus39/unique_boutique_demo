import type { Metadata } from "next";
import Link from "next/link";
import CategoryGrid from "@/components/category/CategoryGrid";
import JsonLd from "@/components/ui/JsonLd";
import { getProducts, selectNewArrivals } from "@/lib/catalog";
import { breadcrumbJsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: "New Arrivals",
  description:
    "Every new arrival at Unique Boutique — the latest sarees, lehengas, suits and occasion wear, newest first.",
  alternates: { canonical: "/new-arrivals" },
};

/** "View all new in" from the home page: every product marked as a new arrival in the admin. */
export default async function NewArrivalsPage() {
  const products = await getProducts();
  const items = selectNewArrivals(products, products.length);

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "New Arrivals", path: "/new-arrivals" },
        ])}
      />

      <section className="ub-container pt-8 sm:pt-10">
        <h1 className="font-serif text-2xl leading-tight text-ink sm:text-3xl lg:text-4xl">New Arrivals</h1>
        <p className="mt-2 max-w-2xl text-sm text-ink-muted sm:text-base">
          Fresh off the loom and out of the atelier — the newest additions to the Unique Boutique wardrobe.
        </p>
      </section>

      {items.length ? (
        <CategoryGrid products={items} />
      ) : (
        <div className="ub-container py-16 text-center sm:py-20">
          <p className="text-base font-semibold text-ink">New pieces are on their way.</p>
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
