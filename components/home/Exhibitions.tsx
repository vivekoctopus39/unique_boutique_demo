"use client";

import { useState } from "react";
import SectionHeading from "@/components/ui/SectionHeading";
import ExhibitionCard from "./ExhibitionCard";
import type { Exhibition } from "@/data/exhibitions";
import { cn } from "@/lib/utils";

type Tab = "upcoming" | "past";

/** Lists come from the database (admin Exhibitions page); status follows the dates. */
export default function Exhibitions({
  upcoming,
  past,
}: {
  upcoming: Exhibition[];
  past: Exhibition[];
}) {
  // With nothing scheduled, open on past shows instead of an empty tab.
  const [tab, setTab] = useState<Tab>(upcoming.length === 0 && past.length > 0 ? "past" : "upcoming");
  const shown = tab === "upcoming" ? upcoming : past;

  const tabs: { value: Tab; label: string; count: number }[] = [
    { value: "upcoming", label: "Upcoming Exhibitions", count: upcoming.length },
    { value: "past", label: "Past Exhibitions", count: past.length },
  ];

  return (
    <section
      id="exhibition"
      className="scroll-mt-28 py-14 sm:py-16 lg:scroll-mt-32 lg:py-20"
      aria-label="Exhibitions"
    >
      <div className="ub-container">
        <SectionHeading
          eyebrow="Meet us in person"
          title="Exhibitions"
          description="Pop-ups and trunk shows across India — come drape the pieces, meet the karigars and order made to measure on the spot."
          align="center"
        />

        {/* ------------------------------ Tabs ------------------------------ */}
        <div
          className="mx-auto mt-8 flex w-fit max-w-full items-center gap-1 overflow-x-auto rounded-full border border-line bg-white p-1 sm:mt-10"
          role="tablist"
          aria-label="Exhibition status"
        >
          {tabs.map((entry) => {
            const isActive = tab === entry.value;
            return (
              <button
                key={entry.value}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setTab(entry.value)}
                className={cn(
                  "flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold whitespace-nowrap transition-colors sm:px-6 sm:text-sm",
                  isActive
                    ? "bg-brand-pink text-white"
                    : "text-ink-muted hover:text-brand-pink",
                )}
              >
                {entry.label}
                <span
                  className={cn(
                    "grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[11px] font-bold tabular-nums",
                    isActive ? "bg-white/25 text-white" : "bg-cream text-ink-muted",
                  )}
                >
                  {entry.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* --------------------------- Card grid ---------------------------- */}
        {shown.length > 0 ? (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
            {shown.map((exhibition, index) => (
              <ExhibitionCard
                key={exhibition.id}
                exhibition={exhibition}
                priority={index < 3}
              />
            ))}
          </div>
        ) : (
          <div className="mt-8 rounded-xl border border-dashed border-line py-16 text-center">
            <p className="font-display text-lg font-semibold text-ink">
              Nothing here yet
            </p>
            <p className="mt-1 text-sm text-ink-muted">
              New dates are announced every month — follow us on Instagram to hear
              first.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
