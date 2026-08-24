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

  return (
    <div
      className={cn(
        "flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
        centered && "sm:flex-col sm:items-center",
        className,
      )}
    >
      <div className={cn("max-w-2xl", centered && "text-center")}>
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
            "mt-2 text-2xl leading-tight font-semibold text-balance sm:text-3xl lg:text-4xl",
            invert ? "text-white" : "text-ink",
          )}
        >
          {title}
        </h2>

        {centered ? (
          <div className="ub-rule mx-auto mt-4 w-24" aria-hidden="true" />
        ) : null}

        {description ? (
          <p
            className={cn(
              "mt-3 text-sm leading-relaxed sm:text-base",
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
            "group inline-flex shrink-0 items-center gap-2 self-start text-sm font-semibold transition-colors sm:self-auto",
            centered && "sm:self-center",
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
