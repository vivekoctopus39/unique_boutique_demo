"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarClock, MapPin, Sparkles, Tag, Truck } from "lucide-react";
import SmartImage from "@/components/ui/SmartImage";
import { useSecondsRemaining } from "@/lib/useCountdown";
import type { AnnouncementItem, Announcements } from "@/lib/announcements";

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

function compactTime(total: number) {
  const d = Math.floor(total / 86_400);
  const h = Math.floor((total / 3_600) % 24);
  const m = Math.floor((total / 60) % 60);
  const s = Math.floor(total % 60);
  return d > 0 ? `${d}d ${h}h ${m}m` : `${h}h ${String(m).padStart(2, "0")}m ${String(s).padStart(2, "0")}s`;
}

const linkCls =
  "inline-flex shrink-0 items-center gap-1 font-semibold text-brand-pink-soft underline-offset-4 hover:text-white hover:underline";

function SaleMessage({ item }: { item: Extract<AnnouncementItem, { kind: "sale" }> }) {
  const router = useRouter();
  const live = item.status === "live";
  const seconds = useSecondsRemaining(live ? item.endsAt : item.startsAt);

  // When the sale starts or ends, reload the server data so the bar moves on.
  useEffect(() => {
    if (seconds !== 0) return;
    const timer = setTimeout(() => router.refresh(), 1500);
    return () => clearTimeout(timer);
  }, [seconds, router]);

  return (
    <>
      <Tag className="h-3.5 w-3.5 shrink-0 text-brand-gold" aria-hidden="true" />
      <span>
        <strong className="font-semibold">{item.name}</strong>
        <span className="text-brand-gold"> · {item.discountPercent}% off</span>
        {item.tagline ? <span className="hidden md:inline"> · {item.tagline}</span> : null}
        {seconds !== null ? (
          <span className="text-white/75 tabular-nums">
            {" "}· {live ? "ends in" : "starts in"} {compactTime(seconds)}
          </span>
        ) : null}
      </span>
      {live ? (
        <Link href="/sale" className={linkCls}>
          Shop the sale
        </Link>
      ) : null}
    </>
  );
}

function Message({ item }: { item: AnnouncementItem }) {
  switch (item.kind) {
    case "sale":
      return <SaleMessage item={item} />;
    case "shipping":
      return (
        <>
          <Truck className="h-3.5 w-3.5 shrink-0 text-brand-pink" aria-hidden="true" />
          <span>
            {item.threshold > 0
              ? `Free shipping across India on orders above ${inr.format(item.threshold)}`
              : "Free shipping across India on every order"}
          </span>
        </>
      );
    case "message":
      return (
        <>
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-brand-pink" aria-hidden="true" />
          <span>{item.text}</span>
        </>
      );
    case "exhibition":
      return (
        <>
          <MapPin className="h-3.5 w-3.5 shrink-0 text-brand-gold" aria-hidden="true" />
          <span>
            <span className="font-semibold text-brand-gold">
              Exhibition {item.status === "live" ? "on now" : "coming up"}
            </span>{" "}
            · <strong className="font-semibold">{item.city}, {item.state}</strong> · {item.venue} ·{" "}
            {item.startDate === item.endDate ? item.startDate : `${item.startDate} – ${item.endDate}`}
            {item.timing ? ` · ${item.timing}` : ""}
            {item.tagline ? ` · ${item.tagline}` : ""}
          </span>
          <Link href="/#exhibition" className={linkCls}>
            View details
          </Link>
        </>
      );
    case "prebooking":
      return (
        <>
          <CalendarClock className="h-3.5 w-3.5 shrink-0 text-brand-gold" aria-hidden="true" />
          <span>
            <span className="font-semibold text-brand-gold">Pre-booking available</span> · reserve your piece from{" "}
            {inr.format(item.fromAmount)}
          </span>
          <Link href="/#pre-booking" className={linkCls}>
            Pre-book now
          </Link>
        </>
      );
    case "new-arrival":
      return (
        <>
          <span className="relative h-5 w-5 shrink-0 overflow-hidden rounded-full bg-white/10">
            <SmartImage src={item.image} alt="" width={20} height={20} className="h-5 w-5" />
          </span>
          <span>
            <span className="font-semibold text-brand-gold">New arrival</span> · {item.title}
          </span>
          <Link href={`/${item.category}`} className={linkCls}>
            Shop now
          </Link>
        </>
      );
  }
}

function Strip({ items, copy }: { items: AnnouncementItem[]; copy: boolean }) {
  return (
    <ul
      className="flex shrink-0 items-center"
      // The second copy only exists so the loop is seamless; readers and keyboards skip it.
      aria-hidden={copy || undefined}
      inert={copy || undefined}
    >
      {items.map((item) => (
        <li key={item.id} className="flex shrink-0 items-center gap-2 whitespace-nowrap pr-10">
          <Message item={item} />
          <span className="ml-8 h-1 w-1 rounded-full bg-brand-gold/70" aria-hidden="true" />
        </li>
      ))}
    </ul>
  );
}

/**
 * The dark strip above the logo, scrolling right-to-left like a marquee. Everything
 * here is managed in the admin (Settings → Top announcement bar, Festival Sales, Exhibitions,
 * product "New arrival"). `intervalMs` is how long each message takes to scroll past,
 * so the pace stays the same however many messages there are. Pauses while hovered
 * or focused; visitors who ask for reduced motion get a still strip.
 */
export default function AnnouncementTicker({ intervalMs, items }: Announcements) {
  if (items.length === 0) return <div className="min-w-0 flex-1" />;

  return (
    <div
      className="group relative flex h-9 min-w-0 flex-1 items-center overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_24px,black_calc(100%-24px),transparent)]"
      aria-label="Store announcements"
      role="region"
    >
      <div
        className="flex w-max motion-safe:animate-[ub-marquee_var(--marquee-duration)_linear_infinite] group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused]"
        style={{ "--marquee-duration": `${items.length * intervalMs}ms` } as React.CSSProperties}
      >
        <Strip items={items} copy={false} />
        <Strip items={items} copy />
      </div>
    </div>
  );
}
