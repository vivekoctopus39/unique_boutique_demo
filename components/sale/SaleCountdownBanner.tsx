"use client";

import Link from "next/link";
import { ArrowRight, Flame, Timer } from "lucide-react";
import type { FestivalSale } from "@/types";
import { splitSeconds, useSecondsRemaining } from "@/lib/useCountdown";

/**
 * The pink sale banner with a live countdown — on the homepage section and on /sale.
 * `festival` names the running festival sale; without one it falls back to generic copy.
 */
export default function SaleCountdownBanner({
  deadline,
  festival,
  cta,
}: {
  deadline: string;
  festival?: FestivalSale;
  /** Omit to render the banner without a call to action (e.g. on the sale page itself). */
  cta?: { href: string; label: string };
}) {
  /* `null` until hydration, so the server and client render identical markup. */
  const secondsLeft = useSecondsRemaining(deadline);
  const left = secondsLeft === null ? null : splitSeconds(secondsLeft);

  const units: { label: string; value: number }[] = [
    { label: "Days", value: left?.days ?? 0 },
    { label: "Hrs", value: left?.hours ?? 0 },
    { label: "Min", value: left?.minutes ?? 0 },
    { label: "Sec", value: left?.seconds ?? 0 },
  ];

  return (
    <div className="flex flex-col gap-5 rounded-2xl bg-brand-pink px-5 py-6 text-white sm:px-8 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
      <div className="max-w-md">
        <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold tracking-[0.2em] uppercase">
          <Flame className="h-3.5 w-3.5" aria-hidden="true" />
          {festival ? `${festival.name} Live` : "Festive Sale Live"}
        </span>
        <h3 className="mt-3 text-xl leading-tight font-semibold text-white sm:text-2xl">
          {festival
            ? `Flat ${festival.discountPercent}% off on select pieces`
            : "Up to 30% off on select weaves"}
        </h3>
        <p className="mt-2 text-sm text-white/80">
          Prices go back up the moment the timer runs out.
        </p>
      </div>

      <div className="flex items-center gap-3 sm:gap-4">
        <Timer className="hidden h-6 w-6 shrink-0 text-white/70 sm:block" aria-hidden="true" />
        <div
          className="flex gap-2 sm:gap-3"
          role="timer"
          aria-live="off"
          aria-label="Time remaining in this sale"
        >
          {units.map((unit) => (
            <div
              key={unit.label}
              className="min-w-[58px] rounded-xl bg-white/15 px-2.5 py-2.5 text-center backdrop-blur-sm sm:min-w-[68px] sm:px-3"
            >
              <p className="text-xl font-bold tabular-nums sm:text-2xl">
                {left === null ? "--" : String(unit.value).padStart(2, "0")}
              </p>
              <p className="mt-0.5 text-[10px] font-medium tracking-[0.14em] text-white/75 uppercase">
                {unit.label}
              </p>
            </div>
          ))}
        </div>
      </div>

      {cta ? (
        <Link
          href={cta.href}
          className="group inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-brand-pink transition-colors hover:bg-brand-dark hover:text-white"
        >
          {cta.label}
          <ArrowRight
            className="h-4 w-4 transition-transform group-hover:translate-x-1"
            aria-hidden="true"
          />
        </Link>
      ) : null}
    </div>
  );
}
