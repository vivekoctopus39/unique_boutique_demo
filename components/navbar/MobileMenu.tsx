"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronDown, Heart, PackageCheck, Phone, User, X } from "lucide-react";
import { Facebook, Instagram } from "@/components/ui/BrandIcons";
import SearchBar from "./SearchBar";
import SmartImage from "@/components/ui/SmartImage";
import { useSiteSettings } from "@/context/SiteSettingsContext";
import type { NavItem } from "@/types";
import { useShop } from "@/context/ShopContext";
import { cn } from "@/lib/utils";

interface MobileMenuProps {
  navItems: NavItem[];
  onClose: () => void;
}

/**
 * Mounted only while the drawer is open — unmounting is what resets the
 * expanded sub-menu, so no state-sync effect is needed.
 */
export default function MobileMenu({ navItems, onClose }: MobileMenuProps) {
  const { openOverlay, wishlist } = useShop();
  const site = useSiteSettings();
  const [expanded, setExpanded] = useState<string | null>(null);

  /* Keep the page behind the drawer from scrolling on touch devices. */
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  const quickAction = (overlay: "auth" | "track" | "wishlist") => {
    onClose();
    openOverlay(overlay);
  };

  return (
    <div className="fixed inset-0 z-90 lg:hidden" role="dialog" aria-modal="true">
      <button
        type="button"
        aria-label="Close menu"
        onClick={onClose}
        className="animate-fade-in absolute inset-0 cursor-default bg-brand-dark/55 backdrop-blur-[2px]"
      />

      <div className="animate-slide-in-right relative ml-auto flex h-full w-[88%] max-w-sm flex-col bg-white shadow-2xl">
        <header className="flex items-center justify-between border-b border-line px-4 py-3">
          <span className="font-display text-lg font-semibold text-brand-pink">
            Unique Boutique
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="grid h-9 w-9 place-items-center rounded-full text-ink-muted transition-colors hover:bg-cream hover:text-brand-pink"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto overscroll-contain">
          <div className="border-b border-line p-4">
            <SearchBar inline onNavigate={onClose} />
          </div>

          <nav aria-label="Mobile navigation" className="p-2">
            <ul className="space-y-0.5">
              {navItems.map((item) => {
                const isOpen = expanded === item.label;
                return (
                  <li
                    key={item.label}
                    className={cn(
                      "rounded-lg transition-colors",
                      isOpen && "bg-cream/70",
                    )}
                  >
                    <div className="flex items-stretch">
                      <Link
                        href={item.href}
                        onClick={onClose}
                        className="flex flex-1 items-center gap-2 rounded-lg px-3 py-3.5 text-sm font-semibold text-ink transition-colors hover:bg-cream hover:text-brand-pink"
                      >
                        {/* Accent bar marks the open branch */}
                        <span
                          className={cn(
                            "h-4 w-0.5 rounded-full transition-all duration-200",
                            isOpen ? "bg-brand-pink" : "bg-transparent",
                          )}
                          aria-hidden="true"
                        />
                        {item.label}
                        {item.badge ? (
                          <span
                            className={cn(
                              "rounded-full px-1.5 py-0.5 text-[9px] leading-none font-bold tracking-[0.12em] text-white uppercase",
                              item.badgeTone === "brown"
                                ? "bg-brand-brown"
                                : "bg-brand-pink",
                            )}
                          >
                            {item.badge}
                          </span>
                        ) : null}
                      </Link>
                      <button
                        type="button"
                        onClick={() => setExpanded(isOpen ? null : item.label)}
                        aria-expanded={isOpen}
                        aria-label={`Toggle ${item.label} sub-menu`}
                        className="grid w-11 place-items-center rounded-lg text-ink-muted transition-colors hover:bg-cream hover:text-brand-pink"
                      >
                        <ChevronDown
                          className={cn(
                            "h-4 w-4 transition-transform duration-200",
                            isOpen && "rotate-180 text-brand-pink",
                          )}
                          aria-hidden="true"
                        />
                      </button>
                    </div>

                    {isOpen ? (
                      <div className="animate-fade-up space-y-3 px-3 pt-1 pb-4">
                        {item.tagline ? (
                          <p className="px-3 text-xs leading-relaxed text-ink-muted">
                            {item.tagline}
                          </p>
                        ) : null}
                        <ul className="space-y-0.5">
                          {item.highlights.map((highlight) => (
                            <li key={highlight.label}>
                              <Link
                                href={highlight.href}
                                onClick={onClose}
                                className="block rounded-md px-3 py-2 text-sm text-ink-muted transition-colors hover:bg-cream hover:text-brand-pink"
                              >
                                {highlight.label}
                              </Link>
                            </li>
                          ))}
                        </ul>

                        <div className="ub-rail">
                          {item.previews.map((preview, index) => (
                            <Link
                              key={`${index}-${preview.label}`}
                              href={preview.href}
                              onClick={onClose}
                              className="relative w-32 overflow-hidden rounded-lg bg-cream"
                            >
                              <div className="relative aspect-[4/5]">
                                <SmartImage
                                  src={preview.image}
                                  alt={preview.label}
                                  sizes="128px"
                                />
                                <div
                                  className="absolute inset-0 bg-gradient-to-t from-brand-dark/75 to-transparent"
                                  aria-hidden="true"
                                />
                              </div>
                              <p className="absolute inset-x-0 bottom-0 line-clamp-2 p-2 text-[11px] font-semibold text-white">
                                {preview.label}
                              </p>
                            </Link>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="space-y-1 border-t border-line p-2">
            <button
              type="button"
              onClick={() => quickAction("auth")}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-ink transition-colors hover:bg-cream hover:text-brand-pink"
            >
              <User className="h-4 w-4" aria-hidden="true" />
              Login / Register
            </button>
            <button
              type="button"
              onClick={() => quickAction("wishlist")}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-ink transition-colors hover:bg-cream hover:text-brand-pink"
            >
              <Heart className="h-4 w-4" aria-hidden="true" />
              Wishlist{wishlist.length > 0 ? ` (${wishlist.length})` : ""}
            </button>
            <button
              type="button"
              onClick={() => quickAction("track")}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-ink transition-colors hover:bg-cream hover:text-brand-pink"
            >
              <PackageCheck className="h-4 w-4" aria-hidden="true" />
              Track your order
            </button>
            <a
              href={`tel:${site.phone.replace(/\s/g, "")}`}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-ink transition-colors hover:bg-cream hover:text-brand-pink"
            >
              <Phone className="h-4 w-4" aria-hidden="true" />
              {site.phone}
            </a>
          </div>
        </div>

        <footer className="flex items-center justify-center gap-3 border-t border-line bg-cream px-4 py-4">
          <a
            href={site.instagram}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Instagram"
            className="grid h-10 w-10 place-items-center rounded-full bg-white text-ink-muted transition-colors hover:text-brand-pink"
          >
            <Instagram className="h-4 w-4" aria-hidden="true" />
          </a>
          <a
            href={site.facebook}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Facebook"
            className="grid h-10 w-10 place-items-center rounded-full bg-white text-ink-muted transition-colors hover:text-brand-pink"
          >
            <Facebook className="h-4 w-4" aria-hidden="true" />
          </a>
        </footer>
      </div>
    </div>
  );
}
