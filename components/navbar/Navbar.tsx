"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  ChevronDown,
  Heart,
  Menu,
  PackageCheck,
  Phone,
  ShoppingBag,
  User,
} from "lucide-react";
import SearchBar from "./SearchBar";
import MegaMenu from "./MegaMenu";
import MobileMenu from "./MobileMenu";
import AnnouncementTicker from "./AnnouncementTicker";
import type { Announcements } from "@/lib/announcements";
import { NAV_ITEMS, BRAND } from "@/data/site";
import { useShop } from "@/context/ShopContext";
import { useSiteSettings } from "@/context/SiteSettingsContext";
import { useScrolled } from "@/lib/useScrolled";
import type { NavItem } from "@/types";
import { cn } from "@/lib/utils";

/** Shared styling for the quick-action icon buttons in the utility bar. */
const iconButton =
  "relative grid h-10 w-10 place-items-center rounded-lg text-ink transition-colors hover:bg-cream hover:text-brand-pink sm:h-11 sm:w-11";

function Logo() {
  const [failed, setFailed] = useState(false);

  return (
    <Link
      href="/"
      className="flex shrink-0 items-center gap-2"
      aria-label={`${BRAND.name} — home`}
    >
      {failed ? (
        <span className="flex flex-col leading-none">
          <span className="font-display text-xl font-bold text-brand-pink sm:text-2xl">
            Unique
          </span>
          <span className="text-[9px] font-semibold tracking-[0.35em] text-brand-dark uppercase">
            Boutique
          </span>
        </span>
      ) : (
        <Image
          src="/logo.jpeg"
          alt={`${BRAND.name} logo`}
          width={168}
          height={56}
          priority
          onError={() => setFailed(true)}
          className="h-10 w-auto object-contain sm:h-12"
        />
      )}
    </Link>
  );
}

const NO_ANNOUNCEMENTS: Announcements = { intervalMs: 5000, items: [] };

/**
 * `navItems` comes from the layout, renamed/reordered/hidden in the admin Categories page.
 * `announcements` drives the rotating top strip (admin Settings → Top announcement bar).
 */
export default function Navbar({
  navItems = NAV_ITEMS,
  announcements = NO_ANNOUNCEMENTS,
}: {
  navItems?: NavItem[];
  announcements?: Announcements;
}) {
  const { cartCount, wishlist, openOverlay, customer, logout } = useShop();
  const site = useSiteSettings();
  const pathname = usePathname();
  const scrolled = useScrolled();

  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* Navigating away closes the flyout and the mobile drawer. Adjusting during
     render (rather than in an effect) avoids a flash of the stale open menu. */
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setActiveMenu(null);
    setMobileOpen(false);
  }

  useEffect(() => {
    return () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
    };
  }, []);

  const openMenu = (label: string) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setActiveMenu(label);
  };

  /* Small delay so the pointer can travel from the trigger into the panel. */
  const scheduleClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setActiveMenu(null), 140);
  };

  const active = navItems.find((item) => item.label === activeMenu);

  return (
    <>
      {/* ------------------------- Announcement bar -------------------------
          Deliberately outside the sticky header — on a phone every pinned
          pixel counts, so this scrolls away with the page. */}
      <div className="bg-brand-dark text-white">
        <div className="ub-container flex h-9 items-center justify-between gap-4 text-[11px] sm:text-xs">
          <AnnouncementTicker intervalMs={announcements.intervalMs} items={announcements.items} />
          <div className="hidden shrink-0 items-center gap-4 sm:flex">
            <a
              href={`tel:${site.phone.replace(/\s/g, "")}`}
              className="flex items-center gap-1.5 transition-colors hover:text-brand-pink"
            >
              <Phone className="h-3.5 w-3.5" aria-hidden="true" />
              {site.phone}
            </a>
            <Link
              href="/track-order"
              className="transition-colors hover:text-brand-pink"
            >
              Track Order
            </Link>
          </div>
        </div>
      </div>

      {/* Pinned for the whole session — the promo strip above scrolls away, this
          never does. Gains a soft elevation once content slides underneath. */}
      <header
        className={cn(
          "sticky top-0 z-50 bg-white transition-shadow duration-300",
          scrolled
            ? "shadow-[0_8px_28px_-14px_rgba(26,26,26,0.3)]"
            : "shadow-[0_1px_0_0_var(--color-line)]",
        )}
      >
        {/* -------------------------- Utility bar --------------------------- */}
        <div className="ub-container flex items-center gap-3 py-3 sm:gap-5 lg:py-4">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-ink transition-colors hover:bg-cream hover:text-brand-pink lg:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <Logo />

          {/* Desktop search */}
          <div className="hidden flex-1 justify-center lg:flex">
            <SearchBar className="max-w-xl" />
          </div>

          {/* Quick actions */}
          <div className="ml-auto flex items-center gap-0.5 sm:gap-1 lg:ml-0">
            {customer ? (
              <button
                type="button"
                onClick={() => {
                  if (window.confirm(`Logged in as ${customer.email}. Log out?`)) void logout();
                }}
                aria-label={`Account: ${customer.name}. Log out`}
                title={`${customer.name} — log out`}
                className={iconButton}
              >
                <span className="grid h-7 w-7 place-items-center rounded-full bg-brand-pink text-xs font-bold text-white">
                  {customer.name.charAt(0).toUpperCase()}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openOverlay("auth")}
                aria-label="Login or register"
                title="Login / Register"
                className={iconButton}
              >
                <User className="h-5 w-5" aria-hidden="true" />
              </button>
            )}

            <button
              type="button"
              onClick={() => openOverlay("track")}
              aria-label="Track your order"
              title="Track your order"
              className={cn(iconButton, "hidden sm:grid")}
            >
              <PackageCheck className="h-5 w-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => openOverlay("wishlist")}
              aria-label={`Wishlist, ${wishlist.length} items`}
              title="Wishlist"
              className={cn(iconButton, "hidden sm:grid")}
            >
              <Heart className="h-5 w-5" aria-hidden="true" />
              {wishlist.length > 0 ? (
                <span className="animate-scale-in absolute top-1 right-1 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-brand-brown px-1 text-[10px] font-bold text-white ring-2 ring-white">
                  {wishlist.length}
                </span>
              ) : null}
            </button>

            <button
              type="button"
              onClick={() => openOverlay("cart")}
              aria-label={`Shopping bag, ${cartCount} items`}
              title="Shopping bag"
              className={iconButton}
            >
              <ShoppingBag className="h-5 w-5" aria-hidden="true" />
              {cartCount > 0 ? (
                <span
                  /* Keyed on the count so it re-plays the pop on every add. */
                  key={cartCount}
                  className="animate-scale-in absolute top-1 right-0.5 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-brand-pink px-1 text-[10px] font-bold text-white ring-2 ring-white sm:right-1"
                >
                  {cartCount}
                </span>
              ) : null}
            </button>
          </div>
        </div>

        {/* Mobile search row */}
        <div className="ub-container pb-3 lg:hidden">
          <SearchBar />
        </div>

        {/* --------------------------- Main nav -----------------------------
            A soft cream rail; each item lifts to white on hover so it reads as
            one continuous surface with the flyout that opens beneath it. */}
        <nav
          aria-label="Primary"
          className="hidden border-t border-line bg-cream/55 lg:block"
          onMouseLeave={scheduleClose}
        >
          <div className="ub-container flex items-center justify-center gap-5">
            {/* Hairline flourishes framing the five collections */}
            <span
              className="hidden h-px w-16 bg-gradient-to-r from-transparent to-brand-brown/25 xl:block"
              aria-hidden="true"
            />

            <ul className="flex items-stretch justify-center">
              {navItems.map((item) => {
                const isOpen = activeMenu === item.label;
                const isCurrent = pathname === item.href;
                const isActive = isCurrent || isOpen;

                return (
                  <li key={item.label} className="flex">
                    <Link
                      href={item.href}
                      onMouseEnter={() => openMenu(item.label)}
                      onFocus={() => openMenu(item.label)}
                      aria-expanded={isOpen}
                      aria-current={isCurrent ? "page" : undefined}
                      className={cn(
                        "group/nav relative flex items-center gap-1.5 rounded-t-lg px-3 pt-4 pb-3.5 text-[13px] font-semibold tracking-[0.09em] whitespace-nowrap uppercase transition-colors duration-200 xl:gap-2 xl:px-4 xl:text-sm",
                        isActive
                          ? "bg-white text-brand-pink"
                          : "text-ink hover:bg-white hover:text-brand-pink",
                      )}
                    >
                      <span>{item.label}</span>

                      {item.badge ? (
                        <span
                          className={cn(
                            "rounded-full px-1.5 py-0.5 text-[9px] leading-none font-bold tracking-[0.12em] text-white",
                            item.badgeTone === "brown"
                              ? "bg-brand-brown"
                              : "bg-brand-pink",
                          )}
                        >
                          {item.badge}
                        </span>
                      ) : null}

                      <ChevronDown
                        className={cn(
                          "h-3 w-3 shrink-0 transition-transform duration-300",
                          isOpen
                            ? "rotate-180 text-brand-pink"
                            : "text-ink-subtle group-hover/nav:text-brand-pink",
                        )}
                        aria-hidden="true"
                      />

                      {/* Underline grows out from the centre */}
                      <span
                        className={cn(
                          "absolute inset-x-0 bottom-0 h-0.5 origin-center bg-brand-pink transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                          isActive
                            ? "scale-x-100"
                            : "scale-x-0 group-hover/nav:scale-x-100",
                        )}
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                );
              })}
            </ul>

            <span
              className="hidden h-px w-16 bg-gradient-to-l from-transparent to-brand-brown/25 xl:block"
              aria-hidden="true"
            />
          </div>

          {/* Flyout */}
          {active ? (
            <div
              className="absolute inset-x-0 top-full"
              onMouseEnter={() => openMenu(active.label)}
              onMouseLeave={scheduleClose}
            >
              <MegaMenu item={active} onNavigate={() => setActiveMenu(null)} />
            </div>
          ) : null}
        </nav>
      </header>

      {/* Dim the page behind an open flyout. */}
      {active ? (
        <div
          className="animate-fade-in fixed inset-0 z-40 hidden bg-brand-dark/20 lg:block"
          aria-hidden="true"
        />
      ) : null}

      {mobileOpen ? <MobileMenu navItems={navItems} onClose={() => setMobileOpen(false)} /> : null}
    </>
  );
}
