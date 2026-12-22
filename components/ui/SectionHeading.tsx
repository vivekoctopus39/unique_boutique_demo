import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  description?: string;
  ctaLabel?: string;
  ctaHref?: string;
  align?: "left" | "center";
  className?: string;
  /** Renders light-on-dark for use over dark section backgrounds. */
  invert?: boolean;
}

/** Small lotus, after the buti motifs woven into the sarees. Decorative only. */
function LotusMotif({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M20 1c4 5 5.5 9 5.5 12.5S23.5 20 20 22c-3.5-2-5.5-5-5.5-8.5S16 6 20 1Z" />
      <path d="M11 6.5c1.2 1 1.9 1.7 2.6 2.7-.7 5 .8 9 4 12.6C12 20.5 9 15 11 6.5Z" opacity=".75" />
      <path d="M29 6.5c-1.2 1-1.9 1.7-2.6 2.7.7 5-.8 9-4 12.6C28 20.5 31 15 29 6.5Z" opacity=".75" />
      <path d="M2 12.5c2.5-.5 5-.3 7 .5.6 3.5 2.4 6.3 5.2 8.5C8.5 22 4 18.5 2 12.5Z" opacity=".5" />
      <path d="M38 12.5c-2.5-.5-5-.3-7 .5-.6 3.5-2.4 6.3-5.2 8.5C31.5 22 36 18.5 38 12.5Z" opacity=".5" />
    </svg>
  );
}

export default function SectionHeading({
  eyebrow,
  title,
  description,
  ctaLabel,
  ctaHref,
  align = "center",
  className,
  invert = false,
}: SectionHeadingProps) {
  const centered = align === "center";

  // The last word carries the italic accent, so admin-entered titles (festival names)
  // get the same treatment. One-word titles stay plain.
  const split = title.trim().lastIndexOf(" ");
  const lead = split > 0 ? title.trim().slice(0, split) : title;
  const accent = split > 0 ? title.trim().slice(split + 1) : null;

  return (
    <div
      className={cn(
        // cn() only joins classes (no conflict resolution), so the centred and side-by-side
        // layouts must not both be applied — sm:flex-row would win and push a centred
        // heading to the left.
        centered
          ? "flex flex-col items-center gap-4"
          : "flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
    >
      <div className={cn("max-w-3xl", centered && "text-center")}>
        {eyebrow ? (
          <p
            className={cn(
              "text-[11px] font-semibold tracking-[0.28em] uppercase sm:text-xs",
              invert ? "text-brand-pink-soft" : "text-brand-pink",
            )}
          >
            {eyebrow}
          </p>
        ) : null}

        <h2
          className={cn(
            "mt-2.5 text-4xl leading-[1.08] font-semibold text-balance sm:text-5xl lg:text-6xl",
            invert ? "text-white" : "text-ink",
          )}
        >
          {lead}
          {accent ? (
            <>
              {" "}
              <em className={cn("font-medium italic", invert ? "text-brand-blush" : "text-brand-pink")}>
                {accent}
              </em>
            </>
          ) : null}
        </h2>

        {centered ? (
          <div className="mt-4 flex items-center justify-center gap-3 text-brand-gold sm:mt-5" aria-hidden="true">
            <span className="ub-heading-line h-px w-14 origin-right bg-linear-to-l from-brand-gold to-transparent sm:w-24" />
            <LotusMotif className="h-5 w-8 shrink-0" />
            <span className="ub-heading-line h-px w-14 origin-left bg-linear-to-r from-brand-gold to-transparent sm:w-24" />
          </div>
        ) : null}

        {description ? (
          <p
            className={cn(
              "mt-4 max-w-2xl text-sm leading-relaxed text-pretty sm:text-base",
              centered && "mx-auto",
              invert ? "text-white/70" : "text-ink-muted",
            )}
          >
            {description}
          </p>
        ) : null}
      </div>

      {ctaLabel && ctaHref ? (
        <Link
          href={ctaHref}
          className={cn(
            "group inline-flex shrink-0 items-center gap-2 text-sm font-semibold transition-colors",
            centered ? "self-center" : "self-start sm:self-auto",
            invert
              ? "text-white hover:text-brand-pink-soft"
              : "text-brand-brown hover:text-brand-pink",
          )}
        >
          {ctaLabel}
          <ArrowRight
            className="h-4 w-4 transition-transform group-hover:translate-x-1"
            aria-hidden="true"
          />
        </Link>
      ) : null}
    </div>
  );
}
