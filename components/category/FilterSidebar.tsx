"use client";

import { RotateCcw, X } from "lucide-react";
import { cn, formatINR } from "@/lib/utils";
import type { Subcategory, SubcategoryOption } from "@/types";

export interface FilterState {
  types: Subcategory[];
  maxPrice: number;
  minPrice: number;
}

interface FilterSidebarProps {
  subtypes: SubcategoryOption[];
  filters: FilterState;
  bounds: { min: number; max: number };
  counts: Partial<Record<Subcategory, number>>;
  onToggleType: (type: Subcategory) => void;
  onPriceChange: (next: { minPrice?: number; maxPrice?: number }) => void;
  onClearAll: () => void;
  activeCount: number;
  /** Present when rendered inside the mobile drawer. */
  onClose?: () => void;
}

export default function FilterSidebar({
  subtypes,
  filters,
  bounds,
  counts,
  onToggleType,
  onPriceChange,
  onClearAll,
  activeCount,
  onClose,
}: FilterSidebarProps) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
        <h2 className="text-sm font-semibold tracking-wide text-ink uppercase">
          Filters
          {activeCount > 0 ? (
            <span className="ml-2 rounded-full bg-brand-pink px-2 py-0.5 text-[10px] font-bold text-white">
              {activeCount}
            </span>
          ) : null}
        </h2>

        <div className="flex items-center gap-1">
          {activeCount > 0 ? (
            <button
              type="button"
              onClick={onClearAll}
              className="flex items-center gap-1.5 text-xs font-medium text-brand-brown transition-colors hover:text-brand-pink"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Clear all
            </button>
          ) : null}
          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close filters"
              className="grid h-9 w-9 place-items-center rounded-full text-ink-muted transition-colors hover:bg-cream hover:text-brand-pink lg:hidden"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* --------------------------- Category --------------------------- */}
        <fieldset className="border-b border-line py-5">
          <legend className="mb-3 text-xs font-semibold tracking-[0.16em] text-ink uppercase">
            Category
          </legend>
          <ul className="space-y-1">
            {subtypes.map((type) => {
              const checked = filters.types.includes(type.value);
              return (
                <li key={type.value}>
                  <label
                    className={cn(
                      "flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2.5 text-sm transition-colors hover:bg-cream",
                      checked ? "text-brand-pink" : "text-ink",
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggleType(type.value)}
                      className="peer sr-only"
                    />
                    <span
                      className={cn(
                        "grid h-4.5 w-4.5 shrink-0 place-items-center rounded border transition-colors",
                        checked
                          ? "border-brand-pink bg-brand-pink"
                          : "border-line bg-white",
                      )}
                      aria-hidden="true"
                    >
                      {checked ? (
                        <svg
                          viewBox="0 0 12 12"
                          className="h-3 w-3 text-white"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M2 6.5 4.8 9 10 3.5" />
                        </svg>
                      ) : null}
                    </span>
                    <span className="flex-1 font-medium capitalize">{type.label}</span>
                    <span className="text-xs text-ink-subtle tabular-nums">
                      {counts[type.value] ?? 0}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </fieldset>

        {/* ---------------------------- Price ----------------------------- */}
        <fieldset className="py-5">
          <legend className="mb-3 text-xs font-semibold tracking-[0.16em] text-ink uppercase">
            Price range
          </legend>

          <div className="mb-4 flex items-center justify-between text-sm">
            <span className="rounded-md bg-cream px-2.5 py-1 font-semibold text-ink tabular-nums">
              {formatINR(filters.minPrice)}
            </span>
            <span className="text-ink-subtle">to</span>
            <span className="rounded-md bg-cream px-2.5 py-1 font-semibold text-ink tabular-nums">
              {formatINR(filters.maxPrice)}
            </span>
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="filter-min-price"
                className="mb-1.5 block text-xs text-ink-muted"
              >
                Minimum
              </label>
              <input
                id="filter-min-price"
                type="range"
                min={bounds.min}
                max={bounds.max}
                step={100}
                value={filters.minPrice}
                onChange={(event) =>
                  onPriceChange({
                    minPrice: Math.min(Number(event.target.value), filters.maxPrice - 100),
                  })
                }
                className="w-full accent-brand-pink"
              />
            </div>
            <div>
              <label
                htmlFor="filter-max-price"
                className="mb-1.5 block text-xs text-ink-muted"
              >
                Maximum
              </label>
              <input
                id="filter-max-price"
                type="range"
                min={bounds.min}
                max={bounds.max}
                step={100}
                value={filters.maxPrice}
                onChange={(event) =>
                  onPriceChange({
                    maxPrice: Math.max(Number(event.target.value), filters.minPrice + 100),
                  })
                }
                className="w-full accent-brand-pink"
              />
            </div>
          </div>
        </fieldset>
      </div>
    </div>
  );
}
