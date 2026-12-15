"use client";

import { ArrowUpDown, ChevronDown, SlidersHorizontal } from "lucide-react";
import type { SortOption } from "@/types";
import { cn } from "@/lib/utils";

export const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "featured", label: "Featured" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "newest", label: "Newest" },
];

interface SortBarProps {
  sort: SortOption;
  onSortChange: (sort: SortOption) => void;
  resultCount: number;
  /** Renders the mobile "Filters" trigger — only used on /suits. */
  onOpenFilters?: () => void;
  activeFilterCount?: number;
  className?: string;
}

export default function SortBar({
  sort,
  onSortChange,
  resultCount,
  onOpenFilters,
  activeFilterCount = 0,
  className,
}: SortBarProps) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-3 border-b border-line pb-4",
        className,
      )}
    >
      <p className="text-xs text-ink-muted sm:text-sm">
        <span className="font-semibold text-ink">{resultCount}</span>{" "}
        {resultCount === 1 ? "product" : "products"}
      </p>

      <div className="flex items-center gap-2">
        {onOpenFilters ? (
          <button
            type="button"
            onClick={onOpenFilters}
            className="relative flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-xs font-semibold text-ink transition-colors hover:border-brand-pink hover:text-brand-pink sm:text-sm lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            Filters
            {activeFilterCount > 0 ? (
              <span className="grid h-4.5 min-w-4.5 place-items-center rounded-full bg-brand-pink px-1 text-[10px] font-bold text-white">
                {activeFilterCount}
              </span>
            ) : null}
          </button>
        ) : null}

        <div className="relative">
          <ArrowUpDown
            className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-ink-subtle"
            aria-hidden="true"
          />
          <select
            value={sort}
            onChange={(event) => onSortChange(event.target.value as SortOption)}
            aria-label="Sort products"
            className="appearance-none rounded-lg border border-line bg-white py-2 pr-9 pl-8.5 text-xs font-medium text-ink focus:border-brand-pink focus:outline-none sm:text-sm"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute top-1/2 right-2.5 h-4 w-4 -translate-y-1/2 text-ink-subtle"
            aria-hidden="true"
          />
        </div>
      </div>
    </div>
  );
}
