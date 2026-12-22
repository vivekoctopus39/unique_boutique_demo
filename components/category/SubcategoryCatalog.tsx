"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { PackageX, X } from "lucide-react";
import ProductCard from "@/components/product/ProductCard";
import SortBar from "./SortBar";
import FilterSidebar, { type FilterState } from "./FilterSidebar";
import { sortProducts } from "@/lib/sortProducts";
import { cn } from "@/lib/utils";
import type { Product, SortOption, Subcategory, SubcategoryOption } from "@/types";

/**
 * Sidebar-filtered grid for a category with sections (suits, saree,
 * indo western, lehenga). `subtypes` are that category's sections.
 */
export default function SubcategoryCatalog({
  products,
  subtypes,
}: {
  products: Product[];
  subtypes: SubcategoryOption[];
}) {
  const searchParams = useSearchParams();
  const typeParam = searchParams.get("type");

  const isSubtype = (value: string | null): value is Subcategory =>
    subtypes.some((type) => type.value === value);

  const bounds = useMemo(() => {
    const prices = products.map((p) => p.price);
    return {
      min: Math.floor(Math.min(...prices) / 100) * 100,
      max: Math.ceil(Math.max(...prices) / 100) * 100,
    };
  }, [products]);

  const [sort, setSort] = useState<SortOption>("featured");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [filters, setFilters] = useState<FilterState>(() => ({
    types: isSubtype(typeParam) ? [typeParam] : [],
    minPrice: bounds.min,
    maxPrice: bounds.max,
  }));
  const [lastTypeParam, setLastTypeParam] = useState(typeParam);

  /* Deep links from the mega menu (`/suits?type=kurtis`) preselect a category.
     Handled during render so a client-side nav applies the new filter in the
     same paint rather than flashing the previous result set. */
  if (typeParam !== lastTypeParam) {
    setLastTypeParam(typeParam);
    if (isSubtype(typeParam)) {
      setFilters((prev) => ({ ...prev, types: [typeParam] }));
    } else if (typeParam === null) {
      // "Shop all …" link: drop the section filter.
      setFilters((prev) => ({ ...prev, types: [] }));
    }
  }

  /* Keep the page behind the filter drawer from scrolling on touch devices. */
  useEffect(() => {
    if (!drawerOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [drawerOpen]);

  const counts = useMemo(() => {
    const tally: Partial<Record<Subcategory, number>> = Object.fromEntries(
      subtypes.map((type) => [type.value, 0]),
    );
    for (const product of products) {
      if (product.subcategory && product.subcategory in tally) {
        tally[product.subcategory]! += 1;
      }
    }
    return tally;
  }, [products, subtypes]);

  const filtered = useMemo(() => {
    const matched = products.filter((product) => {
      const typeOk =
        filters.types.length === 0 ||
        (product.subcategory ? filters.types.includes(product.subcategory) : false);
      const priceOk =
        product.price >= filters.minPrice && product.price <= filters.maxPrice;
      return typeOk && priceOk;
    });
    return sortProducts(matched, sort);
  }, [products, filters, sort]);

  const priceTouched =
    filters.minPrice !== bounds.min || filters.maxPrice !== bounds.max;
  const activeCount = filters.types.length + (priceTouched ? 1 : 0);

  const toggleType = (type: Subcategory) =>
    setFilters((prev) => ({
      ...prev,
      types: prev.types.includes(type)
        ? prev.types.filter((value) => value !== type)
        : [...prev.types, type],
    }));

  const changePrice = (next: { minPrice?: number; maxPrice?: number }) =>
    setFilters((prev) => ({ ...prev, ...next }));

  const clearAll = () =>
    setFilters({ types: [], minPrice: bounds.min, maxPrice: bounds.max });

  const sidebarProps = {
    subtypes,
    filters,
    bounds,
    counts,
    onToggleType: toggleType,
    onPriceChange: changePrice,
    onClearAll: clearAll,
    activeCount,
  };

  return (
    <div className="ub-container py-8 sm:py-10 lg:py-12">
      <div className="lg:grid lg:grid-cols-[260px_1fr] lg:gap-10 xl:grid-cols-[280px_1fr]">
        {/* ------------------------ Desktop sidebar ------------------------ */}
        <aside className="hidden lg:block">
          <div className="sticky top-32 max-h-[calc(100svh-9rem)] overflow-hidden rounded-xl border border-line p-4">
            <FilterSidebar {...sidebarProps} />
          </div>
        </aside>

        {/* --------------------------- Results ---------------------------- */}
        <div className="min-w-0">
          <SortBar
            sort={sort}
            onSortChange={setSort}
            resultCount={filtered.length}
            onOpenFilters={() => setDrawerOpen(true)}
            activeFilterCount={activeCount}
          />

          {/* Active filter chips */}
          {activeCount > 0 ? (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {filters.types.map((type) => {
                const label = subtypes.find((t) => t.value === type)?.label;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => toggleType(type)}
                    className="flex items-center gap-1.5 rounded-full bg-brand-pink-soft px-3 py-1.5 text-xs font-medium text-brand-pink capitalize transition-colors hover:bg-brand-pink hover:text-white"
                  >
                    {label}
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                );
              })}
              {priceTouched ? (
                <button
                  type="button"
                  onClick={() =>
                    changePrice({ minPrice: bounds.min, maxPrice: bounds.max })
                  }
                  className="flex items-center gap-1.5 rounded-full bg-brand-brown-soft px-3 py-1.5 text-xs font-medium text-brand-brown transition-colors hover:bg-brand-brown hover:text-white"
                >
                  Price filtered
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : null}
              <button
                type="button"
                onClick={clearAll}
                className="text-xs font-medium text-ink-muted underline-offset-4 transition-colors hover:text-brand-pink hover:underline"
              >
                Clear all
              </button>
            </div>
          ) : null}

          {filtered.length === 0 ? (
            <div className="mt-10 flex flex-col items-center gap-3 rounded-xl border border-dashed border-line py-16 text-center">
              <PackageX className="h-8 w-8 text-ink-subtle" aria-hidden="true" />
              <p className="font-display text-lg font-semibold text-ink">
                Nothing matches those filters
              </p>
              <p className="max-w-xs text-sm text-ink-muted">
                Try widening the price range or picking another category.
              </p>
              <button
                type="button"
                onClick={clearAll}
                className="mt-1 rounded-lg bg-brand-pink px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-pink-dark"
              >
                Clear all filters
              </button>
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
              {filtered.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  priority={index < 6}
                  sizes="(max-width: 640px) 48vw, (max-width: 1024px) 31vw, 26vw"
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* -------------------------- Mobile drawer -------------------------- */}
      {drawerOpen ? (
        <div className="fixed inset-0 z-95 lg:hidden" role="dialog" aria-modal="true">
          <button
            type="button"
            aria-label="Close filters"
            onClick={() => setDrawerOpen(false)}
            className="animate-fade-in absolute inset-0 cursor-default bg-brand-dark/55"
          />
          <div
            className={cn(
              "animate-slide-in-right relative ml-auto flex h-full w-[86%] max-w-sm flex-col bg-white p-4 shadow-2xl",
            )}
          >
            <FilterSidebar {...sidebarProps} onClose={() => setDrawerOpen(false)} />
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="mt-3 w-full rounded-lg bg-brand-pink px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-pink-dark"
            >
              Show {filtered.length} {filtered.length === 1 ? "product" : "products"}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
