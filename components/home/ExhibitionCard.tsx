"use client";

import { Clock, MapPin } from "lucide-react";
import SmartImage from "@/components/ui/SmartImage";
import { WhatsApp } from "@/components/ui/BrandIcons";
import { useSiteSettings } from "@/context/SiteSettingsContext";
import { buildWhatsappLink } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";
import type { Exhibition } from "@/data/exhibitions";

export default function ExhibitionCard({
  exhibition,
  priority = false,
}: {
  exhibition: Exhibition;
  priority?: boolean;
}) {
  const isUpcoming = exhibition.status === "upcoming";
  const site = useSiteSettings();

  return (
    <article
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-xl border border-line bg-white transition-shadow duration-300",
        "hover:shadow-[0_18px_45px_-24px_rgba(107,50,49,0.55)]",
      )}
    >
      {/* ------------------------------ Media ------------------------------ */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-cream">
        <SmartImage
          src={exhibition.image}
          alt={`${exhibition.city}, ${exhibition.state} exhibition`}
          priority={priority}
          sizes="(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 31vw"
          className="group-hover:scale-105"
        />

        <div
          className="absolute inset-0 bg-gradient-to-t from-brand-dark/85 via-brand-dark/10 to-transparent"
          aria-hidden="true"
        />

        {/* Status badge */}
        <span
          className={cn(
            "absolute top-3 right-3 rounded-full px-2.5 py-1 text-[10px] font-bold tracking-[0.14em] uppercase",
            isUpcoming
              ? "bg-brand-pink text-white"
              : "bg-white/95 text-brand-brown",
          )}
        >
          {isUpcoming ? "Upcoming" : "Past"}
        </span>

        {/* Location strip over the image */}
        <p className="absolute inset-x-0 bottom-0 flex items-center gap-1.5 p-3 text-sm font-semibold text-white">
          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {exhibition.city} – {exhibition.state}
        </p>
      </div>

      {/* ------------------------------ Body ------------------------------- */}
      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-sans text-base font-bold text-ink sm:text-lg">
          {exhibition.city}, {exhibition.state}
        </h3>

        <p className="mt-1 text-sm leading-relaxed text-ink-muted">
          {exhibition.venue} ({exhibition.area})
        </p>

        <p className="mt-2.5 text-sm text-ink">
          <span className="font-semibold text-brand-pink">Date:</span>{" "}
          {exhibition.startDate} – {exhibition.endDate}
        </p>

        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-ink-subtle">
          <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {exhibition.timing}
        </p>

        <div className="mt-auto pt-4">
          {isUpcoming ? (
            <a
              href={buildWhatsappLink(
                site.whatsapp,
                `Hi Unique Boutique! I would like to know more about your exhibition at ${exhibition.venue}, ${exhibition.city} (${exhibition.startDate} – ${exhibition.endDate}).`,
              )}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Enquire on WhatsApp about the ${exhibition.city} exhibition`}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-brand-pink px-3 py-2.5 text-xs font-semibold text-brand-pink transition-colors hover:bg-brand-pink hover:text-white sm:text-sm"
            >
              <WhatsApp className="h-4 w-4" aria-hidden="true" />
              Enquire on WhatsApp
            </a>
          ) : (
            <p className="text-xs font-medium text-ink-subtle">
              This show has ended — thank you for visiting.
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
