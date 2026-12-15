import Link from "next/link";
import { ChevronRight, Home } from "lucide-react";
import SmartImage from "@/components/ui/SmartImage";
import type { CategoryMeta } from "@/data/categories";

export function Breadcrumbs({ title }: { title: string }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-1 text-xs text-white/70 sm:text-sm">
        <li>
          <Link
            href="/"
            className="flex items-center gap-1.5 transition-colors hover:text-white"
          >
            <Home className="h-3.5 w-3.5" aria-hidden="true" />
            Home
          </Link>
        </li>
        <li aria-hidden="true">
          <ChevronRight className="h-3.5 w-3.5" />
        </li>
        <li aria-current="page" className="font-medium text-white">
          {title}
        </li>
      </ol>
    </nav>
  );
}

export default function CategoryBanner({
  meta,
  count,
}: {
  meta: CategoryMeta;
  count: number;
}) {
  return (
    <section
      className="relative overflow-hidden bg-brand-dark"
      aria-label={`${meta.title} banner`}
    >
      <div className="absolute inset-0">
        <SmartImage
          src={meta.banner}
          alt={meta.title}
          priority
          sizes="100vw"
          className="opacity-50"
        />
      </div>
      <div
        className="absolute inset-0 bg-gradient-to-r from-brand-dark via-brand-dark/85 to-brand-dark/45"
        aria-hidden="true"
      />

      <div className="ub-container relative py-10 sm:py-14 lg:py-16">
        <Breadcrumbs title={meta.title} />

        <p className="mt-5 text-[11px] font-semibold tracking-[0.28em] text-brand-pink uppercase sm:text-xs">
          {meta.eyebrow}
        </p>
        <h1 className="mt-2 text-3xl leading-tight font-semibold text-white text-balance sm:text-4xl lg:text-5xl">
          {meta.title}
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/70 sm:text-base">
          {meta.description}
        </p>
        <p className="mt-4 text-xs font-medium text-white/55 sm:text-sm">
          {count} {count === 1 ? "piece" : "pieces"} available
        </p>
      </div>
    </section>
  );
}
