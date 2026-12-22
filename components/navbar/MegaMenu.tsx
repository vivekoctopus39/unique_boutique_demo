"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight, BadgeCheck, Ruler, Truck } from "lucide-react";
import SmartImage from "@/components/ui/SmartImage";
import { cn } from "@/lib/utils";
import type { NavItem } from "@/types";

const promises = [
  { Icon: Truck, label: "Free shipping over ₹4,999" },
  { Icon: Ruler, label: "Made-to-measure available" },
  { Icon: BadgeCheck, label: "Handcrafted in Kolkata" },
];

/** Flyout panel shown when a top-level nav item is hovered or focused. */
export default function MegaMenu({
  item,
  onNavigate,
}: {
  item: NavItem;
  onNavigate: () => void;
}) {
  return (
    <div className="animate-fade-up ub-container">
      <div className="overflow-hidden rounded-b-2xl border-x border-b border-line bg-white shadow-[0_32px_70px_-34px_rgba(26,26,26,0.5)]">
        <div className="grid gap-6 p-6 lg:grid-cols-[minmax(230px,280px)_1fr] lg:gap-10 lg:p-8">
          {/* --------------------------- Text column --------------------------- */}
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span
                className="h-1.5 w-1.5 rotate-45 bg-brand-pink"
                aria-hidden="true"
              />
              <p className="text-[11px] font-semibold tracking-[0.24em] text-brand-pink uppercase">
                {item.label}
              </p>
            </div>

            {item.tagline ? (
              <p className="mt-3 font-display text-lg leading-snug font-medium text-ink">
                {item.tagline}
              </p>
            ) : null}

            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              {item.blurb}
            </p>

            <ul className="mt-5 space-y-0.5">
              {item.highlights.map((highlight) => (
                <li key={highlight.label}>
                  <Link
                    href={highlight.href}
                    onClick={onNavigate}
                    className="group/link flex items-center gap-2.5 rounded-lg px-2 py-2 text-sm font-medium text-ink transition-colors hover:bg-cream hover:text-brand-pink"
                  >
                    {/* Rule that draws itself in on hover */}
                    <span
                      className="h-px w-0 bg-brand-pink transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/link:w-4"
                      aria-hidden="true"
                    />
                    <span className="flex-1">{highlight.label}</span>
                    <ArrowUpRight
                      className="h-3.5 w-3.5 shrink-0 text-ink-subtle opacity-0 transition-all duration-200 group-hover/link:opacity-100 group-hover/link:text-brand-pink"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              ))}
            </ul>

            <Link
              href={item.href}
              onClick={onNavigate}
              className="group/all mt-auto inline-flex items-center gap-2 pt-5 text-sm font-semibold text-brand-brown transition-colors hover:text-brand-pink"
            >
              Shop all {item.label}
              <ArrowRight
                className="h-4 w-4 transition-transform group-hover/all:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </div>

          {/* -------------------------- Preview cards -------------------------- */}
          <div
            className={cn(
              "grid gap-4",
              // Sections with a fourth edit (the atelier lines) get a tighter grid.
              item.previews.length > 3 ? "grid-cols-4" : "grid-cols-3",
            )}
          >
            {item.previews.map((preview, index) => (
              <Link
                // Product names can repeat, so the position keeps keys unique.
                key={`${index}-${preview.label}`}
                href={preview.href}
                onClick={onNavigate}
                className={cn(
                  // The grid stretches each card to the text column's height, so the photo
                  // fills the whole card (no blank strip) and the name sits on its dark fade.
                  "group/card relative min-h-[300px] overflow-hidden rounded-xl bg-cream ring-1 ring-line transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                  "hover:-translate-y-1 hover:shadow-[0_18px_36px_-20px_rgba(107,50,49,0.6)] hover:ring-brand-pink/40",
                )}
              >
                <div className="absolute inset-0">
                  <SmartImage
                    src={preview.image}
                    alt={preview.label}
                    sizes="(max-width: 1280px) 22vw, 280px"
                    // Keep faces and necklines in view when the photo is cropped.
                    className="object-top group-hover/card:scale-105"
                  />
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-brand-dark/85 via-brand-dark/20 via-35% to-transparent"
                    aria-hidden="true"
                  />

                  {index === 0 ? (
                    <span className="absolute top-2.5 left-2.5 rounded-full bg-white/95 px-2 py-0.5 text-[9px] font-bold tracking-[0.14em] text-brand-pink uppercase">
                      Editor&apos;s pick
                    </span>
                  ) : null}
                </div>

                <div className="absolute inset-x-0 bottom-0 p-3">
                  <p className="line-clamp-2 text-sm leading-snug font-semibold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]">
                    {preview.label}
                  </p>
                  <span className="mt-1.5 inline-flex translate-y-1 items-center gap-1 rounded-full bg-brand-pink px-2.5 py-1 text-[10px] font-semibold text-white opacity-0 transition-all duration-300 group-hover/card:translate-y-0 group-hover/card:opacity-100">
                    Shop now
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* ---------------------------- Promise strip ---------------------------- */}
        <ul className="flex items-center justify-center gap-8 border-t border-line bg-cream/70 px-6 py-3">
          {promises.map(({ Icon, label }) => (
            <li
              key={label}
              className="flex items-center gap-2 text-xs font-medium text-ink-muted"
            >
              <Icon className="h-4 w-4 shrink-0 text-brand-pink" aria-hidden="true" />
              {label}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
