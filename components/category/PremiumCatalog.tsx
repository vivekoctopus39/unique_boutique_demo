"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight } from "lucide-react";
import ProductCard from "@/components/product/ProductCard";
import SortBar from "./SortBar";
import { PREMIUM_LINES } from "@/data/mockProducts";
import { sortProducts } from "@/lib/sortProducts";
import { cn } from "@/lib/utils";
import type { PremiumLine, Product, SortOption } from "@/types";

const isLine = (value: string | null): value is PremiumLine =>
  PREMIUM_LINES.some((line) => line.value === value);

/** Where each atelier line's ready-to-wear counterpart lives. */
const SHOP_LINKS: Record<PremiumLine, string> = {
  saree: "/saree",
  suits: "/suits",
  "indo-western": "/indo-western",
  lahanga: "/lahanga",
};

/**
 * The Premium Design Collection is the couture edition of the other four nav
 * sections, so it is browsed by line rather than as one undifferentiated grid.
 * `?line=` deep links from the mega menu land straight on a line.
 */
export default function PremiumCatalog({ products }: { products: Product[] }) {
  const searchParams = useSearchParams();
  const lineParam = searchParams.get("line");
  const active = isLine(lineParam) ? lineParam : null;

  const [sort, setSort] = useState<SortOption>("featured");

  const counts = useMemo(() => {
    const tally = Object.fromEntries(
      PREMIUM_LINES.map((line) => [line.value, 0]),
    ) as Record<PremiumLine, number>;
    for (const product of products) {
      if (product.premiumLine) tally[product.premiumLine] += 1;
    }
    return tally;
  }, [products]);

  const visible = useMemo(
    () =>
      sortProducts(
        active ? products.filter((p) => p.premiumLine === active) : products,
        sort,
      ),
    [products, active, sort],
  );

  /* Unfiltered, the collection reads as four editions stacked one after the
     other; filtered, it collapses to a single grid. */
  const sections = useMemo(
    () =>
      active
        ? []
        : PREMIUM_LINES.map((line) => ({
            ...line,
            items: visible.filter((p) => p.premiumLine === line.value),
          })).filter((section) => section.items.length > 0),
    [active, visible],
  );

  return (
    <div className="ub-container py-8 sm:py-10 lg:py-12">
      {/* ----------------------------- Line tabs ----------------------------- */}
      <nav aria-label="Atelier lines" className="ub-rail gap-2 sm:flex-wrap">
        <Link
          href="/premium-design-collection"
          scroll={false}
          className={cn(
            "shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition-colors",
            active === null
              ? "border-brand-pink bg-brand-pink text-white"
              : "border-line text-ink-muted hover:border-brand-pink/40 hover:text-brand-pink",
          )}
        >
          All couture
          <span className="ml-1.5 text-xs opacity-70">{products.length}</span>
        </Link>

        {PREMIUM_LINES.map((line) => (
          <Link
            key={line.value}
            href={`/premium-design-collection?line=${line.value}`}
            scroll={false}
            className={cn(
              "shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition-colors",
              active === line.value
                ? "border-brand-pink bg-brand-pink text-white"
                : "border-line text-ink-muted hover:border-brand-pink/40 hover:text-brand-pink",
            )}
          >
            {line.label}
            <span className="ml-1.5 text-xs opacity-70">
              {counts[line.value]}
            </span>
          </Link>
        ))}
      </nav>

      <div className="mt-6">
        <SortBar sort={sort} onSortChange={setSort} resultCount={visible.length} />
      </div>

      {active ? (
        <>
          <LineIntro line={active} />
          <ProductGrid products={visible} />
        </>
      ) : (
        <div className="mt-8 space-y-12">
          {sections.map((section) => (
            <section key={section.value} aria-labelledby={`line-${section.value}`}>
              <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-3">
                <div>
                  <h2
                    id={`line-${section.value}`}
                    className="font-display text-xl font-semibold text-ink sm:text-2xl"
                  >
                    {section.label}
                  </h2>
                  <p className="mt-1 text-sm text-ink-muted">{section.blurb}</p>
                </div>
                <Link
                  href={`/premium-design-collection?line=${section.value}`}
                  scroll={false}
                  className="group/all inline-flex items-center gap-1.5 text-sm font-semibold text-brand-brown transition-colors hover:text-brand-pink"
                >
                  View all {section.items.length}
                  <ArrowRight
                    className="h-4 w-4 transition-transform group-hover/all:translate-x-1"
                    aria-hidden="true"
                  />
                </Link>
              </div>
              <ProductGrid products={section.items} />
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

/** Context strip shown once a single line is selected. */
function LineIntro({ line }: { line: PremiumLine }) {
  const meta = PREMIUM_LINES.find((entry) => entry.value === line);
  if (!meta) return null;

  return (
    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-cream/60 px-4 py-3">
      <p className="text-sm text-ink-muted">
        <span className="font-semibold text-ink">{meta.label}</span> — {meta.blurb}
      </p>
      <Link
        href={SHOP_LINKS[line]}
        className="text-sm font-semibold text-brand-brown underline-offset-4 transition-colors hover:text-brand-pink hover:underline"
      >
        Shop the ready-to-wear edit
      </Link>
    </div>
  );
}

function ProductGrid({ products }: { products: Product[] }) {
  return (
    <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
      {products.map((product, index) => (
        <ProductCard
          key={product.id}
          product={product}
          priority={index < 8}
          variant={product.isExclusive ? "luxury" : "default"}
          sizes="(max-width: 640px) 48vw, (max-width: 1024px) 31vw, 23vw"
        />
      ))}
    </div>
  );
}
