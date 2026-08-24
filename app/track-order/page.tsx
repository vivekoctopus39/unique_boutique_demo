import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Home, Mail, MessageSquare, Phone } from "lucide-react";
import OrderTimeline from "@/components/ui/OrderTimeline";
import { BRAND, DEMO_ORDER } from "@/data/site";

export const metadata: Metadata = {
  title: "Track Your Order",
  description:
    "Follow your Unique Boutique shipment from the studio to your doorstep, with live courier updates and delivery estimates.",
  alternates: { canonical: "/track-order" },
};

export default function TrackOrderPage() {
  return (
    <>
      <section className="bg-cream">
        <div className="ub-container py-8 sm:py-12">
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-1 text-xs text-ink-muted sm:text-sm">
              <li>
                <Link
                  href="/"
                  className="flex items-center gap-1.5 transition-colors hover:text-brand-pink"
                >
                  <Home className="h-3.5 w-3.5" aria-hidden="true" />
                  Home
                </Link>
              </li>
              <li aria-hidden="true">
                <ChevronRight className="h-3.5 w-3.5" />
              </li>
              <li aria-current="page" className="font-medium text-ink">
                Track Order
              </li>
            </ol>
          </nav>

          <p className="mt-5 text-[11px] font-semibold tracking-[0.28em] text-brand-pink uppercase sm:text-xs">
            Order status
          </p>
          <h1 className="mt-2 text-3xl leading-tight font-semibold text-ink sm:text-4xl">
            Track Your Order
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-muted sm:text-base">
            Enter the order ID from your confirmation email to follow your shipment.
            This page shows a sample order while the storefront is in preview.
          </p>
        </div>
      </section>

      <div className="ub-container grid gap-6 py-10 lg:grid-cols-[1fr_360px] lg:gap-10 lg:py-14">
        {/* --------------------------- Live shipment --------------------------- */}
        <div className="rounded-2xl border border-line p-5 sm:p-7">
          <OrderTimeline order={DEMO_ORDER} />
        </div>

        {/* ------------------------------- Lookup ------------------------------ */}
        <aside className="space-y-4">
          <form className="rounded-2xl border border-line bg-cream p-5 sm:p-6">
            <h2 className="text-sm font-semibold tracking-wide text-ink uppercase">
              Look up another order
            </h2>

            <div className="mt-4 space-y-3">
              <div>
                <label
                  htmlFor="page-order-id"
                  className="mb-1.5 block text-xs font-medium text-ink-muted"
                >
                  Order ID
                </label>
                <input
                  id="page-order-id"
                  name="orderId"
                  placeholder={DEMO_ORDER.id}
                  className="w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-brand-pink focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="page-order-contact"
                  className="mb-1.5 block text-xs font-medium text-ink-muted"
                >
                  Email or mobile
                </label>
                <input
                  id="page-order-contact"
                  name="contact"
                  placeholder="you@example.com"
                  className="w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-brand-pink focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-lg bg-brand-pink px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-pink-dark"
              >
                Track order
              </button>
            </div>
          </form>

          <div className="rounded-2xl border border-line p-5 sm:p-6">
            <h2 className="text-sm font-semibold tracking-wide text-ink uppercase">
              Need help?
            </h2>
            <p className="mt-2 text-sm text-ink-muted">
              Our client care team replies within one working day.
            </p>
            <ul className="mt-4 space-y-3 text-sm">
              <li>
                <a
                  href={`tel:${BRAND.phone.replace(/\s/g, "")}`}
                  className="flex items-center gap-3 text-ink transition-colors hover:text-brand-pink"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-cream">
                    <Phone className="h-4 w-4 text-brand-pink" aria-hidden="true" />
                  </span>
                  {BRAND.phone}
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${BRAND.email}`}
                  className="flex items-center gap-3 text-ink transition-colors hover:text-brand-pink"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-cream">
                    <Mail className="h-4 w-4 text-brand-pink" aria-hidden="true" />
                  </span>
                  {BRAND.email}
                </a>
              </li>
              <li>
                <a
                  href={`https://wa.me/${BRAND.whatsapp.replace(/[^0-9]/g, "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 text-ink transition-colors hover:text-brand-pink"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-cream">
                    <MessageSquare
                      className="h-4 w-4 text-brand-pink"
                      aria-hidden="true"
                    />
                  </span>
                  WhatsApp us
                </a>
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </>
  );
}
