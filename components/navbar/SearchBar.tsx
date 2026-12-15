"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Search, X } from "lucide-react";
import SmartImage from "@/components/ui/SmartImage";
import { formatINR, cn } from "@/lib/utils";
import type { Product } from "@/types";

const SUGGESTIONS = ["Chikankari", "Banarasi", "Co-ord set", "Bridal lehenga"];

interface SearchBarProps {
  className?: string;
  /** Mobile drawer renders results inline rather than in a floating panel. */
  inline?: boolean;
  autoFocus?: boolean;
  onNavigate?: () => void;
}

export default function SearchBar({
  className,
  inline = false,
  autoFocus = false,
  onNavigate,
}: SearchBarProps) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [found, setFound] = useState<Product[]>([]);
  const term = query.trim();
  const results = term.length >= 2 ? found : [];

  /* Debounced catalogue search against the database. */
  useEffect(() => {
    if (term.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetch(`/api/products/search?q=${encodeURIComponent(term)}`, {
        signal: controller.signal,
      })
        .then((res) => (res.ok ? res.json() : { products: [] }))
        .then((data) => setFound(data.products ?? []))
        .catch(() => {});
    }, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [term]);

  useEffect(() => {
    if (inline) return;
    const onClickOutside = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [inline]);

  const showPanel = (inline || open) && query.trim().length > 0;

  const reset = () => {
    setQuery("");
    inputRef.current?.focus();
  };

  return (
    <div ref={containerRef} className={cn("relative w-full", className)}>
      <div className="relative">
        <Search
          className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-subtle"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          type="search"
          value={query}
          autoFocus={autoFocus}
          onChange={(event) => setQuery(event.target.value)}
          onFocus={() => setOpen(true)}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setQuery("");
              setOpen(false);
            }
          }}
          placeholder="Search sarees, suits, lehengas…"
          aria-label="Search products"
          className="w-full rounded-full border border-line bg-cream py-2.5 pr-10 pl-10 text-sm text-ink placeholder:text-ink-subtle focus:border-brand-pink focus:bg-white focus:outline-none [&::-webkit-search-cancel-button]:hidden"
        />
        {query ? (
          <button
            type="button"
            onClick={reset}
            aria-label="Clear search"
            className="absolute top-1/2 right-2.5 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-ink-subtle transition-colors hover:bg-white hover:text-brand-pink"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {showPanel ? (
        <div
          className={cn(
            "z-50 overflow-hidden rounded-xl border border-line bg-white",
            inline ? "mt-3" : "animate-fade-up absolute top-full right-0 left-0 mt-2 shadow-xl",
          )}
        >
          {results.length === 0 ? (
            <div className="p-4">
              <p className="text-sm text-ink-muted">
                No matches for{" "}
                <span className="font-semibold text-ink">“{query}”</span>
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {SUGGESTIONS.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setQuery(term)}
                    className="rounded-full border border-line px-3 py-1 text-xs text-ink-muted transition-colors hover:border-brand-pink hover:text-brand-pink"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <ul className="max-h-[60vh] divide-y divide-line overflow-y-auto">
              {results.map((product) => (
                <li key={product.id}>
                  <Link
                    href={`/${product.category}`}
                    onClick={() => {
                      setOpen(false);
                      onNavigate?.();
                    }}
                    className="flex items-center gap-3 p-3 transition-colors hover:bg-cream"
                  >
                    <div className="relative h-14 w-12 shrink-0 overflow-hidden rounded-md bg-cream">
                      <SmartImage
                        src={product.image}
                        alt={product.title}
                        sizes="48px"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-1 text-sm font-medium text-ink">
                        {product.title}
                      </p>
                      <p className="text-xs text-ink-subtle">{product.fabric}</p>
                    </div>
                    <span className="text-sm font-semibold text-brand-pink">
                      {formatINR(product.price)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
