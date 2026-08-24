import { CalendarClock, HandCoins, Scissors, ShieldCheck } from "lucide-react";
import SectionHeading from "@/components/ui/SectionHeading";
import ProductCard from "@/components/product/ProductCard";
import { preBookingProducts } from "@/data/mockProducts";

const steps = [
  {
    Icon: HandCoins,
    title: "Pay a booking amount",
    body: "Reserve your piece with a part payment. The balance is due only before dispatch.",
  },
  {
    Icon: Scissors,
    title: "We make it to your size",
    body: "Your measurements go to the atelier and the piece is cut and finished for you.",
  },
  {
    Icon: ShieldCheck,
    title: "Full refund till production starts",
    body: "Change your mind within 7 days of booking and the deposit comes back in full.",
  },
];

export default function PreBooking() {
  const items = preBookingProducts(4);

  return (
    <section
      className="bg-brand-brown-soft/60 py-14 sm:py-16 lg:py-20"
      aria-label="Available for pre-booking"
    >
      <div className="ub-container">
        <SectionHeading
          eyebrow="Made to order"
          title="Available for Pre-Booking"
          description="Couture pieces produced in small runs. Book now, and we begin cutting your size the same week."
          align="center"
        />

        {/* How pre-booking works */}
        <ol className="mt-8 grid gap-3 sm:mt-10 sm:grid-cols-3 sm:gap-5">
          {steps.map(({ Icon, title, body }, index) => (
            <li
              key={title}
              className="flex gap-3.5 rounded-xl border border-brand-brown/15 bg-white p-4 sm:p-5"
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-brown text-white">
                <Icon className="h-4.5 w-4.5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-ink">
                  <span className="mr-1.5 text-brand-pink tabular-nums">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  {title}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted sm:text-sm">
                  {body}
                </p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-6 grid grid-cols-1 gap-3 sm:mt-8 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
          {items.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              variant="prebook"
              sizes="(max-width: 640px) 92vw, (max-width: 1024px) 45vw, 23vw"
            />
          ))}
        </div>

        <p className="mt-6 flex items-center justify-center gap-2 text-center text-xs text-ink-muted sm:text-sm">
          <CalendarClock className="h-4 w-4 shrink-0 text-brand-brown" aria-hidden="true" />
          Production slots for the festive season close on 15 September 2026.
        </p>
      </div>
    </section>
  );
}
