"use client";

import { CalendarDays, Clock, MapPin } from "lucide-react";
import SmartImage from "@/components/ui/SmartImage";
import { WhatsApp } from "@/components/ui/BrandIcons";
import { useSiteSettings } from "@/context/SiteSettingsContext";
import { buildWhatsappLink } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";
import type { ExhibitionHighlight } from "@/lib/highlights";

function ExhibitionPromo({ exhibition }: { exhibition: ExhibitionHighlight }) {
  const site = useSiteSettings();
  const live = exhibition.status === "live";
  const dates =
    exhibition.startDate === exhibition.endDate
      ? exhibition.startDate
      : `${exhibition.startDate} – ${exhibition.endDate}`;

  return (
    <article className="flex h-full gap-4 rounded-2xl border border-brand-brown/15 bg-cream p-3 sm:p-4">
      <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-brand-brown-soft sm:h-28 sm:w-24">
        <SmartImage
          src={exhibition.image}
          alt={`${exhibition.city} exhibition`}
          sizes="96px"
          eager
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <p
          className={cn(
            "text-[10px] font-semibold tracking-[0.22em] uppercase",
            live ? "text-brand-pink" : "text-brand-brown",
          )}
        >
          Exhibition · {live ? "On now" : "Upcoming"}
        </p>
        <h3 className="mt-1 truncate font-sans text-base font-bold text-ink sm:text-lg">
          {exhibition.city}, {exhibition.state}
        </h3>
        <p className="mt-0.5 flex items-start gap-1 text-xs text-ink-muted sm:text-sm">
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="line-clamp-1">
            {exhibition.venue}
            {exhibition.area ? `, ${exhibition.area}` : ""}
          </span>
        </p>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-ink">
          <span className="flex items-center gap-1">
            <CalendarDays className="h-3.5 w-3.5 text-brand-pink" aria-hidden="true" />
            {dates}
          </span>
          {exhibition.timing ? (
            <span className="flex items-center gap-1 text-ink-subtle">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {exhibition.timing}
            </span>
          ) : null}
        </p>
        {exhibition.tagline ? (
          <p className="mt-1 line-clamp-1 text-xs leading-relaxed text-ink-muted sm:text-sm">{exhibition.tagline}</p>
        ) : null}

        <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-2 text-xs font-semibold sm:text-sm">
          <a
            href={buildWhatsappLink(
              site.whatsapp,
              `Hi Unique Boutique! I would like to know more about your exhibition at ${exhibition.venue}, ${exhibition.city} (${dates}).`,
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-brand-pink transition-colors hover:text-brand-pink-dark"
          >
            <WhatsApp className="h-4 w-4" aria-hidden="true" />
            Enquire
          </a>
          <a href="#exhibition" className="text-brand-brown underline decoration-brand-gold decoration-2 underline-offset-4 hover:text-brand-pink">
            All exhibitions
          </a>
        </div>
      </div>
    </article>
  );
}

/**
 * Exhibition promos above the search bar on the home page (admin → Exhibitions →
 * "Highlight at top of homepage"). The festival sale lives in the top announcement
 * bar instead. Renders nothing when no exhibition is highlighted.
 */
export default function HomeHighlights({ exhibitions }: { exhibitions: ExhibitionHighlight[] }) {
  if (exhibitions.length === 0) return null;

  return (
    <section aria-label="Exhibition highlights" className="bg-brand-blush/40 py-3 sm:py-4">
      <div className={cn("ub-container grid gap-3 sm:gap-4", exhibitions.length > 1 && "md:grid-cols-2")}>
        {exhibitions.map((exhibition) => (
          <ExhibitionPromo key={exhibition.id} exhibition={exhibition} />
        ))}
      </div>
    </section>
  );
}
