"use client";

import { useMemo, useState } from "react";
import ProductCard from "@/components/product/ProductCard";
import SortBar from "./SortBar";
import { sortProducts } from "@/lib/sortProducts";
import type { Product, SortOption } from "@/types";

/** Full-width grid with a top sorting bar — used by every category except /suits. */
export default function CategoryGrid({ products }: { products: Product[] }) {
  const [sort, setSort] = useState<SortOption>("featured");
  const items = useMemo(() => sortProducts(products, sort), [products, sort]);

  return (
    <div className="ub-container py-8 sm:py-10 lg:py-12">
      <SortBar sort={sort} onSortChange={setSort} resultCount={items.length} />

      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
        {items.map((product, index) => (
          <ProductCard
            key={product.id}
            product={product}
            priority={index < 8}
            variant={product.isExclusive ? "luxury" : "default"}
            sizes="(max-width: 640px) 48vw, (max-width: 1024px) 31vw, 23vw"
          />
        ))}
      </div>
    </div>
  );
}
