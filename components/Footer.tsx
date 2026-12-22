"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail, MapPin, Phone, Send, Check } from "lucide-react";
import { Facebook, Instagram, Youtube } from "@/components/ui/BrandIcons";
import { BRAND, FOOTER_LINKS } from "@/data/site";
import { useSiteSettings } from "@/context/SiteSettingsContext";
import SizeGuideModal from "@/components/ui/SizeGuideModal";

/** `action: "size-guide"` opens the size chart pop-up instead of following `href`. */
type FooterLink = { label: string; href: string; action?: "size-guide" };

/** `shopLinks` comes from the layout so it follows the admin Categories settings. */
export default function Footer({ shopLinks = FOOTER_LINKS.shop }: { shopLinks?: FooterLink[] }) {
  const site = useSiteSettings();
  const columns: { title: string; links: FooterLink[] }[] = [
    { title: "Shop", links: shopLinks },
    { title: "Customer Care", links: FOOTER_LINKS.help },
    { title: "The Boutique", links: FOOTER_LINKS.about },
  ];
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const subscribe = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email") ?? "");
    setSending(true);
    setError("");
    try {
      const response = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(typeof data.error === "string" ? data.error : "Couldn't subscribe. Please try again.");
        return;
      }
      setSubscribed(true);
    } catch {
      setError("Unable to connect. Please try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <footer className="mt-16 bg-brand-dark text-white sm:mt-20">
      {/* ---------------------------- Newsletter ---------------------------- */}
      <div className="border-b border-white/10">
        <div className="ub-container grid gap-6 py-10 lg:grid-cols-2 lg:items-center lg:gap-12 lg:py-14">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.28em] text-brand-pink uppercase">
              Stay in the loop
            </p>
            <h2 className="mt-2 text-2xl font-semibold text-balance sm:text-3xl">
              First look at new weaves, private sales and trunk shows
            </h2>
            <p className="mt-3 max-w-md text-sm text-white/65">
              One thoughtful email a fortnight. No spam, unsubscribe any time.
            </p>
          </div>

          <form onSubmit={subscribe} className="w-full">
            {subscribed ? (
              <p className="flex items-center gap-2 rounded-xl border border-brand-pink/40 bg-white/5 px-4 py-4 text-sm font-medium text-white">
                <Check className="h-5 w-5 shrink-0 text-brand-pink" aria-hidden="true" />
                You are on the list — welcome to Unique Boutique.
              </p>
            ) : (
              <div className="flex flex-col gap-3 sm:flex-row">
                <label htmlFor="newsletter-email" className="sr-only">
                  Email address
                </label>
                <input
                  id="newsletter-email"
                  name="email"
                  type="email"
                  maxLength={254}
                  required
                  placeholder="Enter your email address"
                  className="min-w-0 flex-1 rounded-xl border border-white/15 bg-white/5 px-4 py-3.5 text-sm text-white placeholder:text-white/45 focus:border-brand-pink focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={sending}
                  className="flex shrink-0 items-center justify-center gap-2 rounded-xl bg-brand-pink px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-brand-pink-dark disabled:opacity-60"
                >
                  {sending ? "Subscribing…" : "Subscribe"}
                  <Send className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}
            {error ? (
              <p role="alert" className="mt-2 text-sm text-brand-pink-soft">
                {error}
              </p>
            ) : null}
          </form>
        </div>
      </div>

      {/* ------------------------------ Columns ----------------------------- */}
      <div className="ub-container grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_repeat(3,1fr)] lg:gap-10 lg:py-14">
        <div>
          <p className="font-display text-2xl font-bold text-brand-pink">
            Unique
            <span className="ml-1.5 align-middle text-[10px] font-semibold tracking-[0.35em] text-white uppercase">
              Boutique
            </span>
          </p>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-white/65">
            {BRAND.tagline}. Handcrafted lehengas, sarees, suits and occasion
            wear from Kolkata — designer spirit, handcrafted soul and accessible
            luxury for every woman.
          </p>

          <ul className="mt-5 space-y-2.5 text-sm text-white/70">
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-pink" aria-hidden="true" />
              <span>{site.address}</span>
            </li>
            <li>
              <a
                href={`tel:${site.phone.replace(/\s/g, "")}`}
                className="flex items-center gap-2.5 transition-colors hover:text-brand-pink"
              >
                <Phone className="h-4 w-4 shrink-0 text-brand-pink" aria-hidden="true" />
                {site.phone}
              </a>
            </li>
            <li>
              <a
                href={`mailto:${site.email}`}
                className="flex items-center gap-2.5 transition-colors hover:text-brand-pink"
              >
                <Mail className="h-4 w-4 shrink-0 text-brand-pink" aria-hidden="true" />
                {site.email}
              </a>
            </li>
          </ul>

          <div className="mt-5 flex items-center gap-2">
            {[
              { href: site.instagram, Icon: Instagram, label: "Instagram" },
              { href: site.facebook, Icon: Facebook, label: "Facebook" },
              { href: site.youtube, Icon: Youtube, label: "YouTube" },
            ].map(({ href, Icon, label }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                className="grid h-10 w-10 place-items-center rounded-full border border-white/15 text-white/75 transition-colors hover:border-brand-pink hover:bg-brand-pink hover:text-white"
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>

        {columns.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <h3 className="text-sm font-semibold tracking-wide text-white uppercase">
              {column.title}
            </h3>
            <ul className="mt-4 space-y-2.5">
              {column.links.map((link) => (
                <li key={link.label}>
                  {link.action === "size-guide" ? (
                    <button
                      type="button"
                      onClick={() => setShowSizeGuide(true)}
                      className="text-left text-sm text-white/65 transition-colors hover:text-brand-pink"
                    >
                      {link.label}
                    </button>
                  ) : (
                    <Link
                      href={link.href}
                      className="text-sm text-white/65 transition-colors hover:text-brand-pink"
                    >
                      {link.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      {/* ------------------------------ Bottom ------------------------------ */}
      <div className="border-t border-white/10">
        <div className="ub-container flex flex-col items-center justify-between gap-3 py-5 text-center sm:flex-row sm:text-left">
          <p className="text-xs text-white/50">
            © {new Date().getFullYear()} {BRAND.name}. All rights reserved.
          </p>
          <ul className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            {FOOTER_LINKS.policies.map((link) => (
              <li key={link.label}>
                <Link
                  href={link.href}
                  className="text-xs text-white/50 transition-colors hover:text-brand-pink"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {showSizeGuide ? <SizeGuideModal onClose={() => setShowSizeGuide(false)} /> : null}
    </footer>
  );
}
